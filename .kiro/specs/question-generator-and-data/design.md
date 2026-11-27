# Design — Question Generator and Data

## RNG

Mulberry32 (fast, seedable, 32-bit):

```js
function mulberry32(seed) {
  return function() {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = t + Math.imul(t ^ (t >>> 7), 61 | t) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
```

## Lot type

```ts
type Lot = {
  id: number            // 0-4
  family: 'A'|'B'|'C'|'D'|'E'
  question: string
  truth: number
  unit: string          // '$' | 'years'
  explanation: string
  hint: string          // e.g. 'P × (1+r)^n'
}
```

## Family dispatch by position

```
slot 0,1 → rand() < 0.5 ? A : B
slot 2,3 → rand() < 0.5 ? C : D
slot 4   → E
```

## Family generators

**A — Percent arithmetic**
Pick `rate` ∈ {3,5,7,10}, `amount` from `roundAmounts`. Variants: (a) simple percent; (b) bill + tip + tax (two rates). Truth: exact.

**B — Percent trap**
Pick `rate` ∈ {10,20,25,30,50}, `start` from `roundAmounts`. Truth: `start * (1 - rate/100) * (1 + rate/100)`. Explanation notes the asymmetry.

**C — Compound interest**
Pick `principal` ∈ round amounts, `rate` ∈ {3,5,7,10}, `years` ∈ {5,10,20,30}. Truth: `principal * Math.pow(1 + rate/100, years)`.

**D — Doubling time**
Pick `rate` ∈ {3,5,7,10}. Truth: `Math.log(2) / Math.log(1 + rate/100)` (years, 1 dp). Unit: 'years'.

**E — Inflation**
Pick `startYear` from bundled range (1920-2015 to give ≥10yr gap). Pick `amount` ∈ round amounts. Latest month taken from last entry in cpi.json. Truth: `amount * (latestCPI / cpiForYear(startYear))`, rounded to nearest cent. Never asks outside bundled range.

## CPI data shape

`public/data/cpi.json`:
```json
{
  "source": "BLS CPI-U, All Urban Consumers, 1982-84=100",
  "as_of": "2024-11",
  "series": [
    { "year": 1913, "month": 1, "index": 9.8 },
    ...
  ]
}
```

`cpiForYear(year)` averages all months of that year for stability, or uses January if only January is available.

## Module layout

```
src/
  generator.js     — generateRound(seed, cpiData), pure
  families/
    percent.js     — familyA, familyB
    compound.js    — familyC, familyD
    inflation.js   — familyE
  rng.js           — mulberry32
public/
  data/cpi.json
scripts/
  fetch-cpi.mjs    — downloads BLS CPI-U and writes cpi.json
  README.md        — instructions for manual download if fetch fails
```
