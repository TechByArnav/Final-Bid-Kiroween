# Requirements — Scoring and Game Loop

## 1. Scoring

- **REQ-SCORE-1:** The system **shall** score each lot on ratio error: `ratio = max(guess, truth) / min(guess, truth)`.
- **REQ-SCORE-2:** The system **shall** award 100 points when `|ratio - 1| <= 0.05` (within 5% of truth) and 0 points when `ratio >= 2.5`, falling smoothly (cosine/linear-smooth curve) in between.
- **REQ-SCORE-3:** The score function **shall** be pure: `scoreLot(guess, truth) -> 0..100`, with defined results for guess = 0 (score 0) and guess = truth (score 100).
- **REQ-SCORE-4:** The verdict **shall** sum the 5 lot scores out of 500 and assign a title (e.g. "Master Appraiser", "Estate Liquidator") by score band.
- **REQ-SCORE-5:** The game **shall** display the per-lot score immediately after each reveal and the total on the verdict screen.

## 2. Game loop

- **REQ-LOOP-1:** The game **shall** present the 5 lots in sequence, one per screen, each with a 30-second melting-candle timer.
- **REQ-LOOP-2:** When time expires, the system **shall** submit the player's current guess automatically.
- **REQ-LOOP-3:** The player **shall** set a guess by dragging the ghost along a log-scale number line, and also by typing an exact number; both inputs update the same value.
- **REQ-LOOP-4:** The number line **shall** span at minimum two decades around the true answer (dynamic bounds), with labeled log tick marks, so the true answer is always reachable on the line.
- **REQ-LOOP-5:** On submit, the true-value ghost **shall** appear on the same scale; the gap between the two ghosts is the visual feedback, with a bullseye ring sized by closeness.
- **REQ-LOOP-6:** After each reveal, the system **shall** show the one-line explanation and a "Next Lot" control (or auto-advance after a short delay on mobile? No: explicit control).
- **REQ-LOOP-7:** The game **shall** be restartable ("New Auction") with a new random seed, and shareable with a seed via URL parameter, replaying the same round.

## 3. Timer

- **REQ-TIME-1:** The candle **shall** be the only visible timer, melting proportionally over 30 seconds.
- **REQ-TIME-2:** The timer **shall** be implemented with `requestAnimationFrame`-driven or timestamp-delta timing (not `setInterval` drift), pausable only by the browser losing focus (auto-restore without losing elapsed time).

## 4. Tests

- **REQ-LOOP-TEST-1:** Unit tests **shall** cover scoring edge cases: exact, within-5%, factor 2.5, factor beyond, guess 0, guess above/below truth.
- **REQ-LOOP-TEST-2:** The lot-bounds function (line range around truth) **shall** be pure and tested.

## Acceptance criteria

- AC1: `scoreLot(1628.89, 1628.89) === 100`; `scoreLot(3000, 1628.89) === 100` (ratio 1.84? verify: 1.84 within band → partial score); hand-computed values match.
- AC2: A timed-out lot still receives the current guess and a score.
- AC3: A URL with `?seed=42` produces the identical round on reload.
