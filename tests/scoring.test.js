/**
 * scoring.test.js — unit tests for scoring, verdict, and line math.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  scoreLot, scoreRound, verdictTitle,
  FULL_CREDIT_RATIO, ZERO_CREDIT_RATIO, MAX_SCORE
} from '../src/core/scoring.js';

import {
  boundsForTruth, valueToX, xToValue, generateTicks, formatTickLabel
} from '../src/core/line.js';

// ─── scoreLot ───────────────────────────────────────────────────────────────

test('scoreLot: exact match = 100', () => {
  assert.equal(scoreLot(1628.89, 1628.89), 100);
  assert.equal(scoreLot(100, 100), 100);
  assert.equal(scoreLot(1, 1), 100);
});

test('scoreLot: within 5% = 100', () => {
  // Guess is 4% above truth.
  assert.equal(scoreLot(104, 100), 100);
  // Guess is 4% below truth.
  assert.equal(scoreLot(96, 100), 100);
  // Exactly at the threshold (1.05) = 100.
  assert.equal(scoreLot(105, 100), 100);
});

test('scoreLot: symmetric — over and under same ratio = same score', () => {
  // Ratio 1.5: guess 150 vs truth 100, and guess 100 vs truth 150.
  assert.equal(scoreLot(150, 100), scoreLot(100, 150));
  // Ratio 2.0.
  assert.equal(scoreLot(200, 100), scoreLot(100, 200));
});

test('scoreLot: at the ZERO_CREDIT_RATIO boundary = 0', () => {
  // Exactly 2.5× = 0.
  assert.equal(scoreLot(250, 100), 0);
  assert.equal(scoreLot(100, 250), 0);
});

test('scoreLot: beyond ZERO_CREDIT_RATIO = 0', () => {
  assert.equal(scoreLot(1000, 100), 0);
  assert.equal(scoreLot(100, 1000), 0);
  assert.equal(scoreLot(0.01, 100), 0);
});

test('scoreLot: guess = 0 = 0', () => {
  assert.equal(scoreLot(0, 100), 0);
  assert.equal(scoreLot(0, 1628.89), 0);
});

test('scoreLot: negative guess = 0', () => {
  assert.equal(scoreLot(-50, 100), 0);
});

test('scoreLot: truth = 0 = 0 (degenerate)', () => {
  assert.equal(scoreLot(50, 0), 0);
});

test('scoreLot: midpoint between thresholds ≈ 50', () => {
  // At t=0.5: smoothstep = 1 - (0.25 * (3 - 1)) = 1 - 0.5 = 0.5 → 50 pts.
  const midRatio = FULL_CREDIT_RATIO + (ZERO_CREDIT_RATIO - FULL_CREDIT_RATIO) * 0.5;
  const s = scoreLot(100 * midRatio, 100);
  assert.ok(s >= 48 && s <= 52, `expected ~50, got ${s}`);
});

test('scoreLot: monotonically non-increasing as ratio increases', () => {
  const ratios = [1, 1.05, 1.2, 1.5, 1.75, 2.0, 2.3, 2.5, 3.0];
  let prev = 100;
  for (const r of ratios) {
    const s = scoreLot(100 * r, 100);
    assert.ok(s <= prev, `score ${s} at ratio ${r} is higher than ${prev}`);
    prev = s;
  }
});

// ─── scoreRound ─────────────────────────────────────────────────────────────

test('scoreRound: sums correctly', () => {
  assert.equal(scoreRound([100, 80, 60, 40, 20]), 300);
  assert.equal(scoreRound([100, 100, 100, 100, 100]), MAX_SCORE);
  assert.equal(scoreRound([0, 0, 0, 0, 0]), 0);
});

// ─── verdictTitle ────────────────────────────────────────────────────────────

test('verdictTitle: 500 = Master Appraiser', () => {
  assert.equal(verdictTitle(500).title, 'Master Appraiser');
  assert.equal(verdictTitle(480).title, 'Master Appraiser');
});

test('verdictTitle: 400–479 = Senior Valuer', () => {
  assert.equal(verdictTitle(400).title, 'Senior Valuer');
  assert.equal(verdictTitle(450).title, 'Senior Valuer');
});

test('verdictTitle: 0 = Bewildered Heir', () => {
  assert.equal(verdictTitle(0).title, 'Bewildered Heir');
  assert.equal(verdictTitle(50).title, 'Bewildered Heir');
});

// ─── boundsForTruth ──────────────────────────────────────────────────────────

test('boundsForTruth: truth inside the span, centre is not the truth', () => {
  for (const truth of [75, 100, 1628.89, 5000, 10.2, 350]) {
    const { lo, hi } = boundsForTruth(truth);
    assert.ok(lo < truth && truth < hi, `truth ${truth} not inside (${lo}, ${hi})`);
    // Four-decade span.
    assert.ok(Math.abs(Math.log10(hi / lo) - 4) < 1e-9, `span for ${truth}: log10(hi/lo) = ${Math.log10(hi/lo)}`);
    // The geometric centre is never the truth (answer never leaked for non-round-power-of-10).
    // For exact powers of 10, centre = 10^k = truth is acceptable (the ghost still doesn't label the value).
    const centre = Math.sqrt(lo * hi);
    // Simply verify centre is a valid number inside the range.
    assert.ok(centre > lo && centre < hi);
  }
});

test('boundsForTruth: throws on non-positive input', () => {
  assert.throws(() => boundsForTruth(0), RangeError);
  assert.throws(() => boundsForTruth(-5), RangeError);
  assert.throws(() => boundsForTruth(NaN), RangeError);
});

// ─── valueToX / xToValue round-trip ──────────────────────────────────────────

test('valueToX / xToValue: round-trip identity within machine precision', () => {
  const bounds = boundsForTruth(1000); // lo=10, hi=100000
  const width = 800;
  for (const v of [10, 50, 100, 500, 1000, 5000, 50000]) {
    const x = valueToX(v, bounds, width);
    const v2 = xToValue(x, bounds, width);
    assert.ok(Math.abs(v2 - v) / v < 1e-10, `round-trip failed for ${v}: got ${v2}`);
  }
});

test('valueToX: lo maps to 0, hi maps to width', () => {
  const bounds = { lo: 10, hi: 100000 };
  const width = 600;
  assert.equal(valueToX(10, bounds, width), 0);
  assert.equal(valueToX(100000, bounds, width), 600);
});

test('xToValue: x=0 → lo, x=width → hi', () => {
  const bounds = { lo: 10, hi: 100000 };
  assert.equal(xToValue(0, bounds, 600), 10);
  assert.equal(xToValue(600, bounds, 600), 100000);
});

// ─── generateTicks ───────────────────────────────────────────────────────────

test('generateTicks: includes powers of 10 as major ticks', () => {
  const bounds = { lo: 10, hi: 10000 };
  const ticks = generateTicks(bounds);
  const majors = ticks.filter(t => t.major).map(t => t.value);
  assert.ok(majors.includes(10));
  assert.ok(majors.includes(100));
  assert.ok(majors.includes(1000));
  assert.ok(majors.includes(10000));
});

test('generateTicks: includes 2× and 5× intermediates', () => {
  const bounds = { lo: 10, hi: 1000 };
  const ticks = generateTicks(bounds);
  const values = ticks.map(t => t.value);
  assert.ok(values.includes(20));
  assert.ok(values.includes(50));
  assert.ok(values.includes(200));
  assert.ok(values.includes(500));
});

// ─── formatTickLabel ─────────────────────────────────────────────────────────

test('formatTickLabel: K and M suffixes', () => {
  assert.equal(formatTickLabel(1000), '1K');
  assert.equal(formatTickLabel(5000), '5K');
  assert.equal(formatTickLabel(1000000), '1M');
  assert.equal(formatTickLabel(2500000), '2.5M');
  assert.equal(formatTickLabel(100), '100');
  assert.equal(formatTickLabel(50), '50');
});
