# Steering: All Numbers Are Verifiable

## Rule

**Every number that appears in the game must be traceable to either (a) the bundled BLS CPI-U data, (b) an arithmetic computation from the question's own parameters, or (c) a constant defined in a config module with a comment naming its source.**

No number may be invented, rounded for narrative effect, or presented without a computable backing.

## Enforcement

1. **Question answers** are computed by the generator at generation time. The question text and the answer must both come from the same parameter object — the text is rendered from the parameters, never hand-written per question.
2. **Hand-checked tests.** Every question family has a unit test with a value computed by hand (or a trusted independent source) that the generator must match to the cent:
   - $1,000 at 5% for 10 years → $1,628.89 (1000 × 1.05¹⁰ = 1628.894627)
   - $100 falls 50% rises 50% → $75 (100 × 0.5 × 1.5)
   - Doubling at 7% → 10.24 years (ln 2 / ln 1.07 = 10.2448)
   - 17% of $2,340 → $397.80
3. **Inflation answers** are always computed from `public/data/cpi.json` entries. If a year is missing from the data, the generator must not use it. Never extrapolate.
4. **Explanation strings** must restate the parameters and the operation ("$100 × 1.05¹⁰ = $1,628.89") so the player can verify the arithmetic themselves.
5. **Footer attribution** must state the exact "as of" month of the CPI bundle and the BLS series name. If the bundle is placeholder data, the footer must say so.
6. **Scoring constants** (5% full-credit band, 2.5 zero-point ratio) live as named constants in `src/core/scoring.js` with a comment explaining the generosity rationale.
7. The disclaimer "This appraisal is not financial advice." must appear in the footer on every page.
