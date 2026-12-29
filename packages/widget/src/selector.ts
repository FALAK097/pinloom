import type { SelectorQuality, TargetRect, TargetSnapshot } from './types'

const SKIP_TAGS = new Set([
  'HTML',
  'BODY',
  'SCRIPT',
  'STYLE',
  'HEAD',
  'LINK',
  'META',
  'NOSCRIPT',
  'TITLE',
  'TEMPLATE',
  'BASE',
  'BR',
  'WBR',
])

const ICONLIKE = new Set([
  'SPAN',
  'I',
  'SVG',
  'PATH',
  'IMG',
  'PICTURE',
  'USE',
  'G',
  'CIRCLE',
  'RECT',
  'LINE',
  'POLYLINE',
  'POLYGON',
  'B',
  'STRONG',
  'EM',
  'SMALL',
])

const INTERACTIVE =
  'button,a[href],label,summary,[role="button"],[role="link"],[role="tab"],[role="menuitem"],[role="checkbox"],[role="radio"],[data-testid],[data-pinloom-id],input,select,textarea'

const LANDMARKS = new Set(['MAIN', 'HEADER', 'FOOTER', 'NAV', 'ASIDE', 'DIALOG'])

const MAX_SELECTOR = 200
const MAX_ATTR = 80

const UTILITY_CLASS =
  /^(flex|grid|block|inline|hidden|relative|absolute|fixed|sticky|static|container|row|col|wrapper|inner|content|clearfix|sr-only|truncate|italic|underline|uppercase|lowercase|capitalize|antialiased|transition|rounded|shadow|border|ring|outline|divide|space|gap|justify|items|self|order|basis|grow|shrink|font|leading|tracking|text|bg|from|via|to|p|px|py|pt|pb|pl|pr|m|mx|my|mt|mb|ml|mr|w|h|min-w|min-h|max-w|max-h|z|opacity|cursor|select|pointer-events|translate|scale|rotate|skew|origin|duration|delay|ease|animate|inset|top|right|bottom|left|overflow|object|align|whitespace|break|list|decoration|indent|table|aspect|columns|float|clear|isolation|mix-blend|backdrop|filter|brightness|contrast|grayscale|invert|saturate|sepia|blur|drop-shadow)(-|$)/i

const GENERATED_ID =
  /^(radix|headless|mui|react|ember|yui|ext-gen|j_id|downshift|rc-|ant-|el-id|cdk-|mat-|svelte|ng-|uid|auto|gen)([-_]|$)/i

/**
 * Climb from decorative or icon-only nodes to the meaningful control they sit in.
 * Plain text nodes and normal elements are kept as clicked.
 */
function refine(start: Element): Element {
  let cur = start
  for (let i = 0; i < 5; i++) {
    const tag = cur.tagName.toUpperCase()
    if (!ICONLIKE.has(tag)) break
    const parent = cur.parentElement
    if (!parent || SKIP_TAGS.has(parent.tagName)) break
    const isSvg = cur.namespaceURI === 'http://www.w3.org/2000/svg'
    const selfText = (cur.textContent || '').trim()
    if (parent.matches(INTERACTIVE)) {
      cur = parent
      break
    }
    if (isSvg || tag === 'IMG' || tag === 'PICTURE' || !selfText) {
      cur = parent
      continue
    }
    break
  }
  const interactiveTags = cur.tagName === 'INPUT' || cur.tagName === 'TEXTAREA' || cur.tagName === 'SELECT'
  if (interactiveTags || cur.tagName === 'IMG' || LANDMARKS.has(cur.tagName.toUpperCase())) return cur
  if (cur.matches(INTERACTIVE)) return cur
  if (!(cur.textContent || '').trim()) {
    const hit = cur.parentElement ? cur.parentElement.closest(INTERACTIVE) : null
    if (hit && !SKIP_TAGS.has(hit.tagName)) return hit
  }
  return cur
}

export function pickTarget(start: Element | null): Element | null {
  if (!start || start.nodeType !== 1) return null
  if (SKIP_TAGS.has(start.tagName.toUpperCase())) return null
  try {
    if (start.closest('pinloom-widget')) return null
  } catch {
    /* ignore */
  }
  const el = refine(start)
  if (SKIP_TAGS.has(el.tagName.toUpperCase())) return null
  if (el === document.documentElement || el === document.body) return null
  return el
}

function escapeIdent(value: string): string {
  try {
    const css = (window as unknown as { CSS?: { escape?: (v: string) => string } }).CSS
    if (css && typeof css.escape === 'function') return css.escape(value)
  } catch {
    /* ignore */
  }
  return value.replace(/[^A-Za-z0-9_-]/g, (ch) => '\\' + ch).replace(/^(-?)(\d)/, (_m, dash: string, digit: string) => dash + '\\3' + digit + ' ')
}

function escapeAttr(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\a ').replace(/\r/g, '\\d ')
}

function isUnique(selector: string, el: Element): boolean {
  try {
    const found = document.querySelectorAll(selector)
    return found.length === 1 && found[0] === el
  } catch {
    return false
  }
}

function stableId(id: string): boolean {
  if (!id || id.length > 40) return false
  if (!/^[A-Za-z][A-Za-z0-9_-]*$/.test(id)) return false
  if (GENERATED_ID.test(id)) return false
  if (/\d/.test(id) && /[-_][0-9a-f]{6,}$/i.test(id)) return false
  if (/^[0-9a-f]{8,}$/i.test(id)) return false
  if (/^\d+$/.test(id)) return false
  if (/\d{5,}/.test(id)) return false
  return true
}

function stableClass(name: string): boolean {
  if (!name || name.length > 36) return false
  if (!/^[A-Za-z_][A-Za-z0-9_-]*$/.test(name)) return false
  if (/[-_][a-f0-9]{5,}$/i.test(name)) return false
  if (/^(css|sc|jsx|svelte|emotion|styled|chakra|astro|v|_)[-_]?[0-9a-z]{4,}$/i.test(name)) return false
  if (/^(is-|has-|js-)/i.test(name)) return false
  if (/^(active|open|show|shown|hidden|selected|focus|focused|hover|disabled|visible|in|fade|collapse|collapsed|expanded|current|loaded|checked|error|valid|invalid)$/i.test(name)) return false
  if (/\d{3,}/.test(name)) return false
  if (UTILITY_CLASS.test(name)) return false
  return true
}

export interface SelectorResult {
  selector: string
  quality: SelectorQuality
}

/** Builds the most stable unique selector we can, capped at 200 characters. */
export function buildSelector(el: Element): SelectorResult {
  const tag = el.tagName.toLowerCase()

  // 1. Unique, human-authored id.
  const id = el.getAttribute('id') || ''
  if (stableId(id)) {
    const sel = '#' + escapeIdent(id)
    if (sel.length <= MAX_SELECTOR && isUnique(sel, el)) return { selector: sel, quality: 'stable' }
  }

  // 2. Test hooks.
  for (const attr of ['data-testid', 'data-pinloom-id']) {
    const value = (el.getAttribute(attr) || '').trim()
    if (!value || value.length > MAX_ATTR) continue
    const sel = '[' + attr + '="' + escapeAttr(value) + '"]'
    if (sel.length <= MAX_SELECTOR && isUnique(sel, el)) return { selector: sel, quality: 'stable' }
  }

  // 3. Unique landmark or heading.
  if (LANDMARKS.has(el.tagName.toUpperCase()) && isUnique(tag, el)) return { selector: tag, quality: 'semantic' }

  // 4. Accessible or form semantics.
  for (const attr of ['aria-label', 'name', 'alt']) {
    const value = (el.getAttribute(attr) || '').trim()
    if (!value || value.length > MAX_ATTR) continue
    const sel = tag + '[' + attr + '="' + escapeAttr(value) + '"]'
    if (sel.length <= MAX_SELECTOR && isUnique(sel, el)) return { selector: sel, quality: 'semantic' }
  }

  // 5. Stable, non-utility classes. One class first, then pairs.
  const classes: string[] = []
  for (const name of Array.from(el.classList)) {
    if (stableClass(name)) classes.push(name)
    if (classes.length >= 4) break
  }
  for (const name of classes) {
    const sel = tag + '.' + escapeIdent(name)
    if (sel.length <= MAX_SELECTOR && isUnique(sel, el)) return { selector: sel, quality: 'stable' }
  }
  for (let i = 0; i < classes.length; i++) {
    for (let j = i + 1; j < classes.length; j++) {
      const sel = tag + '.' + escapeIdent(classes[i]) + '.' + escapeIdent(classes[j])
      if (sel.length <= MAX_SELECTOR && isUnique(sel, el)) return { selector: sel, quality: 'stable' }
    }
  }

  // 6. Shortest unique ancestor path using structural steps.
  const parts: string[] = []
  let cur: Element | null = el
  let depth = 0
  while (cur && cur.nodeType === 1 && cur !== document.documentElement && depth < 16) {
    let seg = cur.tagName.toLowerCase()
    const parent: Element | null = cur.parentElement
    if (parent) {
      let sameTag = 0
      for (const sib of Array.from(parent.children)) {
        if (sib.tagName === cur.tagName) sameTag++
      }
      if (sameTag > 1) {
        let index = 1
        let sib = cur.previousElementSibling
        while (sib) {
          if (sib.tagName === cur.tagName) index++
          sib = sib.previousElementSibling
        }
        seg += ':nth-of-type(' + index + ')'
      }
    }
    parts.unshift(seg)
    depth++
    const sel = parts.join(' > ')
    if (sel.length > MAX_SELECTOR) break
    if (isUnique(sel, el)) return { selector: sel, quality: depth <= 5 ? 'path' : 'fragile' }
    cur = parent
  }

  let sel = parts.join(' > ')
  while (parts.length > 1 && sel.length > MAX_SELECTOR) {
    parts.shift()
    sel = parts.join(' > ')
  }
  if (!sel) sel = tag
  if (sel.length > MAX_SELECTOR) sel = sel.slice(0, MAX_SELECTOR)
  return { selector: sel, quality: 'fragile' }
}

function roundRect(rect: DOMRect | { left: number; top: number; width: number; height: number }): TargetRect {
  return {
    x: Math.round(rect.left),
    y: Math.round(rect.top),
    width: Math.round(rect.width),
    height: Math.round(rect.height),
  }
}

function extractText(el: Element): string {
  const tag = el.tagName.toUpperCase()
  let text = ''
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
    // Never read .value. Labels, placeholder, aria-label and name are safe.
    text = el.getAttribute('aria-label') || el.getAttribute('placeholder') || el.getAttribute('name') || ''
    const id = el.getAttribute('id')
    if (id) {
      try {
        const label = document.querySelector('label[for="' + escapeAttr(id) + '"]')
        if (label) text = (label.textContent || '') + ' ' + text
      } catch {
        /* ignore */
      }
    }
  } else {
    try {
      text = (el as HTMLElement).innerText || el.textContent || ''
    } catch {
      text = el.textContent || ''
    }
    if (!text.trim()) text = el.getAttribute('aria-label') || el.getAttribute('alt') || el.getAttribute('title') || ''
  }
  return text.replace(/\s+/g, ' ').trim().slice(0, 300)
}

function extractHtml(el: Element): string {
  try {
    const clone = el.cloneNode(true) as Element
    const scrub = (node: Element): void => {
      node.removeAttribute('value')
      node.removeAttribute('checked')
      node.removeAttribute('selected')
      if (node.tagName === 'TEXTAREA') node.textContent = ''
    }
    scrub(clone)
    for (const node of Array.from(clone.querySelectorAll('input,textarea,select'))) scrub(node)
    return clone.outerHTML.slice(0, 1200)
  } catch {
    return ''
  }
}

export function snapshotTarget(el: Element): TargetSnapshot {
  const { selector, quality } = buildSelector(el)
  return {
    selector,
    selectorQuality: quality,
    targetText: extractText(el),
    targetHtml: extractHtml(el),
    tag: el.tagName.toLowerCase(),
    rect: roundRect(el.getBoundingClientRect()),
  }
}
