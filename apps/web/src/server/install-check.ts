export type InstallPlatform =
  | 'wordpress'
  | 'webflow'
  | 'framer'
  | 'shopify'
  | 'squarespace'
  | 'wix'
  | 'nextjs'
  | 'custom'

export type InstallCheckCode =
  | 'ok'
  | 'script_missing'
  | 'key_mismatch'
  | 'unreachable'
  | 'http_error'
  | 'redirect_loop'
  | 'csp_blocked'
  | 'blocked_page'

export type InstallCheckResult = {
  ok: boolean
  code: InstallCheckCode
  platform: InstallPlatform
  checkedUrl: string
  httpStatus: number | null
  hasScript: boolean
  hasKey: boolean
  keyMatches: boolean
  cspWarning: boolean
  message: string
  nextSteps: string[]
}

const BLOCKED_HOST_SUFFIXES = [
  'localhost',
  'local',
  'internal',
  'home.arpa',
  'lan',
  'corp',
  'intranet',
  'private',
  'nip.io',
  'sslip.io',
  'xip.io',
  'localtest.me',
  'lvh.me',
]

export function isPublicIpv4(ip: string): boolean {
  const parts = ip.split('.').map((part) => Number(part))
  if (parts.length !== 4 || parts.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) return false
  const [a, b] = parts as [number, number, number, number]
  if (a === 0 || a === 10 || a === 127) return false
  if (a === 100 && b >= 64 && b <= 127) return false
  if (a === 169 && b === 254) return false
  if (a === 172 && b >= 16 && b <= 31) return false
  if (a === 192 && b === 168) return false
  if (a === 192 && b === 0) return false
  if (a === 198 && (b === 18 || b === 19)) return false
  if (a === 198 && b === 51) return false
  if (a === 203 && b === 0) return false
  if (a >= 224) return false
  return true
}

export function isPublicIpv6(raw: string): boolean {
  const ip = raw.toLowerCase().replace(/^\[|\]$/g, '')
  if (!ip.includes(':')) return false
  if (ip === '::' || ip === '::1') return false
  if (ip.startsWith('::ffff:')) {
    const tail = ip.slice('::ffff:'.length)
    const dotted = /^\d+\.\d+\.\d+\.\d+$/.test(tail)
    if (dotted) return isPublicIpv4(tail)
    const hex = tail.match(/^([0-9a-f]{1,4}):([0-9a-f]{1,4})$/)
    if (!hex) return false
    const hi = parseInt(hex[1]!, 16)
    const lo = parseInt(hex[2]!, 16)
    return isPublicIpv4(`${hi >> 8}.${hi & 255}.${lo >> 8}.${lo & 255}`)
  }
  if (/^(fe[89ab]|fc|fd|ff)/i.test(ip)) return false
  if (ip.startsWith('2001:db8') || ip.startsWith('2001:10') || ip.startsWith('2001:0:')) return false
  // Only global unicast (2000::/3) is safe to fetch.
  return /^[23][0-9a-f]{0,3}:/.test(ip)
}

export function isIpLiteralHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '')
  return /^\d+\.\d+\.\d+\.\d+$/.test(host) || host.includes(':')
}

export function isPublicDnsAddress(address: string): boolean {
  const value = address.trim()
  if (/^\d+\.\d+\.\d+\.\d+$/.test(value)) return isPublicIpv4(value)
  if (value.includes(':')) return isPublicIpv6(value)
  return false
}

export function isPublicCheckUrl(raw: string): boolean {
  let url: URL
  try {
    url = new URL(raw)
  } catch {
    return false
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return false
  if (url.username || url.password) return false
  if (url.port && url.port !== '80' && url.port !== '443') return false
  const host = url.hostname.toLowerCase().replace(/\.$/, '')
  if (!host) return false
  if (host.startsWith('[') || host.includes(':')) {
    return isPublicIpv6(host)
  }
  if (/^\d+\.\d+\.\d+\.\d+$/.test(host)) return isPublicIpv4(host)
  if (!host.includes('.')) return false
  if (BLOCKED_HOST_SUFFIXES.some((suffix) => host === suffix || host.endsWith(`.${suffix}`))) return false
  return true
}

export function detectPlatform(html: string, headers?: Headers | null): InstallPlatform {
  const lower = html.toLowerCase()
  const serverHeader = (headers?.get('server') ?? '').toLowerCase()
  const poweredBy = (headers?.get('x-powered-by') ?? '').toLowerCase()
  if (lower.includes('/wp-content/') || lower.includes('/wp-json/') || lower.includes('wp-includes')) return 'wordpress'
  if (lower.includes('/_next/static/') || lower.includes('__next_data__') || poweredBy.includes('next.js')) return 'nextjs'
  if (lower.includes('cdn.shopify.com') || lower.includes('myshopify.com') || serverHeader.includes('shopify')) return 'shopify'
  if (lower.includes('data-wf-page') || lower.includes('data-wf-site') || lower.includes('webflow'))
    return 'webflow'
  if (lower.includes('static1.squarespace.com') || lower.includes('squarespace.com')) return 'squarespace'
  if (lower.includes('parastorage.com') || lower.includes('wixstatic.com') || lower.includes('wix.com'))
    return 'wix'
  if (lower.includes('framerusercontent.com') || lower.includes('framer.com') || lower.includes('data-framer'))
    return 'framer'
  return 'custom'
}

export function analyzeInstallHtml(
  html: string,
  options: { publicKey: string; headers?: Headers | null },
): {
  platform: InstallPlatform
  hasScript: boolean
  hasKey: boolean
  keyMatches: boolean
  cspWarning: boolean
} {
  const platform = detectPlatform(html, options.headers)
  const scriptPattern = /<script\b[^>]*\bsrc\s*=\s*["'][^"']*\/widget\.js(?:\?[^"']*)?["'][^>]*>/i
  const scriptMatch = html.match(scriptPattern)
  const hasScript = Boolean(scriptMatch)
  const keyMatch = scriptMatch?.[0].match(/\bdata-pinloom-key\s*=\s*["']([^"']+)["']/i)
  const hasKey = Boolean(keyMatch)
  const keyMatches = Boolean(keyMatch && keyMatch[1] === options.publicKey)
  const csp = options.headers?.get('content-security-policy')?.toLowerCase() ?? ''
  const scriptSrc = /script-src([^;]*)/.exec(csp)?.[1] ?? /default-src([^;]*)/.exec(csp)?.[1] ?? ''
  const cspWarning = Boolean(csp && scriptSrc && !/(https:|\*|pinloom)/.test(scriptSrc))
  return { platform, hasScript, hasKey, keyMatches, cspWarning }
}

export function buildInstallCheckResult(input: {
  checkedUrl: string
  publicKey: string
  httpStatus: number | null
  html?: string
  headers?: Headers | null
  error?: 'unreachable' | 'redirect_loop' | 'blocked_page'
}): InstallCheckResult {
  const { checkedUrl, publicKey, httpStatus, html = '', headers, error } = input
  const analysis = analyzeInstallHtml(html, { publicKey, headers })
  const base = {
    platform: analysis.platform,
    checkedUrl,
    httpStatus,
    hasScript: analysis.hasScript,
    hasKey: analysis.hasKey,
    keyMatches: analysis.keyMatches,
    cspWarning: analysis.cspWarning,
  }
  if (error === 'redirect_loop') {
    return {
      ...base,
      ok: false,
      code: 'redirect_loop',
      message: 'That URL redirected too many times. Check the final site URL in project settings.',
      nextSteps: ['Open the site in a browser and copy the final https:// URL.', 'Update the project site URL and check again.'],
    }
  }
  if (error === 'unreachable') {
    return {
      ...base,
      ok: false,
      code: 'unreachable',
      message: 'We could not load that page from Pinloom.',
      nextSteps: [
        'Confirm the site URL in project settings is public and live.',
        'If the site is behind a login or bot firewall, review it from your own browser or use a public staging URL.',
      ],
    }
  }
  if (httpStatus !== null && (httpStatus === 401 || httpStatus === 403 || httpStatus === 404)) {
    return {
      ...base,
      ok: false,
      code: 'blocked_page',
      message:
        httpStatus === 404
          ? 'That page returned 404. Update the site URL in project settings and check again.'
          : 'That page requires a login or blocks automated checks, so we could not inspect it.',
      nextSteps: [
        'Use a public staging or preview URL that reviewers can open without signing in.',
        'If the page is public, paste the exact URL from your browser into project settings.',
      ],
    }
  }
  if (httpStatus !== null && (httpStatus < 200 || httpStatus >= 400)) {
    return {
      ...base,
      ok: false,
      code: 'http_error',
      message: `The page responded with HTTP ${httpStatus}.`,
      nextSteps: ['Fix the URL or publish the page, then check installation again.'],
    }
  }
  if (!analysis.hasScript) {
    return {
      ...base,
      ok: false,
      code: 'script_missing',
      message: 'We loaded the page, but did not find the Pinloom script tag.',
      nextSteps: [
        'Paste the snippet before </body> on every page, then publish or clear your cache.',
        'Check that the snippet is site-wide, not only on one page or in a draft theme.',
        'Some frameworks inject scripts client-side — open the page in a private window to confirm.',
      ],
    }
  }
  if (!analysis.keyMatches) {
    return {
      ...base,
      ok: false,
      code: 'key_mismatch',
      message: analysis.hasKey
        ? 'The script is on the page, but its data-pinloom-key belongs to another project.'
        : 'The script is on the page, but it is missing data-pinloom-key.',
      nextSteps: [
        'Copy the snippet from this project again and replace the old script tag.',
        'Publish and clear any page or CDN cache, then check again.',
      ],
    }
  }
  if (analysis.cspWarning) {
    return {
      ...base,
      ok: true,
      code: 'ok',
      message: 'Pinloom is installed. Your Content-Security-Policy may still block widget.js in some browsers.',
      nextSteps: [
        'Add your Pinloom origin to script-src and connect-src in your CSP.',
        'Open the page in a private window and confirm the review toolbar appears on a review link.',
      ],
    }
  }
  return {
    ...base,
    ok: true,
    code: 'ok',
    message: 'Pinloom is installed and ready on this page.',
    nextSteps: ['Create or open a review link to see the pin tool on the live site.'],
  }
}
