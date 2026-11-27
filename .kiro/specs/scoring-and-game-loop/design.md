# Design — Scoring and Game Loop

## Scoring curve

`ratio = max(g,t)/min(g,t)` (1 = perfect). Map `r` in [1.05, 2.5] to [100, 0] with a smooth (smoothstep) fall:

```
scoreLot(guess, truth):
  if guess <= 0 or !isFinite: return 0
  r = max(guess, truth) / min(guess, truth)
  if r <= 1.05: return 100
  if r >= 2.5:  return 0
  t = (r - 1.05) / (2.5 - 1.05)          // 0..1
  s = 1 - (t*t*(3-2*t))                  // smoothstep down, 1..0
  return round(100 * s)
```

Symmetric in over/under-guessing. Generous inside 5%.

## Modules

- `src/scoring.js` — `scoreLot`, `scoreRound(lotScores)`, `verdictTitle(total)`, pure.
- `src/game/state.js` — plain state object + pure transitions (`startRound`, `submitGuess`, `advanceLot`, `finishRound`). No DOM.
- `src/game/controller.js` — binds state to DOM, owns the timer.
- `src/line.js` — `boundsForTruth(truth)` (decades), `valueToX(value, bounds, width)`, `xToValue` (inverse, log scale), pure + tested.

## Timer

Deadline = `performance.now() + 30000`, checked each rAF frame against the candle render. Candle height = remaining fraction. Expiry calls the same `submitGuess` used by the button. Visibility pause stores remaining ms; resume recomputes deadline.

## Guess input

Ghost drag: pointer events (pointerdown/move/up, `setPointerCapture`) → x position → `xToValue`. Keyboard: line is a slider (`role="slider"`, arrow keys step one tick subdivision, Home/End decades). Typed input: number field, parse, clamp to bounds. All three write `state.guess` through one setter so they can never disagree.

## Reveal

On submit: freeze line, render truth ghost at `valueToX(truth)` with a spring (CSS transform transition, cubic-bezier overshoot), draw bullseye ring whose radius maps `ratio` (close = small tight ring). Show score + explanation, then "Next Lot" button; on lot 5 it reads "Render Verdict".

## Seed sharing

`?seed=N` parsed at load; "New Auction" sets `history.pushState` with a fresh 32-bit seed. Copyable on the receipt screen.
