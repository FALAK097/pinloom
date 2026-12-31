import { createFileRoute } from '@tanstack/react-router'

const MCP_TOOL_NAMES = [
  'get_workspace',
  'list_projects',
  'get_project',
  'create_project',
  'update_project',
  'delete_project',
  'create_review_link',
  'revoke_review_link',
  'list_notes',
  'get_note',
  'get_fix_packet',
  'reply_to_note',
  'resolve_note',
  'reopen_note',
  'list_integrations',
  'create_integration',
  'delete_integration',
  'test_integration',
  'list_team',
  'invite_team_member',
  'revoke_team_invite',
  'update_team_member_role',
  'remove_team_member',
] as const

const REST_ROUTES = [
  { method: 'GET', path: '/api/auth/me', purpose: 'Current user, workspace, plan, usage, and limits.' },
  { method: 'PATCH', path: '/api/app/profile', purpose: 'Update your display name.' },
  { method: 'PATCH', path: '/api/app/workspace', purpose: 'Rename the current workspace (owner or admin).' },
  { method: 'GET', path: '/api/app/audit?limit=', purpose: 'List recent workspace audit events.' },
  { method: 'GET,POST', path: '/api/app/projects', purpose: 'List or create projects (new projects start with a ready review link).' },
  { method: 'GET,PATCH,DELETE', path: '/api/app/projects/{id}', purpose: 'Read, update, or delete a project.' },
  { method: 'POST', path: '/api/app/projects/{id}/check-install', purpose: 'Check whether the widget script is installed on the project site and return diagnostics.' },
  { method: 'POST', path: '/api/app/sample', purpose: 'Create or claim the workspace sample project with seeded notes and a review link.' },
  { method: 'POST', path: '/api/app/projects/{id}/review-links', purpose: 'Create a private client review link.' },
  { method: 'DELETE', path: '/api/app/review-links/{id}', purpose: 'Revoke a review link.' },
  { method: 'GET', path: '/api/app/notes?projectId=&status=&limit=', purpose: 'List notes with filters.' },
  { method: 'GET,PATCH', path: '/api/app/notes/{id}', purpose: 'Read a note or change status (OPEN / RESOLVED).' },
  { method: 'POST', path: '/api/app/notes/{id}/messages', purpose: 'Post a studio reply on a note.' },
  { method: 'GET,POST', path: '/api/app/integrations', purpose: 'List or create email / Slack / Google Chat delivery integrations.' },
  { method: 'DELETE', path: '/api/app/integrations/{id}', purpose: 'Remove an integration.' },
  { method: 'POST', path: '/api/app/integrations/{id}/test', purpose: 'Send a test delivery.' },
  { method: 'GET', path: '/api/app/composio', purpose: 'List Composio OAuth app connections.' },
  { method: 'POST,PATCH', path: '/api/app/composio', purpose: 'Start or configure Composio OAuth app connections.' },
  { method: 'GET', path: '/api/app/team', purpose: 'List team members and invites.' },
  { method: 'POST', path: '/api/app/team/invite', purpose: 'Invite a team member.' },
  { method: 'DELETE', path: '/api/app/team/invites/{id}', purpose: 'Revoke a pending invite.' },
  { method: 'PATCH,DELETE', path: '/api/app/team/members/{id}', purpose: 'Change a member role or remove a member.' },
  { method: 'GET,POST', path: '/api/app/tokens', purpose: 'List or create workspace agent tokens.' },
  { method: 'DELETE', path: '/api/app/tokens/{id}', purpose: 'Revoke an agent token.' },
  { method: 'GET', path: '/api/app/screenshots?key=', purpose: 'Fetch a private note screenshot.' },
  { method: 'POST', path: '/api/checkout', purpose: 'Start Pro checkout (Cloud only).' },
  { method: 'POST', path: '/api/billing/portal', purpose: 'Open the customer billing portal (Cloud only).' },
  { method: 'POST', path: '/api/billing/sync', purpose: 'Sync subscription state (Cloud only).' },
] as const

function buildCatalog(origin: string) {
  return {
    name: 'pinloom',
    version: '1.1.0',
    description:
      'Open-source visual client website feedback with exact selectors, fix packets, a full MCP server, and a bearer-authenticated REST API.',
    baseUrl: origin,
    authentication: {
      type: 'bearer',
      header: 'Authorization',
      prefix: 'Bearer',
      tokenFormat: 'plm_*',
      manageUrl: `${origin}/app/settings`,
      notes:
        'One workspace-scoped token works for the MCP server and every authenticated /api/app route. Tokens are hashed at rest and revocable.',
    },
    discovery: {
      mcpEndpoint: `${origin}/api/mcp`,
      mcpServerCard: `${origin}/.well-known/mcp.json`,
      openapi: `${origin}/openapi.json`,
      agentInstructions: `${origin}/agent-instructions.md`,
      skill: `${origin}/SKILL.md`,
      llms: `${origin}/llms.txt`,
      llmsFull: `${origin}/llms-full.txt`,
      apiCatalog: `${origin}/api/agent`,
    },
    mcp: {
      endpoint: `${origin}/api/mcp`,
      transport: 'streamable-http',
      protocolVersions: ['2025-06-18', '2025-03-26', '2024-11-05'],
      capabilities: ['tools', 'resources', 'prompts'],
      tools: MCP_TOOL_NAMES,
      resources: ['pinloom://workspace/overview', 'pinloom://projects', 'pinloom://guide'],
      prompts: ['fix_open_notes', 'triage_inbox', 'draft_client_reply'],
    },
    restApi: {
      baseUrl: `${origin}/api/app`,
      auth: 'Authorization: Bearer plm_* or session cookie',
      routes: REST_ROUTES,
    },
    selfHosting: {
      install: 'curl -fsSL https://pinloom.morrowoodstudio.dev/install.sh | bash',
      installerUrl: `${origin}/install.sh`,
      guide: `${origin}/self-host`,
      license: 'MIT',
    },
  }
}

export const Route = createFileRoute('/api/agent')({
  server: {
    handlers: {
      GET: ({ request }) => {
        let origin = 'https://pinloom.morrowoodstudio.dev'
        try {
          origin = new URL(request.url).origin
        } catch {
          // fall back to canonical origin
        }
        return new Response(JSON.stringify(buildCatalog(origin), null, 2), {
          status: 200,
          headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': 'public, max-age=300',
            'Access-Control-Allow-Origin': '*',
          },
        })
      },
    },
  },
})
