/**
 * inflation.js — Family E: CPI-U inflation questions.
 *
 * "What is $A from [startYear] worth in [latestYear]?"
 * Answer = amount * (latestCPI / cpiForYear(startYear))
 *
 * Never references a year outside the bundled data range.
 * Never extrapolates; never guesses.
 */

import { pick, roundTo } from '../core/rng.js';

const AMOUNTS = [1, 2, 5, 10, 20, 50, 100, 500, 1000];

/**
 * Compute the CPI value to use for a given year from the bundled dataset.
 * Uses the annual average of all available months for stability.
 * Falls back to the January entry if only one month exists.
 *
 * @param {Array<{year:number,month:number,index:number}>} series
 * @param {number} year
 * @returns {number}
 */
export function cpiForYear(series, year) {
  const rows = series.filter(r => r.year === year);
  if (rows.length === 0) {
    throw new Error(`CPI data missing for year ${year}`);
  }
  const sum = rows.reduce((acc, r) => acc + r.index, 0);
  return sum / rows.length;
}

/**
 * Family E: inflation question using bundled CPI-U data.
 *
 * @param {() => number} rand
 * @param {{ source: string, as_of: string, series: Array<{year:number,month:number,index:number}> }} cpiData
 * @returns {object} Lot
 */
export function familyE(rand, cpiData) {
  const { series, as_of } = cpiData;

  // Determine the data range.
  const years = [...new Set(series.map(r => r.year))].sort((a, b) => a - b);
  const firstYear = years[0];
  const lastYear = years[years.length - 1];

  // Pick a start year with enough gap (at least 10 years from the last).
  // Allow from firstYear to (lastYear - 10) to stay inside the data.
  const eligibleYears = years.filter(y => y >= firstYear && y <= lastYear - 10);
  if (eligibleYears.length === 0) {
    throw new Error('CPI data range too narrow for Family E questions (need >= 10 years).');
  }

  const startYear = pick(eligibleYears, rand);
  const amount = pick(AMOUNTS, rand);

  const startCPI = cpiForYear(series, startYear);
  const endCPI = cpiForYear(series, lastYear);

  const truth = roundTo(amount * (endCPI / startCPI), 2);

  // Format "as_of" for the question text: "2024-11" → "November 2024".
  const [asOfYear, asOfMonth] = as_of.split('-').map(Number);
  const monthName = new Date(asOfYear, asOfMonth - 1, 1)
    .toLocaleString('en-US', { month: 'long' });
  const latestLabel = `${monthName} ${asOfYear}`;

  return {
    family: 'E',
    unit: '$',
    question: `In ${startYear}, one could purchase $${amount} worth of goods. What would that same basket cost in ${latestLabel}, adjusted for US CPI-U inflation?`,
    truth,
    explanation: `CPI-U: ${startCPI.toFixed(1)} (${startYear}) → ${endCPI.toFixed(1)} (${lastYear}). $${amount} × ${(endCPI / startCPI).toFixed(4)} = $${truth.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}.`
  };
}
