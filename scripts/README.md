# scripts/

## fetch-cpi.mjs

One-time script that builds `public/data/cpi.json`, the bundled US CPI-U
monthly index used by the inflation questions (Family E).

- Source: BLS CPI-U, all items, not seasonally adjusted (1982-84=100),
  retrieved via FRED series [CPIAUCNS](https://fred.stlouisfed.org/data/CPIAUCNS).
- Run: `node scripts/fetch-cpi.mjs`
- If the download fails, the script writes a clearly-marked placeholder.
  Manual fix: download the CSV from the FRED link above, save it as
  `cpi_probe.csv` in this folder, then run:
  `node scripts/fetch-cpi.mjs --from-file cpi_probe.csv`

The game makes no network calls at runtime; the JSON is bundled.
