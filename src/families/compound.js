/**
 * compound.js — Families C and D: compound interest and doubling/halving time.
 *
 * Family C — "$P at r% for n years, compounded annually" in 5 scenario dressings.
 * Family D — 3 variants: doubling time, inflation doubling, collection halving.
 */

import { pick, roundTo } from '../core/rng.js';

const RATES    = [3, 5, 7, 10];
const PERIODS  = [5, 10, 20, 30];
const PRINCIPALS = [
  100, 250, 500, 1000, 1500, 2000, 2500, 5000, 10000, 25000, 50000,
];

const money = (v) =>
  `$${v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const moneyShort = (v) => {
  // Drop trailing .00 for round amounts in question text
  const s = money(v);
  return s.endsWith('.00') ? s.slice(0, -3) : s;
};

// Five scenario templates for Family C — same math, different flavour.
const SCENARIOS_C = [
  (p, r, y) => `An estate invests ${moneyShort(p)} at ${r}% per year, compounded annually, for ${y} years. What is it worth at the end?`,
  (p, r, y) => `A wine cellar endowment of ${moneyShort(p)} grows at ${r}% compounded annually for ${y} years. What is the final value?`,
  (p, r, y) => `A cursed gold bar worth ${moneyShort(p)} appreciates at ${r}% per year, compounded annually, for ${y} years. What is it worth at maturity?`,
  (p, r, y) => `A cemetery bequest of ${moneyShort(p)} is left to compound at ${r}% annually for ${y} years. What is the total at settlement?`,
  (p, r, y) => `${moneyShort(p)} is locked in a haunted vault at ${r}% annual interest, compounded yearly, for ${y} years. What does it grow to?`,
];

/**
 * Family C — compound interest, annual compounding.
 */
export function familyC(rand) {
  // Pick scenario dressing FIRST so the principal/rate/period draws are stable.
  const scenarioIdx = Math.floor(rand() * SCENARIOS_C.length);
  const principal   = pick(PRINCIPALS, rand);
  const rate        = pick(RATES,      rand);
  const years       = pick(PERIODS,    rand);
  const truth       = roundTo(principal * Math.pow(1 + rate / 100, years), 2);

  return {
    family: 'C', unit: '$',
    question: SCENARIOS_C[scenarioIdx](principal, rate, years),
    truth,
    explanation: `${moneyShort(principal)} × (1 + ${rate}/100)^${years} = ${moneyShort(principal)} × ${Math.pow(1 + rate / 100, years).toFixed(6)} = ${money(truth)}.`,
  };
}

/**
 * Family D — time to double (or halve), three variants.
 *
 * Variant 0: investment doubles at r% (classic Rule of 72 territory).
 * Variant 1: inflation doubles prices at r% — same formula, different story.
 * Variant 2: collection loses r% per year — time to halve.
 */
export function familyD(rand) {
  const variant = Math.floor(rand() * 3);
  const rate    = pick(RATES, rand);

  if (variant === 0) {
    const truth = roundTo(Math.log(2) / Math.log(1 + rate / 100), 1);
    return {
      family: 'D', unit: 'years',
      question: `A trust left in the vault grows at ${rate}% per year, compounded annually. How many years until it doubles? (One decimal place.)`,
      truth,
      explanation: `ln(2) / ln(1 + ${rate}/100) = ${truth} years.`,
    };
  }

  if (variant === 1) {
    const truth = roundTo(Math.log(2) / Math.log(1 + rate / 100), 1);
    return {
      family: 'D', unit: 'years',
      question: `At ${rate}% annual inflation, compounded yearly, how many years until prices double? (One decimal place.)`,
      truth,
      explanation: `ln(2) / ln(1 + ${rate}/100) = ${truth} years.`,
    };
  }

  // variant === 2: halving time (collection losing r% per year)
  const truth = roundTo(Math.log(0.5) / Math.log(1 - rate / 100), 1);
  return {
    family: 'D', unit: 'years',
    question: `A collection loses ${rate}% of its value each year. How many years until it is worth half its current value? (One decimal place.)`,
    truth,
    explanation: `ln(0.5) / ln(1 − ${rate}/100) = ${truth} years.`,
  };
}
