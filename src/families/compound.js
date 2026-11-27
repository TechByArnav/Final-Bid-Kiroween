/**
 * compound.js — Families C and D: compound interest and doubling time.
 *
 * Family C — "$P at r% for n years, compounded annually".
 * Family D — "at r% compounded annually, how many years to double?".
 */

import { pick, roundTo } from '../core/rng.js';

const RATES = [3, 5, 7, 10];     // steering: clean rates only
const PERIODS = [5, 10, 20, 30]; // steering: clean periods only
const PRINCIPALS = [
  100, 250, 500, 1000, 1500, 2000, 2500, 5000, 10000, 25000, 50000
];

const money = (v) => `$${v.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;

/**
 * Family C: compound interest, annual compounding (stated in question text).
 */
export function familyC(rand) {
  const principal = pick(PRINCIPALS, rand);
  const rate = pick(RATES, rand);
  const years = pick(PERIODS, rand);
  const truth = roundTo(principal * Math.pow(1 + rate / 100, years), 2);
  return {
    family: 'C',
    unit: '$',
    question: `An estate invests ${money(principal).replace('.00','')} at ${rate}% per year, compounded annually, for ${years} years. What is it worth at the end?`,
    truth,
    explanation: `${money(principal).replace('.00','')} × (1.${String(rate).padStart(2, '0')})^${years} = ${money(truth)}.`
  };
}

/**
 * Family D: doubling time at a given rate, annual compounding.
 * truth = ln(2) / ln(1 + r) years, 1 decimal place.
 */
export function familyD(rand) {
  const rate = pick(RATES, rand);
  const truth = roundTo(Math.log(2) / Math.log(1 + rate / 100), 1);
  return {
    family: 'D',
    unit: 'years',
    question: `A trust left in the vault grows at ${rate}% per year, compounded annually. How many years until it doubles? (One decimal place.)`,
    truth,
    explanation: `ln(2) / ln(1 + ${rate}/100) = ${truth} years.`
  };
}
