/**
 * percent.js — Families A and B: percent arithmetic and percent traps.
 *
 * Family A — 6 variants of percentage arithmetic (commissions, discounts,
 *   buyer premiums, reverse tax). All clean, all verifiable.
 * Family B — 3 variants of the percent-trap: falling then rising (or rising
 *   then falling) by the same rate never nets to zero.
 */

import { pick, roundTo } from '../core/rng.js';

const RATES_A    = [3, 5, 7, 10, 12, 15];
const RATES_TIP  = [10, 15, 20];
const TAX_RATES  = [5, 7, 8, 10];
const RATES_TRAP = [10, 20, 25, 30, 50];
const AMOUNTS    = [
  120, 240, 360, 480, 600, 900,
  1200, 1500, 1800, 2400, 3200, 4800, 6000,
];

const money = (v) =>
  `$${v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const moneyInt = (v) => `$${v.toLocaleString('en-US')}`;

/**
 * Family A — six variants of percent arithmetic.
 * Variant selected by the first rand() call so the sequence is deterministic.
 */
export function familyA(rand) {
  const variant = Math.floor(rand() * 6);

  if (variant === 0) {
    // Commission: "house takes X% of the hammer price"
    const rate   = pick(RATES_A, rand);
    const amount = pick(AMOUNTS, rand);
    const truth  = roundTo((rate / 100) * amount, 2);
    return {
      family: 'A', unit: '$',
      question: `The house takes ${rate}% of the hammer price, ${moneyInt(amount)}. What is the commission?`,
      truth,
      explanation: `${rate}% of ${moneyInt(amount)} = ${moneyInt(amount)} × ${rate}/100 = ${money(truth)}.`,
    };
  }

  if (variant === 1) {
    // Bill + tip + tax
    const tipRate = pick(RATES_TIP, rand);
    const taxRate = pick(TAX_RATES, rand);
    const bill    = pick(AMOUNTS.slice(0, 8), rand);
    const truth   = roundTo(bill * (1 + (tipRate + taxRate) / 100), 2);
    return {
      family: 'A', unit: '$',
      question: `A dinner in the old dining hall costs ${moneyInt(bill)}, plus a ${tipRate}% tip and ${taxRate}% tax. What is the total?`,
      truth,
      explanation: `${moneyInt(bill)} × (1 + ${tipRate + taxRate}/100) = ${moneyInt(bill)} × ${(1 + (tipRate + taxRate) / 100).toFixed(2)} = ${money(truth)}.`,
    };
  }

  if (variant === 2) {
    // Buyer's premium: hammer + X%
    const rate   = pick(RATES_A, rand);
    const amount = pick(AMOUNTS, rand);
    const truth  = roundTo(amount * (1 + rate / 100), 2);
    return {
      family: 'A', unit: '$',
      question: `The auctioneer charges a ${rate}% buyer's premium on top of the hammer price. The lot sold for ${moneyInt(amount)}. What does the buyer pay in total?`,
      truth,
      explanation: `${moneyInt(amount)} × (1 + ${rate}/100) = ${moneyInt(amount)} × ${(1 + rate / 100).toFixed(2)} = ${money(truth)}.`,
    };
  }

  if (variant === 3) {
    // Markdown: price reduced by X%
    const rate   = pick(RATES_A, rand);
    const amount = pick(AMOUNTS, rand);
    const truth  = roundTo(amount * (1 - rate / 100), 2);
    return {
      family: 'A', unit: '$',
      question: `A chandelier originally priced at ${moneyInt(amount)} is marked down ${rate}% for a quick sale. What is the sale price?`,
      truth,
      explanation: `${moneyInt(amount)} × (1 − ${rate}/100) = ${moneyInt(amount)} × ${(1 - rate / 100).toFixed(2)} = ${money(truth)}.`,
    };
  }

  if (variant === 4) {
    // House cut: consignor receives 65%, house keeps 35%
    const amount = pick(AMOUNTS, rand);
    const truth  = roundTo(amount * 0.35, 2);
    return {
      family: 'A', unit: '$',
      question: `A silver service fetches ${moneyInt(amount)} at auction. The consignor receives 65% of the sale price. How much does the house retain?`,
      truth,
      explanation: `${moneyInt(amount)} × 35% = ${moneyInt(amount)} × 0.35 = ${money(truth)}.`,
    };
  }

  // variant === 5: reverse tax — price includes tax at X%, find pre-tax amount
  const rate   = pick(TAX_RATES, rand);
  const amount = pick(AMOUNTS, rand);
  const truth  = roundTo(amount / (1 + rate / 100), 2);
  return {
    family: 'A', unit: '$',
    question: `A lot sells for ${moneyInt(amount)}, tax included at ${rate}%. What was the pre-tax hammer price?`,
    truth,
    explanation: `${moneyInt(amount)} ÷ (1 + ${rate}/100) = ${moneyInt(amount)} ÷ ${(1 + rate / 100).toFixed(2)} = ${money(truth)}.`,
  };
}

/**
 * Family B — three variants of the percent trap.
 * In every variant the naive answer (original value) is wrong because
 * (1 − r)(1 + r) = 1 − r² ≠ 1.
 */
export function familyB(rand) {
  const variant = Math.floor(rand() * 3);
  const rate    = pick(RATES_TRAP, rand);
  const start   = pick(AMOUNTS,    rand);
  const r       = rate / 100;
  const truth   = roundTo(start * (1 - r) * (1 + r), 2);

  if (variant === 0) {
    return {
      family: 'B', unit: '$',
      question: `A portrait valued at ${moneyInt(start)} loses ${rate}% of its value in a damp spring, then recovers ${rate}% in a dry summer. What is it worth now?`,
      truth,
      explanation: `Down ${rate}% then up ${rate}% is not a wash: ${moneyInt(start)} × ${(1 - r).toFixed(2)} × ${(1 + r).toFixed(2)} = ${money(truth)}, not ${moneyInt(start)}.`,
    };
  }

  if (variant === 1) {
    return {
      family: 'B', unit: '$',
      question: `A wine cellar appraised at ${moneyInt(start)} gains ${rate}% in a good harvest year, then loses ${rate}% the following year. What is it worth now?`,
      truth,
      explanation: `Up ${rate}% then down ${rate}% is not a wash: ${moneyInt(start)} × ${(1 + r).toFixed(2)} × ${(1 - r).toFixed(2)} = ${money(truth)}, not ${moneyInt(start)}.`,
    };
  }

  // variant === 2
  return {
    family: 'B', unit: '$',
    question: `A lot estimated at ${moneyInt(start)} has its estimate raised by ${rate}%, then cut by ${rate}% after poor interest. What is the revised estimate?`,
    truth,
    explanation: `Up ${rate}% then down ${rate}% leaves ${moneyInt(start)} × (1 − ${r}²) = ${moneyInt(start)} × ${(1 - r * r).toFixed(4)} = ${money(truth)}.`,
  };
}
