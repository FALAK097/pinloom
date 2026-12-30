import { Link } from '@tanstack/react-router'
import { ArrowRight, KeyRound, Lock, Plus, ShieldCheck, Trash2, TriangleAlert } from 'lucide-react'
import { useCallback, useEffect, useId, useState, type FormEvent } from 'react'

import {
  createToken,
  deleteToken,
  errorMessage,
  listTokens,
  type ApiToken,
  type CreatedApiToken,
  type PlanId,
} from '../../lib/dashboard-client'
import { site } from '../../lib/site'
import { useDashboard } from './DashboardShell'
import { formatDate } from './format'
import { ActionButton, ConfirmDialog, CopyButton, InlineNotice, Spinner, StatusPill } from './ui'

const TOKEN_PLACEHOLDER = 'plm_your_token'

function claudeSnippet(token: string, mcpUrl: string): string {
  return `claude mcp add --transport http pinloom ${mcpUrl} --header "Authorization: Bearer ${token}"`
}

function codexSnippet(token: string, mcpUrl: string): string {
  return [
    '[mcp_servers.pinloom]',
    `url = "${mcpUrl}"`,
    `http_headers = { Authorization = "Bearer ${token}" }`,
  ].join('\n')
}

function jsonSnippet(token: string, mcpUrl: string): string {
  return [
    '{',
    '  "mcpServers": {',
    '    "pinloom": {',
    `      "url": "${mcpUrl}",`,
    `      "headers": { "Authorization": "Bearer ${token}" }`,
    '    }',
    '  }',
    '}',
  ].join('\n')
}

function SnippetCard({ label, hint, value }: { label: string; hint: string; value: string }) {
  return (
    <div className="d-agent-snippet-card">
      <div className="d-agent-snippet-head">
        <div>
          <strong>{label}</strong>
          <span>{hint}</span>
        </div>
        <CopyButton value={value} label="Copy" copiedLabel="Copied" variant="secondary" size="sm" />
      </div>
      <pre className="d-agent-snippet" tabIndex={0} aria-label={`${label} setup snippet`}>
        <code>{value}</code>
      </pre>
    </div>
  )
}

function TokenRow({ token, onRevoke }: { token: ApiToken; onRevoke: (token: ApiToken) => void }) {
  return (
    <li className="d-agent-token-row">
      <div className="d-agent-token-main">
        <div className="d-agent-token-title">
          <strong>{token.name}</strong>
          <code className="d-agent-prefix">{token.prefix}...</code>
        </div>
        <span className="d-agent-token-meta">
          Created {formatDate(token.createdAt, 'Unknown')}
          <span aria-hidden="true"> · </span>
          {token.lastUsedAt ? `Last used ${formatDate(token.lastUsedAt, 'Unknown')}` : 'Never used'}
        </span>
      </div>
      <button
        type="button"
        className="d-btn d-btn-ghost-danger d-btn-sm"
        onClick={() => onRevoke(token)}
        aria-label={`Revoke token ${token.name}`}
      >
        <Trash2 size={14} aria-hidden="true" />
        Revoke
      </button>
    </li>
  )
}

export function AgentAccess({ plan }: { plan: PlanId }) {
  const { notify } = useDashboard()
  const isPro = plan === 'pro' || plan === 'enterprise'
  const nameInputId = useId()
  const [origin, setOrigin] = useState<string>(site.url)
  const mcpUrl = `${origin}/api/mcp`
  const openapiUrl = `${origin}/openapi.json`
  const agentGuideUrl = `${origin}/agent-instructions.md`

  useEffect(() => {
    // Self-hosted instances serve from their own origin; show the right endpoint in snippets.
    setOrigin(window.location.origin)
  }, [])

  const [tokens, setTokens] = useState<ApiToken[]>([])
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [creating, setCreating] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [created, setCreated] = useState<CreatedApiToken | null>(null)
  const [revokeTarget, setRevokeTarget] = useState<ApiToken | null>(null)
  const [revoking, setRevoking] = useState(false)
  const [revokeError, setRevokeError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setLoadError(null)
    try {
      const list = await listTokens()
      setTokens(list)
    } catch (error) {
      setLoadError(errorMessage(error, 'We could not load your tokens. Try again.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!isPro) return
    let active = true
    setLoading(true)
    setLoadError(null)
    listTokens()
      .then((list) => {
        if (active) setTokens(list)
      })
      .catch((error) => {
        if (active) setLoadError(errorMessage(error, 'We could not load your tokens. Try again.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [isPro])

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (creating) return
    const trimmed = name.trim()
    if (!trimmed) {
      setFormError('Give this token a name first, like "Claude Code".')
      return
    }
    setCreating(true)
    setFormError(null)
    try {
      const token = await createToken(trimmed)
      setCreated(token)
      setTokens((previous) => [
        { id: token.id, name: token.name, prefix: token.prefix, lastUsedAt: null, createdAt: token.createdAt },
        ...previous,
      ])
      setName('')
      notify('API token created', 'success')
    } catch (error) {
      setFormError(errorMessage(error, 'We could not create the token. Try again.'))
    } finally {
      setCreating(false)
    }
  }

  async function handleRevoke() {
    if (!revokeTarget || revoking) return
    setRevoking(true)
    setRevokeError(null)
    try {
      const target = revokeTarget
      await deleteToken(target.id)
      setTokens((previous) => previous.filter((token) => token.id !== target.id))
      setCreated((previous) => (previous && previous.id === target.id ? null : previous))
      setRevokeTarget(null)
      notify('Token revoked', 'success')
    } catch (error) {
      setRevokeError(errorMessage(error, 'We could not revoke that token. Try again.'))
    } finally {
      setRevoking(false)
    }
  }

  const snippetToken = created?.rawToken ?? TOKEN_PLACEHOLDER

  return (
    <section className="d-panel d-settings-card d-agent-panel" aria-labelledby="settings-agent">
      <div className="d-agent-head">
        <div className="d-settings-card-head">
          <p className="d-eyebrow">Agent access</p>
          <h2 id="settings-agent">Connect your AI agent</h2>
          <p>
            Create a token, then connect Claude Code, Codex, Cursor, or any MCP client — or call the full REST
            API — to manage projects, review links, feedback, deliveries, and team.
          </p>
        </div>
        <StatusPill tone={isPro ? 'mint' : 'neutral'} dot>
          {isPro ? 'Included in Pro' : 'Pro only'}
        </StatusPill>
      </div>

      {!isPro ? (
        <div className="d-agent-locked">
          <span className="d-agent-lock-icon" aria-hidden="true">
            <Lock size={18} />
          </span>
          <div className="d-agent-locked-text">
            <strong>Agent access is part of Pro</strong>
            <p>
              Upgrade to Pro to create API tokens and connect your agent to Pinloom's remote MCP server and REST
              API. It can manage projects, review links, notes, fix packets, deliveries, and team in this workspace.
            </p>
          </div>
          <Link to="/app/billing" className="d-btn d-btn-primary d-btn-sm">
            Upgrade to Pro
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <>
          {created ? (
            <div className="d-agent-secret" role="status" aria-live="polite">
              <div className="d-agent-secret-head">
                <span className="d-agent-secret-icon" aria-hidden="true">
                  <KeyRound size={16} />
                </span>
                <div>
                  <strong>New token: {created.name}</strong>
                  <p>
                    Copy this token now. You will not see it again. The snippets below already include it.
                  </p>
                </div>
                <CopyButton value={created.rawToken} label="Copy token" copiedLabel="Token copied" variant="dark" size="sm" />
              </div>
              <code className="d-agent-secret-value">{created.rawToken}</code>
            </div>
          ) : null}

          <div className="d-agent-grid">
            <div className="d-agent-col">
              <div className="d-agent-block-head">
                <h3>Tokens</h3>
                <p>Tokens act as you for this workspace only. Revoke any token you no longer use.</p>
              </div>

              <form className="d-agent-form" onSubmit={(event) => void handleCreate(event)} noValidate>
                <div className="d-agent-form-field">
                  <label className="d-label" htmlFor={nameInputId}>
                    Token name
                  </label>
                  <input
                    id={nameInputId}
                    className="d-input"
                    type="text"
                    name="tokenName"
                    value={name}
                    onChange={(event) => {
                      setName(event.target.value)
                      if (formError) setFormError(null)
                    }}
                    placeholder="Claude Code"
                    maxLength={60}
                    autoComplete="off"
                    spellCheck={false}
                    disabled={creating}
                    aria-invalid={formError ? true : undefined}
                    aria-describedby={formError ? `${nameInputId}-error` : undefined}
                  />
                </div>
                <ActionButton type="submit" variant="primary" size="md" loading={creating} icon={Plus}>
                  {creating ? 'Creating...' : 'Create token'}
                </ActionButton>
              </form>
              {formError ? (
                <p id={`${nameInputId}-error`} className="d-field-error" role="alert">
                  {formError}
                </p>
              ) : (
                <p className="d-hint">You can keep up to 10 tokens. Give each one a name you will recognize.</p>
              )}

              {loadError ? (
                <InlineNotice
                  tone="error"
                  title="Tokens did not load"
                  action={
                    <button type="button" className="d-btn d-btn-secondary d-btn-sm" onClick={() => void load()}>
                      Try again
                    </button>
                  }
                >
                  {loadError}
                </InlineNotice>
              ) : loading ? (
                <div className="d-agent-loading" role="status">
                  <Spinner size={16} />
                  <span>Loading tokens...</span>
                </div>
              ) : tokens.length === 0 ? (
                <div className="d-agent-empty">
                  <ShieldCheck size={18} aria-hidden="true" />
                  <p>No tokens yet. Create one above to get started.</p>
                </div>
              ) : (
                <ul className="d-agent-token-list" aria-label="Active tokens">
                  <li className="d-agent-list-label" aria-hidden="true">
                    Active tokens ({tokens.length})
                  </li>
                  {tokens.map((token) => (
                    <TokenRow
                      key={token.id}
                      token={token}
                      onRevoke={(target) => {
                        setRevokeError(null)
                        setRevokeTarget(target)
                      }}
                    />
                  ))}
                </ul>
              )}
            </div>

            <div className="d-agent-col">
              <div className="d-agent-block-head">
                <h3>Connection setup</h3>
                <p>Use this endpoint and header with any MCP client that supports Streamable HTTP.</p>
              </div>

              <div className="d-agent-url-row">
                <div className="d-agent-url-text">
                  <span>MCP server URL</span>
                  <code>{mcpUrl}</code>
                </div>
                <CopyButton value={mcpUrl} label="Copy URL" copiedLabel="URL copied" variant="secondary" size="sm" />
              </div>
              <div className="d-agent-url-row">
                <div className="d-agent-url-text">
                  <span>REST API base URL</span>
                  <code>{origin}/api/app</code>
                </div>
                <CopyButton
                  value={`${origin}/api/app`}
                  label="Copy URL"
                  copiedLabel="URL copied"
                  variant="secondary"
                  size="sm"
                />
              </div>
              <div className="d-agent-url-row">
                <div className="d-agent-url-text">
                  <span>Authorization header</span>
                  <code>Authorization: Bearer {snippetToken}</code>
                </div>
                <CopyButton
                  value={`Authorization: Bearer ${snippetToken}`}
                  label="Copy header"
                  copiedLabel="Copied"
                  variant="secondary"
                  size="sm"
                />
              </div>

              {!created ? (
                <p className="d-agent-placeholder-note">
                  <TriangleAlert size={14} aria-hidden="true" />
                  The snippets use a placeholder token. Create a token to see it filled in here.
                </p>
              ) : null}

              <div className="d-agent-snippets">
                <SnippetCard
                  label="Claude Code"
                  hint="Run this in your terminal."
                  value={claudeSnippet(snippetToken, mcpUrl)}
                />
                <SnippetCard
                  label="Codex"
                  hint="Add this to ~/.codex/config.toml, then restart Codex."
                  value={codexSnippet(snippetToken, mcpUrl)}
                />
                <SnippetCard
                  label="Cursor and other MCP clients"
                  hint="Add this server to your MCP JSON config."
                  value={jsonSnippet(snippetToken, mcpUrl)}
                />
                <SnippetCard
                  label="REST API smoke test"
                  hint="The same token works on every /api/app route."
                  value={`curl -sS ${origin}/api/app/projects \\\n  -H "Authorization: Bearer ${snippetToken}"`}
                />
              </div>

              <div className="d-agent-tools">
                <h4>What your agent can do (23 MCP tools + REST API)</h4>
                <ul>
                  <li>
                    <code>get_workspace</code>, <code>list_projects</code>, <code>get_project</code>, and{' '}
                    <code>list_notes</code> to read workspace, sites, and feedback
                  </li>
                  <li>
                    <code>create_project</code>, <code>update_project</code>, and{' '}
                    <code>create_review_link</code> / <code>revoke_review_link</code> to set up reviews
                  </li>
                  <li>
                    <code>get_fix_packet</code>, <code>get_note</code>, <code>reply_to_note</code>,{' '}
                    <code>resolve_note</code>, and <code>reopen_note</code> to fix and resolve feedback
                  </li>
                  <li>
                    <code>list_integrations</code>, <code>create_integration</code>,{' '}
                    <code>test_integration</code>, and <code>delete_integration</code> for delivery
                  </li>
                  <li>
                    <code>list_team</code>, <code>invite_team_member</code>, and team management tools for access
                  </li>
                  <li>
                    Plus 3 MCP resources, 3 prompts, and every REST route under <code>/api/app/*</code>
                  </li>
                </ul>
                <p>
                  Discovery:{' '}
                  <a href={openapiUrl} target="_blank" rel="noopener">
                    OpenAPI spec
                  </a>{' '}
                  ·{' '}
                  <a href={agentGuideUrl} target="_blank" rel="noopener">
                    agent instructions
                  </a>
                  . Every token is limited to this workspace.
                </p>
              </div>
            </div>
          </div>
        </>
      )}

      <ConfirmDialog
        open={Boolean(revokeTarget)}
        title={revokeTarget ? `Revoke "${revokeTarget.name}"?` : 'Revoke token?'}
        description="Any agent using this token will stop working right away. This cannot be undone."
        confirmLabel={revoking ? 'Revoking...' : 'Revoke token'}
        cancelLabel="Keep token"
        tone="danger"
        loading={revoking}
        error={revokeError}
        onConfirm={() => void handleRevoke()}
        onClose={() => {
          if (!revoking) {
            setRevokeTarget(null)
            setRevokeError(null)
          }
        }}
      />
    </section>
  )
}
