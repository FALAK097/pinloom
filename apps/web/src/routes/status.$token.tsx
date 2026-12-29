import { createFileRoute } from '@tanstack/react-router'
import { useCallback, useEffect, useState, type ReactNode } from 'react'

export const Route = createFileRoute('/status/$token')({
  head: () => ({
    meta: [{ title: 'Review status | Pinloom' }],
  }),
  component: ClientStatusPage,
})

const displayFont = {
  fontFamily: "var(--font-display, 'Bricolage Grotesque Variable', ui-sans-serif, system-ui, sans-serif)",
}
const monoFont = {
  fontFamily: "var(--font-mono, 'Geist Mono Variable', ui-monospace, SFMono-Regular, monospace)",
}

type PublicMessage = {
  id: string
  authorKind: 'client' | 'studio' | 'system'
  authorName: string | null
  body: string
  createdAt: number
}

type PublicNote = {
  id: string
  ordinal: number
  type: string
  text: string
  status: 'OPEN' | 'RESOLVED'
  selector: string | null
  screenshotUrl: string | null
  createdAt: number
  messages: PublicMessage[]
}

type ReviewPayload = {
  review: {
    projectName: string
    clientName: string
    brandColor: string
    badgeVisible: boolean
  }
  notes: PublicNote[]
}

type LoadState = 'loading' | 'ready' | 'invalid' | 'error'

const TYPE_META: Record<string, { label: string; chip: string }> = {
  change: { label: 'Change', chip: 'bg-[#B9D6FF]' },
  copy: { label: 'Copy', chip: 'bg-[#FFE38A]' },
  bug: { label: 'Bug', chip: 'bg-[#FF8F76]' },
  question: { label: 'Question', chip: 'bg-[#DCCBFF]' },
}

const FALLBACK_ACCENT = '#FF5A36'

function safeAccent(value: string | undefined): string {
  return value && /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(value) ? value : FALLBACK_ACCENT
}

function formatWhen(timestamp: number): string {
  if (!Number.isFinite(timestamp)) return ''
  try {
    return new Date(timestamp).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    })
  } catch {
    return ''
  }
}

function PinloomMark({ className = 'h-9 w-9' }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} role="img" aria-label="Pinloom" xmlns="http://www.w3.org/2000/svg">
      <rect width="40" height="40" rx="12" fill="#14151A" />
      <path
        d="M13.5 29.5V15.25C13.5 12.35 15.85 10 18.75 10h1.5c3.04 0 5.5 2.46 5.5 5.5s-2.46 5.5-5.5 5.5h-6.75"
        fill="none"
        stroke="#F7F3EB"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="26.6" cy="26.6" r="3.5" fill="#FF5A36" />
    </svg>
  )
}

function TopBar() {
  return (
    <header className="border-b-[1.5px] border-[#14151A] bg-[#FFFDF8]">
      <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-5 py-4">
        <div className="flex items-center gap-2.5">
          <PinloomMark className="h-8 w-8" />
          <span className="text-lg font-bold leading-none tracking-[-0.04em]" style={displayFont}>
            pinloom
          </span>
        </div>
        <span className="rounded-full border-[1.5px] border-[#14151A] bg-[#F7F3EB] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.1em]">
          Client status
        </span>
      </div>
    </header>
  )
}

function StateCard({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string
  title: string
  children: ReactNode
}) {
  return (
    <main className="min-h-screen bg-[#F7F3EB] text-[#14151A]">
      <TopBar />
      <div className="mx-auto max-w-3xl px-5 py-10 sm:py-14">
        <section className="rounded-[28px] border-[1.5px] border-[#14151A] bg-[#FFFDF8] p-7 shadow-[6px_6px_0_0_#14151A] sm:p-10">
          <p className="inline-flex items-center gap-2 rounded-full border-[1.5px] border-[#14151A] bg-[#FFE38A] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.1em]">
            <span className="inline-block h-2 w-2 rounded-full bg-[#FF5A36]" />
            {eyebrow}
          </p>
          <h1 className="mt-5 text-3xl font-bold leading-[1] tracking-[-0.045em] sm:text-4xl" style={displayFont}>
            {title}
          </h1>
          <div className="mt-4 text-[16px] leading-relaxed text-[#4D4F59]">{children}</div>
        </section>
      </div>
    </main>
  )
}

function LoadingView() {
  return (
    <main className="min-h-screen bg-[#F7F3EB] text-[#14151A]">
      <TopBar />
      <div className="mx-auto max-w-3xl animate-pulse px-5 py-10 sm:py-14">
        <div className="h-44 rounded-[28px] border-[1.5px] border-[#D8D0C1] bg-[#FFFDF8]" />
        <div className="mt-6 h-5 w-24 rounded-full bg-[#E8E1D5]" />
        <div className="mt-4 h-36 rounded-3xl border-[1.5px] border-[#D8D0C1] bg-[#FFFDF8]" />
        <div className="mt-4 h-36 rounded-3xl border-[1.5px] border-[#D8D0C1] bg-[#FFFDF8]" />
        <p className="mt-6 text-center text-sm text-[#797A84]">Loading your review...</p>
      </div>
    </main>
  )
}

function NoteCard({ note, accent }: { note: PublicNote; accent: string }) {
  const meta = TYPE_META[note.type] ?? { label: note.type, chip: 'bg-[#F7F3EB]' }
  const isResolved = note.status === 'RESOLVED'

  return (
    <article className="rounded-3xl border-[1.5px] border-[#14151A] bg-[#FFFDF8] p-5 shadow-[4px_4px_0_0_#14151A] sm:p-6">
      <div className="flex flex-wrap items-center gap-2">
        <span
          className="flex h-7 min-w-7 items-center justify-center rounded-full border-[1.5px] border-[#14151A] px-2 text-xs font-bold text-[#14151A]"
          style={{ backgroundColor: accent }}
        >
          #{note.ordinal}
        </span>
        <span
          className={`rounded-full border-[1.5px] border-[#14151A] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.08em] ${meta.chip}`}
        >
          {meta.label}
        </span>
        <span
          className={`ml-auto rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.08em] ${
            isResolved ? 'bg-[#BFE5CF] text-[#14151A]' : 'bg-[#14151A] text-[#F7F3EB]'
          }`}
        >
          {isResolved ? 'Resolved' : 'Open'}
        </span>
      </div>

      <p className="mt-4 whitespace-pre-wrap break-words text-[16px] leading-relaxed text-[#14151A]">{note.text}</p>

      {note.selector ? (
        <div
          className="mt-3 inline-flex max-w-full items-center rounded-lg border border-[#E8E1D5] bg-[#F7F3EB] px-2.5 py-1 text-xs text-[#4D4F59]"
          style={monoFont}
        >
          <span className="truncate">{note.selector}</span>
        </div>
      ) : null}

      {note.screenshotUrl ? (
        <a
          href={note.screenshotUrl}
          target="_blank"
          rel="noreferrer"
          className="mt-4 block overflow-hidden rounded-2xl border-[1.5px] border-[#14151A] bg-[#F7F3EB] transition-transform hover:-translate-y-0.5 hover:shadow-[3px_3px_0_0_#14151A]"
          aria-label="Open full page screenshot in a new tab"
        >
          <img
            src={note.screenshotUrl}
            alt={`Page screenshot for note ${note.ordinal}`}
            loading="lazy"
            className="block max-h-[420px] w-full object-cover object-top"
          />
          <span className="flex items-center justify-between gap-3 border-t-[1.5px] border-[#14151A] bg-[#FFFDF8] px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#4D4F59]">
            <span>Captured with this note</span>
            <span className="text-[#14151A]">Open full size</span>
          </span>
        </a>
      ) : null}

      {note.messages.length > 0 ? (
        <div className="mt-5 space-y-2.5 border-t border-dashed border-[#D8D0C1] pt-4">
          {note.messages.map((message) => {
            if (message.authorKind === 'system') {
              return (
                <p
                  key={message.id}
                  className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#797A84]"
                >
                  {message.body}
                  {message.createdAt ? ` - ${formatWhen(message.createdAt)}` : ''}
                </p>
              )
            }
            const isStudio = message.authorKind === 'studio'
            return (
              <div
                key={message.id}
                className={`rounded-2xl border-[1.5px] px-3.5 py-2.5 ${
                  isStudio ? 'border-[#14151A] bg-[#E5EFFF]' : 'border-[#E8E1D5] bg-[#F7F3EB]'
                }`}
              >
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#4D4F59]">
                  {isStudio ? message.authorName || 'Studio' : message.authorName || 'You'}
                </p>
                <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-relaxed text-[#14151A]">
                  {message.body}
                </p>
                <p className="mt-1 text-[11px] text-[#797A84]">{formatWhen(message.createdAt)}</p>
              </div>
            )
          })}
        </div>
      ) : null}
    </article>
  )
}

function SectionHeading({ label, count, tone }: { label: string; count: number; tone: string }) {
  return (
    <div className="mb-4 flex items-center gap-2.5">
      <h2 className="text-xl font-bold tracking-[-0.035em]" style={displayFont}>
        {label}
      </h2>
      <span
        className={`flex h-6 min-w-6 items-center justify-center rounded-full border-[1.5px] border-[#14151A] px-1.5 text-xs font-bold ${tone}`}
      >
        {count}
      </span>
    </div>
  )
}

function ClientStatusPage() {
  const { token } = Route.useParams()
  const [state, setState] = useState<LoadState>('loading')
  const [data, setData] = useState<ReviewPayload | null>(null)

  const load = useCallback(
    async (signal?: AbortSignal) => {
      setState('loading')
      try {
        const response = await fetch(`/api/v1/review?token=${encodeURIComponent(token)}`, {
          signal,
          headers: { Accept: 'application/json' },
        })
        if (response.status === 404) {
          setData(null)
          setState('invalid')
          return
        }
        if (!response.ok) {
          setState('error')
          return
        }
        const payload = (await response.json()) as ReviewPayload
        if (!payload || typeof payload !== 'object' || !payload.review || !Array.isArray(payload.notes)) {
          setState('error')
          return
        }
        setData(payload)
        setState('ready')
      } catch {
        if (signal?.aborted) return
        setState('error')
      }
    },
    [token],
  )

  useEffect(() => {
    const controller = new AbortController()
    void load(controller.signal)
    return () => controller.abort()
  }, [load])

  if (state === 'loading') return <LoadingView />

  if (state === 'invalid') {
    return (
      <StateCard eyebrow="Link unavailable" title="This review link is not available.">
        <p>
          It may have expired, been turned off by the studio, or the address is incomplete. Ask the studio
          to send a fresh link and you can pick up right where you left off.
        </p>
      </StateCard>
    )
  }

  if (state === 'error' || !data) {
    return (
      <StateCard eyebrow="Connection issue" title="We could not load this review.">
        <p>Check your connection and try again. Your notes are safe with the studio.</p>
        <button
          type="button"
          onClick={() => void load()}
          className="mt-6 inline-flex min-h-11 items-center justify-center rounded-full border-[1.5px] border-[#14151A] bg-[#FF5A36] px-5 py-2.5 text-sm font-semibold text-[#14151A] shadow-[3px_3px_0_0_#14151A] transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5"
        >
          Try again
        </button>
      </StateCard>
    )
  }

  const accent = safeAccent(data.review.brandColor)
  const openNotes = data.notes.filter((note) => note.status !== 'RESOLVED')
  const resolvedNotes = data.notes.filter((note) => note.status === 'RESOLVED')
  const total = data.notes.length

  return (
    <main className="min-h-screen bg-[#F7F3EB] text-[#14151A]">
      <TopBar />
      <div className="mx-auto max-w-3xl px-5 py-8 sm:py-12">
        <section className="relative overflow-hidden rounded-[28px] border-[1.5px] border-[#14151A] bg-[#FFFDF8] p-7 shadow-[6px_6px_0_0_#14151A] sm:p-9">
          <div aria-hidden="true" className="absolute inset-x-0 top-0 h-2.5" style={{ backgroundColor: accent }} />
          <p className="mt-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#797A84]">
            Review status
          </p>
          <h1
            className="mt-2 break-words text-4xl font-bold leading-[0.98] tracking-[-0.045em] sm:text-5xl"
            style={displayFont}
          >
            {data.review.projectName}
          </h1>
          <p className="mt-3 max-w-xl text-[17px] leading-relaxed text-[#4D4F59]">
            Hi {data.review.clientName}. Here is everything you sent, and where each note stands right now.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-2 rounded-full border-[1.5px] border-[#14151A] bg-[#FFE38A] px-3.5 py-1.5 text-sm font-semibold">
              <span className="font-bold">{openNotes.length}</span> open
            </span>
            <span className="inline-flex items-center gap-2 rounded-full border-[1.5px] border-[#14151A] bg-[#BFE5CF] px-3.5 py-1.5 text-sm font-semibold">
              <span className="font-bold">{resolvedNotes.length}</span> resolved
            </span>
            <span className="inline-flex items-center gap-2 rounded-full border-[1.5px] border-[#D8D0C1] bg-[#F7F3EB] px-3.5 py-1.5 text-sm font-medium text-[#4D4F59]">
              <span className="font-bold text-[#14151A]">{total}</span> total
            </span>
            <button
              type="button"
              onClick={() => void load()}
              className="ml-auto inline-flex min-h-10 items-center justify-center gap-2 rounded-full border-[1.5px] border-[#14151A] bg-[#FFFDF8] px-4 py-2 text-sm font-semibold transition-transform hover:-translate-y-0.5 hover:shadow-[3px_3px_0_0_#14151A]"
            >
              Refresh
            </button>
          </div>
        </section>

        {total === 0 ? (
          <section className="mt-8 rounded-3xl border-[1.5px] border-dashed border-[#D8D0C1] bg-[#FFFDF8] px-6 py-12 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border-[1.5px] border-[#14151A] bg-[#FFE38A]">
              <PinloomMark className="h-7 w-7" />
            </div>
            <h2 className="mt-4 text-2xl font-bold tracking-[-0.035em]" style={displayFont}>
              No notes yet
            </h2>
            <p className="mx-auto mt-2 max-w-sm text-[15px] leading-relaxed text-[#4D4F59]">
              When you send feedback from the review link, every note shows up here with its status.
            </p>
          </section>
        ) : null}

        {openNotes.length > 0 ? (
          <section className="mt-9">
            <SectionHeading label="Open" count={openNotes.length} tone="bg-[#FFE38A]" />
            <div className="space-y-4">
              {openNotes.map((note) => (
                <NoteCard key={note.id} note={note} accent={accent} />
              ))}
            </div>
          </section>
        ) : null}

        {resolvedNotes.length > 0 ? (
          <section className="mt-9">
            <SectionHeading label="Resolved" count={resolvedNotes.length} tone="bg-[#BFE5CF]" />
            <div className="space-y-4">
              {resolvedNotes.map((note) => (
                <NoteCard key={note.id} note={note} accent={accent} />
              ))}
            </div>
          </section>
        ) : null}

        <footer className="mt-12 flex items-center justify-center gap-2 pb-4 text-xs text-[#797A84]">
          <PinloomMark className="h-4 w-4" />
          <span>Powered by Pinloom. This page updates as the studio works through your notes.</span>
        </footer>
      </div>
    </main>
  )
}
