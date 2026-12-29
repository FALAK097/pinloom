import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/review-unavailable')({
  component: ReviewUnavailablePage,
})

const displayFont = {
  fontFamily: "var(--font-display, 'Bricolage Grotesque Variable', ui-sans-serif, system-ui, sans-serif)",
}

function PinloomMark() {
  return (
    <svg viewBox="0 0 40 40" className="h-9 w-9" role="img" aria-label="Pinloom" xmlns="http://www.w3.org/2000/svg">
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

function ReviewUnavailablePage() {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#F7F3EB] px-5 py-16 text-[#14151A]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 top-8 h-72 w-72 rounded-full bg-[#FFE38A] opacity-70 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 bottom-0 h-80 w-80 rounded-full bg-[#DCCBFF] opacity-60 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-10 hidden -translate-x-1/2 rotate-[-4deg] rounded-full border-[1.5px] border-[#14151A] bg-[#BFE5CF] px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#14151A] md:block"
      >
        Pinloom client review
      </div>

      <section className="relative w-full max-w-lg rounded-[28px] border-[1.5px] border-[#14151A] bg-[#FFFDF8] p-8 shadow-[6px_6px_0_0_#14151A] sm:p-10">
        <div className="flex items-center gap-2.5">
          <PinloomMark />
          <span className="text-xl font-bold leading-none tracking-[-0.04em]" style={displayFont}>
            pinloom
          </span>
        </div>

        <p className="mt-8 inline-flex items-center gap-2 rounded-full border-[1.5px] border-[#14151A] bg-[#FFE38A] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.1em]">
          <span className="inline-block h-2 w-2 rounded-full bg-[#FF5A36]" />
          Link unavailable
        </p>

        <h1
          className="mt-5 text-4xl font-bold leading-[0.98] tracking-[-0.045em] sm:text-[2.9rem]"
          style={displayFont}
        >
          This review link is not available.
        </h1>

        <p className="mt-4 text-[17px] leading-relaxed text-[#4D4F59]">
          It may have expired, been turned off by the studio, or the address is incomplete. Ask the studio
          to send a fresh link and you can pick up right where you left off.
        </p>

        <div className="mt-7 flex items-start gap-3 rounded-2xl border-[1.5px] border-dashed border-[#D8D0C1] bg-[#F7F3EB] px-4 py-3.5 text-sm leading-relaxed text-[#4D4F59]">
          <span className="mt-1 inline-block h-2.5 w-2.5 flex-none rounded-full bg-[#2F49FF]" />
          <span>Nothing you already sent was lost. Your notes stay with the studio.</span>
        </div>

        <p className="mt-7 text-xs text-[#797A84]">
          Open the newest link from the studio, or reply to their message if you need a new one.
        </p>
      </section>
    </main>
  )
}
