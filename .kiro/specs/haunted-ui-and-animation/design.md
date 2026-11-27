# Design — Haunted UI and Animation

## Design language (Brand Identity + Accent-Color-Hierarchy skills)

**60% base:** dark parchment / near-black (`oklch(12% 0.03 70)` body background, `oklch(93% 0.04 85)` card/parchment).
**30% supporting:** aged tan (`oklch(75% 0.06 80)`), ash smoke (`oklch(55% 0.02 80)`).
**10% accent:** deep burgundy `oklch(28% 0.12 20)` → reserved for the primary Appraise button, the true-value ghost indicator, and score highlight. Never used decoratively.

Candlelight: `oklch(72% 0.18 65)` — used only for glow halos, flame, and candle body. Not a background.

## Typography (Typography-Curation skill)

**Display:** Cormorant Garamond (SC variant for headings). Loaded via Google Fonts, `font-display: swap`.
**Body:** EB Garamond 400/500. Loaded via Google Fonts, `font-display: swap`.
**Numerics:** Both fonts use `font-variant-numeric: tabular-nums` on number elements. Monospace fallback for the typed-input: `ui-monospace, monospace`.
**Type scale:** `clamp()` fluid scale using a minor third (1.2) modular scale. Never px-only sizes.

## Candle timer (Frontend-Animation-Designer + Niche-Design-Hacks skills)

```
SVG candle structure:
  <g class="candle">
    <rect class="body" /> <!-- shrinks in y, translate up -->
    <path class="drip" /> <!-- sinusoidal wax drip, rAF-driven -->
    <line class="wick" />
    <g class="flame">
      <ellipse class="outer-glow" /> <!-- scale oscillates -->
      <path class="inner" />         <!-- jitter via layered sin() -->
    </g>
  </g>
```

rAF loop: each frame, `elapsed` → `fraction` (0→1 over 30s) updates:
1. Body rect `y` and `height` via SVGAnimatedLength or setAttribute.
2. Flame scale = `0.9 + 0.1 * sin(t*4.7) * sin(t*2.3)` (two incommensurable frequencies).
3. Wax drip path arc grows if `fraction > 0.3`.

`prefers-reduced-motion`: replace with a `<progress>` element, hide the SVG candle, no rAF.

## Number line (Bencho-Micro-Interactions + Niche-Design-Hacks skills)

Log scale spans `[lo, hi]` = `[truth / 10, truth * 10]` (two decades) or adjusted to nearest round decade. SVG `<line>` baseline with tick marks at 1-2-5 per decade rhythm.

**Ghost drag:** `<circle class="ghost-player">` on the SVG. `pointerdown` → `setPointerCapture` → `pointermove` → `xToValue`. On `pointerup`, spring return if cursor off-line. Glow: `filter: drop-shadow(0 0 8px var(--candlelight))`. Smoke smear: very short opacity-fading SVG `<path>` updated each move event, cleared after 200ms.

**True-value ghost reveal:** Injected at x = -48px off-screen (left). CSS `transition: transform 600ms cubic-bezier(0.17, 0.67, 0.35, 1.3)` (overshoot) on next rAF. Bullseye ring: SVG `<circle class="bullseye">` whose `r` maps `Math.log(ratio) / Math.log(2.5)` → `[8, 48]` and whose opacity is inverse.

## Fog (Frontend-Animation-Designer + Bencho-Micro-Interactions skills)

Canvas overlay, `pointer-events: none`, `position: absolute` over game area. 20 fog particles:
```
{ x, y, r, opacity, dx, dy, age }
```
Each rAF: age particles, fade out at `age > 400`, spawn 0-1 new per frame. Clear canvas, draw radial-gradient circles. Total JS budget tracked via `performance.now()` guards: skip if previous tick > 2ms.

## Receipt (Niche-Design-Hacks alpha borders, Impeccable typeset)

Styled as a thermal receipt / auction docket:
- Monospace uppercase header: "FINAL BID AUCTION HOUSE", long dashed dividers.
- Per-lot lines: lot number, question abbreviation, guess, truth, score/100.
- Total, verdict title, seed.
- Alpha border via `box-shadow` + backdrop-filter rather than a real border (niche-design-hacks alpha-border hack).
- "Save as PNG": uses `html2canvas` from a CDN script tag (no npm required for static hosting). Fallback: `<pre>` text summary.

## Responsive layout

- Flex column on mobile, two-column on ≥ 768px (line + side panel).
- `dvh` for the game area height (`min-height: 100dvh`).
- Touch target minimum 44×44px for all tappable elements.
- Ghost drag circle has a 44px hitbox even if visually smaller.

## `prefers-reduced-motion`

```css
@media (prefers-reduced-motion: reduce) {
  .ghost, .ghost-trail, .candle-flame, .fog-canvas,
  .bullseye, [data-animated] { animation: none !important; transition: none !important; }
  .candle { display: none; }
  .candle-fallback { display: block; }
}
```
