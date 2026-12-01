import test from 'node:test';
import assert from 'node:assert/strict';
import { startRound, setGuess, tickTimer, submitGuess, advanceLot, totalScore, LOT_DURATION_MS, dailySeed } from '../src/core/state.js';

const MOCK_LOTS = [
  { id: 0, family: 'A', question: 'q0', truth: 100, unit: '$', explanation: 'e0' },
  { id: 1, family: 'B', question: 'q1', truth: 75,  unit: '$', explanation: 'e1' },
  { id: 2, family: 'C', question: 'q2', truth: 1628.89, unit: '$', explanation: 'e2' },
  { id: 3, family: 'D', question: 'q3', truth: 10.2, unit: 'years', explanation: 'e3' },
  { id: 4, family: 'E', question: 'q4', truth: 350, unit: '$', explanation: 'e4' },
];

test('startRound: phase=lot, currentLot=0', () => {
  const s = startRound(42, MOCK_LOTS);
  assert.equal(s.phase, 'lot');
  assert.equal(s.currentLot, 0);
  assert.equal(s.seed, 42);
  assert.equal(s.guesses.length, 0);
  assert.equal(s.lotScores.length, 0);
  assert.equal(s.elapsedMs, 0);
});

test('setGuess: updates guess in lot phase, ignored in other phases', () => {
  const s = startRound(1, MOCK_LOTS);
  const s2 = setGuess(s, 120);
  assert.equal(s2.guess, 120);
  // No change in reveal phase.
  const revealed = submitGuess(s2);
  const after = setGuess(revealed, 999);
  assert.equal(after.guess, 120); // unchanged
});

test('tickTimer: increments elapsed, stays in lot phase', () => {
  const s = startRound(1, MOCK_LOTS);
  const s2 = tickTimer(s, 5000);
  assert.equal(s2.elapsedMs, 5000);
  assert.equal(s2.phase, 'lot');
  assert.equal(s2.timedOut, false);
});

test('tickTimer: caps at LOT_DURATION_MS, sets timedOut', () => {
  const s = startRound(1, MOCK_LOTS);
  const s2 = tickTimer(s, LOT_DURATION_MS + 1000);
  assert.equal(s2.elapsedMs, LOT_DURATION_MS);
  assert.equal(s2.timedOut, true);
});

test('submitGuess: transitions to reveal, records guess and score', () => {
  const s = setGuess(startRound(1, MOCK_LOTS), 100); // exact match
  const s2 = submitGuess(s);
  assert.equal(s2.phase, 'reveal');
  assert.equal(s2.guesses.length, 1);
  assert.equal(s2.lotScores.length, 1);
  assert.equal(s2.lotScores[0], 100); // exact match = 100 pts
});

test('submitGuess: timed-out lot still uses current guess', () => {
  let s = startRound(1, MOCK_LOTS);
  s = setGuess(s, 50); // bad guess
  s = tickTimer(s, LOT_DURATION_MS + 1); // expire
  assert.equal(s.timedOut, true);
  // Controller calls submitGuess on timeout; state uses the current guess.
  s = submitGuess(s);
  assert.equal(s.guesses[0], 50);
  assert.ok(s.lotScores[0] < 100); // 50 vs 100 → not perfect
});

test('advanceLot: moves to lot 1, resets timer', () => {
  let s = startRound(1, MOCK_LOTS);
  s = submitGuess(setGuess(s, 100));
  s = advanceLot(s);
  assert.equal(s.phase, 'lot');
  assert.equal(s.currentLot, 1);
  assert.equal(s.elapsedMs, 0);
  assert.equal(s.timedOut, false);
});

test('advanceLot: after last lot → verdict', () => {
  let s = startRound(1, MOCK_LOTS);
  for (const lot of MOCK_LOTS) {
    s = submitGuess(setGuess(s, lot.truth));
    s = advanceLot(s);
  }
  assert.equal(s.phase, 'verdict');
  assert.equal(s.lotScores.length, 5);
});

test('totalScore: sums all lot scores', () => {
  let s = startRound(1, MOCK_LOTS);
  for (const lot of MOCK_LOTS) {
    s = submitGuess(setGuess(s, lot.truth)); // perfect every lot
    s = advanceLot(s);
  }
  assert.equal(totalScore(s), 500);
});

test('dailySeed: returns a stable 32-bit uint formatted as YYYYMMDD', () => {
  const s1 = dailySeed();
  const s2 = dailySeed();
  assert.equal(s1, s2);
  assert.ok(Number.isInteger(s1) && s1 >= 0 && s1 <= 0xFFFFFFFF);
  const str = String(s1);
  assert.ok(str.length === 8, `expected 8 digits, got "${str}"`);
  // Looks like a valid date: year 2000-2099, month 01-12, day 01-31
  const year  = Number(str.slice(0, 4));
  const month = Number(str.slice(4, 6));
  const day   = Number(str.slice(6, 8));
  assert.ok(year >= 2000 && year <= 2099);
  assert.ok(month >= 1  && month <= 12);
  assert.ok(day   >= 1  && day   <= 31);
});
