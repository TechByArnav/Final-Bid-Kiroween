# Steering: Visual Theme — Final Bid

## Identity (Brand-Identity skill)

This is a haunted auction house. Every UI decision should feel like it belongs in a candlelit Victorian estate. Parchment, ink, dripping wax, brass. Never tech, never ocean, never neon.

## Palette (Accent-Color-Hierarchy skill)

OKLCH custom properties only. Exact tokens:

```css
--color-base:       oklch(12% 0.03 70);     /* ink black — 60% */
--color-parchment:  oklch(93% 0.04 85);     /* parchment card/panel */
--color-tan:        oklch(75% 0.06 80);     /* aged tan — 30% support */
--color-smoke:      oklch(55% 0.02 80);     /* ash smoke — 30% support */
--color-candlelight: oklch(72% 0.18 65);    /* glow only, never bg */
--color-accent:     oklch(28% 0.12 20);     /* deep burgundy — 10% accent */
```

**60-30-10 rule enforced:** `--color-accent` is used ONLY for the primary Appraise/Submit action, the true-value ghost marker, and the total score highlight. Any other use is a violation.

No blue. No purple. No glows on static decorative text.

## Typography (Typography-Curation skill)

- **Display/heading:** Cormorant Garamond (SC caps for titles). Loaded from Google Fonts.
- **Body:** EB Garamond 400/500 italic.
- **Numerics:** Both fonts at `font-variant-numeric: tabular-nums slashed-zero`.
- **Forbidden:** Geist, Space Grotesk, Bricolage Grotesque, Instrument Sans, JetBrains Mono, Space Mono, Inter.
- Type scale: fluid `clamp()`, minor third ratio (1.2). No static px sizes on prose text.

## Hierarchy and spacing (Niche-Design-Hacks skill)

- Use OKLCH for all color ramps — predictable lightness, no mud in transitions.
- Nested border radii: outer-radius − padding = inner-element-radius (e.g., outer 16px, padding 12px → inner 4px).
- Alpha borders via `box-shadow: inset 0 0 0 1px oklch(93% 0.04 85 / 0.15)` rather than `border`.
- Icon stroke weight must match the x-height of adjacent text at same size.

## Motion (Frontend-Animation-Designer + Bencho-Micro-Interactions skills)

Spring config for ghost reveal: `{stiffness: 240, damping: 18, mass: 1}` (translated to cubic-bezier overshoot `cubic-bezier(0.17, 0.67, 0.35, 1.3)`).
Candle flame: two incommensurable sine frequencies (`4.7` Hz, `2.3` Hz). Never a CSS loop with identical period.
All ambient motion (fog, flicker) must respect `prefers-reduced-motion: reduce` — disable completely, provide static alternative.

## Vocabulary

| Use | Never use |
|---|---|
| Lot | Level, Round, Stage, Challenge |
| Appraisal | Guess, Score (as verb) |
| Verdict | Result, Game Over |
| Receipt | Summary, Share card |
| Appraiser | Player, User |
| Auction house | Game, App |

Do not use: dive, depth, any other game's branding.
