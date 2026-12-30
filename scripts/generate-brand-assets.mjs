#!/usr/bin/env node
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { resolve } from 'node:path'

const ROOT = resolve(import.meta.dirname, '..')
const PUBLIC_DIR = resolve(ROOT, 'apps/web/public')
const CHROME =
  process.env.CHROME_BIN ||
  '/Users/falakgala/Library/Caches/ms-playwright/chromium_headless_shell-1259/chrome-headless-shell-mac-arm64/chrome-headless-shell'

const FIGTREE_WOFF2 = resolve(
  ROOT,
  'apps/web/node_modules/@fontsource-variable/figtree/files/figtree-latin-wght-normal.woff2',
)
const GEIST_MONO_WOFF2 = resolve(
  ROOT,
  'apps/web/node_modules/@fontsource-variable/geist-mono/files/geist-mono-latin-wght-normal.woff2',
)

// Clean, minimal Pinloom bright-eyed mascot SVG (rx="40" squircle)
const MASCOT_INNER = `<rect x="22" y="56" width="66" height="66" rx="14" fill="#FFFFFF"/><rect x="30" y="65" width="50" height="48" rx="8" fill="#141312"/><rect x="100" y="42" width="78" height="78" rx="16" fill="#FFFFFF"/><rect x="110" y="52" width="58" height="56" rx="9" fill="#141312"/><path d="M 64 150 Q 103 180 140 144" fill="none" stroke="#141312" stroke-width="16" stroke-linecap="round"/>`

const MASCOT_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200" fill="none"><rect width="200" height="200" rx="40" fill="#E54D2E"/>${MASCOT_INNER}</svg>`

// Full-bleed opaque square with ~14% safe padding for iOS/Android maskable icons
const MASCOT_OPAQUE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200" fill="none"><rect width="200" height="200" fill="#E54D2E"/><g transform="translate(100 100) scale(0.76) translate(-100 -100)">${MASCOT_INNER}</g></svg>`

function writeSvgMarks() {
  writeFileSync(resolve(PUBLIC_DIR, 'favicon.svg'), `${MASCOT_SVG}\n`, 'utf8')
  writeFileSync(resolve(PUBLIC_DIR, 'logo-mark.svg'), `${MASCOT_SVG}\n`, 'utf8')
  console.log('Wrote favicon.svg and logo-mark.svg')
}

function renderHtml(htmlPath, outPng, { width, height, transparent = false }) {
  const args = [
    '--headless',
    '--disable-gpu',
    '--no-sandbox',
    '--hide-scrollbars',
    '--disable-dev-shm-usage',
    '--run-all-compositor-stages-before-draw',
    '--virtual-time-budget=2000',
    `--window-size=${width},${height}`,
    '--force-device-scale-factor=2',
    ...(transparent ? ['--default-background-color=00000000'] : ['--default-background-color=FFFFFF']),
    `--screenshot=${outPng}`,
    `file://${htmlPath}`,
  ]
  const res = spawnSync(CHROME, args, { encoding: 'utf8' })
  if (res.status !== 0) {
    throw new Error(`Chromium screenshot failed (${res.status}):\n${res.stderr}`)
  }
}

function buildOgHtml() {
  const figtreeB64 = readFileSync(FIGTREE_WOFF2).toString('base64')
  const geistMonoB64 = readFileSync(GEIST_MONO_WOFF2).toString('base64')
  const inlineMascot = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="48" height="48" fill="none" style="display:block;flex-shrink:0"><rect width="200" height="200" rx="40" fill="#E54D2E"/>${MASCOT_INNER}</svg>`

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<style>
  @font-face {
    font-family: 'Figtree';
    font-style: normal;
    font-weight: 300 900;
    font-display: block;
    src: url(data:font/woff2;base64,${figtreeB64}) format('woff2');
  }
  @font-face {
    font-family: 'Geist Mono';
    font-style: normal;
    font-weight: 100 900;
    font-display: block;
    src: url(data:font/woff2;base64,${geistMonoB64}) format('woff2');
  }

  * {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
  }

  html, body {
    width: 1200px;
    height: 630px;
    overflow: hidden;
    font-family: 'Figtree', system-ui, -apple-system, sans-serif;
    background: #FFFFFF;
    color: #141312;
    -webkit-font-smoothing: antialiased;
  }

  .canvas {
    position: relative;
    width: 1200px;
    height: 630px;
    display: flex;
    align-items: stretch;
    justify-content: space-between;
    background:
      radial-gradient(640px 440px at 8% 0%, rgba(229, 77, 46, 0.085), rgba(229, 77, 46, 0) 70%),
      radial-gradient(560px 460px at 94% 100%, rgba(229, 77, 46, 0.06), rgba(229, 77, 46, 0) 70%),
      linear-gradient(155deg, #FFFFFF 0%, #FFFFFF 52%, #FAF8F6 100%);
  }

  .frame-border {
    position: absolute;
    inset: 0;
    border: 1px solid #EAE5DE;
    pointer-events: none;
  }

  .left {
    width: 605px;
    padding: 54px 0 54px 60px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }

  .brand-row {
    display: flex;
    align-items: center;
    gap: 14px;
  }

  .wordmark {
    font-family: 'Figtree', sans-serif;
    font-size: 32px;
    font-weight: 700;
    letter-spacing: -0.03em;
    line-height: 1;
    color: #141312;
    margin-right: 6px;
  }

  .badge {
    font-family: 'Geist Mono', monospace;
    font-size: 13px;
    font-weight: 600;
    letter-spacing: 0.04em;
    color: #C93B1E;
    background: #FFF3F0;
    border: 1px solid #F6C5B8;
    border-radius: 999px;
    padding: 7px 14px;
    line-height: 1;
  }

  .hero {
    margin-top: -6px;
  }

  h1 {
    font-family: 'Figtree', sans-serif;
    font-size: 62px;
    font-weight: 740;
    line-height: 1.03;
    letter-spacing: -0.038em;
    color: #141312;
  }

  .subtitle {
    margin-top: 22px;
    max-width: 510px;
    font-size: 23px;
    font-weight: 500;
    line-height: 1.4;
    letter-spacing: -0.012em;
    color: #4B4743;
  }

  .trust {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .pills {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .pill {
    font-family: 'Figtree', sans-serif;
    font-size: 15px;
    font-weight: 650;
    line-height: 1;
    padding: 9px 15px;
    border-radius: 999px;
    letter-spacing: -0.01em;
  }

  .pill-neutral {
    color: #141312;
    background: #F3F0EC;
    border: 1px solid #E2DDD6;
  }

  .pill-coral {
    color: #C93B1E;
    background: #FFF3F0;
    border: 1px solid #F6C5B8;
  }

  .domain-row {
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 16px;
    color: #5C5752;
    line-height: 1;
  }

  .domain {
    font-family: 'Geist Mono', monospace;
    font-size: 15px;
    font-weight: 500;
    color: #3F3B37;
    letter-spacing: -0.01em;
  }

  .dot {
    color: #C5BDB4;
  }

  .right {
    width: 525px;
    padding: 0 56px 0 0;
    display: flex;
    align-items: center;
    justify-content: flex-end;
  }

  .browser {
    width: 472px;
    background: #FFFFFF;
    border: 1px solid #DFDAD3;
    border-radius: 18px;
    box-shadow:
      0 28px 64px -20px rgba(20, 19, 18, 0.16),
      0 4px 14px -4px rgba(20, 19, 18, 0.05);
    overflow: hidden;
  }

  .browser-bar {
    height: 48px;
    background: #FAF8F6;
    border-bottom: 1px solid #EAE5DE;
    display: flex;
    align-items: center;
    padding: 0 18px;
    gap: 16px;
  }

  .traffic {
    display: flex;
    align-items: center;
    gap: 7px;
  }

  .traffic span {
    width: 10px;
    height: 10px;
    border-radius: 999px;
    background: #DDD6CE;
  }

  .url-pill {
    flex: 1;
    height: 29px;
    background: #FFFFFF;
    border: 1px solid #E5E0D9;
    border-radius: 8px;
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 0 12px;
    font-family: 'Geist Mono', monospace;
    font-size: 13.5px;
    font-weight: 500;
    color: #2D2A27;
  }

  .live-dot {
    width: 8px;
    height: 8px;
    border-radius: 999px;
    background: #12A150;
    flex-shrink: 0;
  }

  .page-body {
    padding: 24px 26px 26px;
  }

  .skeleton-nav {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .sk-brand {
    display: flex;
    align-items: center;
    gap: 9px;
  }

  .sk-logo {
    width: 12px;
    height: 12px;
    border-radius: 3px;
    background: #E54D2E;
  }

  .sk-bar {
    height: 9px;
    border-radius: 999px;
    background: #EAE5DE;
  }

  .sk-links {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .pinned-wrap {
    margin-top: 26px;
    position: relative;
  }

  .selector-tab {
    display: inline-flex;
    align-items: center;
    background: #E54D2E;
    color: #FFFFFF;
    font-family: 'Geist Mono', monospace;
    font-size: 13px;
    font-weight: 600;
    padding: 5px 11px;
    border-radius: 7px 7px 0 0;
    line-height: 1;
    letter-spacing: -0.01em;
  }

  .highlight-box {
    border: 2.5px solid #E54D2E;
    background: #FFF9F7;
    border-radius: 0 12px 12px 12px;
    padding: 18px 20px;
  }

  .highlight-title {
    font-size: 25px;
    font-weight: 700;
    line-height: 1.18;
    letter-spacing: -0.025em;
    color: #141312;
  }

  .pin-circle {
    position: absolute;
    top: 8px;
    right: -13px;
    width: 38px;
    height: 38px;
    border-radius: 999px;
    background: #E54D2E;
    border: 3px solid #FFFFFF;
    box-shadow: 0 6px 14px rgba(229, 77, 46, 0.34);
    color: #FFFFFF;
    font-family: 'Figtree', sans-serif;
    font-size: 15px;
    font-weight: 750;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .note-card {
    margin-top: 20px;
    background: #FFFFFF;
    border: 1px solid #E3DDD5;
    border-radius: 14px;
    box-shadow: 0 12px 28px -12px rgba(20, 19, 18, 0.12);
    overflow: hidden;
  }

  .note-head {
    padding: 15px 18px 9px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
  }

  .note-author {
    display: flex;
    align-items: center;
    gap: 9px;
  }

  .note-id {
    background: #E54D2E;
    color: #FFFFFF;
    font-family: 'Geist Mono', monospace;
    font-size: 12.5px;
    font-weight: 700;
    padding: 4px 8px;
    border-radius: 6px;
    line-height: 1;
  }

  .note-label {
    font-size: 15.5px;
    font-weight: 650;
    color: #141312;
  }

  .mcp-pill {
    font-family: 'Geist Mono', monospace;
    font-size: 12.5px;
    font-weight: 600;
    color: #0F7A3E;
    background: #ECFDF3;
    border: 1px solid #BBF7D0;
    border-radius: 999px;
    padding: 5px 11px;
    line-height: 1;
    white-space: nowrap;
  }

  .note-quote {
    padding: 0 18px 16px;
    font-size: 18px;
    font-weight: 500;
    line-height: 1.38;
    letter-spacing: -0.01em;
    color: #1F1D1B;
  }

  .note-foot {
    background: #FAF8F6;
    border-top: 1px solid #ECE7E0;
    padding: 12px 18px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-family: 'Geist Mono', monospace;
    font-size: 13px;
    line-height: 1;
  }

  .foot-left {
    color: #57524D;
    font-weight: 500;
  }

  .foot-right {
    color: #E54D2E;
    font-weight: 600;
  }
</style>
</head>
<body>
  <div class="canvas">
    <div class="left">
      <div class="brand-row">
        ${inlineMascot}
        <span class="wordmark">pinloom</span>
        <span class="badge">OPEN SOURCE · MIT</span>
      </div>

      <div class="hero">
        <h1>Client feedback,<br/>pinned to the<br/>exact spot.</h1>
        <p class="subtitle">One script tag on any live site.<br/>Zero client logins. Ready for AI agents.</p>
      </div>

      <div class="trust">
        <div class="pills">
          <span class="pill pill-neutral">Self-host free (MIT)</span>
          <span class="pill pill-coral">Cloud Pro $10/mo</span>
        </div>
        <div class="domain-row">
          <span class="domain">pinloom.morrowoodstudio.dev</span>
          <span class="dot">·</span>
          <span>7-day refund</span>
        </div>
      </div>
    </div>

    <div class="right">
      <div class="browser">
        <div class="browser-bar">
          <div class="traffic"><span></span><span></span><span></span></div>
          <div class="url-pill"><span class="live-dot"></span><span>staging.kova.co</span></div>
        </div>
        <div class="page-body">
          <div class="skeleton-nav">
            <div class="sk-brand">
              <div class="sk-logo"></div>
              <div class="sk-bar" style="width:74px;background:#D6CFC6"></div>
            </div>
            <div class="sk-links">
              <div class="sk-bar" style="width:42px"></div>
              <div class="sk-bar" style="width:48px"></div>
              <div class="sk-bar" style="width:38px"></div>
            </div>
          </div>

          <div class="pinned-wrap">
            <div class="selector-tab">h1.hero-title</div>
            <div class="highlight-box">
              <div class="highlight-title">Spaces built for daylight &amp; quiet work.</div>
            </div>
            <div class="pin-circle">#1</div>
          </div>

          <div class="note-card">
            <div class="note-head">
              <div class="note-author">
                <span class="note-id">#1</span>
                <span class="note-label">Client note</span>
              </div>
              <span class="mcp-pill">MCP fix packet</span>
            </div>
            <div class="note-quote">“Tighten the spacing above this heading on mobile.”</div>
            <div class="note-foot">
              <span class="foot-left">Screenshot + CSS selector</span>
              <span class="foot-right">1440×900</span>
            </div>
          </div>
        </div>
      </div>
    </div>
    <div class="frame-border"></div>
  </div>
</body>
</html>
`
}

function buildSvgHtml(svgMarkup) {
  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  html, body { width: 512px; height: 512px; overflow: hidden; background: transparent; }
  svg { display: block; width: 512px; height: 512px; }
</style>
</head>
<body>${svgMarkup}</body>
</html>`
}

function postProcessWithPillow(tmpDir) {
  const py = `
from PIL import Image
import os

tmp = ${JSON.stringify(tmpDir)}
pub = ${JSON.stringify(PUBLIC_DIR)}
LANCZOS = Image.Resampling.LANCZOS

# 1. Transparent squircle icons
sq = Image.open(os.path.join(tmp, 'icon-squircle-2x.png')).convert('RGBA')
for size, name in [(512, 'icon-512.png'), (192, 'icon-192.png'), (32, 'favicon-32x32.png'), (16, 'favicon-16x16.png')]:
    sq.resize((size, size), LANCZOS).save(os.path.join(pub, name), 'PNG', optimize=True)

# Multi-resolution favicon.ico (16, 32, 48)
sq.resize((48, 48), LANCZOS).save(
    os.path.join(pub, 'favicon.ico'),
    format='ICO',
    sizes=[(16, 16), (32, 32), (48, 48)],
)

# 2. Opaque full-bleed square icons for iOS & Android maskable
op = Image.open(os.path.join(tmp, 'icon-opaque-2x.png')).convert('RGB')
op.resize((180, 180), LANCZOS).save(os.path.join(pub, 'apple-touch-icon.png'), 'PNG', optimize=True)
op.resize((512, 512), LANCZOS).save(os.path.join(pub, 'icon-512-maskable.png'), 'PNG', optimize=True)

# 3. OG image downsampled cleanly from 2400x1260 -> exact 1200x630
og = Image.open(os.path.join(tmp, 'og-2x.png')).convert('RGB')
assert og.size == (2400, 1260), f"Unexpected raw OG size: {og.size}"
og.resize((1200, 630), LANCZOS).save(os.path.join(pub, 'og.png'), 'PNG', optimize=True)

# Verify saved dimensions
for fname in ['og.png', 'apple-touch-icon.png', 'icon-512-maskable.png', 'icon-512.png', 'icon-192.png', 'favicon-32x32.png', 'favicon-16x16.png', 'favicon.ico']:
    p = os.path.join(pub, fname)
    with Image.open(p) as im:
        extra = f" sizes={im.info.get('sizes')}" if fname.endswith('.ico') else ''
        print(f"Generated {fname}: {im.size[0]}x{im.size[1]} mode={im.mode} bytes={os.path.getsize(p)}{extra}")
`
  const res = spawnSync('python3', ['-c', py], { encoding: 'utf8', stdio: 'inherit' })
  if (res.status !== 0) {
    throw new Error(`Pillow post-processing failed (${res.status})`)
  }
}

function main() {
  writeSvgMarks()

  const tmpDir = mkdtempSync(resolve(tmpdir(), 'pinloom-brand-assets-'))
  try {
    const squircleHtml = resolve(tmpDir, 'squircle.html')
    const opaqueHtml = resolve(tmpDir, 'opaque.html')
    const ogHtml = resolve(tmpDir, 'og.html')

    writeFileSync(squircleHtml, buildSvgHtml(MASCOT_SVG), 'utf8')
    writeFileSync(opaqueHtml, buildSvgHtml(MASCOT_OPAQUE_SVG), 'utf8')
    writeFileSync(ogHtml, buildOgHtml(), 'utf8')

    renderHtml(squircleHtml, resolve(tmpDir, 'icon-squircle-2x.png'), {
      width: 512,
      height: 512,
      transparent: true,
    })
    renderHtml(opaqueHtml, resolve(tmpDir, 'icon-opaque-2x.png'), {
      width: 512,
      height: 512,
      transparent: false,
    })
    renderHtml(ogHtml, resolve(tmpDir, 'og-2x.png'), {
      width: 1200,
      height: 630,
      transparent: false,
    })

    postProcessWithPillow(tmpDir)
  } finally {
    rmSync(tmpDir, { recursive: true, force: true })
  }
}

main()
