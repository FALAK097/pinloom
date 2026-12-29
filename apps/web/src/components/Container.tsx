import type { ElementType, HTMLAttributes, ReactNode } from 'react'

type ContainerSize = 'default' | 'wide' | 'narrow'

export type ContainerProps = HTMLAttributes<HTMLElement> & {
  as?: ElementType
  size?: ContainerSize
  children: ReactNode
}

/**
 * Shared page-width wrapper. Every landing, marketing, legal, and app section
 * should render its content through this component so gutters and alignment
 * stay identical across the product.
 */
export function Container({ as: Tag = 'div', size = 'default', className, children, ...rest }: ContainerProps) {
  const classes = ['container', size !== 'default' ? `container-${size}` : '', className].filter(Boolean).join(' ')
  return (
    <Tag className={classes} {...rest}>
      {children}
    </Tag>
  )
}
