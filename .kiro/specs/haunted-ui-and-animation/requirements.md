# Requirements — Haunted UI and Animation

## 1. Visual palette

- **REQ-UI-1:** The UI **shall** use the following design tokens exclusively: parchment (`#F5EDD9` base), candlelight (`#E8A020`), ink black (`#1A1008`), deep burgundy (`#6B0F1A`). No blue.
- **REQ-UI-2:** The palette **shall** observe 60-30-10 hierarchy: 60% parchment/dark base, 30% supporting neutrals (aged tan, smoke), 10% burgundy accent on primary action and true-value ghost only.
- **REQ-UI-3:** All color tokens **shall** be OKLCH CSS custom properties for predictable lightness ramps and accessible contrast.

## 2. Typography

- **REQ-TYPE-1:** The display/heading font **shall** be a high-craft serif with period atmosphere (Cormorant Garamond or Playfair Display SC), not from the blocked list (Geist, Space Grotesk, Bricolage Grotesque, Instrument Sans, JetBrains Mono, Space Mono).
- **REQ-TYPE-2:** Body text **shall** be a readable serif (EB Garamond or similar).
- **REQ-TYPE-3:** Numbers in the question and on the number line **shall** use a tabular-numeral variant so columns align (font-variant-numeric: tabular-nums).

## 3. Candle timer

- **REQ-CANDLE-1:** A SVG or Canvas candle **shall** melt visibly: the wick and flame shrink, wax drips, the body shortens in real time over 30 seconds.
- **REQ-CANDLE-2:** The flame **shall** flicker with a low-frequency noise or perlin-lite jitter (not a simple CSS loop).
- **REQ-CANDLE-3:** With `prefers-reduced-motion`, the candle **shall** still show time remaining (via a progress indicator) but all animation **shall** be replaced by a plain fill/depleting bar.

## 4. Number line

- **REQ-LINE-1:** The draggable ghost **shall** glow (radial candlelight halo) and trail a very faint smoke smear behind it on drag.
- **REQ-LINE-2:** The true-value ghost **shall** animate onto the line from off-screen with a spring overshoot (cubic-bezier), then settle.
- **REQ-LINE-3:** The bullseye ring **shall** scale inversely with closeness: a tight bright ring for near misses, a wide faded ring for far misses.
- **REQ-LINE-4:** Tick marks and labels on the log line **shall** match the display font and use tabular numerals with appropriate suffixes (K, M, etc.).

## 5. Atmosphere

- **REQ-FOG-1:** A Canvas fog layer behind the game area **shall** drift slowly, with a fixed frame budget (target ≤ 2ms of JS per rAF tick, capped at 20 fog particles). No fog on `prefers-reduced-motion`.
- **REQ-FOG-2:** A subtle candle-flicker brightness pulse **shall** modulate the parchment background, implemented as a `hue-rotate`/`brightness` CSS animation (no JavaScript per frame).
- **REQ-FOG-3:** The page **shall** not block first paint for more than 500ms on a mid-range phone (no long synchronous script, no render-blocking font without `font-display: swap`).

## 6. Sound

- **REQ-SFX-1:** Optional ambient/interaction sounds (a creak on lot load, a bell on submit, a verdict chord) **shall** be playable via the Web Audio API or pre-encoded short mp3/ogg files.
- **REQ-SFX-2:** Sound **shall** be off by default. A clearly visible toggle with accessible label **shall** enable it.
- **REQ-SFX-3:** No audio **shall** autoplay.

## 7. Verdict and receipt

- **REQ-RECEIPT-1:** The verdict screen **shall** present an "auction receipt" styled card: lot lines, scores, total, verdict title, and seed.
- **REQ-RECEIPT-2:** A "Save as PNG" button **shall** export the receipt using `html2canvas` or the Canvas API; it **shall** show a brief loading state and handle failure gracefully with a text fallback.
- **REQ-RECEIPT-3:** The receipt **shall** include the seed so the round can be replayed.

## 8. Accessibility and mobile

- **REQ-A11Y-1:** All interactive elements **shall** be keyboard reachable with visible focus indicators.
- **REQ-A11Y-2:** Color contrast **shall** meet WCAG 2.1 AA for all text.
- **REQ-A11Y-3:** The ghost drag control **shall** have ARIA role="slider" with aria-valuenow, aria-valuemin, aria-valuemax, aria-label.
- **REQ-A11Y-4:** The layout **shall** use `dvh` units and be fully usable on a 375px viewport without horizontal scroll.
- **REQ-A11Y-5:** The receipt Save PNG button **shall** have a text alternative (`aria-label`).
