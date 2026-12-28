# Pinloom brand guide

**Version:** 1.0 · 28 December 2026
**Live brand sheet:** `/brand` on the website.
**Mark files:** `apps/web/public/logo-mark.svg`, `apps/web/public/favicon.svg`, `apps/web/public/apple-touch-icon.png`, `apps/web/public/og.png`.

---

## 1. The name

**Pinloom** — pronounced “PIN-loom.”

- **Pin:** the exact element on the page; the note marker; the thing that makes feedback specific.
- **Loom:** a loom weaves separate threads into one cloth. Pinloom weaves the client’s words, the studio’s inbox, and the agent’s fix packet into one loop.
- **Look:** lowercase wordmark, capitalised in running text. Never “PinLoom”, “Pin Loom”, or “Pinloom.io”.
- **Domain:** `pinloom.dev`. Site title “Pinloom”. GitHub repo `FALAK097/pinloom`.

### 1.1 Why this name (and not the others)

Shortlist checks were run on 28 December 2026. Domain availability was checked against Google Registry RDAP (`.dev`), Verisign RDAP (`.com`), npm registry and GitHub search. Availability is time-sensitive; re-check before registering.

| Candidate | Meaning | Why not chosen |
|---|---|---|
| **Pinloom** ✅ | pin + loom; weave the loop | Chosen. `pinloom.dev` available, `pinloom` npm and GitHub free, no software product conflict. `pinloom.com` is held by an unrelated craft party. |
| Pinframe | pin + browser frame | `.dev` and `.com` registered; crowded. |
| Pinship | pin + ship | Domains registered; little semantic depth beyond a tagline. |
| Pinrail | nautical pin rail; also “human in the loop for agent workflows” | Direct adjacent competitor at `pinrail.dev`; do not use. |
| Tackline | sailing line; pin + line | Adjacent agent workflow project on GitHub and Rust crate; conflict. |
| Loopmark | mark that closes the loop | `.dev` available but multiple software/telemetry products use LoopMark; npm had no package but search was noisy. |
| Noteloop | note + loop | `.dev` registered; multiple note products use the name. |
| Markloop | mark + loop | Existing AI document-comments product at `markloop.io`. |
| Pindot | pin + dot | `.dev` available but existing mobility/fintech apps and a Pindot AI product. |
| Pinhole | pin + focus | `.com` available but heavily used in photography; no product tie. |
| Pinrail, Tackline, Pinframe, Pinship, Noteloop, Markloop, Pindot, Pinhole | — | Rejected for conflicts or weak ownability. |

The naming principle: **one concrete mechanism (pin) + one outcome (loop)**, no “feedback” or “review” in the name, so the brand can grow from a widget into a client-review layer without being boxed in.

---

## 2. Positioning

**Category:** open-source client review for web studios.
**One-liner:** Client feedback that lands on the exact element — and closes the loop.
**Three-beat:** **Point. Pin. Ship.**
**Elevator pitch:** Your client clicks the thing that’s wrong and tells you what they want. Pinloom captures the screenshot, selector, page and device, sends one tidy message to your studio, and turns the notes into a fix packet your team or agent can act on. No client accounts. No lost WhatsApp threads.

**We are:** the open-source, embeddable review layer for live client websites; warm for clients, exact for developers; built around delivery and closure, not just comment collection.
**We are not:** a multi-format approval suite (Pastel), an enterprise product-feedback platform (Usersnap/Userback), or a local developer picker (Agentation/React Grab).

---

## 3. Voice

**In one line:** a senior designer who can also read a DOM. Direct, warm, specific.

### Do
- Say the exact thing: “click the thing that’s wrong”, “no account for the client”, “the fix packet your agent receives”.
- Use concrete numbers: 15 kB, one script tag, $19/month, three moves.
- Name the enemy without naming a person: the vague message, the screenshot scavenger hunt, the Friday-evening “quick thing”.
- Write short declaratives. Let the demo do the bragging.
- Admit what is not built. Label demos as demos. Never invent testimonials, customer counts, ratings or performance numbers.

### Don’t
- “Revolutionary”, “supercharge”, “seamless collaboration”, “10x your workflow”, “game-changing”.
- Fake urgency (“only 3 seats left”) or dark-pattern pricing.
- Developer jargon in client-facing copy (`DOM`, `selector`, `MCP`) unless it is the point of the sentence; keep it for docs and product proof.
- Copying Pastel’s “4.7x faster” claim or its blue/white/Inter system.
- Em dashes as a personality trait. One per paragraph is plenty.

### Copy bank
- **Hero:** Client feedback that lands on the exact element.
- **Sub:** Your client clicks the thing that’s wrong and tells you what they want. Pinloom captures the screenshot, selector, page and device — then hands your studio a fix-ready packet.
- **Problem:** You know the message. “Quick thing…”
- **Demo:** Try the loop.
- **How it works:** From “can you change this?” to “done.”
- **Features:** Small widget. Whole lot of closure.
- **Agent:** From client note to mergeable fix.
- **Performance:** A guest on your site. Never the host.
- **Integrations:** Lands where your studio already works.
- **Pricing:** Flat studio pricing. Not another per-client tax.
- **Final CTA:** Give your next client something better than a WhatsApp thread.
- **FAQ:** The short answers.

---

## 4. Logo and marks

### 4.1 The mark
A 40 × 40 rounded square in Ink with a continuous cream loop forming a lowercase “p” and a coral pin dot at the bottom right. The loop is the feedback round; the dot is the exact element.

- App icon / favicon: `favicon.svg` (rounded square, mark only).
- Primary lockup: mark + lowercase `pinloom` in Bricolage Grotesque 700, tracking −0.045em.
- Reverse: paper tile, ink loop, coral dot, paper wordmark (or ink tile with cream loop and coral dot, as on dark footers).
- Minimum size: 24 px mark; 96 px lockup width. Clear space: the height of the mark ÷ 2 on all sides.
- Don’t recolor the dot; don’t outline the loop; don’t rotate, stretch, add gradients, or place the ink tile on a dark background without a paper border.

### 4.2 Campaign lockup
“Point. / Pin. / Ship.” stacked in Bricolage 700 on Thread Coral. Use once per page at most, or on social/OG assets.

---

## 5. Colour

| Token | Hex | Role | Notes |
|---|---|---|---|
| **Paper** | `#F7F3EB` | Default page background | Never pure white as the page base |
| **Paper Deep** | `#EEE7D9` | Alternating band | Pricing and bento sections |
| **Surface** | `#FFFDF8` | Cards, panels, modals | Warmer than white |
| **Ink** | `#14151A` | Text, borders, dark sections | Buttons and footer |
| **Ink Soft** | `#4D4F59` | Secondary text | Body on paper |
| **Ink Mute** | `#797A84` | Tertiary labels | Small mono only |
| **Line** | `#D8D0C1` | Hairlines, dividers | On paper |
| **Thread Coral** | `#FF5A36` | Pins, primary CTA, highlights, final CTA | Ink text on coral; never white text |
| **Coral Deep** | `#DC4422` | Hover/underlines/eyebrow dots | Only for small accents |
| **Loom Iris** | `#2F49FF` | Element hover labels, focus rings | Never a button colour |
| **Butter** | `#FFE38A` | Warm surfaces, sent/delivered states, big circle | Also `#FFF3CA` soft |
| **Mint** | `#BFE5CF` | Resolved/success, calm cards | Also `#E2F3E8` soft |
| **Sky** | `#B9D6FF` | Secondary highlight | Also `#E5EFFF` soft |
| **Lilac** | `#DCCBFF` | Occasional accent only | Also `#F1EAFF` soft |
| **Leaf / Cream** | `#1F3B2C` / `#F4F0E6` | Inside demo client site only | Not core brand colours |

Pastels are **surfaces for notes and calm sections**, not decorative gradients. Coral is for action, pins and the final CTA. Iris blue means “this element is being pointed at”.

Contrast: Ink on Paper, Ink on Coral, Paper on Ink pass WCAG AA for normal text. Ink Soft on Paper passes for body; Ink Mute is reserved for 12 px+ mono labels and non-essential meta. Never use coral for error text; errors use Ink on a coral-soft surface with an icon.

---

## 6. Typography

All fonts are self-hosted with `@fontsource-variable/*`; no Google Fonts requests at runtime.

| Role | Family | Weights | Use |
|---|---|---|---|
| Display | **Bricolage Grotesque Variable** | 650–700 | H1, H2, H3, card titles, logo |
| Body / UI | **Instrument Sans Variable** | 400–650 | Paragraphs, buttons, forms, nav |
| Mono | **Geist Mono Variable** | 400–500 | Selectors, code, tiny labels, prices period, post-it meta |
| Client-site demo | Iowan Old Style / Palatino / Georgia (system) | 400–500 italic | Only inside the fake client website; gives it a different voice from Pinloom UI |

**Display scale:** hero `clamp(3.15rem, 6.15vw, 5.95rem)` at line-height 0.9, tracking −0.058em; section title `clamp(2.35rem, 5.1vw, 4.6rem)` at 0.96, tracking −0.05em; card title 1.45–1.95rem at 1.02, tracking −0.04em. Display is always tight and short; never italicise Bricolage.

**Body:** 16–19 px, line-height 1.5–1.68; measure 32–42rem. Weight 650 is the emphasis weight; no all-caps paragraphs.

**Mono:** 0.55–0.8rem, uppercase only for short chips/eyebrows, tracking 0.06–0.09em.

---

## 7. Layout and surfaces

- Page width: 1200px max; wide sections 1340px; gutter `clamp(1.15rem, 4vw, 2.75rem)`.
- Border radius: cards 20–22px, panels 14–19px, chips 7–12px or pill. Everything interactive is pill-shaped.
- Borders: 1.5px Ink on cards, panels, inputs and primary buttons. Hairlines inside cards use Line Soft.
- Shadows: hard offset `5px 5px 0 #14151A` for feature cards; 6–8px offset for hero/demo; coral shadow on the Studio price card and modal; never blurry drop shadows on brand cards.
- Backgrounds: Paper is the default; Paper Deep, Surface and Ink break the page into acts. Dot-grid texture is a subtle radial pattern masked to one side, never a full-page polka-dot wallpaper.
- Pins: rounded-square speech-bubble pin (three round corners, one small radius) with a number in mono. Coral = draft/client note, Butter = sent/open, Mint = resolved. Pins are functional; never use them as generic bullets.
- Icons: Lucide, 1.6–1.8px stroke, never multicoloured. The GitHub mark is a custom one-colour SVG because Lucide no longer ships brand marks.
- Motion: 160–220ms ease-out for hover/press; pins pop in with a 300ms overshoot; no auto-playing carousels or parallax. Everything honours `prefers-reduced-motion`.

---

## 8. Signature components

1. **Eyebrow pill** — 1.5px ink border, surface fill, mono uppercase, coral dot. On dark: 8% paper fill, 34% paper border.
2. **Buttons** — pill, ink border, 650 weight, min-height 46px. Primary: coral with 3px ink shadow; hover lifts 2px and shadow grows. Secondary: surface. Dark: ink with coral hover shadow. Paper: paper on dark sections.
3. **Browser frame** — 19–20px radius, 1.5px ink border, paper chrome bar with three dots (coral, butter, mint), mono URL pill.
4. **Pin + note card** — numbered pin attached to an element, note card with target selector, type label, client words, and captured-context chips.
5. **Fix packet** — dark code window, mono type, coral keys, butter headings, mint quotes, with a copy button and a floating “Copied to clipboard” note.
6. **Price card** — surface card with hard ink shadow; Studio card is ink with paper text and a coral shadow, lifted 9px on desktop, with a rotated coral “Most studios” ribbon.

---

## 9. Imagery

No stock photos, no generic 3D blobs, no purple gradient blobs. The product itself is the imagery: browser frames, pins, notes, inbox cards, packets, inbox-zero receipts. The fake client site “Marlow & Moss” uses a hand-built SVG garden (arch window, sun, hills, flowers) in Leaf/Cream/Coral tones so the demo feels like a real client website rather than Pinloom’s own UI. Keep illustration flat, geometric and few.

---

## 10. Accessibility

- Focus ring: 2.5px Loom Iris, 3px offset, 6px radius; never remove without a replacement.
- Tap targets: 44px minimum on touch (primary buttons 46–54px; small controls get padding around them).
- Color is never the only signal: pin state also changes fill + text label; table uses check marks and words, not just ticks.
- Demo controls are real buttons with `aria-pressed`, tablists with `aria-selected`, tabs linked to panels, dialogs with `aria-modal` and Escape-to-close, and an `aria-live` region for note/send/copy announcements.
- Reduced motion disables bobbing, pin pop and smooth scroll.
- Don’t hide content on hover only; hover labels are extras, not the only way to know a target exists.

---

## 11. Brand don’ts

- Don’t call it “Pinloom AI”. The product is Pinloom; agent handoff is a capability.
- Don’t use “cheapest” as the headline. “Flat studio pricing” and “unlimited client reviewers” are the facts; price is below the incumbents, not the identity.
- Don’t use fake customer logos (no Canva, Mercury, etc.), invented “trusted by” counts or unshipped metrics.
- Don’t use the Pastel blue, Agentation cream/azure, React Grab command-only framing, or any competitor’s screenshots in marketing.
- Don’t put the widget’s core loop behind a waitlist today and call it live. Phase 0 says what is built; Phase 1 flips the widget on.
