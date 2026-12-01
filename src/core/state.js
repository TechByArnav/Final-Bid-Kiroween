/**
 * state.js — pure game state and transitions.
 *
 * State shape:
 * {
 *   phase: 'title' | 'lot' | 'reveal' | 'verdict'
 *   seed: number
 *   lots: Lot[]
 *   currentLot: number       (0-4)
 *   guess: number | null     (null = no guess yet)
 *   guesses: number[]        (one per submitted lot)
 *   lotScores: number[]      (scored after each reveal)
 *   elapsedMs: number        (ms elapsed in the current lot's 30s window)
 *   timedOut: boolean        (did the current lot expire?)
 * }
 *
 * All transitions are pure: (state, ...args) → newState.
 * No DOM, no I/O, no globals.
 */

import { scoreLot, scoreRound } from './scoring.js';
import { boundsForTruth, initialGuess } from './line.js';

export const LOT_DURATION_MS = 30_000;

/** Create the initial state for a round. */
export function startRound(seed, lots) {
  const firstGuess = lots[0] ? initialGuess(boundsForTruth(lots[0].truth), lots[0].truth) : 1;
  return {
    phase: 'lot',
    seed,
    lots,
    currentLot: 0,
    guess: firstGuess,
    guesses: [],
    lotScores: [],
    elapsedMs: 0,
    timedOut: false,
  };
}

/** Update the current guess value (from drag, keyboard, or typed input). */
export function setGuess(state, value) {
  if (state.phase !== 'lot') return state;
  return { ...state, guess: value };
}

/** Tick the timer (called each rAF frame with the actual delta ms). */
export function tickTimer(state, deltaMs) {
  if (state.phase !== 'lot') return state;
  const newElapsed = state.elapsedMs + deltaMs;
  if (newElapsed >= LOT_DURATION_MS) {
    return { ...state, elapsedMs: LOT_DURATION_MS, timedOut: true };
  }
  return { ...state, elapsedMs: newElapsed };
}

/** Submit the current guess and score it. Transitions to 'reveal'. */
export function submitGuess(state) {
  if (state.phase !== 'lot') return state;
  const lot = state.lots[state.currentLot];
  // If the player never dragged, their guess defaults to the initial value.
  const guess = state.guess ?? lot.truth;
  const score = scoreLot(guess, lot.truth);
  return {
    ...state,
    phase: 'reveal',
    guesses: [...state.guesses, guess],
    lotScores: [...state.lotScores, score],
  };
}

/** Advance to the next lot (or to verdict if this was the last lot). */
export function advanceLot(state) {
  if (state.phase !== 'reveal') return state;
  const nextLot = state.currentLot + 1;
  if (nextLot >= state.lots.length) {
    return {
      ...state,
      phase: 'verdict',
      currentLot: nextLot,
    };
  }
  return {
    ...state,
    phase: 'lot',
    currentLot: nextLot,
    guess: initialGuess(boundsForTruth(state.lots[nextLot].truth), state.lots[nextLot].truth),
    elapsedMs: 0,
    timedOut: false,
  };
}

/** Convenience: get the total score so far. */
export function totalScore(state) {
  return scoreRound(state.lotScores);
}

/**
 * Derive a deterministic daily seed from the UTC date.
 * Returns the same 32-bit integer for every caller on the same UTC day.
 * yyyymmdd fits safely in a 32-bit uint through year 9999.
 */
export function dailySeed() {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  return Number(`${y}${m}${d}`) >>> 0;
}
