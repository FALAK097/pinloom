import { Link, createFileRoute } from '@tanstack/react-router'

import { Container } from '../components/Container'
import { SiteFooter } from '../components/SiteFooter'
import { SiteHeader } from '../components/SiteHeader'
import { breadcrumbSchema, buildHead, graphSchema, webPageSchema } from '../lib/seo'
import { site } from '../lib/site'

const MCP_TITLE = 'Connect Pinloom MCP · Setup for Claude Code, Cursor, Codex'
const MCP_DESCRIPTION =
  'Connect any Streamable HTTP MCP client to Pinloom with a workspace-scoped bearer token. Setup snippets for Claude Code, Claude Desktop, Cursor, Codex, and generic JSON clients.'

const MCP_URL = `${site.url}/api/mcp`

export const Route = createFileRoute('/mcp')({
  head: () =>
    buildHead({
      title: MCP_TITLE,
      description: MCP_DESCRIPTION,
      path: '/mcp',
      jsonLd: graphSchema([
        webPageSchema({ name: MCP_TITLE, description: MCP_DESCRIPTION, path: '/mcp' }),
        breadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'Connect MCP', path: '/mcp' },
        ]),
      ]),
    }),
  component: McpSetupPage,
})

function McpSetupPage() {
  return (
    <div className="subpage">
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      <SiteHeader />
      <main id="main-content">
        <Container size="narrow" className="legal-page">
          <p className="eyebrow">
            <span className="eyebrow-dot" />
            Agent setup
          </p>
          <h1>Connect your MCP client.</h1>
          <p className="legal-updated">
            One workspace-scoped token gives your agent the same access as the dashboard. Full tool reference:{' '}
            <Link to="/agents" className="text-link">
              /agents
            </Link>
            .
          </p>

          <div className="legal-body">
            <h2>Endpoint and auth</h2>
            <ul>
              <li>
                <strong>Endpoint:</strong> <code>{MCP_URL}</code> (Streamable HTTP, stateless JSON-RPC 2.0)
              </li>
              <li>
                <strong>Auth header:</strong> <code>Authorization: Bearer plm_your_token</code>
              </li>
              <li>
                <strong>Create a token:</strong>{' '}
                <Link to="/app/settings" className="text-link">
                  Settings → API keys
                </Link>{' '}
                (unavailable while a Cloud workspace is inactive)
              </li>
              <li>
                <strong>Discovery:</strong>{' '}
                <a href="/.well-known/mcp.json">/.well-known/mcp.json</a>, <a href="/api/agent">/api/agent</a>,{' '}
                <a href="/agent-instructions.md">/agent-instructions.md</a>
              </li>
            </ul>

            <h2>OAuth (automatic in supported clients)</h2>
            <p>
              Clients that support MCP OAuth 2.1 can connect without pasting a token. They discover the authorization
              server from <a href="/.well-known/oauth-protected-resource">/.well-known/oauth-protected-resource</a> and use
              PKCE with dynamic client registration:
            </p>
            <ul>
              <li><code>/.well-known/oauth-protected-resource</code> and <code>/.well-known/oauth-protected-resource/api/mcp</code></li>
              <li><code>/.well-known/oauth-authorization-server</code></li>
              <li><code>POST /api/oauth/register</code> — dynamic client registration</li>
              <li><code>GET|POST /api/oauth/authorize</code> — consent screen (requires a signed-in browser session)</li>
              <li><code>POST /api/oauth/token</code> — PKCE authorization code exchange</li>
            </ul>
            <p>
              Requested scopes are shown on the consent screen and can be unchecked before approval:{' '}
              <code>read</code>, <code>notes:write</code>, <code>client:reply</code>, <code>admin</code>, and{' '}
              <code>destructive</code>. OAuth tokens are listed and revocable in Settings → API keys, like any other
              Pinloom token.
            </p>

            <h2>Claude Code</h2>
            <pre>
              <code>{`claude mcp add --transport http pinloom ${MCP_URL} \\
  --header "Authorization: Bearer plm_your_token"`}</code>
            </pre>

            <h2>Cursor or generic MCP JSON</h2>
            <pre>
              <code>{`{
  "mcpServers": {
    "pinloom": {
      "url": "${MCP_URL}",
      "headers": { "Authorization": "Bearer plm_your_token" }
    }
  }
}`}</code>
            </pre>

            <h2>Claude Desktop</h2>
            <p>
              Add a remote server entry to your Claude Desktop MCP configuration (the client must support remote
              Streamable HTTP servers):
            </p>
            <pre>
              <code>{`{
  "mcpServers": {
    "pinloom": {
      "url": "${MCP_URL}",
      "headers": { "Authorization": "Bearer plm_your_token" }
    }
  }
}`}</code>
            </pre>

            <h2>Codex</h2>
            <p>
              In <code>~/.codex/config.toml</code>:
            </p>
            <pre>
              <code>{`[mcp_servers.pinloom]
url = "${MCP_URL}"
http_headers = { Authorization = "Bearer plm_your_token" }`}</code>
            </pre>

            <h2>Verify the connection</h2>
            <pre>
              <code>{`curl -sS -X POST ${MCP_URL} \\
  -H "Authorization: Bearer plm_your_token" \\
  -H "Content-Type: application/json" \\
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'`}</code>
            </pre>

            <h2>What the agent can do</h2>
            <p>
              Read projects, notes, fix packets, and verification status; post replies; resolve or reopen notes; record
              client approvals and change requests; manage review links, integrations, and team; and create projects.
              Every call is scoped to the workspace that owns the token, and destructive tools are marked in the schema.
            </p>
            <p>
              Prefer REST or self-hosting? The same token works across <code>/api/app/*</code> (see{' '}
              <a href="/openapi.json">/openapi.json</a>), and the MIT self-hosted install exposes the same MCP endpoint on
              your own domain.
            </p>
          </div>
        </Container>
      </main>
      <SiteFooter />
    </div>
  )
}
