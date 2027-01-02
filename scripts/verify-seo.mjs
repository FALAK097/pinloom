import { spawn } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const ROOT = resolve(import.meta.dirname, '..')
const ASSETS_DIR = resolve(ROOT, 'apps/web/.cloudflare/output/v1/workers/default/assets')
const PORT = Number(process.env.SEO_PORT || 4173)
const BASE = process.env.SEO_BASE_URL || `http://127.0.0.1:${PORT}`
const SHOULD_SPAWN = !process.env.SEO_BASE_URL

const CANONICAL_ORIGIN = 'https://pinloom.morrowoodstudio.dev'
const EXPECTED_MCP_TOOLS = [
  'list_projects',
  'list_notes',
  'get_fix_packet',
  'reply_to_note',
  'resolve_note',
]

const COMPARE_SLUGS = [
  'pastel',
  'marker-io',
  'bugherd',
  'markup-io',
  'ruttl',
  'agentation',
  'feedbucket',
  'userback',
  'usersnap',
  'loom-and-email',
  'atarim',
  'jam-dev',
  'clickup',
]

const USE_CASE_SLUGS = [
  'web-agencies',
  'freelancers',
  'webflow',
  'shopify',
  'wordpress',
  'nextjs',
]

const PUBLIC_ROUTES = [
  { path: '/', canonical: `${CANONICAL_ORIGIN}/`, requiredSchemas: ['Organization', 'WebSite', 'SoftwareApplication', 'HowTo', 'FAQPage'] },
  { path: '/agents', canonical: `${CANONICAL_ORIGIN}/agents`, requiredSchemas: ['TechArticle', 'HowTo', 'FAQPage', 'BreadcrumbList'] },
  { path: '/self-host', canonical: `${CANONICAL_ORIGIN}/self-host`, requiredSchemas: ['TechArticle', 'HowTo', 'FAQPage', 'BreadcrumbList'] },
  { path: '/compare', canonical: `${CANONICAL_ORIGIN}/compare`, requiredSchemas: ['CollectionPage', 'ItemList', 'FAQPage', 'BreadcrumbList'] },
  { path: '/use-cases', canonical: `${CANONICAL_ORIGIN}/use-cases`, requiredSchemas: ['CollectionPage', 'ItemList', 'BreadcrumbList'] },
  ...COMPARE_SLUGS.map((slug) => ({
    path: `/compare/${slug}`,
    canonical: `${CANONICAL_ORIGIN}/compare/${slug}`,
    requiredSchemas: ['WebPage', 'FAQPage', 'BreadcrumbList'],
  })),
  ...USE_CASE_SLUGS.map((slug) => ({
    path: `/use-cases/${slug}`,
    canonical: `${CANONICAL_ORIGIN}/use-cases/${slug}`,
    requiredSchemas: ['WebPage', 'HowTo', 'FAQPage', 'BreadcrumbList'],
  })),
  { path: '/refund-policy', canonical: `${CANONICAL_ORIGIN}/refund-policy`, requiredSchemas: ['WebPage', 'FAQPage', 'BreadcrumbList'] },
  { path: '/privacy', canonical: `${CANONICAL_ORIGIN}/privacy`, requiredSchemas: ['WebPage', 'BreadcrumbList'] },
  { path: '/terms', canonical: `${CANONICAL_ORIGIN}/terms`, requiredSchemas: ['WebPage', 'BreadcrumbList'] },
  { path: '/mcp', canonical: `${CANONICAL_ORIGIN}/mcp`, requiredSchemas: ['WebPage', 'BreadcrumbList'] },
  { path: '/migrate', canonical: `${CANONICAL_ORIGIN}/migrate`, requiredSchemas: ['WebPage', 'BreadcrumbList'] },
  { path: '/blog', canonical: `${CANONICAL_ORIGIN}/blog`, requiredSchemas: ['CollectionPage', 'ItemList', 'BreadcrumbList'] },
  { path: '/tools', canonical: `${CANONICAL_ORIGIN}/tools`, requiredSchemas: ['WebPage', 'BreadcrumbList'] },
  { path: '/guides', canonical: `${CANONICAL_ORIGIN}/guides`, requiredSchemas: ['WebPage', 'BreadcrumbList'] },
  { path: '/security', canonical: `${CANONICAL_ORIGIN}/security`, requiredSchemas: ['WebPage', 'BreadcrumbList'] },
  { path: '/fair-use', canonical: `${CANONICAL_ORIGIN}/fair-use`, requiredSchemas: ['WebPage', 'BreadcrumbList'] },
  { path: '/changelog', canonical: `${CANONICAL_ORIGIN}/changelog`, requiredSchemas: ['WebPage', 'BreadcrumbList'] },
  { path: '/support', canonical: `${CANONICAL_ORIGIN}/support`, requiredSchemas: ['WebPage', 'BreadcrumbList'] },
  { path: '/about', canonical: `${CANONICAL_ORIGIN}/about`, requiredSchemas: ['WebPage', 'BreadcrumbList'] },
]

const NOINDEX_ROUTES = [
  '/login',
  '/signup',
  '/forgot-password',
  '/app',
  '/review-unavailable',
  '/demo-site.html',
]

function decodeHtml(str) {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
}

function getHead(html) {
  const m = html.match(/<head[^>]*>([\s\S]*?)<\/head>/i)
  return m ? m[1] : ''
}

function getMetaValues(head, attrName, attrValue) {
  const re = /<meta\s+[^>]*>/gi
  const values = []
  for (const m of head.matchAll(re)) {
    const tag = m[0]
    const keyMatch = tag.match(new RegExp(`\\b${attrName}\\s*=\\s*["']([^"']*)["']`, 'i'))
    if (keyMatch && keyMatch[1].toLowerCase() === attrValue.toLowerCase()) {
      const contentMatch = tag.match(/\bcontent\s*=\s*["']([^"']*)["']/i)
      values.push(contentMatch ? decodeHtml(contentMatch[1]) : '')
    }
  }
  return values
}

function getCanonicals(head) {
  const re = /<link\s+[^>]*>/gi
  const out = []
  for (const m of head.matchAll(re)) {
    const tag = m[0]
    if (/\brel\s*=\s*["']canonical["']/i.test(tag)) {
      const href = tag.match(/\bhref\s*=\s*["']([^"']*)["']/i)
      if (href) out.push(decodeHtml(href[1]))
    }
  }
  return out
}

function getSchemaTypes(html) {
  const re = /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi
  const types = new Set()
  const errors = []
  let count = 0
  for (const m of html.matchAll(re)) {
    count++
    try {
      const data = JSON.parse(m[1])
      if (Array.isArray(data['@graph'])) {
        for (const node of data['@graph']) {
          if (node && node['@type']) types.add(String(node['@type']))
        }
      } else if (data['@type']) {
        types.add(String(data['@type']))
      }
    } catch (err) {
      errors.push(`Invalid JSON-LD: ${err.message}`)
    }
  }
  return { count, types: [...types], errors }
}

async function waitForServer(url, timeoutMs = 30000) {
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    const remaining = timeoutMs - (Date.now() - start)
    if (remaining <= 0) break
    try {
      const r = await fetch(`${url}/robots.txt`, { signal: AbortSignal.timeout(remaining) })
      if (r.ok && Date.now() - start <= timeoutMs) return
    } catch {
      // retry until startup deadline expires
    }
    const pause = Math.min(300, Math.max(0, timeoutMs - (Date.now() - start)))
    if (pause <= 0) break
    await new Promise((r) => setTimeout(r, pause))
  }
  throw new Error(`Timed out waiting for server at ${url}`)
}

async function runChecks() {
  const failures = []
  const titles = new Map()
  const descriptions = new Map()

  const assert = (ok, msg) => {
    if (!ok) failures.push(msg)
  }

  // 1. Check built static discovery artifacts on disk when running locally
  if (SHOULD_SPAWN && existsSync(ASSETS_DIR)) {
    for (const rel of [
      '.well-known/mcp.json',
      '_headers',
      'robots.txt',
      'sitemap.xml',
      'llms.txt',
      'llms-full.txt',
      'SKILL.md',
      'og.png',
      'favicon.ico',
      'favicon.svg',
      'favicon-32x32.png',
      'apple-touch-icon.png',
      'icon-192.png',
      'icon-512.png',
    ]) {
      assert(existsSync(resolve(ASSETS_DIR, rel)), `Missing built asset: ${rel}`)
    }
    const headersPath = resolve(ASSETS_DIR, '_headers')
    if (existsSync(headersPath)) {
      const h = readFileSync(headersPath, 'utf8')
      assert(h.includes('/.well-known/*'), '_headers missing /.well-known/* rule')
      assert(h.includes('/demo-site.html'), '_headers missing /demo-site.html noindex rule')
    }
  }

  // 2. Check all 22 public HTML routes
  console.log(`Auditing ${PUBLIC_ROUTES.length} public routes at ${BASE}...`)
  for (const route of PUBLIC_ROUTES) {
    const r = await fetch(BASE + route.path)
    assert(r.status === 200, `${route.path}: expected 200, got ${r.status}`)
    const html = await r.text()
    const head = getHead(html)

    const h1Matches = [...html.matchAll(/<h1(?:\s[^>]*)?>([\s\S]*?)<\/h1>/gi)].map((m) =>
      m[1].replace(/<[^>]+>/g, '').trim(),
    )
    assert(h1Matches.length === 1, `${route.path}: expected exactly 1 <h1>, got ${h1Matches.length}: ${JSON.stringify(h1Matches)}`)

    const titleMatch = head.match(/<title[^>]*>([\s\S]*?)<\/title>/i)
    const title = titleMatch ? decodeHtml(titleMatch[1].trim()) : ''
    assert(title.length >= 30 && title.length <= 68, `${route.path}: title length ${title.length} outside [30,68]: "${title}"`)
    assert(!titles.has(title), `${route.path}: duplicate title "${title}" (also on ${titles.get(title)})`)
    titles.set(title, route.path)

    const descVals = getMetaValues(head, 'name', 'description')
    assert(descVals.length === 1, `${route.path}: expected 1 meta description, got ${descVals.length}`)
    const desc = descVals[0] ?? ''
    assert(desc.length >= 115 && desc.length <= 160, `${route.path}: description length ${desc.length} outside [115,160]: "${desc}"`)
    assert(!descriptions.has(desc), `${route.path}: duplicate description (also on ${descriptions.get(desc)})`)
    descriptions.set(desc, route.path)

    const canonicals = getCanonicals(head)
    assert(
      canonicals.length === 1 && canonicals[0] === route.canonical,
      `${route.path}: expected canonical ${route.canonical}, got ${JSON.stringify(canonicals)}`,
    )

    for (const [attr, key] of [
      ['property', 'og:title'],
      ['property', 'og:description'],
      ['property', 'og:url'],
      ['property', 'og:image'],
      ['name', 'twitter:card'],
      ['name', 'twitter:title'],
      ['name', 'twitter:description'],
      ['name', 'twitter:image'],
    ]) {
      const vals = getMetaValues(head, attr, key)
      assert(vals.length === 1 && vals[0].length > 0, `${route.path}: expected 1 non-empty ${key}, got ${JSON.stringify(vals)}`)
    }

    const ogUrl = getMetaValues(head, 'property', 'og:url')[0]
    assert(ogUrl === route.canonical, `${route.path}: og:url "${ogUrl}" !== canonical "${route.canonical}"`)

    const robotsDirectives = [
      ...getMetaValues(head, 'name', 'robots'),
      ...(r.headers.get('x-robots-tag') ? [r.headers.get('x-robots-tag')] : []),
    ]
    const hasNoindex = robotsDirectives.some((v) => /\bnoindex\b/i.test(v))
    assert(
      !hasNoindex,
      `${route.path}: public route must not carry noindex (${JSON.stringify(robotsDirectives)})`,
    )

    const schema = getSchemaTypes(html)
    assert(schema.errors.length === 0, `${route.path}: ${schema.errors.join('; ')}`)
    assert(schema.count >= 1, `${route.path}: missing JSON-LD script`)
    for (const required of route.requiredSchemas) {
      assert(schema.types.includes(required), `${route.path}: missing JSON-LD @type "${required}" (found: ${schema.types.join(', ')})`)
    }

    if (route.path === '/') {
      for (const requiredHref of [
        'https://waitlyze.com',
        'https://cogni.morrowoodstudio.dev',
        'https://morrowoodstudio.dev',
      ]) {
        const anchorRe = new RegExp(`<a\\b[^>]*href=["']${requiredHref.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["'][^>]*>`, 'gi')
        const matches = [...html.matchAll(anchorRe)].map((m) => m[0])
        assert(matches.length >= 1, `/: missing dofollow anchor to ${requiredHref}`)
        for (const tag of matches) {
          assert(!/\bnofollow\b|\bugc\b|\bsponsored\b|\bnoreferrer\b/i.test(tag), `/: link to ${requiredHref} must be dofollow without noreferrer: ${tag}`)
        }
      }
      assert(html.includes('/self-host'), '/: missing link to /self-host')
      assert(html.includes('/refund-policy'), '/: missing link to /refund-policy')
    }

    assert(!/Free forever plan|20 notes a month/i.test(html), `${route.path}: public HTML still references removed Cloud Free plan`)

    if (route.path === '/agents') {
      for (const tool of EXPECTED_MCP_TOOLS) {
        assert(html.includes(tool), `/agents SSR HTML missing MCP tool "${tool}"`)
      }
      assert(!/\breply_note\b/.test(html), '/agents SSR HTML contains old typo "reply_note"')
    }
  }

  // 3. Check private & demo routes carry noindex
  console.log(`Auditing ${NOINDEX_ROUTES.length} non-indexable routes...`)
  for (const path of NOINDEX_ROUTES) {
    const r = await fetch(BASE + path)
    assert(r.status === 200, `${path}: expected 200, got ${r.status}`)
    const html = await r.text()
    const head = getHead(html)
    const robotsDirectives = [
      ...getMetaValues(head, 'name', 'robots'),
      ...(r.headers.get('x-robots-tag') ? [r.headers.get('x-robots-tag')] : []),
    ]
    const hasNoindex = robotsDirectives.some((v) => /\bnoindex\b/i.test(v))
    assert(hasNoindex, `${path}: expected noindex directive, got ${JSON.stringify(robotsDirectives)}`)
  }

  // 4. Static SEO & AI discovery endpoints
  console.log('Auditing robots.txt, sitemap.xml, llms*.txt, SKILL.md, and .well-known/*...')
  const robotsRes = await fetch(`${BASE}/robots.txt`)
  assert(robotsRes.status === 200, `/robots.txt: expected 200, got ${robotsRes.status}`)
  const robotsTxt = await robotsRes.text()
  for (const token of [
    'OAI-SearchBot',
    'GPTBot',
    'ClaudeBot',
    'PerplexityBot',
    'Google-Extended',
    'Disallow: /app',
    'Disallow: /demo-site.html',
    `Sitemap: ${CANONICAL_ORIGIN}/sitemap.xml`,
  ]) {
    assert(robotsTxt.includes(token), `/robots.txt missing "${token}"`)
  }

  const sitemapRes = await fetch(`${BASE}/sitemap.xml`)
  assert(sitemapRes.status === 200, `/sitemap.xml: expected 200, got ${sitemapRes.status}`)
  const sitemapXml = await sitemapRes.text()
  assert(sitemapXml.includes('<urlset'), '/sitemap.xml missing <urlset>')
  assert(sitemapXml.includes('<lastmod>'), '/sitemap.xml missing <lastmod>')
  const locs = [...sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim())
  const expectedLocs = PUBLIC_ROUTES.map((r) => r.canonical)
  for (const loc of expectedLocs) {
    assert(locs.includes(loc), `/sitemap.xml missing URL: ${loc}`)
  }
  for (const loc of locs) {
    assert(expectedLocs.includes(loc), `/sitemap.xml has unexpected extra URL: ${loc}`)
  }
  assert(locs.length === expectedLocs.length, `/sitemap.xml count ${locs.length} !== ${expectedLocs.length}`)

  for (const path of ['/llms.txt', '/llms-full.txt', '/SKILL.md']) {
    const res = await fetch(BASE + path)
    assert(res.status === 200, `${path}: expected 200, got ${res.status}`)
    const txt = await res.text()
    for (const tool of EXPECTED_MCP_TOOLS) {
      assert(txt.includes(tool), `${path} missing MCP tool "${tool}"`)
    }
    assert(!/\breply_note\b/.test(txt), `${path} contains old typo "reply_note"`)
    assert(txt.includes('/agents') && txt.includes('/compare') && txt.includes('/use-cases'), `${path} missing links to /agents, /compare, /use-cases`)
  }

  for (const path of ['/.well-known/mcp.json']) {
    const res = await fetch(BASE + path)
    assert(res.status === 200, `${path}: expected 200, got ${res.status}`)
    const raw = await res.text()
    try {
      const parsed = JSON.parse(raw)
      assert(raw.includes(`${CANONICAL_ORIGIN}/api/mcp`), `${path} missing MCP endpoint URL`)
      assert(typeof parsed === 'object' && parsed !== null, `${path} did not parse to a JSON object`)
    } catch (err) {
      failures.push(`${path}: invalid JSON (${err.message})`)
    }
  }

  // 5. Verify OG image and favicon HTTP endpoints
  const ogRes = await fetch(`${BASE}/og.png`)
  assert(ogRes.status === 200, `/og.png: expected 200, got ${ogRes.status}`)
  assert((ogRes.headers.get('content-type') || '').includes('image/png'), `/og.png: expected image/png, got ${ogRes.headers.get('content-type')}`)
  const favRes = await fetch(`${BASE}/favicon.ico`)
  assert(favRes.status === 200, `/favicon.ico: expected 200, got ${favRes.status}`)

  if (failures.length > 0) {
    console.error(`\nFAILED (${failures.length} issues):`)
    for (const f of failures) console.error(`  - ${f}`)
    process.exitCode = 1
  } else {
    console.log(`\nPASS: ${PUBLIC_ROUTES.length} public routes, ${NOINDEX_ROUTES.length} noindex routes, sitemap (${locs.length} URLs), robots.txt, llms.txt, llms-full.txt, SKILL.md, and /.well-known/mcp.json all verified cleanly.`)
  }
}

async function cleanupChild(child) {
  if (!child || !child.pid) return
  try {
    process.kill(-child.pid, 'SIGTERM')
  } catch {
    return
  }
  await new Promise((r) => setTimeout(r, 300))
  try {
    process.kill(-child.pid, 'SIGKILL')
  } catch {
    // already exited
  }
}

async function main() {
  let child = null
  let cleaning = false
  const handleSignal = (signal) => {
    if (cleaning) return
    cleaning = true
    const exitCode = signal === 'SIGINT' ? 130 : 143
    void cleanupChild(child).finally(() => process.exit(exitCode))
  }
  process.on('SIGINT', handleSignal)
  process.on('SIGTERM', handleSignal)
  try {
    if (SHOULD_SPAWN) {
      const mode = process.env.SEO_MODE === 'preview' ? 'preview' : 'dev'
      child = spawn('pnpm', ['--filter', '@pinloom/web', 'exec', 'vite', mode, '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'], {
        cwd: ROOT,
        detached: true,
        stdio: ['ignore', 'pipe', 'pipe'],
      })
      child.stdout.on('data', () => {})
      child.stderr.on('data', () => {})
      await waitForServer(BASE)
    }
    await runChecks()
  } finally {
    process.off('SIGINT', handleSignal)
    process.off('SIGTERM', handleSignal)
    if (!cleaning) {
      cleaning = true
      await cleanupChild(child)
    }
  }
  process.exit(process.exitCode || 0)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
