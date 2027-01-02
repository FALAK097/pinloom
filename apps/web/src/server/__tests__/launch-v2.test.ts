import { afterEach, describe, expect, it } from 'vitest'

import { tokenHasScope } from '../agent-auth.server'
import { requireSession } from '../auth.server'
import { serializeSignoff, type RoundReceiptRow } from '../client-loop.server'
import { sha256Base64Url, sha256Hex } from '../crypto.server'
import { parseCsvRows, parseImportNotes, exportWorkspaceData } from '../migration.server'
import {
  handleOAuthAuthorizationServer,
  handleOAuthAuthorize,
  handleOAuthProtectedResource,
  handleOAuthRegister,
  handleOAuthToken,
  parseOAuthScopes,
} from '../oauth.server'
import { handleReviewDecision, handleReviewVerification } from '../review-api.server'
import { env } from './mock-cf-workers'

const originalDb = env.DB
const originalCaches = (globalThis as unknown as { caches?: unknown }).caches

afterEach(() => {
  env.DB = originalDb
  if (originalCaches === undefined) {
    delete (globalThis as unknown as { caches?: unknown }).caches
  } else {
    ;(globalThis as unknown as { caches?: unknown }).caches = originalCaches
  }
})

// ---------------------------------------------------------------------------
// Minimal fake D1 helper
// ---------------------------------------------------------------------------

type FakeResult = {
  first?: () => Record<string, unknown> | null | Promise<Record<string, unknown> | null>
  all?: () => { results: unknown[] } | Promise<{ results: unknown[] }>
  run?: () => { meta: { changes: number } } | Promise<{ meta: { changes: number } }>
}

function makeDb(resolve: (sql: string, params: unknown[]) => FakeResult): D1Database {
  return {
    prepare(sql: string) {
      const make = (params: unknown[]) => ({
        bind(...next: unknown[]) {
          return make(next)
        },
        async first() {
          const result = resolve(sql, params)
          return result.first ? await result.first() : null
        },
        async all() {
          const result = resolve(sql, params)
          return result.all ? await result.all() : { results: [] }
        },
        async run() {
          const result = resolve(sql, params)
          return result.run ? await result.run() : { meta: { changes: 1 } }
        },
      })
      return make([])
    },
  } as unknown as D1Database
}

function jsonPost(url: string, body: unknown, headers: Record<string, string> = {}): Request {
  return new Request(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
  })
}

function formPost(url: string, fields: Record<string, string | string[]>, headers: Record<string, string> = {}): Request {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(fields)) {
    if (Array.isArray(value)) {
      for (const item of value) params.append(key, item)
    } else {
      params.set(key, value)
    }
  }
  return new Request(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', ...headers },
    body: params.toString(),
  })
}

const ORIGIN = 'https://pinloom.morrowoodstudio.dev'

// ---------------------------------------------------------------------------
// OAuth metadata
// ---------------------------------------------------------------------------

describe('OAuth metadata handlers', () => {
  it('advertises the protected MCP resource with scopes and auth server', async () => {
    const response = handleOAuthProtectedResource(new Request(`${ORIGIN}/.well-known/oauth-protected-resource`))
    expect(response.status).toBe(200)
    expect(response.headers.get('content-type')).toContain('application/json')
    expect(response.headers.get('cache-control')).toBe('no-store')
    expect(response.headers.get('access-control-allow-origin')).toBe('*')
    expect(await response.json()).toEqual({
      resource: `${ORIGIN}/api/mcp`,
      authorization_servers: [ORIGIN],
      bearer_methods_supported: ['header'],
      scopes_supported: ['read', 'notes:write', 'client:reply', 'admin', 'destructive'],
      resource_name: 'Pinloom MCP',
      resource_documentation: `${ORIGIN}/agent-instructions.md`,
    })
  })

  it('advertises authorization server endpoints, PKCE S256 and public clients', async () => {
    const response = handleOAuthAuthorizationServer(new Request(`${ORIGIN}/.well-known/oauth-authorization-server`))
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('no-store')
    expect(await response.json()).toEqual({
      issuer: ORIGIN,
      authorization_endpoint: `${ORIGIN}/api/oauth/authorize`,
      token_endpoint: `${ORIGIN}/api/oauth/token`,
      registration_endpoint: `${ORIGIN}/api/oauth/register`,
      response_types_supported: ['code'],
      grant_types_supported: ['authorization_code'],
      code_challenge_methods_supported: ['S256'],
      token_endpoint_auth_methods_supported: ['none'],
      scopes_supported: ['read', 'notes:write', 'client:reply', 'admin', 'destructive'],
    })
  })
})

// ---------------------------------------------------------------------------
// Scope parsing and scope implications
// ---------------------------------------------------------------------------

describe('parseOAuthScopes edge cases', () => {
  it('returns an empty list for non-string and empty inputs', () => {
    expect(parseOAuthScopes(null)).toEqual([])
    expect(parseOAuthScopes(undefined)).toEqual([])
    expect(parseOAuthScopes(42)).toEqual([])
    expect(parseOAuthScopes({})).toEqual([])
    expect(parseOAuthScopes('')).toEqual([])
    expect(parseOAuthScopes('   ,  \t\n')).toEqual([])
  })

  it('splits on whitespace and commas, drops unknown scopes, and dedupes in order', () => {
    expect(
      parseOAuthScopes('read,notes:write\tread\nADMIN unknown offline_access admin  client:reply'),
    ).toEqual(['read', 'notes:write', 'admin', 'client:reply'])
    expect(parseOAuthScopes('notes:write destructive notes:write')).toEqual(['notes:write', 'destructive'])
    expect(parseOAuthScopes('offline_access profile email')).toEqual([])
  })
})

describe('tokenHasScope', () => {
  it('treats null scopes as full access for manually created tokens', () => {
    expect(tokenHasScope(null, 'read')).toBe(true)
    expect(tokenHasScope(null, 'destructive')).toBe(true)
    expect(tokenHasScope(null, 'anything')).toBe(true)
  })

  it('requires exact scopes and lets admin imply read/notes:write/client:reply but not destructive', () => {
    expect(tokenHasScope(['read'], 'read')).toBe(true)
    expect(tokenHasScope(['read'], 'notes:write')).toBe(false)

    expect(tokenHasScope(['admin'], 'admin')).toBe(true)
    expect(tokenHasScope(['admin'], 'read')).toBe(true)
    expect(tokenHasScope(['admin'], 'notes:write')).toBe(true)
    expect(tokenHasScope(['admin'], 'client:reply')).toBe(true)
    expect(tokenHasScope(['admin'], 'destructive')).toBe(false)

    expect(tokenHasScope(['destructive'], 'destructive')).toBe(true)
    expect(tokenHasScope(['destructive'], 'admin')).toBe(false)
    expect(tokenHasScope(['client:reply'], 'client:reply')).toBe(true)
    expect(tokenHasScope(['client:reply'], 'read')).toBe(false)
  })
})

// ---------------------------------------------------------------------------
// OAuth Dynamic Client Registration
// ---------------------------------------------------------------------------

describe('handleOAuthRegister', () => {
  function setupDcr() {
    const inserts: Array<{ sql: string; params: unknown[] }> = []
    env.DB = makeDb((sql, params) => {
      if (sql.startsWith('INSERT INTO oauth_clients')) {
        return {
          run: () => {
            inserts.push({ sql, params })
            return { meta: { changes: 1 } }
          },
        }
      }
      return {}
    })
    return { inserts }
  }

  it('rejects non-POST and malformed JSON', async () => {
    setupDcr()
    const getRes = await handleOAuthRegister(new Request(`${ORIGIN}/api/oauth/register`))
    expect(getRes.status).toBe(405)
    expect(await getRes.json()).toMatchObject({ error: 'invalid_request' })

    const badJson = await handleOAuthRegister(
      new Request(`${ORIGIN}/api/oauth/register`, { method: 'POST', body: '{', headers: { 'Content-Type': 'application/json' } }),
    )
    expect(badJson.status).toBe(400)
    expect(await badJson.json()).toMatchObject({ error: 'invalid_client_metadata' })
  })

  it('rejects http redirect URIs that are not localhost and writes nothing', async () => {
    const { inserts } = setupDcr()
    for (const uri of [
      'http://example.com/callback',
      'http://localhost.evil.com/callback',
      'http://127.0.0.2/callback',
      'ftp://localhost/callback',
      'javascript:alert(1)',
      'https://example.com/callback#frag',
    ]) {
      const response = await handleOAuthRegister(
        jsonPost(`${ORIGIN}/api/oauth/register`, { client_name: 'Bad', redirect_uris: [uri] }),
      )
      expect(response.status).toBe(400)
      expect(await response.json()).toMatchObject({ error: 'invalid_redirect_uri' })
    }
    expect(inserts).toHaveLength(0)
  })

  it('accepts https and http loopback redirect URIs, inserts hashed-ready row, and returns client metadata', async () => {
    const { inserts } = setupDcr()
    const uri = 'https://client.example/oauth/callback'
    const response = await handleOAuthRegister(
      jsonPost(`${ORIGIN}/api/oauth/register`, {
        client_name: 'MCP Test Client',
        redirect_uris: [uri, 'http://localhost:7777/cb', 'http://127.0.0.1:8888/cb', 'http://[::1]:9999/cb'],
        token_endpoint_auth_method: 'none',
        grant_types: ['authorization_code'],
        response_types: ['code'],
      }),
    )
    expect(response.status).toBe(201)
    const body = (await response.json()) as {
      client_id: string
      client_name: string
      redirect_uris: string[]
      grant_types: string[]
      response_types: string[]
      token_endpoint_auth_method: string
      client_id_issued_at: number
    }
    expect(body.client_id).toMatch(/^mcp_client_[A-Za-z0-9_-]{24}$/)
    expect(body.client_name).toBe('MCP Test Client')
    expect(body.redirect_uris).toEqual([uri, 'http://localhost:7777/cb', 'http://127.0.0.1:8888/cb', 'http://[::1]:9999/cb'])
    expect(body.grant_types).toEqual(['authorization_code'])
    expect(body.response_types).toEqual(['code'])
    expect(body.token_endpoint_auth_method).toBe('none')
    expect(typeof body.client_id_issued_at).toBe('number')
    expect(body).not.toHaveProperty('client_secret')
    expect(inserts).toHaveLength(1)
    expect(inserts[0].params[0]).toBe(body.client_id)
    expect(inserts[0].params[1]).toBe('MCP Test Client')
    expect(JSON.parse(String(inserts[0].params[2]))).toEqual(body.redirect_uris)
  })

  it('defaults the client name and rejects unsupported metadata combinations', async () => {
    const { inserts } = setupDcr()
    const defaultName = await handleOAuthRegister(
      jsonPost(`${ORIGIN}/api/oauth/register`, { redirect_uris: ['https://client.example/cb'] }),
    )
    expect(defaultName.status).toBe(201)
    expect(((await defaultName.json()) as { client_name?: string }).client_name).toBe('MCP client')

    const cases: Array<{ body: unknown; error: string }> = [
      { body: { redirect_uris: [] }, error: 'invalid_client_metadata' },
      { body: { redirect_uris: Array.from({ length: 11 }, (_, i) => `https://client.example/${i}`) }, error: 'invalid_client_metadata' },
      { body: { redirect_uris: ['https://client.example/cb'], token_endpoint_auth_method: 'client_secret_basic' }, error: 'invalid_client_metadata' },
      { body: { redirect_uris: ['https://client.example/cb'], grant_types: ['refresh_token'] }, error: 'invalid_client_metadata' },
      { body: { redirect_uris: ['https://client.example/cb'], response_types: ['token'] }, error: 'invalid_client_metadata' },
      { body: { redirect_uris: ['https://client.example/cb'], client_name: 'x'.repeat(101) }, error: 'invalid_client_metadata' },
    ]
    for (const testCase of cases) {
      const response = await handleOAuthRegister(jsonPost(`${ORIGIN}/api/oauth/register`, testCase.body))
      expect(response.status).toBe(400)
      expect(await response.json()).toMatchObject({ error: testCase.error })
    }
    expect(inserts).toHaveLength(1)
  })
})

// ---------------------------------------------------------------------------
// OAuth authorize / consent
// ---------------------------------------------------------------------------

describe('handleOAuthAuthorize', () => {
  const clientRow = {
    client_id: 'mcp_client_test',
    client_name: 'Test Client',
    redirect_uris_json: JSON.stringify(['https://client.example/cb']),
    created_at: 1,
    updated_at: 1,
  }

  function sessionRow(now = Date.now()) {
    return {
      s_token_hash: 'hash',
      s_active_workspace_id: 'ws_1',
      s_expires_at: now + 86_400_000,
      u_id: 'usr_1',
      u_name: 'Maya <Admin>',
      u_email: 'maya@example.com',
      m_role: 'OWNER',
      w_id: 'ws_1',
      w_name: 'Studio <One>',
      w_slug: 'studio-one',
      w_plan: 'PRO',
      w_brand_color: null,
      w_logo_url: null,
      w_dodo_customer_id: null,
      w_dodo_subscription_id: null,
      w_dodo_product_id: null,
      w_subscription_status: 'LIFETIME',
      w_current_period_end: null,
      w_cancel_at_period_end: 0,
      w_past_due_ends_at: null,
      w_last_event_at: null,
      w_first_paid_at: now - 1000,
      w_last_payment_at: now - 1000,
      w_created_at: 1,
    }
  }

  function setupAuthorize(options: { client?: Record<string, unknown> | null; session?: Record<string, unknown> | null; withSession?: boolean } = {}) {
    const writes: Array<{ sql: string; params: unknown[] }> = []
    const client = options.client === undefined ? clientRow : options.client
    const session = options.session === undefined ? sessionRow() : options.session
    env.DB = makeDb((sql, params) => {
      if (sql.includes('FROM oauth_clients')) {
        return { first: () => (client ? { ...client } : null) }
      }
      if (sql.includes('FROM sessions s')) {
        return { first: () => (options.withSession === false ? null : session ? { ...session } : null) }
      }
      return {
        run: () => {
          writes.push({ sql, params })
          return { meta: { changes: 1 } }
        },
      }
    })
    return { writes }
  }

  function authorizeUrl(params: Record<string, string>): string {
    const url = new URL(`${ORIGIN}/api/oauth/authorize`)
    for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value)
    return url.toString()
  }

  const validChallenge = 'A'.repeat(43)

  it('rejects non-GET/POST methods', async () => {
    setupAuthorize()
    const response = await handleOAuthAuthorize(new Request(`${ORIGIN}/api/oauth/authorize`, { method: 'PUT' }))
    expect(response.status).toBe(405)
    expect(await response.json()).toMatchObject({ error: 'invalid_request' })
  })

  it('returns 400 HTML for unknown clients and unregistered redirect URIs', async () => {
    setupAuthorize({ client: null })
    const unknown = await handleOAuthAuthorize(
      new Request(
        authorizeUrl({
          response_type: 'code',
          client_id: 'missing',
          redirect_uri: 'https://client.example/cb',
          code_challenge: validChallenge,
          code_challenge_method: 'S256',
        }),
      ),
    )
    expect(unknown.status).toBe(400)
    expect(await unknown.text()).toContain('Unknown application')

    const { writes } = setupAuthorize()
    const badRedirect = await handleOAuthAuthorize(
      new Request(
        authorizeUrl({
          response_type: 'code',
          client_id: 'mcp_client_test',
          redirect_uri: 'https://evil.example/cb',
          code_challenge: validChallenge,
          code_challenge_method: 'S256',
        }),
      ),
    )
    expect(badRedirect.status).toBe(400)
    expect(await badRedirect.text()).toContain('Invalid redirect URL')
    expect(writes).toHaveLength(0)
  })

  it('redirects errors back to registered redirect URIs for unsupported response_type and PKCE', async () => {
    setupAuthorize()
    const responseType = await handleOAuthAuthorize(
      new Request(
        authorizeUrl({
          response_type: 'token',
          client_id: 'mcp_client_test',
          redirect_uri: 'https://client.example/cb',
          code_challenge: validChallenge,
          code_challenge_method: 'S256',
          state: 'st-1',
        }),
      ),
    )
    expect(responseType.status).toBe(302)
    const loc = new URL(String(responseType.headers.get('location')))
    expect(loc.origin + loc.pathname).toBe('https://client.example/cb')
    expect(loc.searchParams.get('error')).toBe('unsupported_response_type')
    expect(loc.searchParams.get('state')).toBe('st-1')

    for (const [challenge, method] of [
      ['', 'S256'],
      ['too-short', 'S256'],
      ['A'.repeat(43), 'plain'],
      ['A'.repeat(129), 'S256'],
      ['A'.repeat(43) + '!', 'S256'],
    ]) {
      const response = await handleOAuthAuthorize(
        new Request(
          authorizeUrl({
            response_type: 'code',
            client_id: 'mcp_client_test',
            redirect_uri: 'https://client.example/cb',
            code_challenge: challenge,
            code_challenge_method: method,
            state: 'st-2',
          }),
        ),
      )
      expect(response.status).toBe(302)
      const errorLocation = new URL(String(response.headers.get('location')))
      expect(errorLocation.searchParams.get('error')).toBe('invalid_request')
      expect(errorLocation.searchParams.get('state')).toBe('st-2')
    }
  })

  it('rejects requests whose scope contains no supported values', async () => {
    setupAuthorize()
    const response = await handleOAuthAuthorize(
      new Request(
        authorizeUrl({
          response_type: 'code',
          client_id: 'mcp_client_test',
          redirect_uri: 'https://client.example/cb',
          code_challenge: validChallenge,
          code_challenge_method: 'S256',
          scope: 'offline_access unknown',
          state: 'st-scope',
        }),
      ),
    )
    expect(response.status).toBe(302)
    const location = new URL(String(response.headers.get('location')))
    expect(location.searchParams.get('error')).toBe('invalid_scope')
    expect(location.searchParams.get('state')).toBe('st-scope')
  })

  it('redirects unauthenticated GET requests to login with an encoded next path', async () => {
    setupAuthorize()
    const path = authorizeUrl({
      response_type: 'code',
      client_id: 'mcp_client_test',
      redirect_uri: 'https://client.example/cb',
      code_challenge: validChallenge,
      code_challenge_method: 'S256',
      state: 'st-login',
    })
    const response = await handleOAuthAuthorize(new Request(path))
    expect(response.status).toBe(302)
    const location = String(response.headers.get('location'))
    expect(location.startsWith('/login?next=')).toBe(true)
    expect(decodeURIComponent(location.slice('/login?next='.length))).toBe(`/api/oauth/authorize${new URL(path).search}`)
  })

  it('renders a consent page with escaped client/workspace/redirect values and only requested scopes', async () => {
    const evilClientName = '<img src=x onerror=alert(1)>'
    const evilRedirect = 'https://client.example/cb?q=<script>alert(1)</script>'
    setupAuthorize({
      client: { ...clientRow, client_name: evilClientName, redirect_uris_json: JSON.stringify([evilRedirect]) },
    })
    const response = await handleOAuthAuthorize(
      new Request(
        authorizeUrl({
          response_type: 'code',
          client_id: 'mcp_client_test',
          redirect_uri: evilRedirect,
          code_challenge: validChallenge,
          code_challenge_method: 'S256',
          state: 'st-consent',
          scope: 'read',
        }),
        { headers: { cookie: `pinloom_session=${'s'.repeat(32)}` } },
      ),
    )
    expect(response.status).toBe(200)
    expect(response.headers.get('content-type')).toContain('text/html')
    expect(response.headers.get('cache-control')).toBe('no-store')
    const html = await response.text()
    expect(html).not.toContain('<img src=x')
    expect(html).not.toContain('<script>alert(1)</script>')
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;')
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;')
    expect(html).toContain('&lt;Admin&gt;')
    expect(html).toContain('Studio &lt;One&gt;')
    expect(html).toContain('value="read"')
    expect(html).not.toContain('value="admin"')
    expect(html).not.toContain('value="destructive"')
  })

  it('rejects cross-origin consent POSTs and produces no authorization code', async () => {
    const { writes } = setupAuthorize()
    const response = await handleOAuthAuthorize(
      formPost(
        `${ORIGIN}/api/oauth/authorize`,
        {
          action: 'approve',
          response_type: 'code',
          client_id: 'mcp_client_test',
          redirect_uri: 'https://client.example/cb',
          code_challenge: validChallenge,
          code_challenge_method: 'S256',
          state: 'st-csrf',
          scope: 'read',
          granted_scope: 'read',
        },
        { origin: 'https://evil.example', cookie: `pinloom_session=${'s'.repeat(32)}`, 'sec-fetch-site': 'cross-site' },
      ),
    )
    expect(response.status).toBe(403)
    expect(await response.text()).toContain('Invalid request origin')
    expect(writes).toHaveLength(0)
  })

  it('creates a single-use authorization code bound to the client, redirect URI, PKCE challenge, and selected scopes', async () => {
    const { writes } = setupAuthorize({
      // sessionRow is stored in the DB; the request cookie just needs a plausible token.
    })
    const response = await handleOAuthAuthorize(
      formPost(
        `${ORIGIN}/api/oauth/authorize`,
        {
          action: 'approve',
          response_type: 'code',
          client_id: 'mcp_client_test',
          redirect_uri: 'https://client.example/cb',
          code_challenge: validChallenge,
          code_challenge_method: 'S256',
          state: 'st-ok',
          scope: 'read notes:write',
          granted_scope: ['read', 'notes:write', 'admin'],
          resource: 'https://pinloom.morrowoodstudio.dev/api/mcp',
        },
        { origin: ORIGIN, cookie: `pinloom_session=${'s'.repeat(32)}`, 'sec-fetch-site': 'same-origin' },
      ),
    )
    expect(response.status).toBe(302)
    const location = new URL(String(response.headers.get('location')))
    expect(location.origin + location.pathname).toBe('https://client.example/cb')
    const code = location.searchParams.get('code')
    expect(code).toBeTruthy()
    expect(location.searchParams.get('state')).toBe('st-ok')

    const codeInsert = writes.find((write) => write.sql.includes('INSERT INTO oauth_codes'))
    expect(codeInsert).toBeTruthy()
    const params = codeInsert!.params
    expect(params[0]).toBe(await sha256Hex(String(code)))
    expect(params[0]).not.toBe(code)
    expect(params[1]).toBe('mcp_client_test')
    expect(params[2]).toBe('usr_1')
    expect(params[3]).toBe('ws_1')
    expect(params[4]).toBe('https://client.example/cb')
    expect(params[5]).toBe(validChallenge)
    // Only scopes offered on the consent page (bottom scope hidden field) can be granted.
    expect(params[6]).toBe('read notes:write')
    expect(params[7]).toBe('https://pinloom.morrowoodstudio.dev/api/mcp')
    expect(writes.some((write) => write.sql.includes('INSERT INTO audit_events'))).toBe(true)
  })

  it('rejects consent approval when no scope was selected', async () => {
    const { writes } = setupAuthorize()
    const response = await handleOAuthAuthorize(
      formPost(
        `${ORIGIN}/api/oauth/authorize`,
        {
          action: 'approve',
          response_type: 'code',
          client_id: 'mcp_client_test',
          redirect_uri: 'https://client.example/cb',
          code_challenge: validChallenge,
          code_challenge_method: 'S256',
          state: 'st-noscope',
          scope: 'read',
        },
        { origin: ORIGIN, cookie: `pinloom_session=${'s'.repeat(32)}`, 'sec-fetch-site': 'same-origin' },
      ),
    )
    expect(response.status).toBe(400)
    expect(await response.text()).toContain('Select at least one permission')
    expect(writes).toHaveLength(0)
  })
})

// ---------------------------------------------------------------------------
// OAuth token exchange
// ---------------------------------------------------------------------------

describe('handleOAuthToken', () => {
  const verifier = 'v'.repeat(43)
  const redirectUri = 'https://client.example/cb'

  function setupTokenFlow(options: {
    client?: Record<string, unknown> | null
    code?: Partial<Record<string, unknown>> | null
  } = {}) {
    const now = Date.now()
    const client =
      options.client === undefined
        ? {
            client_id: 'mcp_client_test',
            client_name: 'Test Client',
            redirect_uris_json: JSON.stringify([redirectUri]),
            created_at: 1,
            updated_at: 1,
          }
        : options.client
    let codeRow: Record<string, unknown> | null =
      options.code === null
        ? null
        : {
            code_hash: '',
            client_id: 'mcp_client_test',
            user_id: 'usr_1',
            workspace_id: 'ws_1',
            redirect_uri: redirectUri,
            code_challenge: '',
            code_challenge_method: 'S256',
            scope: 'read notes:write',
            resource: null,
            expires_at: now + 60_000,
            used_at: null,
            created_at: now,
            ...options.code,
          }
    const writes: Array<{ sql: string; params: unknown[] }> = []

    env.DB = makeDb((sql, params) => {
      if (sql.includes('FROM oauth_clients')) {
        return { first: () => (client ? { ...client } : null) }
      }
      if (sql.includes('UPDATE oauth_codes')) {
        return {
          run: () => {
            if (!codeRow || codeRow.used_at !== null || codeRow.code_hash !== params[1]) {
              return { meta: { changes: 0 } }
            }
            codeRow = { ...codeRow, used_at: params[0] }
            return { meta: { changes: 1 } }
          },
        }
      }
      if (sql.includes('FROM oauth_codes')) {
        return { first: () => (codeRow ? { ...codeRow } : null) }
      }
      if (sql.includes('SELECT id FROM api_tokens')) return { first: () => null }
      if (sql.includes('COUNT(*) AS count FROM api_tokens')) return { first: () => ({ count: 0 }) }
      if (sql.includes('INSERT INTO api_tokens') || sql.includes('INSERT INTO audit_events')) {
        return {
          run: () => {
            writes.push({ sql, params })
            return { meta: { changes: 1 } }
          },
        }
      }
      return {}
    })
    return { writes, getCode: () => codeRow, now }
  }

  function tokenRequest(fields: Record<string, string>): Request {
    return formPost(`${ORIGIN}/api/oauth/token`, fields)
  }

  async function retrieveChallenge() {
    return sha256Base64Url(verifier)
  }

  it('validates method, grant type, required fields, and verifier format before touching codes', async () => {
    setupTokenFlow()
    const getRes = await handleOAuthToken(new Request(`${ORIGIN}/api/oauth/token`))
    expect(getRes.status).toBe(405)
    expect(await getRes.json()).toMatchObject({ error: 'invalid_request' })

    const grantRes = await handleOAuthToken(
      tokenRequest({ grant_type: 'refresh_token', code: 'x', redirect_uri: redirectUri, client_id: 'mcp_client_test', code_verifier: verifier }),
    )
    expect(grantRes.status).toBe(400)
    expect(await grantRes.json()).toMatchObject({ error: 'unsupported_grant_type' })

    const missing = await handleOAuthToken(jsonPost(`${ORIGIN}/api/oauth/token`, { grant_type: 'authorization_code' }))
    expect(missing.status).toBe(400)
    expect(await missing.json()).toMatchObject({ error: 'invalid_request' })

    for (const badVerifier of ['short', 'v'.repeat(42), 'v'.repeat(129), `${'v'.repeat(42)}!`]) {
      const res = await handleOAuthToken(
        tokenRequest({
          grant_type: 'authorization_code',
          code: 'some-code',
          redirect_uri: redirectUri,
          client_id: 'mcp_client_test',
          code_verifier: badVerifier,
        }),
      )
      expect(res.status).toBe(400)
      expect(await res.json()).toMatchObject({ error: 'invalid_grant' })
    }
  })

  it('rejects unknown clients and expired/used codes', async () => {
    setupTokenFlow({ client: null })
    const unknown = await handleOAuthToken(
      tokenRequest({
        grant_type: 'authorization_code',
        code: 'some-code',
        redirect_uri: redirectUri,
        client_id: 'missing',
        code_verifier: verifier,
      }),
    )
    expect(unknown.status).toBe(400)
    expect(await unknown.json()).toMatchObject({ error: 'invalid_client' })

    const challenge = await retrieveChallenge()
    const codeHash = await sha256Hex('expired-code')
    setupTokenFlow({
      code: { code_hash: codeHash, code_challenge: challenge, expires_at: Date.now() - 1 },
    })
    const expired = await handleOAuthToken(
      tokenRequest({
        grant_type: 'authorization_code',
        code: 'expired-code',
        redirect_uri: redirectUri,
        client_id: 'mcp_client_test',
        code_verifier: verifier,
      }),
    )
    expect(expired.status).toBe(400)
    expect(await expired.json()).toMatchObject({ error: 'invalid_grant' })

    setupTokenFlow({
      code: { code_hash: codeHash, code_challenge: challenge, used_at: Date.now() - 10 },
    })
    const used = await handleOAuthToken(
      tokenRequest({
        grant_type: 'authorization_code',
        code: 'expired-code',
        redirect_uri: redirectUri,
        client_id: 'mcp_client_test',
        code_verifier: verifier,
      }),
    )
    expect(used.status).toBe(400)
    expect(await used.json()).toMatchObject({ error: 'invalid_grant' })
  })

  it('rejects PKCE mismatches without consuming the authorization code', async () => {
    const challenge = await retrieveChallenge()
    const code = 'pkce-mismatch-code'
    const { writes, getCode } = setupTokenFlow({
      code: { code_hash: await sha256Hex(code), code_challenge: challenge },
    })
    const response = await handleOAuthToken(
      tokenRequest({
        grant_type: 'authorization_code',
        code,
        redirect_uri: redirectUri,
        client_id: 'mcp_client_test',
        code_verifier: 'w'.repeat(43),
      }),
    )
    expect(response.status).toBe(400)
    expect(await response.json()).toMatchObject({ error: 'invalid_grant' })
    expect(getCode()?.used_at).toBeNull()
    expect(writes).toHaveLength(0)
  })

  it('exchanges a valid PKCE code once, returns a scoped bearer token, and rejects reuse', async () => {
    const challenge = await retrieveChallenge()
    const code = 'valid-authorization-code'
    const codeHash = await sha256Hex(code)
    const { writes, getCode } = setupTokenFlow({
      code: { code_hash: codeHash, code_challenge: challenge, scope: 'read notes:write' },
    })

    const response = await handleOAuthToken(
      tokenRequest({
        grant_type: 'authorization_code',
        code,
        redirect_uri: redirectUri,
        client_id: 'mcp_client_test',
        code_verifier: verifier,
      }),
    )
    expect(response.status).toBe(200)
    const body = (await response.json()) as {
      access_token: string
      token_type: string
      scope: string
      client_id: string
    }
    expect(body.access_token).toMatch(/^plm_[A-Za-z0-9_-]{43}$/)
    expect(body.token_type).toBe('Bearer')
    expect(body.scope).toBe('read notes:write')
    expect(body.client_id).toBe('mcp_client_test')
    expect(body).not.toHaveProperty('refresh_token')
    expect(getCode()?.used_at).not.toBeNull()

    const tokenInsert = writes.find((write) => write.sql.includes('INSERT INTO api_tokens'))
    expect(tokenInsert).toBeTruthy()
    expect(tokenInsert!.params[3]).toBe(await sha256Hex(String(body.access_token)))
    expect(tokenInsert!.params[6]).toBe('mcp_client_test')
    expect(tokenInsert!.params[7]).toBe('read,notes:write')
    expect(writes.some((write) => write.sql.includes('INSERT INTO audit_events'))).toBe(true)

    const replay = await handleOAuthToken(
      tokenRequest({
        grant_type: 'authorization_code',
        code,
        redirect_uri: redirectUri,
        client_id: 'mcp_client_test',
        code_verifier: verifier,
      }),
    )
    expect(replay.status).toBe(400)
    expect(await replay.json()).toMatchObject({ error: 'invalid_grant' })
    expect(writes.filter((write) => write.sql.includes('INSERT INTO api_tokens'))).toHaveLength(1)
  })

  it('allows only one winner when two token requests race for the same code', async () => {
    const challenge = await retrieveChallenge()
    const code = 'racing-code'
    const { writes } = setupTokenFlow({
      code: { code_hash: await sha256Hex(code), code_challenge: challenge },
    })
    const request = () =>
      tokenRequest({
        grant_type: 'authorization_code',
        code,
        redirect_uri: redirectUri,
        client_id: 'mcp_client_test',
        code_verifier: verifier,
      })
    const [first, second] = await Promise.all([handleOAuthToken(request()), handleOAuthToken(request())])
    const statuses = [first.status, second.status].sort((a, b) => a - b)
    expect(statuses).toEqual([200, 400])
    expect(writes.filter((write) => write.sql.includes('INSERT INTO api_tokens'))).toHaveLength(1)
  })

  it('rejects codes bound to a different client or redirect URI', async () => {
    const challenge = await retrieveChallenge()
    const code = 'mismatch-code'
    const hash = await sha256Hex(code)
    setupTokenFlow({ code: { code_hash: hash, code_challenge: challenge, client_id: 'other_client' } })
    const wrongClient = await handleOAuthToken(
      tokenRequest({
        grant_type: 'authorization_code',
        code,
        redirect_uri: redirectUri,
        client_id: 'mcp_client_test',
        code_verifier: verifier,
      }),
    )
    expect(wrongClient.status).toBe(400)
    expect(await wrongClient.json()).toMatchObject({ error: 'invalid_grant' })

    setupTokenFlow({ code: { code_hash: hash, code_challenge: challenge, redirect_uri: 'https://client.example/other' } })
    const wrongRedirect = await handleOAuthToken(
      tokenRequest({
        grant_type: 'authorization_code',
        code,
        redirect_uri: redirectUri,
        client_id: 'mcp_client_test',
        code_verifier: verifier,
      }),
    )
    expect(wrongRedirect.status).toBe(400)
    expect(await wrongRedirect.json()).toMatchObject({ error: 'invalid_grant' })
  })
})

// ---------------------------------------------------------------------------
// Migration parser edge cases
// ---------------------------------------------------------------------------

describe('CSV/import parser edge cases', () => {
  it('handles BOM, CRLF, blank lines, quoted newlines, and escaped quotes', () => {
    expect(parseCsvRows('')).toEqual([])
    expect(parseCsvRows('\uFEFFtext,type\r\n"Hello, world","bug"\r\n\r\n"Line one\nLine two","change"\r\n')).toEqual([
      ['text', 'type'],
      ['Hello, world', 'bug'],
      ['Line one\nLine two', 'change'],
    ])
    expect(parseCsvRows('text\n"Say ""hello"" now"')).toEqual([['text'], ['Say "hello" now']])
    // Unterminated quote is parsed deterministically without crashing.
    expect(parseCsvRows('text\n"open')).toEqual([['text'], ['open']])
  })

  it('keeps quoted newlines and escaped quotes in imported note text', () => {
    const csv = `note,kind,css,page_url,client,date
"Fix the ""hero""
heading",issue,h1.hero,https://example.com/pricing, Maya ,1700000000`
    expect(parseImportNotes('csv', csv)).toEqual([
      {
        text: 'Fix the "hero"\nheading',
        type: 'bug',
        selector: 'h1.hero',
        url: 'https://example.com/pricing',
        author: 'Maya',
        createdAt: 1_700_000_000_000,
      },
    ])
  })

  it('tolerates rows with missing columns and unknown headers', () => {
    const csv = 'text,type,selector,url,author,created_at\nOnly the text\n\nAlso only text,question'
    expect(parseImportNotes('csv', csv)).toEqual([
      {
        text: 'Only the text',
        type: 'change',
        selector: null,
        url: null,
        author: null,
        createdAt: null,
      },
      {
        text: 'Also only text',
        type: 'question',
        selector: null,
        url: null,
        author: null,
        createdAt: null,
      },
    ])
  })

  it('normalizes type aliases, truncates oversized cells, and ignores empty note rows', () => {
    const longText = 't'.repeat(2500)
    const longUrl = `https://example.com/${'u'.repeat(2200)}`
    const csv = [
      'text,type,selector,url,author,created_at',
      `"${longText}",ISSUE,${'s'.repeat(300)},${longUrl},${'a'.repeat(100)},not-a-date`,
      ',bug,x,y,z,2026-12-01',
      'Wording tweak,text,,,,' + '2026-12-01T10:00:00Z',
    ].join('\n')
    const notes = parseImportNotes('csv', csv)
    expect(notes).toHaveLength(2)
    expect(notes[0]).toMatchObject({ type: 'bug', createdAt: null })
    expect(notes[0].text).toHaveLength(2000)
    expect(notes[0].selector).toHaveLength(240)
    expect(notes[0].url).toHaveLength(2000)
    expect(notes[0].author).toHaveLength(80)
    expect(notes[1]).toMatchObject({
      text: 'Wording tweak',
      type: 'copy',
      createdAt: Date.parse('2026-12-01T10:00:00Z'),
    })
  })

  it('parses 10-digit second and 13-digit millisecond timestamps', () => {
    const csv = `text,created_at
First,1700000000
Second,1700000000123
Third,2026-12-01`
    const notes = parseImportNotes('csv', csv)
    expect(notes.map((note) => note.createdAt)).toEqual([
      1_700_000_000_000,
      1_700_000_000_123,
      Date.parse('2026-12-01'),
    ])
  })

  it('caps CSV and Markdown imports at 500 notes', () => {
    const csvRows = ['text,type']
    for (let i = 0; i < 520; i += 1) csvRows.push(`Note ${i},bug`)
    expect(parseImportNotes('csv', csvRows.join('\n'))).toHaveLength(500)

    const mdLines = Array.from({ length: 520 }, (_, i) => `- Note ${i}`)
    expect(parseImportNotes('markdown', mdLines.join('\n'))).toHaveLength(500)
  })

  it('parses Markdown bullets and numbered lists with case-insensitive type tags', () => {
    const md = [
      '# Imported notes',
      'Some paragraph text',
      '- [bug] Fix the hero overlap',
      '* [ISSUE] Button is misaligned',
      '+ [text] Tighten the headline copy',
      '1. [question] Why is this section hidden?',
      '2) [wording] Rename CTA',
      '  - [error] Console error on submit',
      '- [query] Should this be sticky?',
      '- [change] Adjust spacing',
      '- [fix] Not a built-in tag, keep literal',
      '- [bug]',
      '',
    ].join('\n')
    expect(parseImportNotes('markdown', md).map((note) => ({ text: note.text, type: note.type }))).toEqual([
      { text: 'Fix the hero overlap', type: 'bug' },
      { text: 'Button is misaligned', type: 'bug' },
      { text: 'Tighten the headline copy', type: 'copy' },
      { text: 'Why is this section hidden?', type: 'question' },
      { text: 'Rename CTA', type: 'copy' },
      { text: 'Console error on submit', type: 'bug' },
      { text: 'Should this be sticky?', type: 'question' },
      { text: 'Adjust spacing', type: 'change' },
      { text: '[fix] Not a built-in tag, keep literal', type: 'change' },
    ])
  })

  it('truncates long Markdown notes and accepts type tags without space before body', () => {
    const notes = parseImportNotes('markdown', `- [bug]${'x'.repeat(2100)}\n- [copy]  Two spaces`)
    expect(notes).toHaveLength(2)
    expect(notes[0].text).toHaveLength(2000)
    expect(notes[0].type).toBe('bug')
    expect(notes[1]).toEqual({
      text: 'Two spaces',
      type: 'copy',
      selector: null,
      url: null,
      author: null,
      createdAt: null,
    })
  })
})

describe('workspace export scope and secret redaction', () => {
  it('queries only the requested workspace/project ids and never selects integration secrets or tokens', async () => {
    const queries: Array<{ sql: string; params: unknown[] }> = []
    const workspaceRow = {
      id: 'ws_1',
      name: 'Studio',
      slug: 'studio',
      brand_color: null,
      logo_url: null,
      created_at: 1,
    }
    env.DB = makeDb((sql, params) => {
      if (sql.includes('FROM workspaces WHERE id = ?')) return { first: () => workspaceRow }
      if (sql.includes('FROM projects p')) {
        queries.push({ sql, params })
        return { all: () => ({ results: [{ id: 'prj_1', name: 'Project' }] }) }
      }
      if (sql.includes('FROM integrations')) {
        queries.push({ sql, params })
        return { all: () => ({ results: [] }) }
      }
      queries.push({ sql, params })
      return { all: () => ({ results: [] }) }
    })

    const data = await exportWorkspaceData('ws_1', 'prj_1')
    expect(data.exportedAt).toBeTypeOf('number')
    expect(data.format).toBe('pinloom-workspace-export-v1')
    expect(data).toHaveProperty('reviewLinks')
    expect(data).toHaveProperty('roundReceipts')
    expect(data).toHaveProperty('noteMessages')

    expect(queries.length).toBeGreaterThan(5)
    for (const query of queries) {
      expect(query.sql).not.toMatch(/\bsecret\b/i)
      expect(query.sql).not.toContain('api_tokens')
      expect(query.sql).not.toContain('password_hash')
      expect(query.sql).not.toContain('oauth_')
    }
    const projectsQuery = queries.find((query) => query.sql.includes('FROM projects p'))
    expect(projectsQuery?.params).toEqual(['ws_1', 'prj_1'])
    const childQueries = queries.filter((query) => query.sql.includes('WHERE project_id IN'))
    expect(childQueries.length).toBeGreaterThan(0)
    for (const query of childQueries) {
      expect(query.params).toEqual(['prj_1'])
    }
    const integrationsQuery = queries.find((query) => query.sql.includes('FROM integrations'))
    expect(integrationsQuery?.sql).toContain('WHERE workspace_id = ?')
    expect(integrationsQuery?.params).toEqual(['ws_1'])
  })
})

// ---------------------------------------------------------------------------
// Client-loop helper behavior
// ---------------------------------------------------------------------------

describe('serializeSignoff edge cases', () => {
  it('falls back to approved for unknown decisions, coerces counts, and defaults missing fields to null/zero', () => {
    const row = {
      id: 'rcpt_2',
      workspace_id: 'ws_1',
      project_id: 'prj_1',
      review_link_id: null,
      round_id: null,
      decision: 'something_else',
      reviewer_name: null,
      reviewer_email: null,
      comment: undefined,
      target_url: undefined,
      open_note_count: undefined,
      total_note_count: '3',
      resolved_note_count: null,
      verified_fixed_count: undefined,
      device: undefined,
      user_agent: null,
      created_at: 0,
    } as unknown as RoundReceiptRow
    expect(serializeSignoff(row)).toEqual({
      id: 'rcpt_2',
      decision: 'approved',
      reviewerName: null,
      comment: null,
      targetUrl: null,
      openNoteCount: 0,
      totalNoteCount: 3,
      resolvedNoteCount: 0,
      verifiedFixedCount: 0,
      device: null,
      createdAt: 0,
    })
  })
})

// ---------------------------------------------------------------------------
// Public review decision / verification endpoint hardening
// ---------------------------------------------------------------------------

describe('public review decision and verification endpoints', () => {
  function reviewRow(overrides: Record<string, unknown> = {}) {
    return {
      link_id: 'rl_1',
      link_client_name: 'Client',
      link_target_url: null,
      link_expires_at: null,
      link_revoked_at: null,
      project_id: 'prj_1',
      project_name: 'Project',
      project_site_url: 'https://studio.example.com',
      project_brand_color: null,
      project_badge_visible: 1,
      project_archived_at: null,
      project_is_sample: 0,
      w_id: 'ws_1',
      w_name: 'Studio',
      w_slug: 'studio',
      w_plan: 'PRO',
      w_brand_color: null,
      w_logo_url: null,
      w_dodo_customer_id: null,
      w_dodo_subscription_id: null,
      w_dodo_product_id: null,
      w_subscription_status: 'LIFETIME',
      w_current_period_end: null,
      w_cancel_at_period_end: 0,
      w_past_due_ends_at: null,
      w_last_event_at: null,
      w_created_at: 1,
      ...overrides,
    }
  }

  it('rejects short or empty review tokens without calling the database', async () => {
    let dbCalls = 0
    env.DB = makeDb(() => {
      dbCalls += 1
      return {}
    })
    const decision = await handleReviewDecision(
      jsonPost(`${ORIGIN}/api/v1/review/decision`, { token: 'short', decision: 'approved' }, { 'cf-connecting-ip': 'v2-short-1' }),
    )
    expect(decision.status).toBe(404)
    expect(await decision.json()).toMatchObject({ error: 'invalid_review' })

    const verification = await handleReviewVerification(
      jsonPost(`${ORIGIN}/api/v1/review/verify`, { token: '', noteId: 'note_1', state: 'fixed' }, { 'cf-connecting-ip': 'v2-short-2' }),
    )
    expect(verification.status).toBe(404)
    expect(await verification.json()).toMatchObject({ error: 'invalid_review' })
    expect(dbCalls).toBe(0)
  })

  it('rejects invalid JSON and unknown tokens without writing rows', async () => {
    let writes = 0
    env.DB = makeDb((sql) => {
      if (sql.includes('FROM review_links')) return { first: () => null }
      return {
        run: () => {
          writes += 1
          return { meta: { changes: 1 } }
        },
      }
    })
    const badJson = await handleReviewDecision(
      new Request(`${ORIGIN}/api/v1/review/decision`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'cf-connecting-ip': 'v2-json-1' },
        body: '{invalid',
      }),
    )
    expect(badJson.status).toBe(400)
    expect(await badJson.json()).toMatchObject({ error: 'invalid_json' })

    const unknown = await handleReviewDecision(
      jsonPost(
        `${ORIGIN}/api/v1/review/decision`,
        { token: 'a'.repeat(24), decision: 'approved' },
        { 'cf-connecting-ip': 'v2-unknown-1' },
      ),
    )
    expect(unknown.status).toBe(404)
    expect(await unknown.json()).toMatchObject({ error: 'invalid_review' })

    const unknownVerify = await handleReviewVerification(
      jsonPost(
        `${ORIGIN}/api/v1/review/verify`,
        { token: 'b'.repeat(24), noteId: 'note_1', state: 'fixed' },
        { 'cf-connecting-ip': 'v2-unknown-2' },
      ),
    )
    expect(unknownVerify.status).toBe(404)
    expect(await unknownVerify.json()).toMatchObject({ error: 'invalid_review' })
    expect(writes).toBe(0)
  })

  it('validates input payloads after token lookup without mutating state', async () => {
    let writes = 0
    env.DB = makeDb((sql) => {
      if (sql.includes('FROM review_links')) return { first: () => reviewRow() }
      return {
        run: () => {
          writes += 1
          return { meta: { changes: 1 } }
        },
      }
    })
    const token = 'reviewtoken1234567890'
    const badDecision = await handleReviewDecision(
      jsonPost(
        `${ORIGIN}/api/v1/review/decision`,
        { token, decision: 'ship_it', reviewerEmail: 'not-an-email' },
        { 'cf-connecting-ip': 'v2-invalid-1' },
      ),
    )
    expect(badDecision.status).toBe(400)
    expect(await badDecision.json()).toMatchObject({ error: 'invalid_request' })

    const badVerification = await handleReviewVerification(
      jsonPost(
        `${ORIGIN}/api/v1/review/verify`,
        { token, noteId: 'note_1', state: 'maybe' },
        { 'cf-connecting-ip': 'v2-invalid-2' },
      ),
    )
    expect(badVerification.status).toBe(400)
    expect(await badVerification.json()).toMatchObject({ error: 'invalid_request' })
    expect(writes).toBe(0)
  })
})

// ---------------------------------------------------------------------------
// REST auth scope enforcement
// ---------------------------------------------------------------------------

describe('requireSession scope enforcement for OAuth bearer tokens', () => {
  const token = `plm_${'c'.repeat(43)}`

  function setupAgentToken(scopes: string | null) {
    const row = {
      t_id: 'tok_1',
      t_name: 'Scoped agent',
      t_scopes: scopes,
      t_last_used_at: Date.now(),
      id: 'ws_1',
      name: 'Agent Studio',
      slug: 'agent-studio',
      plan: 'PRO',
      brand_color: null,
      logo_url: null,
      dodo_customer_id: null,
      dodo_subscription_id: null,
      dodo_product_id: null,
      subscription_status: 'LIFETIME',
      current_period_end: null,
      cancel_at_period_end: 0,
      past_due_ends_at: null,
      last_event_at: null,
      first_paid_at: Date.now() - 1000,
      last_payment_at: Date.now() - 1000,
      created_at: Date.now(),
      u_id: 'usr_owner',
      u_name: 'Owner',
      u_email: 'owner@example.com',
      m_role: 'OWNER',
    }
    env.DB = makeDb((sql) => {
      if (sql.includes('FROM api_tokens t')) return { first: () => ({ ...row }) }
      return {}
    })
  }

  function scopedRequest(method: string, path: string): Request {
    return new Request(`${ORIGIN}${path}`, {
      method,
      headers: { authorization: `Bearer ${token}` },
    })
  }

  it('maps REST method/path to the expected scope and admin implication', async () => {
    const cases: Array<{
      scopes: string | null
      method: string
      path: string
      ok: boolean
      required?: string
    }> = [
      { scopes: 'read', method: 'GET', path: '/api/app/projects', ok: true },
      { scopes: 'read', method: 'POST', path: '/api/app/projects', ok: false, required: 'admin' },
      { scopes: 'read', method: 'PATCH', path: '/api/app/notes/note_1', ok: false, required: 'notes:write' },

      { scopes: 'notes:write', method: 'PATCH', path: '/api/app/notes/note_1', ok: true },
      { scopes: 'notes:write', method: 'POST', path: '/api/app/notes/note_1/messages', ok: false, required: 'client:reply' },
      { scopes: 'notes:write', method: 'GET', path: '/api/app/projects', ok: false, required: 'read' },

      { scopes: 'client:reply', method: 'POST', path: '/api/app/notes/note_1/messages', ok: true },
      { scopes: 'client:reply', method: 'PATCH', path: '/api/app/notes/note_1', ok: false, required: 'notes:write' },

      { scopes: 'admin', method: 'POST', path: '/api/app/projects', ok: true },
      { scopes: 'admin', method: 'PATCH', path: '/api/app/notes/note_1', ok: true },
      { scopes: 'admin', method: 'POST', path: '/api/app/notes/note_1/messages', ok: true },
      { scopes: 'admin', method: 'DELETE', path: '/api/app/projects/prj_1', ok: false, required: 'destructive' },

      { scopes: 'destructive', method: 'DELETE', path: '/api/app/projects/prj_1', ok: true },
      { scopes: 'destructive', method: 'DELETE', path: '/api/app/integrations/int_1', ok: true },
      { scopes: 'destructive', method: 'POST', path: '/api/app/projects', ok: false, required: 'admin' },

      { scopes: null, method: 'DELETE', path: '/api/app/projects/prj_1', ok: true },
      { scopes: null, method: 'POST', path: '/api/app/projects', ok: true },
    ]

    for (const testCase of cases) {
      setupAgentToken(testCase.scopes)
      const request = scopedRequest(testCase.method, testCase.path)
      if (testCase.ok) {
        const session = await requireSession(request)
        expect(session.tokenHash.startsWith('agent-token:')).toBe(true)
        expect(session.scopes).toEqual(testCase.scopes === null ? null : testCase.scopes.split(','))
      } else {
        await expect(requireSession(request)).rejects.toMatchObject({
          status: 403,
          code: 'insufficient_scope',
        })
      }
    }
  })

  it('rejects bearer tokens on workspace inactive plans before scope checks', async () => {
    const row = {
      t_id: 'tok_2',
      t_name: 'Inactive',
      t_scopes: null,
      t_last_used_at: Date.now(),
      id: 'ws_2',
      name: 'Inactive Studio',
      slug: 'inactive',
      plan: 'NONE',
      brand_color: null,
      logo_url: null,
      dodo_customer_id: null,
      dodo_subscription_id: null,
      dodo_product_id: null,
      subscription_status: null,
      current_period_end: null,
      cancel_at_period_end: 0,
      past_due_ends_at: null,
      last_event_at: null,
      first_paid_at: null,
      last_payment_at: null,
      created_at: 1,
      u_id: 'usr_owner',
      u_name: 'Owner',
      u_email: 'owner@example.com',
      m_role: 'OWNER',
    }
    env.DB = makeDb((sql) => {
      if (sql.includes('FROM api_tokens t')) return { first: () => ({ ...row }) }
      return {}
    })
    await expect(requireSession(scopedRequest('GET', '/api/app/projects'))).rejects.toMatchObject({
      status: 403,
      code: 'plan_limit',
    })
  })
})
