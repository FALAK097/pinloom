export type Attrs = Record<string, string | number | boolean | null | undefined>

export interface NodeOpts {
  cls?: string
  text?: string
  attrs?: Attrs
}

export type Child = Node | string | null | undefined | false

export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  opts?: NodeOpts | null,
  children?: Child[],
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag)
  if (opts) {
    if (opts.cls) node.className = opts.cls
    if (opts.text != null) node.textContent = opts.text
    if (opts.attrs) {
      for (const key in opts.attrs) {
        const value = opts.attrs[key]
        if (value == null || value === false) continue
        node.setAttribute(key, value === true ? '' : String(value))
      }
    }
  }
  if (children) {
    for (const child of children) {
      if (child == null || child === false) continue
      node.append(child)
    }
  }
  return node
}

export function button(cls: string, attrs: Attrs | null | undefined, children?: Child[]): HTMLButtonElement {
  return h('button', { cls, attrs: { type: 'button', ...attrs } }, children)
}

export function clear(node: Element): void {
  while (node.firstChild) node.removeChild(node.firstChild)
}

export function setText(node: Element, text: string): void {
  if (node.textContent !== text) node.textContent = text
}

const SVG_NS = 'http://www.w3.org/2000/svg'

const ICONS = {
  chat: 'M4 5h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H9l-5 5v-5H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z',
  plus: 'M12 5v14M5 12h14',
  x: 'M18 6 6 18M6 6l12 12',
  trash: 'M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6',
  check: 'M20 6 9 17l-5-5',
  arrowLeft: 'M19 12H5M12 19l-7-7 7-7',
  arrowRight: 'M5 12h14M12 5l7 7-7 7',
  crosshair: 'M12 2v4M12 18v4M2 12h4M18 12h4M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8',
  send: 'M22 2 11 13M22 2l-7 20-4-9-9-4 20-7Z',
  alert: 'M12 3 2 20h20L12 3ZM12 10v4M12 17h.01',
} as const

export type IconName = keyof typeof ICONS

export function icon(name: IconName, size = 16): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg')
  svg.setAttribute('viewBox', '0 0 24 24')
  svg.setAttribute('width', String(size))
  svg.setAttribute('height', String(size))
  svg.setAttribute('fill', 'none')
  svg.setAttribute('stroke', 'currentColor')
  svg.setAttribute('stroke-width', '2.2')
  svg.setAttribute('stroke-linecap', 'round')
  svg.setAttribute('stroke-linejoin', 'round')
  svg.setAttribute('aria-hidden', 'true')
  svg.setAttribute('focusable', 'false')
  const path = document.createElementNS(SVG_NS, 'path')
  path.setAttribute('d', ICONS[name])
  svg.append(path)
  return svg
}

/** Accepts only hex colors so review data can never inject arbitrary CSS. */
export function safeColor(value: string): string {
  const v = (value || '').trim()
  return /^#(?:[0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(v) ? v : ''
}
