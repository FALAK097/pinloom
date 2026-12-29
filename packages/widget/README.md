# @pinloom/widget

Client review widget for Pinloom. Vanilla TypeScript, open Shadow DOM, zero runtime dependencies, no remote assets or fonts. One file, about 14.4 KB gzipped.

## Install

Add one script tag to the studio site that receives review links:

```html
<script src="https://pinloom.morrowoodstudio.dev/widget.js" data-pinloom-key="pk_live_..." defer></script>
```

The widget auto-initializes when the script loads. It stays completely invisible (no DOM, no listeners) unless a review token is present. API requests go to the origin that served `widget.js` (fall back to `https://pinloom.morrowoodstudio.dev`) at `/api/v1/review` and `/api/v1/review/notes` using CORS with `credentials: "omit"`.

### Attributes

| Attribute | Required | Purpose |
| --- | --- | --- |
| `src` | yes | Serves `widget.js`. Its origin becomes the API base unless overridden with `init({ apiBase })`. |
| `data-pinloom-key` | recommended | Project public key (`pk_live_...`). Present on the production embed snippet. |
| `defer` or `async` | recommended | Keeps the script off the critical rendering path. |

### Review token sources

Checked in this order. The first non-empty value wins.

1. URL query `pinloom_review` (also saved to `sessionStorage["pinloom_review"]` for the tab).
2. `sessionStorage["pinloom_review"]`.
3. `init({ token })`.
4. `window.PINLOOM_REVIEW_TOKEN`.

Without a token the widget does nothing. With an invalid or revoked token it logs one `console.debug` line and renders nothing. No errors reach the host page.

## Programmatic API

```js
await window.Pinloom.init({ token: "...", apiBase: "https://pinloom.morrowoodstudio.dev" })
window.Pinloom.destroy()
```

- `Pinloom.init(options?)` returns a promise that resolves after mount or silent no-op. It never rejects. Calling it again tears down the previous instance first.
- `Pinloom.destroy()` removes the host element and all window/document listeners.
- `options.token` overrides only the global token fallback.
- `options.apiBase` is reduced to its origin. Defaults to the script origin, then `https://pinloom.morrowoodstudio.dev`.
- `options.key` is accepted for symmetry with `data-pinloom-key`. Review auth uses the token.

## Review flow

1. Launcher pill, bottom right: "Leave feedback" plus a count bubble when notes exist.
2. Panel: project and client greeting, existing notes with Open/Resolved status and studio replies, "Add feedback" and "Done". Right-side drawer on desktop, bottom sheet on mobile.
3. Comment mode: panel collapses, hovering highlights the target with a fixed overlay inside the shadow root plus a selector chip. Clicks are intercepted in the capture phase so links and buttons on the page do not fire. `Esc` exits. Clicks inside the widget are ignored.
4. Composer: target selector, type chips (Change, Copy, Bug, Question), textarea placeholder "What should change?", Cancel and "Pin note". Fixed card bottom right on desktop, bottom sheet on mobile.
5. Tray: draft list with delete, optional "Your name (optional)" field (saved to `sessionStorage["pinloom_reviewer_name"]`), "Add another" and "Send N notes". Reviewer name is asked once per tab.
6. Send: `POST /api/v1/review/notes` with the exact contract body (`token`, `roundKey`, `reviewer`, `url` without `pinloom_review`, `viewport`, `userAgent` capped at 300 chars, `notes`). `roundKey` is a UUID (random fallback) kept stable while a draft round is retried, and reset after success or when all drafts are removed.
7. Result: panel shows "Sent to <projectName>" with the new Open notes and refreshes from `GET /api/v1/review`. `402` shows a friendly monthly limit message. Network or server errors keep drafts and name, show a retry message, and reuse the same `roundKey`.

## Selector and capture rules

- Order: unique stable `#id` (generated and hashed IDs rejected), `[data-testid]` / `[data-pinloom-id]`, unique landmark, `aria-label` / `name` / `alt`, stable non-utility classes, then shortest unique `tag:nth-of-type()` ancestor path.
- Quality values: `stable`, `semantic`, `path`, `fragile` (deep path or truncated). Selector length is capped at 200 characters.
- Clicking an icon or empty wrapper inside a button, link or test hook resolves to that control.
- Captured fields: `selector`, `selectorQuality`, `targetText` (whitespace collapsed, max 300), `targetHtml` (`outerHTML` max 1200 with `value`, `checked`, `selected` stripped and textarea content cleared), `tag`, `rect`, and `context: { tag, rect }`.
- Input, textarea and select values are never read. No cookies, web storage tokens, or page snapshots leave the browser. `sessionStorage` is used only for the review token and reviewer name.
- `html`, `body`, `script`, `style`, `head`, `link`, `meta`, `noscript`, `title`, `br`, `template` and the Pinloom host are never selected.

## Isolation and security

- One `<pinloom-widget>` host appended to `document.documentElement` only after a valid review response. Open shadow root, single `<style>` element, all UI CSS scoped inside the shadow root.
- Host inline style is locked to a full viewport, `pointer-events: none`, max `z-index`. Only active surfaces accept pointer events, so the host page keeps working while the widget is idle.
- No `innerHTML`, `eval`, or `new Function`. User and API text is rendered with `textContent`. `brandColor` is applied only when it matches a hex color.
- No `MutationObserver`, no patched globals. Inspect listeners are removed on exit. Scroll, resize and pointermove listeners are passive. `requestAnimationFrame` throttles hover drawing.
- Requests time out after 15 seconds and all failures are caught. `prefers-reduced-motion` and keyboard focus (Esc, Tab trap, focus return) are supported.

### CSP

If the studio site ships a strict Content Security Policy, allow:

- `script-src` the origin serving `widget.js`
- `connect-src` the API origin (same as the script origin in production)
- `style-src` inline styles for the shadow root `<style>`

The widget needs no images, fonts, frames or third-party scripts.

## Build

```sh
pnpm --filter @pinloom/widget build      # writes apps/web/public/widget.js
pnpm --filter @pinloom/widget typecheck
```

`build.mjs` uses esbuild: IIFE, ES2020, minified, no source map, legal comments removed. The build fails above 20 KB gzip and warns above 15 KB gzip.

## Files

- `src/index.ts`: auto-init, token/API resolution, `window.Pinloom`
- `src/widget.ts`: UI state machine, rendering, inspect overlay, focus and key handling
- `src/selector.ts`: target refinement, selector generation, safe text/HTML snapshots
- `src/api.ts`: token resolution, fetch wrappers, response sanitizing, round keys
- `src/styles.ts`: all widget CSS as one string
- `src/dom.ts`: DOM helpers, inline SVG icons, hex color guard
- `src/types.ts`: shared contract types
- `build.mjs`: esbuild pipeline and gzip budget check
