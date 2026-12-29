export type Integration = {
  name: string
  icon: string
  tag: 'Built in' | 'Composio'
}

export const integrations: Array<Integration> = [
  { name: 'Slack', icon: '/integrations/slack.svg', tag: 'Built in' },
  { name: 'Google Chat', icon: '/integrations/google-chat.svg', tag: 'Built in' },
  { name: 'Email', icon: '/integrations/email.svg', tag: 'Built in' },
  { name: 'Gmail', icon: '/integrations/gmail.svg', tag: 'Composio' },
  { name: 'Linear', icon: '/integrations/linear.svg', tag: 'Composio' },
  { name: 'GitHub', icon: '/integrations/github.svg', tag: 'Composio' },
  { name: 'Jira', icon: '/integrations/jira.svg', tag: 'Composio' },
  { name: 'Notion', icon: '/integrations/notion.svg', tag: 'Composio' },
]

export function IntegrationRow({ compact = false }: { compact?: boolean }) {
  return (
    <ul className={`integration-row ${compact ? 'integration-row-compact' : ''}`} aria-label="Apps Pinloom works with">
      {integrations.map((integration) => (
        <li className="integration-pill" key={integration.name}>
          <span className="integration-pill-icon" aria-hidden="true">
            <img src={integration.icon} alt="" width={22} height={22} loading="lazy" />
          </span>
          <span className="integration-pill-text">
            <b>{integration.name}</b>
            {compact ? null : <small>{integration.tag}</small>}
          </span>
        </li>
      ))}
    </ul>
  )
}
