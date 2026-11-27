/**
 * generator.js — assembles a round of 5 lots from a seed.
 *
 * Slot layout (per spec question-generator-and-data):
 *   lot 0, 1 → Family A or B
 *   lot 2, 3 → Family C or D
 *   lot 4     → Family E (inflation, bundled CPI-U)
 *
 * Pure: same seed + same data = same round, always.
 */

import { mulberry32 } from './core/rng.js';
import { familyA, familyB } from './families/percent.js';
import { familyC, familyD } from './families/compound.js';
import { familyE } from './families/inflation.js';

export const LOTS_PER_ROUND = 5;

/**
 * @param {number} seed — 32-bit unsigned integer
 * @param {object} cpiData — parsed public/data/cpi.json
 * @returns {Array<object>} 5 Lot objects, in order
 */
export function generateRound(seed, cpiData) {
  const rand = mulberry32(seed);
  const lots = [];

  // Slots 0-1: A or B
  for (let i = 0; i < 2; i++) {
    const family = rand() < 0.5 ? familyA : familyB;
    lots.push(Object.assign({ id: i }, family(rand)));
  }

  // Slots 2-3: C or D
  for (let i = 2; i < 4; i++) {
    const family = rand() < 0.5 ? familyC : familyD;
    lots.push(Object.assign({ id: i }, family(rand)));
  }

  // Slot 4: E (inflation)
  lots.push(Object.assign({ id: 4 }, familyE(rand, cpiData)));

  return lots;
}
