import { Link } from '@tanstack/react-router'
import { ArrowRight, KeyRound, Lock, Plus, ShieldCheck, Trash2 } from 'lucide-react'
import { useEffect, useId, useState, type FormEvent } from 'react'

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
import { useDashboard } from '../dashboard/DashboardShell'
import { formatDate } from '../dashboard/format'
import { ActionButton, ConfirmDialog, CopyButton, InlineNotice, Spinner, StatusPill } from '../dashboard/ui'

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

function SnippetBlock({ label, hint, value }: { label: string; hint: string; value: string }) {
  return (
    <div className="d-settings-snippet">
      <div className="d-settings-snippet-head">
        <div>
          <strong>{label}</strong>
          <span>{hint}</span>
        </div>
        <CopyButton value={value} label="Copy" copiedLabel="Copied" variant="secondary" size="sm" />
      </div>
      <pre className="d-settings-snippet-code" tabIndex={0} aria-label={`${label} setup snippet`}>
        <code>{value}</code>
      </pre>
    </div>
  )
}

export function ApiKeysPanel({ plan }: { plan: PlanId }) {
  const { notify } = useDashboard()
  const isPro = plan === 'pro' || plan === 'enterprise'
  const nameInputId = useId()
  const [origin, setOrigin] = useState<string>(site.url)
  const mcpUrl = `${origin}/api/mcp`
  const openapiUrl = `${origin}/openapi.json`
  const agentGuideUrl = `${origin}/agent-instructions.md`

  useEffect(() => {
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

  const load = async () => {
    setLoading(true)
    setLoadError(null)
    try {
      setTokens(await listTokens())
    } catch (error) {
      setLoadError(errorMessage(error, 'We could not load your keys. Try again.'))
    } finally {
      setLoading(false)
    }
  }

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
        if (active) setLoadError(errorMessage(error, 'We could not load your keys. Try again.'))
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
      setFormError('Give this key a name first, like "Claude Code".')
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
      notify('API key created', 'success')
    } catch (error) {
      setFormError(errorMessage(error, 'We could not create the key. Try again.'))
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
      notify('API key revoked', 'success')
    } catch (error) {
      setRevokeError(errorMessage(error, 'We could not revoke that key. Try again.'))
    } finally {
      setRevoking(false)
    }
  }

  const snippetToken = created?.rawToken ?? TOKEN_PLACEHOLDER

  if (!isPro) {
    return (
      <div className="d-settings-panel">
        <InlineNotice
          tone="upgrade"
          title="Agent access is part of Pro"
          icon={Lock}
          action={
            <Link to="/app/settings" search={{ tab: 'billing' }} className="d-btn d-btn-primary d-btn-sm">
              Upgrade to Pro
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          }
        >
          Create API keys to connect Claude Code, Codex, Cursor, or any MCP client to this workspace.
        </InlineNotice>
      </div>
    )
  }

  return (
    <div className="d-settings-panel">
      <section className="d-settings-section" aria-label="API keys">
        <div className="d-settings-section-head">
          <p className="d-settings-hint">Keys act as you for this workspace only. Revoke any key you no longer use.</p>
          <StatusPill tone="mint" dot>
            Included in Pro
          </StatusPill>
        </div>

        {created ? (
          <div className="d-agent-secret" role="status" aria-live="polite">
            <div className="d-agent-secret-head">
              <span className="d-agent-secret-icon" aria-hidden="true">
                <KeyRound size={16} />
              </span>
              <div>
                <strong>New key: {created.name}</strong>
                <p>Copy this key now. You will not see it again.</p>
              </div>
              <CopyButton value={created.rawToken} label="Copy key" copiedLabel="Key copied" variant="secondary" size="sm" />
            </div>
            <code className="d-agent-secret-value">{created.rawToken}</code>
          </div>
        ) : null}

        <form className="d-settings-inline-form" onSubmit={(event) => void handleCreate(event)} noValidate>
          <div className="d-settings-inline-field">
            <label className="d-settings-label" htmlFor={nameInputId}>
              Key name
            </label>
            <div className="d-settings-input-row">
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
                aria-describedby={formError ? `${nameInputId}-error` : `${nameInputId}-hint`}
              />
              <ActionButton type="submit" variant="primary" size="sm" loading={creating} icon={Plus}>
                {creating ? 'Creating...' : 'Create key'}
              </ActionButton>
            </div>
            {formError ? (
              <p id={`${nameInputId}-error`} className="d-inline-error" role="alert">
                {formError}
              </p>
            ) : (
              <p id={`${nameInputId}-hint`} className="d-settings-hint">
                Keep up to 10 keys.
              </p>
            )}
          </div>
        </form>

        {loadError ? (
          <InlineNotice
            tone="error"
            title="Keys did not load"
            action={
              <button type="button" className="d-btn d-btn-secondary d-btn-sm" onClick={() => void load()}>
                Try again
              </button>
            }
          >
            {loadError}
          </InlineNotice>
        ) : loading && tokens.length === 0 ? (
          <div className="d-settings-loading" role="status">
            <Spinner size={15} />
            <span>Loading keys...</span>
          </div>
        ) : tokens.length === 0 ? (
          <div className="d-settings-empty-row">
            <ShieldCheck size={16} aria-hidden="true" />
            <span>No keys yet.</span>
          </div>
        ) : (
          <div className="d-settings-table-wrap">
            <table className="d-settings-table">
              <thead>
                <tr>
                  <th scope="col">Name</th>
                  <th scope="col">Key</th>
                  <th scope="col">Created</th>
                  <th scope="col">Last used</th>
                  <th scope="col">
                    <span className="d-sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {tokens.map((token) => (
                  <tr key={token.id}>
                    <td>
                      <span className="d-settings-actor">{token.name}</span>
                    </td>
                    <td>
                      <code className="d-agent-prefix">{token.prefix}...</code>
                    </td>
                    <td className="d-settings-nowrap">{formatDate(token.createdAt, 'Unknown')}</td>
                    <td className="d-settings-nowrap">
                      {token.lastUsedAt ? formatDate(token.lastUsedAt, 'Unknown') : 'Never'}
                    </td>
                    <td className="d-settings-cell-actions">
                      <button
                        type="button"
                        className="d-btn d-btn-ghost-danger d-btn-sm"
                        onClick={() => {
                          setRevokeError(null)
                          setRevokeTarget(token)
                        }}
                        aria-label={`Revoke key ${token.name}`}
                      >
                        <Trash2 size={14} aria-hidden="true" />
                        Revoke
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="d-settings-section" aria-labelledby="agent-setup-title">
        <div className="d-settings-section-head">
          <div>
            <h3 id="agent-setup-title">Connection setup</h3>
            <p className="d-settings-hint">Use this endpoint with any MCP client or the REST API.</p>
          </div>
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

        {!created ? <p className="d-settings-hint">Snippets use a placeholder key until you create one.</p> : null}

        <details className="d-settings-details">
          <summary>Client snippets</summary>
          <div className="d-settings-snippets">
            <SnippetBlock
              label="Claude Code"
              hint="Run this in your terminal."
              value={claudeSnippet(snippetToken, mcpUrl)}
            />
            <SnippetBlock
              label="Codex"
              hint="Add to ~/.codex/config.toml, then restart Codex."
              value={codexSnippet(snippetToken, mcpUrl)}
            />
            <SnippetBlock
              label="Cursor and other MCP clients"
              hint="Add this server to your MCP JSON config."
              value={jsonSnippet(snippetToken, mcpUrl)}
            />
            <SnippetBlock
              label="REST API smoke test"
              hint="The same key works on every /api/app route."
              value={`curl -sS ${origin}/api/app/projects \\\n  -H "Authorization: Bearer ${snippetToken}"`}
            />
          </div>
        </details>

        <p className="d-settings-hint">
          23 MCP tools plus the REST API. Discovery:{' '}
          <a href={openapiUrl} target="_blank" rel="noopener" className="d-textlink">
            OpenAPI spec
          </a>{' '}
          ·{' '}
          <a href={agentGuideUrl} target="_blank" rel="noopener" className="d-textlink">
            Agent instructions
          </a>
          .
        </p>
      </section>

      <ConfirmDialog
        open={Boolean(revokeTarget)}
        title={revokeTarget ? `Revoke "${revokeTarget.name}"?` : 'Revoke key?'}
        description="Any agent using this key will stop working right away. This cannot be undone."
        confirmLabel={revoking ? 'Revoking...' : 'Revoke key'}
        cancelLabel="Keep key"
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
    </div>
  )
}
