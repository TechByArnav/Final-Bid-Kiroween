# Tasks — Question Generator and Data

## RNG
- [x] Implement `mulberry32` (seed → deterministic float stream)
- [x] Unit test: seed 42 produces known sequence (3 values hand-computed)

## Family generators
- [x] Implement Family A — percent arithmetic + tip/tax
- [x] Unit tests: specific params produce exact known answer
- [x] Implement Family B — percent trap
- [x] Unit tests: "50% down then 50% up" = 75% of start
- [x] Implement Family C — compound interest
- [x] Unit tests: $1000 at 5% for 10yr = 1628.89
- [x] Implement Family D — doubling time
- [x] Unit tests: 7% → ~10.24yr (ln2/ln1.07)
- [x] Implement Family E — inflation
- [x] Unit tests: chosen year/amount against CPI ratio

## Round generator
- [x] `generateRound(seed, cpiData)` assembles 5 lots
- [x] Determinism test: same seed × 2 = deep equal
- [x] Variety test: different seeds produce different lot families at some position

## CPI data
- [x] Write `scripts/fetch-cpi.mjs`
- [x] Download or placeholder `public/data/cpi.json` (downloaded 1,366 monthly observations, 1913-01 to 2026-10, via FRED CPIAUCNS mirror of BLS CPI-U)
- [x] `scripts/README.md` with manual instructions
- [x] `cpiForYear` helper tested against known BLS value
