import {
  debug,
  DEFAULT_API,
  fetchReview,
  normalizeOrigin,
  readReviewerName,
  readReviewPassword,
  resolveToken,
  writeReviewPassword,
} from './api'
import { button, h, mascotSvg, setText } from './dom'
import { CSS } from './styles'
import type { PinloomApi, PinloomOptions, ReviewData } from './types'
import { HOST_STYLE, Widget } from './widget'

const VERSION = '1.0.0'

// Captured synchronously while the IIFE runs so auto-init knows where widget.js came from.
const scriptEl = typeof document !== 'undefined' ? (document.currentScript as HTMLScriptElement | null) : null
const scriptOrigin = normalizeOrigin(scriptEl ? scriptEl.src : '')
const autoKey = scriptEl ? scriptEl.getAttribute('data-pinloom-key') || undefined : undefined

interface GateHandle {
  el: HTMLElement
  destroy: () => void
}

let active: Widget | null = null
let gate: GateHandle | null = null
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

function dropGate(): void {
  if (!gate) return
  const handle = gate
  gate = null
  try {
    handle.destroy()
  } catch {
    /* ignore */
  }
}

function focusEl(el: HTMLElement): void {
  try {
    el.focus({ preventScroll: true })
  } catch {
    try {
      el.focus()
    } catch {
      /* ignore */
    }
  }
}

function openGate(apiBase: string, token: string, onUnlock: (data: ReviewData, password: string) => void): GateHandle {
  const host = document.createElement('pinloom-gate')
  host.setAttribute('data-pinloom-gate', '')
  host.style.cssText = HOST_STYLE
  const shadow = host.attachShadow({ mode: 'open' })
  const style = document.createElement('style')
  style.textContent = CSS

  let dead = false
  const close = (): void => {
    if (dead) return
    dead = true
    try {
      host.remove()
    } catch {
      /* ignore */
    }
  }

  const input = h('input', {
    cls: 'pl-input',
    attrs: {
      id: 'pl-gate-password',
      type: 'password',
      autocomplete: 'current-password',
      placeholder: 'Review password',
      'aria-label': 'Review password',
      spellcheck: 'false',
    },
  })
  const error = h('div', { cls: 'pl-error', attrs: { role: 'alert', hidden: true } })
  const submitLabel = h('span', { text: 'Unlock' })
  const submitBtn = button('pl-btn pl-btn-primary pl-full', { type: 'submit' }, [submitLabel])
  const cancelBtn = button('pl-btn pl-btn-ghost pl-full', null, ['Cancel'])

  const form = h(
    'form',
    { cls: 'pl-gate-card', attrs: { role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'pl-gate-title' } },
    [
      h('div', { cls: 'pl-gate-brand' }, [h('span', { cls: 'pl-brandmark' }, [mascotSvg(24)]), 'Pinloom']),
      h('h2', { cls: 'pl-gate-title', attrs: { id: 'pl-gate-title' }, text: 'This review is password protected' }),
      h('p', { cls: 'pl-gate-sub', text: 'Enter the password the studio shared with you to continue.' }),
      h('label', { cls: 'pl-gate-label', attrs: { for: 'pl-gate-password' }, text: 'Review password' }),
      input,
      error,
      h('div', { cls: 'pl-gate-actions' }, [submitBtn, cancelBtn]),
    ],
  )

  let busy = false
  const showError = (message: string): void => {
    error.hidden = false
    setText(error, message)
  }

  cancelBtn.addEventListener('click', () => close())
  form.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' || e.key === 'Esc') {
      e.preventDefault()
      close()
    }
  })
  form.addEventListener('submit', (e) => {
    e.preventDefault()
    if (busy) return
    const password = input.value
    if (!password) {
      showError('Enter the review password.')
      focusEl(input)
      return
    }
    busy = true
    error.hidden = true
    submitBtn.disabled = true
    cancelBtn.disabled = true
    setText(submitLabel, 'Checking...')
    void fetchReview(apiBase, token, password).then((result) => {
      if (dead) return
      busy = false
      submitBtn.disabled = false
      cancelBtn.disabled = false
      setText(submitLabel, 'Unlock')
      if (result.status === 'ok') {
        writeReviewPassword(password)
        close()
        onUnlock(result.data, password)
        return
      }
      if (result.status === 'hidden') {
        close()
        return
      }
      showError(result.status === 'password' ? 'That password did not match. Try again.' : 'Could not check the password. Try again.')
      try {
        input.select()
      } catch {
        /* ignore */
      }
      focusEl(input)
    })
  })

  const root = h('div', { cls: 'pl' }, [h('div', { cls: 'pl-gate' }, [form])])
  shadow.append(style, root)
  document.documentElement.appendChild(host)
  focusEl(input)
  return { el: host, destroy: close }
}

async function init(options?: PinloomOptions): Promise<void> {
  const opts = options || {}
  const runSeq = ++seq
  drop()
  dropGate()
  try {
    if (typeof window === 'undefined' || typeof document === 'undefined' || !document.documentElement) return
    const token = resolveToken(opts.token)
    if (!token) return
    const apiBase = normalizeOrigin(opts.apiBase) || scriptOrigin || DEFAULT_API
    const password = readReviewPassword()
    const result = await fetchReview(apiBase, token, password)
    if (runSeq !== seq) return
    if (result.status === 'password') {
      gate = openGate(apiBase, token, (data, unlockedPassword) => {
        if (runSeq !== seq) return
        gate = null
        try {
          active = new Widget({
            apiBase,
            token,
            password: unlockedPassword,
            review: data.review,
            notes: data.notes,
            reviewerName: readReviewerName(),
          })
        } catch (err) {
          debug('unlock failed', err)
        }
      })
      return
    }
    if (result.status !== 'ok') return
    active = new Widget({
      apiBase,
      token,
      password,
      review: result.data.review,
      notes: result.data.notes,
      reviewerName: readReviewerName(),
    })
  } catch (err) {
    debug('init failed', err)
  }
}

function destroy(): void {
  seq++
  drop()
  dropGate()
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
