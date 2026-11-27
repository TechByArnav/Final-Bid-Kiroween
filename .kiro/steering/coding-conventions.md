# Steering: Coding Conventions — Final Bid

(Superpowers-Workflow skill: design-first, test-first, evidence-based.)

## Architecture

- **Vanilla JS, ES modules**, bundled by Vite. No frameworks.
- **Pure core, DOM shell.** Everything under `src/core/` (generator, scoring, line math, RNG) is pure: no DOM, no fetch, no globals. Everything under `src/ui/` may touch the DOM but never the math directly — it calls the core.
- State is a plain object mutated only through named transition functions in `src/core/state.js`.

## Test-first

- Any function with a computable answer (all of `src/core/`) gets tests written before or with the implementation. Tests live in `tests/`, run with `node --test`.
- Every question family has at least one hand-computed test. Every scoring edge case has a test. The seeded generator has a determinism test.
- A feature is "done" only when `npm test` passes and the behavior was observed (not assumed) in the browser.

## Style

- `let`/`const`, never `var`. Prefer `const`.
- Named function declarations for exported functions; arrow functions only inline.
- Two-space indent, no semicolon debates (semicolons on), single quotes.
- Comments explain *why* when non-obvious, never restate the code.
- No magic numbers: rates, periods, and scoring constants live in named constants at module top.
- Currency always as a float in core, formatted only at the render boundary via one `formatMoney()` function (2dp, thousands separators).

## Performance

- One rAF loop per screen, not several. All per-frame animation reads state once and writes once.
- `passive: true` on scroll/touch listeners; `touch-action: none` only on the ghost drag element.
- No per-frame DOM writes beyond transforms/opacity (compositor-only).
- Fonts: `font-display: swap`, `<link rel="preconnect">` for font hosts.

## Accessibility

- Every interactive element: visible focus ring (never `outline: none` without replacement).
- `aria-*` state synced in the same handler that updates visuals.
- Tap targets ≥ 44×44px.

## Git

- Conventional-ish commits: `feat:`, `fix:`, `test:`, `chore:`, `docs:`.
- `.kiro/` always committed. `node_modules/`, `dist/`, `.working/` ignored.
