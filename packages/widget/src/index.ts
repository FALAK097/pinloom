import { debug, DEFAULT_API, fetchReview, normalizeOrigin, readReviewerName, resolveToken } from './api'
import type { PinloomApi, PinloomOptions } from './types'
import { Widget } from './widget'

const VERSION = '1.0.0'

// Captured synchronously while the IIFE runs so auto-init knows where widget.js came from.
const scriptEl = typeof document !== 'undefined' ? (document.currentScript as HTMLScriptElement | null) : null
const scriptOrigin = normalizeOrigin(scriptEl ? scriptEl.src : '')
const autoKey = scriptEl ? scriptEl.getAttribute('data-pinloom-key') || undefined : undefined

let active: Widget | null = null
let seq = 0

function drop(): void {
  if (!active) return
  try {
    active.destroy()
  } catch {
    /* never surface teardown errors to the host page */
  }
  active = null
}

async function init(options?: PinloomOptions): Promise<void> {
  const opts = options || {}
  const runSeq = ++seq
  drop()
  try {
    if (typeof window === 'undefined' || typeof document === 'undefined' || !document.documentElement) return
    const token = resolveToken(opts.token)
    if (!token) return
    const apiBase = normalizeOrigin(opts.apiBase) || scriptOrigin || DEFAULT_API
    const data = await fetchReview(apiBase, token)
    if (!data || runSeq !== seq) return
    active = new Widget({
      apiBase,
      token,
      review: data.review,
      notes: data.notes,
      reviewerName: readReviewerName(),
    })
  } catch (err) {
    debug('init failed', err)
  }
}

function destroy(): void {
  seq++
  drop()
}

function install(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return
  const w = window as unknown as { Pinloom?: PinloomApi }
  try {
    if (w.Pinloom && typeof w.Pinloom.destroy === 'function') w.Pinloom.destroy()
  } catch {
    /* ignore */
  }
  const api: PinloomApi = { init, destroy, version: VERSION }
  w.Pinloom = api
  // Auto-init. Review tokens are the only gate; without one init returns before touching the DOM.
  void init({ key: autoKey })
}

install()
