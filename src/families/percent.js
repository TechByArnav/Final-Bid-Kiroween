/**
 * percent.js — Families A and B: percent arithmetic and percent traps.
 *
 * Family A — straightforward percentage and tip-plus-tax questions.
 *   Exact answers, clean numbers.
 * Family B — "falls X% then rises X%" style questions where the
 *   correct answer is NOT the starting value. This is the trap.
 */

import { pick, roundTo } from '../core/rng.js';

// Clean parameters only (steering: verifiable-numbers.md).
const RATES_A = [3, 5, 7, 10];          // simple percent rates
const RATES_TIP = [10, 15, 20];         // tip rates
const TAX_RATES = [5, 7, 8, 10];        // sales tax rates
const RATES_TRAP = [10, 20, 25, 30, 50]; // trap rates
const AMOUNTS = [
  120, 240, 360, 480, 600, 900,
  1200, 1500, 1800, 2400, 3200, 4800, 6000
];

/**
 * Family A: "X% of $Y" or "bill + tip + tax".
 * Returns a Lot object.
 */
export function familyA(rand) {
  if (rand() < 0.6) {
    // Variant 1: straight percent of an amount.
    const rate = pick(RATES_A, rand);
    const amount = pick(AMOUNTS, rand);
    const truth = roundTo((rate / 100) * amount, 2);
    return {
      family: 'A',
      unit: '$',
      question: `The house takes ${rate}% of the hammer price, $${amount.toLocaleString()}. What is the commission?`,
      truth,
      explanation: `${rate}% of $${amount.toLocaleString()} = $${truth.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}.`
    };
  }
  // Variant 2: bill plus tip plus tax.
  const tipRate = pick(RATES_TIP, rand);
  const taxRate = pick(TAX_RATES, rand);
  const bill = pick(AMOUNTS.slice(0, 8), rand);
  const truth = roundTo(bill * (1 + (tipRate + taxRate) / 100), 2);
  return {
    family: 'A',
    unit: '$',
    question: `A dinner in the old dining hall costs $${bill.toLocaleString()}, plus a ${tipRate}% tip and ${taxRate}% tax. What is the total?`,
    truth,
    explanation: `$${bill.toLocaleString()} + ${tipRate}% tip + ${taxRate}% tax = $${bill} x 1.${(tipRate + taxRate).toString().padStart(2, '0')} = $${truth.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}.`
  };
}

/**
 * Family B: percent trap. "An amount falls X% then rises X%".
 * The naive answer (the original amount) is wrong; the correct answer is
 * start * (1 - r) * (1 + r) = start * (1 - r²).
 */
export function familyB(rand) {
  const rate = pick(RATES_TRAP, rand);
  const start = pick(AMOUNTS, rand);
  const r = rate / 100;
  const truth = roundTo(start * (1 - r) * (1 + r), 2);
  const naive = start;
  return {
    family: 'B',
    unit: '$',
    question: `A portrait valued at $${start.toLocaleString()} loses ${rate}% of its value in a damp spring, then recovers ${rate}% in a dry summer. What is it worth now?`,
    truth,
    explanation: `Down ${rate}% then up ${rate}% is not a wash: $${start.toLocaleString()} × ${(1 - r).toFixed(2)} × ${(1 + r).toFixed(2)} = $${truth.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}, not $${naive.toLocaleString()}.`
  };
}
