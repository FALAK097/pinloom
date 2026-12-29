import { Link } from '@tanstack/react-router'
import { BlocksAvatar } from '@winkfold/avatars/blocks'

export const PINLOOM_MASCOT_AVATAR = 'blocks/bright-eyed' as const
export const PINLOOM_MASCOT_COLORS = ['#E54D2E']

export const STUDIO_AVATAR_COLORS = ['#E54D2E', '#F59E0B', '#12A150', '#0EA5E9', '#141312']

type LogoMarkProps = {
  className?: string
  size?: number
  interactive?: boolean
  tone?: 'ink' | 'paper' | 'coral'
}

export function LogoMark({ className = '', size, interactive = true }: LogoMarkProps) {
  const pixelSize = size ?? (className ? 64 : 32)
  const wrapperStyle = size != null || !className ? { width: pixelSize, height: pixelSize } : undefined

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center leading-none ${className}`}
      style={wrapperStyle}
      aria-label="Pinloom mascot"
      role="img"
    >
      <BlocksAvatar
        avatar={PINLOOM_MASCOT_AVATAR}
        colors={PINLOOM_MASCOT_COLORS}
        size={pixelSize}
        shape="auto"
        motion="hover"
        interactive={interactive}
        style={{ width: '100%', height: '100%', display: 'block' }}
      />
    </span>
  )
}

type LogoProps = {
  className?: string
  markClassName?: string
  wordClassName?: string
  size?: number
  interactive?: boolean
  tone?: 'ink' | 'paper'
  asLink?: boolean
}

export function Logo({
  className = '',
  markClassName = '',
  wordClassName = '',
  size = 30,
  interactive = true,
  asLink = true,
}: LogoProps) {
  const inner = (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <LogoMark
        className={markClassName}
        size={markClassName ? undefined : size}
        interactive={interactive}
      />
      <span
        className={`font-display text-[1.28rem] font-medium leading-none tracking-[-0.03em] text-ink ${wordClassName}`}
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
