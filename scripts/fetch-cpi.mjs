/**
 * fetch-cpi.mjs — one-time script that builds public/data/cpi.json.
 *
 * Source: FRED series CPIAUCNS (monthly US CPI-U, all items,
 * not seasonally adjusted, 1982-84=100), which mirrors the BLS series
 * from 1913-01. No runtime network calls: the JSON is bundled in the repo.
 *
 * Run:  node scripts/fetch-cpi.mjs
 * Output: public/data/cpi.json
 */

import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(HERE, '..', 'public', 'data', 'cpi.json');
const URL_ = 'https://fred.stlouisfed.org/graph/fredgraph.csv?id=CPIAUCNS';

async function main() {
  let csv;
  try {
    const res = await fetch(URL_, { redirect: 'follow' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    csv = await res.text();
    if (!csv.startsWith('observation_date')) throw new Error('unexpected payload (not FRED CSV)');
  } catch (err) {
    console.error(`Download failed: ${err.message}`);
    console.error('FALLBACK: writing a small placeholder file.');
    console.error('To fix manually: open in a browser and save as cpi_probe.csv next to this');
    console.error('script, then run:  node scripts/fetch-cpi.mjs --from-file cpi_probe.csv');
    if (process.argv.includes('--from-file')) {
      csv = readFileSync(resolve(HERE, process.argv[process.argv.indexOf('--from-file') + 1]), 'utf8');
    } else {
      const placeholder = {
        source: 'PLACEHOLDER — not real data. BLS CPI-U via FRED CPIAUCNS',
        as_of: '1913-01',
        placeholder: true,
        series: [
          { year: 1913, month: 1, index: 9.8 },
          { year: 2024, month: 11, index: 315.5 }
        ]
      };
      mkdirSync(dirname(OUT), { recursive: true });
      writeFileSync(OUT, JSON.stringify(placeholder, null, 2) + '\n');
      console.error(`Wrote placeholder to ${OUT}`);
      process.exit(2);
    }
  }

  const series = [];
  let as_of = null;
  for (const line of csv.trim().split('\n').slice(1)) {
    const [date, value] = line.split(',');
    if (value === '.') continue; // FRED missing-value marker
    const [y, m] = date.split('-').map(Number);
    series.push({ year: y, month: m, index: Number(value) });
    as_of = `${y}-${String(m).padStart(2, '0')}`;
  }

  if (series.length < 100) {
    console.error('Suspiciously few rows; refusing to write.');
    process.exit(1);
  }

  const out = {
    source: 'US Bureau of Labor Statistics, CPI-U (all items, not seasonally adjusted, 1982-84=100), retrieved via FRED series CPIAUCNS',
    as_of,
    series
  };
  mkdirSync(dirname(OUT), { recursive: true });
  writeFileSync(OUT, JSON.stringify(out) + '\n');
  console.log(`Wrote ${series.length} monthly observations (${series[0].year}-${series[0].month} to ${as_of}) to ${OUT}`);
}

main();
