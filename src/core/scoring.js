/**
 * scoring.js — pure ratio-based scoring.
 *
 * Design rationale (steering: verifiable-numbers.md):
 *   FULL_CREDIT_RATIO = 1.05  → within 5% of truth = full 100 pts
 *   ZERO_CREDIT_RATIO = 2.5   → a factor of 2.5 away = 0 pts
 *
 * Symmetric in over/under. Generous inside the band.
 * Smooth fall via smoothstep (s-curve) between the two thresholds.
 */

export const FULL_CREDIT_RATIO = 1.05;   // within 5% = full score
export const ZERO_CREDIT_RATIO = 2.5;    // ≥ 2.5× away = zero

export const LOTS_PER_ROUND = 5;
export const POINTS_PER_LOT = 100;
export const MAX_SCORE = LOTS_PER_ROUND * POINTS_PER_LOT; // 500

/** Verdict titles, by score band. */
const VERDICTS = [
  { min: 480, title: 'Master Appraiser',      subtitle: 'Uncanny precision. The house bows to you.' },
  { min: 400, title: 'Senior Valuer',         subtitle: 'Seasoned eye. The lot is in good hands.' },
  { min: 300, title: 'Estate Liquidator',     subtitle: 'Serviceable work. Some anomalies noted.' },
  { min: 180, title: 'Amateur Bidder',        subtitle: 'The gavel falls. The estimate does not.' },
  { min:   0, title: 'Bewildered Heir',       subtitle: 'The catalogue proved most confusing.' },
];

/**
 * Score a single lot on ratio error.
 *
 * @param {number} guess — the player's estimate
 * @param {number} truth — the correct answer
 * @returns {number} integer 0–100
 */
export function scoreLot(guess, truth) {
  if (!isFinite(guess) || guess <= 0 || !isFinite(truth) || truth <= 0) {
    return 0;
  }
  if (guess === truth) return POINTS_PER_LOT;

  const ratio = Math.max(guess, truth) / Math.min(guess, truth);

  if (ratio <= FULL_CREDIT_RATIO) return POINTS_PER_LOT;
  if (ratio >= ZERO_CREDIT_RATIO) return 0;

  // Normalise to [0, 1] between the two thresholds.
  const t = (ratio - FULL_CREDIT_RATIO) / (ZERO_CREDIT_RATIO - FULL_CREDIT_RATIO);
  // Smoothstep: 3t² - 2t³ (falls from 1 to 0 as t goes 0 to 1).
  const smooth = 1 - (t * t * (3 - 2 * t));
  return Math.round(POINTS_PER_LOT * smooth);
}

/**
 * Sum lot scores into a round total.
 * @param {number[]} lotScores — array of 0–100 integers
 * @returns {number}
 */
export function scoreRound(lotScores) {
  return lotScores.reduce((acc, s) => acc + s, 0);
}

/**
 * Assign a verdict title by total score.
 * @param {number} total — 0–500
 * @returns {{ title: string, subtitle: string }}
 */
export function verdictTitle(total) {
  for (const v of VERDICTS) {
    if (total >= v.min) return { title: v.title, subtitle: v.subtitle };
  }
  return VERDICTS[VERDICTS.length - 1];
}
