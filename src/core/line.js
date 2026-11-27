/**
 * line.js — log-scale number-line geometry.
 *
 * All functions are pure. No DOM references.
 * The number line spans at minimum two decades around truth.
 */

/**
 * Compute the display bounds [lo, hi] for a log-scale number line.
 * The span is aligned to decades: with k = floor(log10(truth)),
 * lo = 10^(k-1) and hi = 10^(k+2) (a 4-decade span with the truth
 * inside the second decade). The geometric centre of the line is
 * therefore NOT the truth, so the ghost's starting position
 * (the centre) never leaks the answer.
 *
 * @param {number} truth
 * @returns {{ lo: number, hi: number }}
 */
export function boundsForTruth(truth) {
  if (!isFinite(truth) || truth <= 0) {
    throw new RangeError(`boundsForTruth: truth must be a positive finite number, got ${truth}`);
  }
  // 4-decade span: k = floor(log10(truth)), lo = 10^(k-2), hi = 10^(k+2).
  // truth is always inside the span (at or above the third decade).
  // The geometric centre is 10^k, which differs from truth for non-powers-of-10.
  const k = Math.floor(Math.log10(truth));
  return { lo: Math.pow(10, k - 2), hi: Math.pow(10, k + 2) };
}

/**
 * The initial guess for a lot: the geometric centre of the line,
 * i.e. sqrt(lo * hi). If the centre happens to coincide with the
 * truth (truth is exactly a power of 10), shift it so the starting
 * position never leaks the answer.
 */
export function initialGuess(bounds, truth) {
  let centre = Math.sqrt(bounds.lo * bounds.hi);
  if (truth !== undefined && isFinite(truth) && truth > 0) {
    if (Math.abs(Math.log(centre / truth)) < 0.005) {
      centre = truth * 2.5;
    }
  }
  return centre;
}

/**
 * Map a value on the log scale to a pixel x-position on [0, width].
 *
 * @param {number} value — must be in (lo, hi)
 * @param {{ lo: number, hi: number }} bounds
 * @param {number} width — pixel width of the line
 * @returns {number} x in [0, width]
 */
export function valueToX(value, bounds, width) {
  const { lo, hi } = bounds;
  const clampedValue = Math.max(lo, Math.min(hi, value));
  const fraction = (Math.log(clampedValue) - Math.log(lo)) / (Math.log(hi) - Math.log(lo));
  return fraction * width;
}

/**
 * Map a pixel x-position back to a value on the log scale.
 * Inverse of valueToX.
 *
 * @param {number} x — pixel position
 * @param {{ lo: number, hi: number }} bounds
 * @param {number} width — pixel width of the line
 * @returns {number} value in [lo, hi]
 */
export function xToValue(x, bounds, width) {
  const { lo, hi } = bounds;
  const fraction = Math.max(0, Math.min(1, x / width));
  return lo * Math.pow(hi / lo, fraction);
}

/**
 * Generate tick mark positions for a log-scale line.
 * Ticks follow the 1-2-5-10 per decade pattern (8 ticks per decade).
 *
 * @param {{ lo: number, hi: number }} bounds
 * @returns {Array<{ value: number, major: boolean }>}
 *   major = true for powers of 10, false for 2× and 5× intermediates.
 */
export function generateTicks(bounds) {
  const { lo, hi } = bounds;
  const ticks = [];

  // Find the starting power of 10 at or below lo.
  const startPow = Math.floor(Math.log10(lo));
  const endPow = Math.ceil(Math.log10(hi));

  for (let p = startPow; p <= endPow; p++) {
    const decade = Math.pow(10, p);
    for (const mult of [1, 2, 5]) {
      const v = decade * mult;
      if (v >= lo && v <= hi) {
        ticks.push({ value: v, major: mult === 1 });
      }
    }
  }

  return ticks;
}

/**
 * Format a numeric value for display on the number line.
 * Uses K/M suffixes for large numbers, up to 2 significant figures.
 *
 * @param {number} value
 * @returns {string}
 */
export function formatTickLabel(value) {
  if (value >= 1_000_000) {
    const v = value / 1_000_000;
    return (Number.isInteger(v) ? v.toFixed(0) : v.toPrecision(2)) + 'M';
  }
  if (value >= 1_000) {
    const v = value / 1_000;
    return (Number.isInteger(v) ? v.toFixed(0) : v.toPrecision(2)) + 'K';
  }
  if (value < 0.1) return value.toPrecision(2);
  if (value < 1)   return value.toFixed(2);
  // Whole numbers: use toFixed(0) to avoid scientific notation.
  if (Number.isInteger(value)) return value.toFixed(0);
  return parseFloat(value.toPrecision(2)).toString();
}
