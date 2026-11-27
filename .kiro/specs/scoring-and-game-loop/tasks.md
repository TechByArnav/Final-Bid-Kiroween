# Tasks — Scoring and Game Loop

## Scoring
- [x] Implement `scoreLot` (pure, ratio-based, smoothstep band)
- [x] Implement `scoreRound` / `verdictTitle` banding
- [x] Unit tests: exact / within 5% / factor 2.5 / beyond / guess 0 / over vs under symmetry

## Number line
- [x] Implement `boundsForTruth`, `valueToX`, `xToValue` (log scale)
- [x] Unit tests: round-trip value→x→value, tick generation, clamping

## Game state
- [x] Implement pure state transitions (startRound, submitGuess, advanceLot, finishRound)
- [x] Unit tests for transitions (timeout submit uses current guess; 5 lots then verdict)

## Controller (working, ugly stage)
- [x] Wire DOM: question screen, guess display, submit, reveal, next, verdict
- [x] rAF timer with 30s deadline, visibility pause, auto-submit on expiry
- [x] Typed-number input synced with line position
- [x] Keyboard slider behavior (arrows, Home/End)
- [x] `?seed=` URL handling and "New Auction" re-seed
- [x] Manual smoke pass: play a full round top to bottom (Node smoke test 50 seeds)
