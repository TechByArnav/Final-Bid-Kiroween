/**
 * candle.js — the melting candle timer.
 *
 * A small SVG candle whose body melts, wick shrinks, and flame jitters
 * with two incommensurable sine frequencies (frontend-animation-designer
 * skill: never a uniform CSS loop). Wax drips appear from mid-melt.
 *
 * update(elapsedMs, nowMs) is called from the game's rAF loop, so there
 * is exactly one animation loop per screen.
 *
 * With prefers-reduced-motion, the SVG is hidden and a <progress> bar
 * takes over (styled by .candle-fallback).
 */

const TOTAL_MS = 30_000;

/**
 * Build the candle SVG element and return { el, update }.
 */
export function createCandle() {
  const el = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  el.setAttribute('viewBox', '0 0 72 110');
  el.setAttribute('class', 'candle-svg');
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `
    <defs>
      <radialGradient id="flame-glow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="oklch(78% 0.158 77)" stop-opacity="0.85"/>
        <stop offset="100%" stop-color="oklch(78% 0.158 77)" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <!-- halo -->
    <circle class="c-halo" cx="36" cy="30" r="30" fill="url(#flame-glow)"/>
    <!-- wax pool -->
    <ellipse class="c-pool" cx="36" cy="104" rx="24" ry="5"
             fill="oklch(76% 0.032 85 / 0.18)"/>
    <!-- body: rect grows down as it melts; top moves with melt -->
    <rect class="c-body" x="27" y="48" width="18" height="56" rx="4"
          fill="oklch(88% 0.045 88)"/>
    <!-- drips -->
    <path class="c-drip c-drip-1" d="M27 58 q -2 6 0 10 q 2 -3 0 -10"
          fill="oklch(88% 0.045 88 / 0.9)"/>
    <path class="c-drip c-drip-2" d="M45 62 q 2 8 0 14 q -2 -4 0 -14"
          fill="oklch(88% 0.045 88 / 0.75)"/>
    <!-- wick -->
    <line class="c-wick" x1="36" y1="48" x2="36" y2="42"
          stroke="oklch(25% 0.03 70)" stroke-width="2"/>
    <!-- flame: outer + inner, jittered -->
    <g class="c-flame">
      <path class="c-flame-outer" d="M36 42 C 32 36 34 30 36 26 C 38 30 40 36 36 42 Z"
            fill="oklch(78% 0.158 77)" opacity="0.9"/>
      <path class="c-flame-inner" d="M36 41 C 34.5 37 35 33 36 30.5 C 37 33 37.5 37 36 41 Z"
            fill="oklch(93% 0.09 90)"/>
    </g>
    <circle class="c-core" cx="36" cy="40" r="1.5" fill="oklch(60% 0.19 45)"/>
  `;
  return el;
}

/**
 * Update the candle's appearance.
 *
 * @param {SVGElement} el — the candle SVG (from createCandle)
 * @param {number} elapsedMs — 0..30000
 * @param {number} nowMs — performance.now(), for the flame jitter phase
 */
export function updateCandle(el, elapsedMs, nowMs) {
  const frac = Math.min(1, Math.max(0, elapsedMs / TOTAL_MS));

  const body = el.querySelector('.c-body');
  const wick = el.querySelector('.c-wick');
  const flame = el.querySelector('.c-flame');
  const outer = el.querySelector('.c-flame-outer');
  const inner = el.querySelector('.c-flame-inner');
  const halo = el.querySelector('.c-halo');
  const drip1 = el.querySelector('.c-drip-1');
  const drip2 = el.querySelector('.c-drip-2');
  const pool = el.querySelector('.c-pool');

  // Body melts: height 56 → 10, y 48 → 94.
  const h = 56 - 46 * frac;
  const y = 48 + 46 * frac;
  body.setAttribute('y', y.toFixed(1));
  body.setAttribute('height', Math.max(6, h).toFixed(1));

  // Wick base follows the body top; wick length shrinks slightly.
  const wickTop = y - 6 * (1 - frac * 0.3);
  wick.setAttribute('y1', y.toFixed(1));
  wick.setAttribute('y2', wickTop.toFixed(1));

  // Flame sits on the wick and jitters (two incommensurable frequencies).
  const t = nowMs / 1000;
  const jx = Math.sin(t * 4.7) * Math.sin(t * 2.3) * 1.6;
  const jy = Math.sin(t * 3.1) * 0.7;
  const shrink = 1 - 0.35 * frac; // flame weakens as wax runs out
  const flicker = 1 + 0.06 * Math.sin(t * 9.3);

  flame.setAttribute('transform',
    `translate(${jx.toFixed(2)} ${(y - 42 + jy).toFixed(2)}) scale(${(flicker * shrink).toFixed(3)})`);
  // Keep the flame anchored above the wick rather than scaling around origin.
  // (transform above scales around the wick position since paths are drawn
  // relative to y=42, the wick tip at full height.)

  halo.setAttribute('cy', (y - 8).toFixed(1));
  halo.setAttribute('r', ((30 * shrink * flicker)).toFixed(1));
  halo.setAttribute('opacity', (0.85 - 0.5 * frac).toFixed(2));

  // Drips appear and lengthen after 30% melted.
  if (frac > 0.3) {
    const grow = Math.min(1, (frac - 0.3) / 0.7);
    drip1.setAttribute('d',
      `M27 ${(y + 10).toFixed(1)} q -2 ${(6 * grow).toFixed(1)} 0 ${(10 + 18 * grow).toFixed(1)} q 2 -3 0 ${(-10 - 18 * grow).toFixed(1)}`);
    drip2.setAttribute('d',
      `M45 ${(y + 14).toFixed(1)} q 2 ${(8 * grow).toFixed(1)} 0 ${(14 + 22 * grow).toFixed(1)} q -2 -4 0 ${(-14 - 22 * grow).toFixed(1)}`);
    drip1.setAttribute('opacity', grow.toFixed(2));
    drip2.setAttribute('opacity', (grow * 0.75).toFixed(2));
  } else {
    drip1.setAttribute('opacity', '0');
    drip2.setAttribute('opacity', '0');
  }

  // Pool widens as the candle dies.
  pool.setAttribute('rx', (24 + 10 * frac).toFixed(1));
}
