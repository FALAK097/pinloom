import { createFileRoute } from '@tanstack/react-router'

import { Logo } from '../components/Brand'
import { Container } from '../components/Container'

export const Route = createFileRoute('/review-unavailable')({
  head: () => ({
    meta: [
      { title: 'Review link unavailable · Pinloom' },
      { name: 'robots', content: 'noindex, nofollow' },
    ],
  }),
  component: ReviewUnavailablePage,
})

function ReviewUnavailablePage() {
  return (
    <main className="unavailable-page">
      <Container size="narrow" className="unavailable-wrap">
        <section className="unavailable-card">
          <Logo />
          <p className="eyebrow unavailable-pill">
            <span className="eyebrow-dot" />
            Link unavailable
          </p>
          <h1>This review link is not available.</h1>
          <p className="unavailable-lede">
            It may have expired, been turned off by the studio, or the address is incomplete. Ask
            the studio to send a fresh link and you can pick up right where you left off.
          </p>
          <div className="unavailable-note">
            <span className="unavailable-note-dot" aria-hidden="true" />
            <span>Nothing you already sent was lost. Your notes stay with the studio.</span>
          </div>
          <p className="unavailable-foot">
            Open the newest link from the studio, or reply to their message if you need a new one.
          </p>
        </section>
      </Container>
    </main>
  )
}
