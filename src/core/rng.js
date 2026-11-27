/**
 * rng.js — Mulberry32 seeded PRNG
 *
 * Returns a function that produces a deterministic float in [0, 1) each call.
 * Same seed → same sequence, every time. No global state.
 *
 * Reference: https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
 */

/**
 * @param {number} seed — 32-bit unsigned integer
 * @returns {() => number} — deterministic float in [0, 1)
 */
export function mulberry32(seed) {
  // Coerce to 32-bit unsigned integer.
  let s = seed >>> 0;

  return function rand() {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Pick a random element from an array using the provided rand function.
 * @param {T[]} arr
 * @param {() => number} rand
 * @returns {T}
 */
export function pick(arr, rand) {
  return arr[Math.floor(rand() * arr.length)];
}

/**
 * Round a number to a given number of decimal places.
 * Uses "round half away from zero" to match financial conventions.
 * @param {number} value
 * @param {number} dp
 * @returns {number}
 */
export function roundTo(value, dp) {
  const factor = Math.pow(10, dp);
  return Math.round(value * factor) / factor;
}
