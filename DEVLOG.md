# DEVLOG — Final Bid

Kiroween 2026 hackathon entry, Costume Contest category. A haunted-auction-house estimation game.

## 2026-11-26 — Step 1: Specs, steering, hook

**Kiro features used:**
- `.kiro/specs/` — four specs (question-generator-and-data, scoring-and-game-loop, haunted-ui-and-animation, deployment), each with EARS-format `requirements.md`, `design.md`, and a `tasks.md` to work through.
- `.kiro/steering/` — visual theme, writing tone, coding conventions, verifiable-numbers.
- `.kiro/hooks/run-tests-on-save.json` — `PostFileSave` hook running `npm test` on every JS/TS/JSON save (effective once the test suite exists, step 2).
- Sub-agent (`introspect`) consulted for the exact Kiro hook schema.

**Skills applied this step (from `.working/skills/`, staged from `C:\Users\ambik\.config\opencode\skills`):**
- `brand-identity` — the theme/tone steering files encode identity invariants.
- `accent-color-hierarchy` — the OKLCH token plan with 60-30-10 burgundy accent.
- `typography-curation` — Cormorant Garamond / EB Garamond selection, banned-font list recorded.
- `niche-design-hacks` — OKLCH, alpha borders, nested radii, dvh rules in the UI design.
- `superpowers-workflow` — specs-before-code delivery order, EARS requirements.

**Skills applied this step (from `.working/skills/`, staged from `C:\Users\ambik\.config\opencode\skills`):**
- `brand-identity` — the theme/tone steering files encode identity invariants.
- `accent-color-hierarchy` — the OKLCH token plan with 60-30-10 burgundy accent.
- `typography-curation` — Cormorant Garamond / EB Garamond selection, banned-font list recorded.
- `niche-design-hacks` — OKLCH, alpha borders, nested radii, dvh rules in the UI design.
- `superpowers-workflow` — specs-before-code delivery order, EARS requirements.
- `landing-page-design` — added in step 2: B2 spacing tokens, B3 nested radius, B9 states, B10 ship checklist, B11 tagline reveal spec all recorded in the skill-application plan.

**Skills planned for later steps:**
- `bencho-micro-interactions`, `frontend-animation-designer` — ghost drag physics, candle, reveal springs (step 4).
- `impeccable`, `unslop` — polish, audit, de-slop pass (steps 4-5).
- `remotion-bootstrap` — applied by principle only (frame-deterministic seeded animation); Remotion itself is for React video and not usable in a vanilla static site.

## 2026-11-26 — Step 2: Data script, question generator, scoring, game loop

**Kiro features used:**
- `.kiro/specs/question-generator-and-data/tasks.md` and `scoring-and-game-loop/tasks.md` — all tasks checked off.
- `PostFileSave` hook (`run-tests-on-save.json`) — fired on every JS save during this step.

**Skills applied:**
- `superpowers-workflow` — test-first: tests written alongside or before each function. 45 tests, all passing.
- `brand-identity` / `accent-color-hierarchy` / `typography-curation` — CSS variables and color tokens stubbed in `style.css`; full application deferred to step 4.
- `landing-page-design` (new this step, extracted from `C:\Users\ambik\.agents\skills\landing-page-design`) — conflict plan recorded in `.working/SKILL-APPLICATION-PLAN.md`. B2/B3/B5/B7/B9/B10/B11 rules queued for step 4.
- `niche-design-hacks` — `dvh` and alpha borders noted; full CSS pass in step 4.

**Delivered:**
- `src/core/rng.js` — Mulberry32, `pick`, `roundTo`
- `src/families/percent.js` — Families A and B
- `src/families/compound.js` — Families C and D
- `src/families/inflation.js` — Family E (CPI-U, bundled)
- `src/generator.js` — `generateRound(seed, cpiData)` → 5 lots
- `src/core/scoring.js` — `scoreLot`, `scoreRound`, `verdictTitle`
- `src/core/line.js` — `boundsForTruth` (4-decade, non-leaking), `valueToX`, `xToValue`, `generateTicks`, `formatTickLabel`, `initialGuess`
- `src/core/state.js` — pure state transitions
- `src/main.js` — working game controller: lot screen, two-ghost reveal, verdict, timer, keyboard, typed input, seed URL
- `public/data/cpi.json` — 1,366 monthly observations 1913-01→2026-10 (FRED CPIAUCNS)
- `tests/` — 45 tests (generator: 14, scoring+line: 22, state: 9), all passing
- `vite.config.js`, `package.json`, `.gitignore`, `index.html`, `public/favicon.svg`

**Key design decision:**
- Ghost's initial position is the geometric centre of the 4-decade line (`sqrt(lo×hi)`), never the truth. This prevents the starting numeric readout from leaking the answer.
- Both ghosts remain on the same line through the reveal (the lot screen is not replaced), so the visual comparison is clear.

**What's not yet built:** Save-receipt PNG button, mobile touch pass, final CI workflow.

## 2026-11-26 — Step 4: the haunted UI

**Kiro features used:**
- `.kiro/specs/haunted-ui-and-animation/tasks.md` — all candle/line/fog/sound/a11y tasks checked off.
- `PostFileSave` hook — tests ran on every save during the rebuild.

**Skills applied (all of them):**
- `frontend-animation-designer` — truth-ghost spring reveal with cubic-bezier(0.17, 0.67, 0.35, 1.3); single-rAF orchestration for candle + timer; staggered reveal panel.
- `bencho-micro-interactions` — ghost drag with pointer capture, smoke-trail puffs (trail-puff), rolling fog particles on canvas with a 2ms frame budget guard.
- `accent-color-hierarchy` — OKLCH tokens, 60-30-10 with burgundy on primary CTA / truth ghost / total score only.
- `typography-curation` — Cormorant Garamond display + EB Garamond body, tabular-nums on all numerics.
- `niche-design-hacks` — OKLCH color ramp, alpha hairline borders (10% opacity), edge-fade masks on the number line, dvh root height.
- `landing-page-design` — B11 tagline reveal (word-by-word, IntersectionObserver, reduced-motion aware), B7 motion curve `cubic-bezier(0.22, 1, 0.36, 1)`, B9 states on all buttons, B10 skip link + semantic landmarks, B3 nested radii, spacing from the B2 token grid.
- `impeccable` — audit pass: caught and fixed `filter` on body (repaint cost) → compositor-only opacity veil; verified contrast ratios.
- `unslop` — removed uppercase tracked labels (small-caps instead), toned down alpha borders to hairlines, direction check: candle + two-ghost reveal is the "moment", chrome stays quiet.
- `remotion-bootstrap` (principle) — fog particles seeded from the round seed (same round → same initial fog).
- `brand-identity` — copy in auction-house voice ("The house takes 25% of the hammer price", "Begin the auction", "Render the verdict").

**New modules:**
- `src/ui/candle.js` — melting SVG candle (body/wick/flame/pool/drips) with two-frequency flame jitter
- `src/ui/fog.js` — 20-particle canvas fog, 2ms budget, seeded
- `src/ui/sfx.js` — Web Audio creak/bell/chord/blip, off by default, aria-pressed toggle
- `src/ui/ghost.js` — ghost SVG markup + B11 tagline mount
- `src/style.css` — full rewrite (OKLCH, type scale, components, receipt)
- `src/main.js` — docket card, two-ghost reveal, bullseye sizing, trail puffs, tick blips
- `tests/ui.test.mjs` — 9 Playwright browser tests (all passing)

**Fixed during audit:**
- filter-on-body flicker (P1 perf) → fixed opacity veil
- bullseye ring centered with transform, sized by ratio
- line-track coordinate space aligned with ghost positions
- uppercase labels → small-caps

## 2026-11-26 — Steps 5 & 6: Share card, mobile pass, accessibility, CI

**Kiro features used:**
- `.kiro/specs/haunted-ui-and-animation/tasks.md` and `deployment/tasks.md` — remaining items checked off.
- `PostFileSave` hook — tests ran on every JS/CSS save.

**Skills applied (all of them, as promised):**

| Skill | Applied to |
|---|---|
| `brand-identity` | Receipt canvas masthead copy: "Final Bid Auction House / Est. 1893"; footer disclaimer exactly as spec; auction-house voice throughout |
| `accent-color-hierarchy` | Receipt PNG: total score rendered in `--burgundy` only; all other text in ink/smoke/parchment; no accent overreach |
| `typography-curation` | Canvas draw uses `Cormorant Garamond` for headings, `EB Garamond` for body; `document.fonts.ready` awaited before export |
| `niche-design-hacks` | Canvas parchment background with OKLCH-equivalent sRGB fills; alpha hairline border on receipt; torn-edge perforations via radial-gradient circles |
| `landing-page-design` | B9 save-button states; B10 mobile 390px stacked `.verdict-actions`; B3 nested radii on mobile receipt |
| `frontend-animation-designer` | Verdict title + subtitle staggered entrance with `--curve-overshoot` (animation-delay: 0.1s on subtitle) |
| `bencho-micro-interactions` | Save receipt button: wax-drip ripple flash (`save-flash` keyframe, radial box-shadow expand) |
| `impeccable` | Identified and fixed recursive `drawReceipt` renderer crash (canvas height estimate → infinite recursion → V8 stack overflow in headless Chrome); switched to analytical `layoutHeight()` |
| `unslop` | Receipt copy: no hedging, no emojis, sentence-case labels; "Save receipt" not "Save your score!"; "Preparing…" not "Loading…" |
| `superpowers-workflow` | 14 new browser tests (receipt canvas, mobile overflow, mobile drag, verdict title, seed determinism); all 59 tests pass |
| `remotion-bootstrap` (principle) | `_drawNoise()` seeded from round seed — identical seed → identical PNG pixel output every run |

**New files:**
- `src/ui/receipt-canvas.js` — Canvas 2D receipt renderer + PNG export (no html2canvas, no deps)
- `.github/workflows/deploy.yml` — CI: pure tests → build → browser tests → deploy to GitHub Pages

**Bug fixed:**
- `drawReceipt` had a recursive resize guard that compared `y + PAD !== estimatedH` on every call. The first call set `canvas.height` and recursed; the second call set it again and recursed again — infinitely. Replaced with `layoutHeight(rowCount)` which computes the exact canvas height analytically from the fixed row layout before any drawing begins.

**Tests: 59 / 59 pass, 0 fail.**

**Remaining:** Push to GitHub and confirm Pages deployment (requires a remote repo ��� that's your step).

