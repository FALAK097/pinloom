import { describe, expect, it } from 'vitest'

import {
  analyzeInstallHtml,
  buildInstallCheckResult,
  detectPlatform,
  isPublicCheckUrl,
  isPublicIpv4,
  isPublicIpv6,
} from '../install-check'

const KEY = 'pk_live_demo123'

function scriptHtml(key = KEY): string {
  return `<!doctype html><html><body><h1>Hello</h1><script src="https://pinloom.morrowoodstudio.dev/widget.js" data-pinloom-key="${key}" defer></script></body></html>`
}

describe('install health check', () => {
  it('detects common site platforms from markup and headers', () => {
    expect(detectPlatform('<link href="/wp-content/themes/x/style.css">')).toBe('wordpress')
    expect(detectPlatform('<div data-wf-page="abc"></div>')).toBe('webflow')
    expect(detectPlatform('<script src="/_next/static/chunk.js"></script>')).toBe('nextjs')
    expect(detectPlatform('<link href="https://cdn.shopify.com/s/files/x.css">')).toBe('shopify')
    expect(detectPlatform('<div data-framer-name="Hero"></div>')).toBe('framer')
    expect(detectPlatform('<div id="root"></div>')).toBe('custom')
  })

  it('finds the widget script and matching key', () => {
    const analysis = analyzeInstallHtml(scriptHtml(), { publicKey: KEY })
    expect(analysis.hasScript).toBe(true)
    expect(analysis.hasKey).toBe(true)
    expect(analysis.keyMatches).toBe(true)
    expect(analysis.cspWarning).toBe(false)
  })

  it('flags a missing script with actionable next steps', () => {
    const result = buildInstallCheckResult({
      checkedUrl: 'https://acme.com',
      publicKey: KEY,
      httpStatus: 200,
      html: '<html><body>No widget yet</body></html>',
    })
    expect(result.ok).toBe(false)
    expect(result.code).toBe('script_missing')
    expect(result.nextSteps.length).toBeGreaterThan(0)
  })

  it('flags a key mismatch when the script belongs to another project', () => {
    const result = buildInstallCheckResult({
      checkedUrl: 'https://acme.com',
      publicKey: KEY,
      httpStatus: 200,
      html: scriptHtml('pk_live_other'),
    })
    expect(result.ok).toBe(false)
    expect(result.code).toBe('key_mismatch')
    expect(result.hasScript).toBe(true)
    expect(result.keyMatches).toBe(false)
  })

  it('returns ok with a CSP warning when script-src is restrictive', () => {
    const headers = new Headers({ 'content-security-policy': "default-src 'self'; script-src 'self'" })
    const result = buildInstallCheckResult({
      checkedUrl: 'https://acme.com',
      publicKey: KEY,
      httpStatus: 200,
      html: scriptHtml(),
      headers,
    })
    expect(result.ok).toBe(true)
    expect(result.code).toBe('ok')
    expect(result.cspWarning).toBe(true)
  })

  it('blocks private, loopback, metadata, credential and internal URLs', () => {
    expect(isPublicCheckUrl('https://acme.com')).toBe(true)
    expect(isPublicCheckUrl('https://example.com/path?x=1')).toBe(true)
    expect(isPublicCheckUrl('http://127.0.0.1')).toBe(false)
    expect(isPublicCheckUrl('http://localhost:3000')).toBe(false)
    expect(isPublicCheckUrl('http://10.0.0.5')).toBe(false)
    expect(isPublicCheckUrl('http://172.16.0.1')).toBe(false)
    expect(isPublicCheckUrl('http://192.168.1.2')).toBe(false)
    expect(isPublicCheckUrl('http://169.254.169.254')).toBe(false)
    expect(isPublicCheckUrl('http://100.64.1.1')).toBe(false)
    expect(isPublicCheckUrl('http://[::1]')).toBe(false)
    expect(isPublicCheckUrl('http://[::ffff:127.0.0.1]')).toBe(false)
    expect(isPublicCheckUrl('http://[fc00::1]')).toBe(false)
    expect(isPublicCheckUrl('https://user:pass@acme.com')).toBe(false)
    expect(isPublicCheckUrl('https://acme.internal')).toBe(false)
    expect(isPublicCheckUrl('https://acme.com:8080')).toBe(false)
    expect(isPublicCheckUrl('https://acme.nip.io')).toBe(false)
    expect(isPublicIpv4('93.184.216.34')).toBe(true)
    expect(isPublicIpv4('127.0.0.1')).toBe(false)
    expect(isPublicIpv6('2606:4700:4700::1111')).toBe(true)
    expect(isPublicIpv6('fe80::1')).toBe(false)
  })

  it('ignores unrelated data-pinloom-key attributes outside the widget script', () => {
    const html = `<div data-pinloom-key="${KEY}"></div><script src="/widget.js" data-pinloom-key="pk_live_other"></script>`
    const analysis = analyzeInstallHtml(html, { publicKey: KEY })
    expect(analysis.hasScript).toBe(true)
    expect(analysis.keyMatches).toBe(false)
  })

  it('flags restrictive default-src CSP when script-src is absent', () => {
    const headers = new Headers({ 'content-security-policy': "default-src 'self'" })
    const result = buildInstallCheckResult({
      checkedUrl: 'https://acme.com',
      publicKey: KEY,
      httpStatus: 200,
      html: scriptHtml(),
      headers,
    })
    expect(result.cspWarning).toBe(true)
  })

  it('reports blocked and unreachable pages clearly', () => {
    const blocked = buildInstallCheckResult({
      checkedUrl: 'https://acme.com',
      publicKey: KEY,
      httpStatus: 403,
      html: '',
    })
    expect(blocked.code).toBe('blocked_page')
    const down = buildInstallCheckResult({
      checkedUrl: 'https://acme.com',
      publicKey: KEY,
      httpStatus: null,
      error: 'unreachable',
    })
    expect(down.code).toBe('unreachable')
  })
})
