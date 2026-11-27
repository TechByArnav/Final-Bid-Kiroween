# Requirements — Question Generator and Data

## 1. Seeded round generation

- **REQ-GEN-1:** The system **shall** generate a round of 5 lots from a 32-bit integer seed such that the same seed always yields the same 5 lots in the same order.
- **REQ-GEN-2:** The system **shall** implement the seed as a pure function `generateRound(seed, cpiData) -> Lot[]` with no side effects and no use of global random state.
- **REQ-GEN-3:** The system **shall** assign lot families by position: lots 1-2 use percent-arithmetic or percent-trap families; lots 3-4 use compound interest or doubling time; lot 5 uses inflation.
- **REQ-GEN-4:** The generator **shall** use only "clean" parameters: rates of 3, 5, 7, or 10 percent; periods of 5, 10, 20, or 30 years; and round dollar amounts (multiples of 10, 100, or 1000 appropriate to magnitude).

## 2. Question families

- **REQ-FAM-1:** Family A (percent arithmetic) **shall** ask questions of the form "X% of $Y" or "bill plus tip and tax", where the true answer is exact to the cent.
- **REQ-FAM-2:** Family B (percent trap) **shall** ask questions of the form "an amount falls P% then rises P%", where the true answer differs from the naive same-amount answer.
- **REQ-FAM-3:** Family C (compound interest) **shall** ask "principal at rate R for N years compounded annually", with the true answer equal to `principal * (1 + R)^N` rounded to the cent. The question text **shall** state the compounding assumption (annual, unless stated).
- **REQ-FAM-4:** Family D (doubling time) **shall** ask "at R% compounded annually, how many years to double", with the true answer `ln(2) / ln(1 + R)` rounded to 1 decimal.
- **REQ-FAM-5:** Family E (inflation) **shall** ask "what is $A from year Y worth in [latest bundled year]", computed from the CPI-U ratio of the latest bundled month to the January (or nearest available) index of year Y. The generator **shall not** emit any year outside the bundled data range.
- **REQ-FAM-6:** Every lot **shall** carry a one-line `explanation` string, shown after the reveal, that names the rule and the numbers used.

## 3. CPI data

- **REQ-DATA-1:** The repository **shall** bundle US CPI-U monthly data as a small JSON file containing year, month, and index for every month from 1913 to the latest available.
- **REQ-DATA-2:** A one-time script under `scripts/` **shall** create the JSON file. The runtime application **shall** make no live network requests.
- **REQ-DATA-3:** The footer **shall** display the data source (BLS CPI-U) and the "as of" month.
- **REQ-DATA-4:** If the download cannot be completed, the script **shall** emit a clearly-marked placeholder file, and the developer-facing README in `scripts/` **shall** state exactly what to download manually.

## 4. Testability

- **REQ-TEST-1:** All generator and data functions **shall** be pure (no I/O, no globals) and importable by a test runner without a DOM.
- **REQ-TEST-2:** Unit tests **shall** cover every family with hand-computed known answers, plus a determinism test (same seed twice yields identical rounds) and a different-seed test.

## Acceptance criteria

- AC1: `generateRound(seed)` twice returns deep-equal results.
- AC2: A lot at seed X answers to the hand-checked value, e.g. `$1,000 at 5% for 10 years` → `1628.89`.
- AC3: No question text references a year not present in `public/data/cpi.json`.
- AC4: The full test suite passes.
