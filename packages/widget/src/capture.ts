import { domToJpeg } from 'modern-screenshot'

type CaptureWindow = Window & { __pinloomScreenshot?: (apiBase: string, token: string, password?: string) => Promise<string | null> }

async function nextFrame(): Promise<void> {
  await new Promise<void>((resolve) => {
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(() => resolve())
    else window.setTimeout(resolve, 16)
  })
}

async function upload(apiBase: string, token: string, blob: Blob, password?: string): Promise<string | null> {
  try {
    const headers: Record<string, string> = { 'Content-Type': 'image/jpeg' }
    if (password) headers['X-Pinloom-Review-Password'] = password
    const res = await fetch(apiBase + '/api/v1/review/screenshot?token=' + encodeURIComponent(token), {
      method: 'POST',
      headers,
      body: blob,
      mode: 'cors',
      credentials: 'omit',
      cache: 'no-store',
    })
    if (!res.ok) return null
    const data = (await res.json()) as { screenshotKey?: unknown }
    return typeof data.screenshotKey === 'string' && data.screenshotKey ? data.screenshotKey : null
  } catch {
    return null
  }
}

;(window as CaptureWindow).__pinloomScreenshot = async (apiBase, token, password) => {
  const host = document.querySelector('pinloom-widget') as HTMLElement | null
  const previous = host ? host.style.getPropertyValue('visibility') : ''
  const previousPriority = host ? host.style.getPropertyPriority('visibility') : ''
  if (host) host.style.setProperty('visibility', 'hidden', 'important')
  await nextFrame()
  await nextFrame()
  try {
    const width = Math.max(320, Math.floor(window.innerWidth || document.documentElement.clientWidth || 1280))
    const height = Math.max(
      width === window.innerWidth ? window.innerHeight : 800,
      Math.floor(Math.max(document.documentElement.scrollHeight || 0, document.body.scrollHeight || 0, 800)),
    )
    const cappedHeight = Math.min(height, 4800)
    const scale = Math.max(0.32, Math.min(1, 1440 / width, 2600 / cappedHeight))
    const dataUrl = await domToJpeg(document.body, {
      width,
      height: cappedHeight,
      scale,
      quality: 0.72,
      backgroundColor: '#ffffff',
      timeout: 12000,
      filter: (node) => !(node instanceof Element && node.matches('pinloom-widget, script[data-pinloom-capture], noscript')),
    })
    const response = await fetch(dataUrl)
    const blob = await response.blob()
    if (!blob.size) return null
    return await upload(apiBase, token, blob, password)
  } catch {
    return null
  } finally {
    if (host) {
      if (previous) host.style.setProperty('visibility', previous, previousPriority)
      else host.style.removeProperty('visibility')
    }
  }
}

export {}
