import { integrations } from '../../lib/integrations'

export function IntegrationRow({ compact = false }: { compact?: boolean }) {
  if (compact) {
    return (
      <ul className="integration-row-compact" aria-label="Apps Pinloom works with">
        {integrations.map((integration) => (
          <li className="integration-pill" key={integration.name}>
            <span className="integration-pill-icon" aria-hidden="true">
              <img src={integration.icon} alt="" width={17} height={17} loading="lazy" />
            </span>
            <span className="integration-pill-text">
              <b>{integration.name}</b>
            </span>
          </li>
        ))}
      </ul>
    )
  }

  return (
    <ul className="integration-catalog" aria-label="Apps Pinloom works with">
      {integrations.map((integration) => (
        <li className="integration-tile" key={integration.name}>
          <div className="integration-tile-top">
            <span className="integration-tile-icon" aria-hidden="true">
              <img src={integration.icon} alt="" width={26} height={26} loading="lazy" />
            </span>
            <span className="integration-tile-tag">{integration.category}</span>
          </div>
          <div className="integration-tile-copy">
            <p className="integration-tile-name">{integration.name}</p>
            <p className="integration-tile-blurb">{integration.blurb}</p>
          </div>
        </li>
      ))}
    </ul>
  )
}
