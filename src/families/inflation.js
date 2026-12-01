/**
 * inflation.js — Family E: CPI-U inflation questions.
 *
 * Two variants (picked by first rand() call):
 *   Forward  (60%): "What is $A from startYear worth today?"
 *   Backward (40%): "In today's money $A is worth how much in startYear?"
 *
 * Never references a year outside the bundled data range.
 * Never extrapolates; never guesses.
 */

import { pick, roundTo } from '../core/rng.js';

const AMOUNTS = [1, 2, 5, 10, 20, 50, 100, 500, 1000];

const money = (v) =>
  `$${v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/**
 * Compute the CPI value for a given year.
 * Uses the annual average of all available months for stability.
 */
export function cpiForYear(series, year) {
  const rows = series.filter(r => r.year === year);
  if (rows.length === 0) throw new Error(`CPI data missing for year ${year}`);
  return rows.reduce((acc, r) => acc + r.index, 0) / rows.length;
}

/**
 * Family E — inflation question using bundled CPI-U data.
 */
export function familyE(rand, cpiData) {
  const { series, as_of } = cpiData;

  // ── Determine data range ───────────────────────────────────────────────
  const years     = [...new Set(series.map(r => r.year))].sort((a, b) => a - b);
  const firstYear = years[0];
  const lastYear  = years[years.length - 1];

  const eligibleYears = years.filter(y => y >= firstYear && y <= lastYear - 10);
  if (eligibleYears.length === 0) {
    throw new Error('CPI data range too narrow for Family E questions (need >= 10 years).');
  }

  // ── Pick variant FIRST so year/amount draws are stable ────────────────
  const backward = rand() < 0.4;
  const startYear = pick(eligibleYears, rand);
  const amount    = pick(AMOUNTS,       rand);

  const startCPI = cpiForYear(series, startYear);
  const endCPI   = cpiForYear(series, lastYear);

  // Format "as_of" date
  const [asOfYear, asOfMonth] = as_of.split('-').map(Number);
  const monthName  = new Date(asOfYear, asOfMonth - 1, 1)
    .toLocaleString('en-US', { month: 'long' });
  const latestLabel = `${monthName} ${asOfYear}`;

  if (backward) {
    // "In today's money, $X — what was that worth in YEAR?"
    const truth = roundTo(amount * (startCPI / endCPI), 2);
    return {
      family: 'E', unit: '$',
      question: `In ${latestLabel}, $${amount} buys a certain basket of goods. What would that same basket have cost in ${startYear}, in ${startYear} dollars?`,
      truth,
      explanation: `CPI-U: ${startCPI.toFixed(1)} (${startYear}) → ${endCPI.toFixed(1)} (${lastYear}). $${amount} ÷ (${endCPI.toFixed(1)} / ${startCPI.toFixed(1)}) = ${money(truth)}.`,
    };
  }

  // Forward: "What is $X from YEAR worth today?"
  const truth = roundTo(amount * (endCPI / startCPI), 2);
  return {
    family: 'E', unit: '$',
    question: `In ${startYear}, one could purchase $${amount} worth of goods. What would that same basket cost in ${latestLabel}, adjusted for US CPI-U inflation?`,
    truth,
    explanation: `CPI-U: ${startCPI.toFixed(1)} (${startYear}) → ${endCPI.toFixed(1)} (${lastYear}). $${amount} × (${endCPI.toFixed(1)} / ${startCPI.toFixed(1)}) = ${money(truth)}.`,
  };
}
