import { Link, useRouter, useRouterState } from '@tanstack/react-router'
import { ArrowLeft, RefreshCw, RotateCcw } from 'lucide-react'

import { site } from '../lib/site'
import { AsciiBadge } from './asciicn/ascii-badge'
import { Logo, LogoMark } from './Brand'
import { Container } from './Container'
import { DitherGlow } from './dithercn/dither-glow'
import { Divider } from './dithercn/divider'
import { DitherNumeral } from './dithercn/not-found'

function safeErrorDetail(error: unknown): string {
  if (error instanceof Error && error.message) {
    const clean = error.message.replace(/\s+/g, ' ').trim()
    if (clean.length > 0 && clean.length <= 120 && !/(stack|token|secret|password|sql|sqlite|d1)/i.test(clean)) {
      return clean
    }
  }
  return 'Unexpected application error'
}

function ErrorShell({
  badge,
  code,
  numeralColor,
  title,
  description,
  detail,
  actions,
}: {
  badge: string
  code: string
  numeralColor: 'ink' | 'orange'
  title: string
  description: string
  detail: string
  actions: React.ReactNode
}) {
  return (
    <div className="status-error-page">
      <header className="status-error-header">
        <Container className="status-error-header-inner">
          <Logo />
          <Link to="/" className="btn btn-secondary btn-sm">
            <ArrowLeft size={14} aria-hidden="true" />
            Back to home
          </Link>
        </Container>
      </header>

      <main className="status-error-main" id="main-content">
        <Container size="narrow" className="status-error-wrap">
          <section className="status-error-card" aria-labelledby="status-error-title">
            <DitherGlow
              className="effect-layer"
              position="top-right"
              palette={['#FFFFFF', '#FDEAE3', '#E54D2E']}
              intensity={0.2}
              radius={0.58}
              speed={0.14}
            />

            <div className="status-error-content">
              <div className="status-error-top">
                <div className="status-error-mascot">
                  <LogoMark size={56} interactive />
                </div>
                <AsciiBadge shape="square" size="sm" color="orange">
                  {badge}
                </AsciiBadge>
              </div>

              <div className="status-error-numeral" aria-hidden="true">
                <DitherNumeral
                  code={code}
                  color={numeralColor}
                  fill="gradient"
                  bloom="off"
                  cell={4}
                  extrude={4}
                  animate
                />
              </div>

              <h1 id="status-error-title" className="status-error-title">
                {title}
              </h1>
              <p className="status-error-lede">{description}</p>

              <p className="status-error-detail">
                <code>{detail}</code>
              </p>

              <div className="status-error-actions">{actions}</div>

              <Divider className="status-error-divider" color="grey" fade={0.6} thickness={2} />

              <p className="status-error-foot">
                Still stuck? Email{' '}
                <a href={`mailto:${site.email}`} className="text-link">
                  {site.email}
                </a>{' '}
                and tell us what you clicked.
              </p>
            </div>
          </section>
        </Container>
      </main>
    </div>
  )
}

export function NotFoundPage() {
  const pathname = useRouterState({ select: (state) => state.location.pathname })

  return (
    <ErrorShell
      badge="404 · NOT FOUND"
      code="404"
      numeralColor="ink"
      title="This page slipped off the pinboard."
      description="The link may be broken or the page has moved. Head back to Pinloom or sign in to your workspace."
      detail={`GET ${pathname || '/'}`}
      actions={
        <>
          <Link to="/" className="btn btn-primary">
            Back to Pinloom
          </Link>
          <Link to="/signup" className="btn btn-secondary">
            Create an account
          </Link>
          <Link to="/login" className="btn btn-ghost">
            Sign in
          </Link>
        </>
      }
    />
  )
}

export function RouteErrorPage({ error, reset }: { error: unknown; reset?: () => void }) {
  const router = useRouter()

  function handleRetry() {
    reset?.()
    void router.invalidate()
  }

  return (
    <ErrorShell
      badge="500 · RUNTIME ERROR"
      code="500"
      numeralColor="orange"
      title="Something tripped on our end."
      description="We hit an unexpected snag rendering this view. Try again or head back to the homepage."
      detail={safeErrorDetail(error)}
      actions={
        <>
          <button type="button" className="btn btn-primary" onClick={handleRetry}>
            <RotateCcw size={15} aria-hidden="true" />
            Try again
          </button>
          <Link to="/" className="btn btn-secondary">
            Back to Pinloom
          </Link>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => window.location.reload()}
          >
            <RefreshCw size={15} aria-hidden="true" />
            Reload page
          </button>
        </>
      }
    />
  )
}
