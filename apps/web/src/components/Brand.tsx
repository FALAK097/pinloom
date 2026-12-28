import { Link } from '@tanstack/react-router'

type LogoMarkProps = {
  className?: string
  tone?: 'ink' | 'paper' | 'coral'
}

export function LogoMark({ className, tone = 'ink' }: LogoMarkProps) {
  const bg = tone === 'ink' ? '#14151A' : tone === 'coral' ? '#FF5A36' : '#F7F3EB'
  const stroke = tone === 'paper' ? '#14151A' : '#F7F3EB'

  return (
    <svg
      viewBox="0 0 40 40"
      className={className}
      role="img"
      aria-label="Pinloom mark"
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect width="40" height="40" rx="12" fill={bg} />
      <path
        d="M13.5 29.5V15.25C13.5 12.35 15.85 10 18.75 10h1.5c3.04 0 5.5 2.46 5.5 5.5s-2.46 5.5-5.5 5.5h-6.75"
        fill="none"
        stroke={stroke}
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="26.6" cy="26.6" r="3.5" fill={tone === 'coral' ? '#14151A' : '#FF5A36'} />
    </svg>
  )
}

type LogoProps = {
  className?: string
  markClassName?: string
  wordClassName?: string
  tone?: 'ink' | 'paper'
  asLink?: boolean
}

export function Logo({
  className = '',
  markClassName = 'h-8 w-8',
  wordClassName = '',
  tone = 'ink',
  asLink = true,
}: LogoProps) {
  const inner = (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <LogoMark className={markClassName} tone={tone === 'paper' ? 'paper' : 'ink'} />
      <span
        className={`font-display text-[1.45rem] font-bold leading-none tracking-[-0.045em] ${
          tone === 'paper' ? 'text-paper' : 'text-ink'
        } ${wordClassName}`}
      >
        pinloom
      </span>
    </span>
  )

  if (!asLink) return inner

  return (
    <Link to="/" aria-label="Pinloom home" className="inline-flex rounded-lg focus-visible:outline-2">
      {inner}
    </Link>
  )
}
