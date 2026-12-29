import type { ElementType, HTMLAttributes, ReactNode } from 'react'

type ContainerSize = 'default' | 'wide' | 'narrow'

export type ContainerProps = HTMLAttributes<HTMLElement> & {
  as?: ElementType
  size?: ContainerSize
  children: ReactNode
}

/**
 * Shared page-width wrapper. Header, footer, compare, legal, and app content
 * align to the same 1160px rail and responsive gutter.
 */
export function Container({ as: Tag = 'div', size = 'default', className, children, ...rest }: ContainerProps) {
  const classes = ['container', size !== 'default' ? `container-${size}` : '', className].filter(Boolean).join(' ')
  return (
    <Tag className={classes} {...rest}>
      {children}
    </Tag>
  )
}

export type LandingContainerProps = HTMLAttributes<HTMLElement> & {
  as?: ElementType
  children: ReactNode
}

/**
 * Single top-level container wrapping every section on the landing page so left
 * and right content edges align mathematically from hero through final CTA.
 * Full-bleed background bands inside use SectionBand bleed="surface".
 */
export function LandingContainer({ as: Tag = 'main', className, children, ...rest }: LandingContainerProps) {
  const classes = ['landing-container', className].filter(Boolean).join(' ')
  return (
    <Tag className={classes} {...rest}>
      {children}
    </Tag>
  )
}

export type SectionBandProps = HTMLAttributes<HTMLElement> & {
  bleed?: 'surface' | 'none'
  spacing?: 'default' | 'tight' | 'hero'
  children: ReactNode
}

/**
 * Section wrapper meant to be rendered directly inside LandingContainer.
 * Use bleed="surface" for edge-to-edge #F5F5F4 bands whose inner content still
 * stays locked to the exact same 1160px rail.
 */
export function SectionBand({
  bleed = 'none',
  spacing = 'default',
  className,
  children,
  ...rest
}: SectionBandProps) {
  const classes = [
    spacing === 'hero' ? '' : spacing === 'tight' ? 'section-tight' : 'section',
    bleed === 'surface' ? 'band-bleed' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ')
  return (
    <section className={classes} {...rest}>
      {children}
    </section>
  )
}
