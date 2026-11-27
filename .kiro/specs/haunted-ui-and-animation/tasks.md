# Tasks — Haunted UI and Animation

## Tokens and typography
- [x] Write CSS custom properties: OKLCH palette tokens (parchment, candlelight, ink, burgundy, smoke, tan)
- [x] Load Cormorant Garamond + EB Garamond from Google Fonts with font-display:swap
- [x] Apply type scale (clamp fluid), tabular-nums on all numeric elements
- [x] Verify contrast AA: ink on parchment, candlelight on dark background (by inspection; ink=oklch(15%) on parchment=oklch(91%) is high contrast)
- [x] small-caps labels (lot count, docket-rule, receipt head) — not uppercase tracked text (unslop pass)

## Candle timer
- [x] SVG candle: body, wick, flame ellipse, outer glow (src/ui/candle.js)
- [x] rAF loop: fraction 0→1 drives body height, wick shrink, flame jitter (two incommensurable sin frequencies 4.7 + 2.3)
- [x] Wax drip path growing at mid-point (>30% frac)
- [x] prefers-reduced-motion: show <progress> bar, hide candle SVG
- [x] Candle updater called from the single game rAF loop (no second loop)

## Number line
- [x] SVG baseline with log-scale tick marks (1-2-5 per decade)
- [x] Player ghost circle: pointer events, setPointerCapture, spring release
- [x] Glow filter + smoke smear trail (trail-puff CSS animation, bencho skill)
- [x] Keyboard slider: role=slider, arrow/Home/End, aria attributes
- [x] Typed input synced to ghost position
- [x] True-value ghost: overshoot spring reveal (CSS cubic-bezier(0.17,0.67,0.35,1.3))
- [x] Bullseye ring: size mapped to ratio, opacity inverse, centred with transform translate(-50%,-50%)
- [x] Line edge-fade masks (niche-design-hacks: ::before / ::after on .line-wrap)
- [x] Tick blip SFX on major-tick crossing (sfx.tickBlip)

## Fog and atmosphere
- [x] Canvas fog layer: 20 particles, 2ms budget guard, seeded from round seed (src/ui/fog.js)
- [x] Flicker veil: fixed overlay, opacity keyframe, compositor-only (no filter on body)
- [x] prefers-reduced-motion: canvas disabled, flicker veil hidden

## Sound
- [x] Web Audio API tone generator for creak (new lot), bell (submit), verdict chord, tick blip
- [x] Off by default; accessible toggle (aria-pressed)
- [x] No autoplay guards

## Title screen
- [x] B11 tagline reveal: word-by-word IntersectionObserver animation (src/ui/ghost.js mountTagline)
- [x] Cormorant Garamond display heading
- [x] "Begin the auction" primary CTA

## Verdict / receipt
- [x] Receipt layout: torn edge hint, dashed dividers, lot lines, total, seed
- [x] Verdict title + subtitle by score band

## Accessibility and mobile
- [x] Focus ring audit: :focus-visible outline on all interactive elements
- [x] Skip link (visually hidden, appears on focus)
- [x] Mobile 375px viewport: no overflow (max-width 680px with padding, responsive)
- [x] Semantic HTML: main/article/footer landmarks, h1 visually-hidden + h2 visible
- [x] aria-live region for guess display
- [x] 44px touch targets: ghost hitbox, all buttons min-height 44/56px
- [x] 9 browser UI tests passing (Playwright, Chromium, dist/)

## Remaining (step 5)
- [x] Canvas receipt PNG export ("Save receipt" button, src/ui/receipt-canvas.js)
- [x] Mobile 390px pass with touch drag verification (browser test: no horizontal overflow, ghost drag)
- [x] Final impeccable/unslop polish pass (verdict entrance animation, save-button flash, stacked mobile actions)
- [x] CI workflow (.github/workflows/deploy.yml)
