import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useState } from 'react'

import { Container } from '../components/Container'
import { SiteFooter } from '../components/SiteFooter'
import { SiteHeader } from '../components/SiteHeader'
import { breadcrumbSchema, buildHead, graphSchema, webPageSchema } from '../lib/seo'

const TITLE = 'Website QA Checklist · Free Interactive Tool · Pinloom'
const DESCRIPTION =
  'Free pre-launch website QA checklist for web studios. Tick off content, links, responsive layout, forms, accessibility, and performance items in your browser.'

const CHECKLIST = [
  {
    group: 'Content and links',
    items: [
      'No lorem ipsum, placeholder names, or test prices',
      'Navigation, footer, and CTA links go to the intended page',
      'Meta titles and descriptions are filled in on key pages',
      'Open Graph image and favicon load when sharing a link',
      'Alt text is present on meaningful images',
    ],
  },
  {
    group: 'Layout and responsiveness',
    items: [
      'Checked at 1440px, 1024px, 768px, and 390px widths',
      'No horizontal scrolling, overlapping text, or clipped buttons',
      'Images keep aspect ratio and do not stretch',
      'Long headlines and URLs wrap without breaking layout',
      'Mobile tap targets are comfortably tappable',
    ],
  },
  {
    group: 'Forms and functionality',
    items: [
      'Every form submits and shows success and error states',
      'Required fields and validation messages work',
      'Buttons have visible hover and focus states',
      'Analytics and conversion events fire once',
      '404 and error pages look intentional',
    ],
  },
  {
    group: 'Accessibility and performance',
    items: [
      'Keyboard navigation reaches every control in order',
      'Text and background contrast meets WCAG AA',
      'Images are compressed and lazy-loaded below the fold',
      'Page loads cleanly on a real phone',
      'No console errors on key pages',
    ],
  },
] as const

const STORAGE_KEY = 'pinloom_qa_checklist_v1'

export const Route = createFileRoute('/tools/website-qa-checklist')({
  head: () =>
    buildHead({
      title: TITLE,
      description: DESCRIPTION,
      path: '/tools/website-qa-checklist',
      jsonLd: graphSchema([
        webPageSchema({ name: TITLE, description: DESCRIPTION, path: '/tools/website-qa-checklist' }),
        breadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'Tools', path: '/tools' },
          { name: 'Website QA checklist', path: '/tools/website-qa-checklist' },
        ]),
      ]),
    }),
  component: QaChecklistPage,
})

function QaChecklistPage() {
  const [checked, setChecked] = useState<Record<string, boolean>>({})
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, unknown>
        const next: Record<string, boolean> = {}
        for (const [key, value] of Object.entries(parsed)) {
          if (value === true) next[key] = true
        }
        setChecked(next)
      }
    } catch {
      // ignore storage errors
    }
    setLoaded(true)
  }, [])

  useEffect(() => {
    if (!loaded) return
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(checked))
    } catch {
      // ignore storage errors
    }
  }, [checked, loaded])

  const total = CHECKLIST.reduce((sum, group) => sum + group.items.length, 0)
  const done = Object.values(checked).filter(Boolean).length
  const percent = total > 0 ? Math.round((done / total) * 100) : 0

  function toggle(key: string) {
    setChecked((current) => ({ ...current, [key]: !current[key] }))
  }

  function reset() {
    setChecked({})
  }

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
            Free tool
          </p>
          <h1>Website QA checklist.</h1>
          <p className="legal-updated">
            {done} of {total} complete ({percent}%). Progress is saved only in this browser.
          </p>
          <div className="legal-body">
            <div style={{ height: 10, background: '#EFECE9', borderRadius: 999, overflow: 'hidden', marginBottom: 24 }}>
              <div
                style={{
                  width: `${percent}%`,
                  height: '100%',
                  background: '#E54D2E',
                  transition: 'width 180ms ease',
                }}
              />
            </div>
            {CHECKLIST.map((group) => (
              <section key={group.group}>
                <h2>{group.group}</h2>
                <ul style={{ listStyle: 'none', paddingLeft: 0 }}>
                  {group.items.map((item) => {
                    const key = `${group.group}:${item}`
                    const isChecked = Boolean(checked[key])
                    return (
                      <li key={item} style={{ marginBottom: 10 }}>
                        <label style={{ display: 'flex', alignItems: 'flex-start', gap: 10, cursor: 'pointer' }}>
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggle(key)}
                            style={{ marginTop: 4, accentColor: '#E54D2E' }}
                          />
                          <span style={{ textDecoration: isChecked ? 'line-through' : 'none', color: isChecked ? '#78716B' : undefined }}>
                            {item}
                          </span>
                        </label>
                      </li>
                    )
                  })}
                </ul>
              </section>
            ))}
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 24 }}>
              <button type="button" className="btn btn-secondary" onClick={reset}>
                Reset checklist
              </button>
              <a className="btn btn-primary" href="/signup">
                Collect feedback with Pinloom
              </a>
            </div>
            <p style={{ marginTop: 24 }}>
              Want the written version? Read the{' '}
              <a href="/blog/website-qa-checklist" className="text-link">
                website QA guide
              </a>
              .
            </p>
          </div>
        </Container>
      </main>
      <SiteFooter />
    </div>
  )
}
