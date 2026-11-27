/**
 * main.js — the auctioneer. Binds the pure core to the haunted UI.
 *
 * Skills applied in this build (see .working/SKILL-APPLICATION-PLAN.md):
 * - frontend-animation-designer: reveal spring, staggered panel entrance
 * - bencho-micro-interactions: ghost drag + smoke trail, fog particles
 * - accent-color-hierarchy: burgundy only on submit / truth ghost / total
 * - landing-page-design: B11 tagline reveal, B7 motion curve, B9 states
 * - niche-design-hacks: dvh, alpha borders, edge fades
 * - remotion-bootstrap (principle): fog seeded from the round seed
 */

import { generateRound } from './generator.js';
import { scoreRound, verdictTitle, MAX_SCORE } from './core/scoring.js';
import {
  startRound, setGuess, tickTimer, submitGuess, advanceLot, totalScore,
  LOT_DURATION_MS
} from './core/state.js';
import {
  boundsForTruth, initialGuess, valueToX, xToValue,
  generateTicks, formatTickLabel
} from './core/line.js';
import { createCandle, updateCandle } from './ui/candle.js';
import { createFog } from './ui/fog.js';
import { sfx } from './ui/sfx.js';
import { GHOST_SVG, mountTagline } from './ui/ghost.js';
import { drawReceipt, saveReceiptPNG } from './ui/receipt-canvas.js';

const screen = document.getElementById('screen');
const cpiCredit = document.getElementById('cpi-credit');
const sfxToggle = document.getElementById('sfx-toggle');
const fogCanvas = document.getElementById('fog');

const fmtMoney = (v) => `$${v.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const fmtPlain = (v) => v.toLocaleString(undefined, { maximumFractionDigits: 2 });

const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;

let state = null;
let cpiData = null;
let fog = null;
let onTimerExpire = null;

// ─── Sound toggle ───────────────────────────────────────────────────────────

sfxToggle.addEventListener('click', () => {
  const on = sfx.toggle();
  sfxToggle.setAttribute('aria-pressed', String(on));
  sfxToggle.setAttribute('aria-label', `Sound: ${on ? 'on' : 'off'}`);
  sfxToggle.querySelector('.sfx-bell').textContent = on ? '◉' : '◍';
  if (on) sfx.creak(); // confirm the switch with a creak
});

// ─── Seed handling ───────────────────────────────────────────────────────────

function seedFromUrl() {
  const p = new URLSearchParams(location.search);
  const s = Number(p.get('seed'));
  if (Number.isInteger(s) && s >= 0 && s <= 0xFFFFFFFF) return s;
  return (Math.random() * 0xFFFFFFFF) >>> 0;
}

// ─── Boot ────────────────────────────────────────────────────────────────────

async function boot() {
  const res = await fetch(`${import.meta.env.BASE_URL}data/cpi.json`);
  cpiData = await res.json();
  const [y, m] = cpiData.as_of.split('-').map(Number);
  const monthName = new Date(y, m - 1, 1).toLocaleString('en-US', { month: 'long' });
  cpiCredit.textContent = `CPI-U data: US Bureau of Labor Statistics, as of ${monthName} ${y}.`;
  if (cpiData.placeholder) {
    cpiCredit.textContent += ' PLACEHOLDER DATA — regenerate via scripts/fetch-cpi.mjs.';
  }

  fog = createFog(fogCanvas, seedFromUrl());
  renderTitle();
}

// ─── Title screen ────────────────────────────────────────────────────────────

function renderTitle() {
  screen.innerHTML = `
    <section class="title-screen">
      <p class="title-eyebrow">The auction house is open</p>
      <h2>Five lots. One verdict.<br>No second chances.</h2>
      <p class="tagline" id="tagline"></p>
      <p class="title-rules">
        Each lot has a true value. Drag the ghost along the line, or type
        your figure. The candle is your only clock. When it dies, your
        appraisal is entered as it stands.
      </p>
      <button id="btn-begin" class="btn-primary">Begin the auction</button>
    </section>`;

  mountTagline(
    document.getElementById('tagline'),
    'Every lot has a true value. How close can you get before the candle burns out?'
  );

  document.getElementById('btn-begin').addEventListener('click', () => {
    const seed = seedFromUrl();
    const lots = generateRound(seed, cpiData);
    state = startRound(seed, lots);
    sfx.creak();
    renderLot();
  });
}

// ─── Lot screen ─────────────────────────────────────────────────────────────

function renderLot() {
  const lot = state.lots[state.currentLot];
  const bounds = boundsForTruth(lot.truth);
  state = setGuess(state, initialGuess(bounds, lot.truth));
  history.replaceState(null, '', `?seed=${state.seed}`);

  const isLast = state.currentLot === state.lots.length - 1;

  screen.innerHTML = `
    <section class="lot-screen">
      <div class="lot-topbar">
        <p class="lot-count">Lot ${state.currentLot + 1} of ${state.lots.length}</p>
        <div class="candle-slot" id="candle-slot">
          ${REDUCED
            ? `<div class="candle-fallback"><progress id="candle-progress" max="${LOT_DURATION_MS}" value="0" aria-label="Candle"></progress></div>`
            : ''}
        </div>
      </div>

      <article class="docket">
        <div class="docket-rule"><span>Auction docket</span><span>Lot ${state.currentLot + 1}</span></div>
        <p class="lot-question">${lot.question}</p>
      </article>

      <div class="guess-display" aria-live="polite">
        Your appraisal
        <strong id="guess-readout">${formatGuess(lot, state.guess)}</strong>
      </div>

      <div class="line-wrap">
        <div id="number-line" class="number-line" role="slider"
             aria-label="Your appraisal on the number line"
             aria-valuemin="${bounds.lo}"
             aria-valuemax="${bounds.hi}"
             aria-valuenow="${Math.round(state.guess)}"
             aria-valuetext="${formatGuess(lot, state.guess)}"
             tabindex="0">
          <div class="line-track"></div>
          <div id="bullseye" class="bullseye" aria-hidden="true"></div>
          <div id="truth-ghost" class="truth-ghost" aria-hidden="true">${GHOST_SVG}</div>
          <div id="ghost" class="ghost" aria-hidden="true">${GHOST_SVG}</div>
        </div>
      </div>
      <div class="tick-row" id="tick-row" aria-hidden="true"></div>

      <div class="typed-input" id="typed-wrap">
        <label for="typed-guess">Or enter the figure directly:</label>
        <input id="typed-guess" type="number" step="any" inputmode="decimal"
               placeholder="${lot.unit === 'years' ? 'years' : 'amount'}">
      </div>

      <div class="guess-buttons" id="guess-buttons">
        <button id="btn-submit" class="btn-primary">Submit appraisal</button>
      </div>

      <div id="reveal-panel" class="reveal-panel hidden">
        <p class="score-line"><span id="reveal-score"></span><small> / 100</small></p>
        <p class="truth-line" id="reveal-truth"></p>
        <p class="explanation" id="reveal-explanation"></p>
        <p class="verdict-note" id="reveal-note"></p>
        <button id="btn-next" class="btn-primary"></button>
      </div>
    </section>`;

  const line = document.getElementById('number-line');
  const ghost = document.getElementById('ghost');
  const truthGhost = document.getElementById('truth-ghost');
  const bullseye = document.getElementById('bullseye');
  const typed = document.getElementById('typed-guess');
  const readout = document.getElementById('guess-readout');
  const submitBtn = document.getElementById('btn-submit');
  const panel = document.getElementById('reveal-panel');
  const candleSlot = document.getElementById('candle-slot');
  const progress = document.getElementById('candle-progress');

  let candleEl = null;
  if (!REDUCED) {
    candleEl = createCandle();
    candleSlot.appendChild(candleEl);
  }

  // Screen-reader live announcement for the guess.
  let announceTimer = null;
  const announceGuess = () => {
    clearTimeout(announceTimer);
    announceTimer = setTimeout(() => {
      line.setAttribute('aria-valuetext', formatGuess(lot, state.guess));
    }, 120);
  };

  const renderTicks = () => {
    const ticks = generateTicks(bounds);
    const row = document.getElementById('tick-row');
    row.innerHTML = '';
    for (const t of ticks) {
      const x = valueToX(t.value, bounds, line.clientWidth || 600);
      const el = document.createElement('span');
      el.className = t.major ? 'tick major' : 'tick';
      el.style.left = `${x}px`;
      el.textContent = formatTickLabel(t.value);
      row.appendChild(el);
    }
  };

  const positionGhost = () => {
    const w = line.clientWidth || 600;
    const x = valueToX(state.guess, bounds, w);
    ghost.style.left = `${x}px`;
    line.setAttribute('aria-valuenow', String(Math.round(state.guess)));
  };

  // Trail puffs while dragging (bencho micro-interaction).
  let lastPuff = 0;
  const spawnPuff = (x) => {
    const now = performance.now();
    if (now - lastPuff < 60 || REDUCED) return;
    lastPuff = now;
    const puff = document.createElement('div');
    puff.className = 'trail-puff';
    puff.style.left = `${x}px`;
    line.appendChild(puff);
    setTimeout(() => puff.remove(), 500);
  };

  // Tick blip when crossing a major tick.
  let lastMajorBelow = null;
  const majorTicks = () => generateTicks(bounds).filter(t => t.major).map(t => t.value);
  const maybeBlip = () => {
    const majors = majorTicks();
    const below = majors.filter(v => v <= state.guess).length;
    if (lastMajorBelow !== null && below !== lastMajorBelow) sfx.tickBlip();
    lastMajorBelow = below;
  };

  const updateGuess = (value, { fromDrag = false } = {}) => {
    if (state.phase !== 'lot') return;
    state = setGuess(state, value);
    readout.textContent = formatGuess(lot, state.guess);
    typed.value = fmtPlain(state.guess);
    positionGhost();
    announceGuess();
    if (fromDrag) {
      const w = line.clientWidth || 600;
      spawnPuff(valueToX(state.guess, bounds, w));
      maybeBlip();
    }
  };

  // Pointer drag with capture.
  const xFromEvent = (e) => {
    const rect = line.getBoundingClientRect();
    return e.clientX - rect.left;
  };
  line.addEventListener('pointerdown', (e) => {
    if (state.phase !== 'lot') return;
    line.setPointerCapture(e.pointerId);
    updateGuess(xToValue(xFromEvent(e), bounds, line.clientWidth || 600), { fromDrag: true });
  });
  line.addEventListener('pointermove', (e) => {
    if (state.phase !== 'lot' || !line.hasPointerCapture?.(e.pointerId)) return;
    updateGuess(xToValue(xFromEvent(e), bounds, line.clientWidth || 600), { fromDrag: true });
  });

  // Keyboard slider.
  line.addEventListener('keydown', (e) => {
    if (state.phase !== 'lot') return;
    const step = e.shiftKey ? 0.25 : 0.05;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      updateGuess(state.guess * Math.pow(10, step));
      e.preventDefault();
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      updateGuess(state.guess * Math.pow(10, -step));
      e.preventDefault();
    } else if (e.key === 'Home') {
      updateGuess(bounds.lo);
      e.preventDefault();
    } else if (e.key === 'End') {
      updateGuess(bounds.hi);
      e.preventDefault();
    }
  });

  // Typed input.
  typed.addEventListener('input', () => {
    const v = Number(typed.value);
    if (Number.isFinite(v) && v > 0) updateGuess(v);
  });

  submitBtn.addEventListener('click', () => {
    stopTimer();
    state = submitGuess(state);
    sfx.bell();
    doReveal();
  });

  onTimerExpire = doReveal;

  function doReveal() {
    if (state.phase !== 'reveal') return; // guard double-calls
    const guess = state.guesses[state.currentLot];
    const score = state.lotScores[state.currentLot];
    const w = line.clientWidth || 600;
    const gx = valueToX(guess, bounds, w);
    const tx = valueToX(lot.truth, bounds, w);

    // Both ghosts on the line; truth ghost springs in.
    ghost.style.left = `${gx}px`;
    ghost.style.animation = 'none'; // stop the idle float
    truthGhost.style.left = `${tx}px`;
    requestAnimationFrame(() => truthGhost.classList.add('revealed'));

    // Bullseye ring: tight + bright when close, wide + faint when far.
    const ratio = Math.max(guess, lot.truth) / Math.min(guess, lot.truth);
    const closeness = Math.max(0, Math.min(1,
      1 - (Math.log(ratio) / Math.log(2.5))));  // 1 = perfect
    const size = 68 - closeness * 40;           // 28px perfect, 68px worst
    bullseye.style.left = `${tx}px`;
    bullseye.style.width = `${size}px`;
    bullseye.style.height = `${size}px`;
    bullseye.classList.toggle('perfect', score === 100);
    requestAnimationFrame(() => bullseye.classList.add('revealed'));

    // Disable input.
    submitBtn.disabled = true;
    typed.disabled = true;
    line.setAttribute('aria-disabled', 'true');
    line.removeAttribute('tabindex');

    const truthLabel = lot.unit === 'years' ? `${fmtPlain(lot.truth)} years` : fmtMoney(lot.truth);
    document.getElementById('reveal-score').textContent = String(score);
    document.getElementById('reveal-truth').innerHTML =
      `The assessed value: <strong>${truthLabel}</strong>.`;
    document.getElementById('reveal-explanation').textContent = lot.explanation;
    document.getElementById('reveal-note').textContent =
      state.timedOut ? 'The candle burned out; your standing appraisal was entered.' : '';

    const nextBtn = document.getElementById('btn-next');
    nextBtn.textContent = isLast ? 'Render the verdict' : 'Next lot';
    nextBtn.addEventListener('click', () => {
      state = advanceLot(state);
      if (state.phase === 'verdict') renderVerdict();
      else { sfx.creak(); renderLot(); }
    });
    panel.classList.remove('hidden');
    nextBtn.focus();
  }

  requestAnimationFrame(() => { renderTicks(); positionGhost(); });
  startTimer();
}

function formatGuess(lot, v) {
  return lot.unit === 'years' ? `${fmtPlain(v)} years` : fmtMoney(v);
}

// ─── Timer ──────────────────────────────────────────────────────────────────

let timer = null;

function startTimer() {
  let last = performance.now();
  const candleEl = document.querySelector('.candle-svg');
  const progress = document.getElementById('candle-progress');

  const frame = (now) => {
    if (state?.phase !== 'lot') return;
    const delta = now - last;
    last = now;
    state = tickTimer(state, delta);

    // Candle is the visible timer; the progress bar is the a11y fallback.
    if (candleEl) updateCandle(candleEl, state.elapsedMs, now);
    if (progress) progress.value = state.elapsedMs;

    if (state.timedOut) {
      state = submitGuess(state);
      sfx.bell();
      onTimerExpire?.();
      return;
    }
    timer.rafId = requestAnimationFrame(frame);
  };
  timer = { rafId: null };
  timer.rafId = requestAnimationFrame(frame);
}

function stopTimer() {
  if (timer) cancelAnimationFrame(timer.rafId);
  timer = null;
}

// Pause while hidden; the elapsed clock is preserved in state.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    stopTimer();
  } else if (state?.phase === 'lot' && !timer) {
    startTimer();
  }
});

// ─── Verdict screen ─────────────────────────────────────────────────────────

function renderVerdict() {
  const total = totalScore(state);
  const v = verdictTitle(total);
  sfx.verdict();

  const rows = state.lots.map((lot, i) => {
    const guess = state.guesses[i];
    const score = state.lotScores[i];
    const truthLabel = lot.unit === 'years' ? `${fmtPlain(lot.truth)} yr` : fmtMoney(lot.truth);
    const guessLabel = lot.unit === 'years' ? `${fmtPlain(guess)} yr` : fmtMoney(guess);
    return `<tr>
      <td>Lot ${i + 1}</td>
      <td class="num">${guessLabel}</td>
      <td class="num">${truthLabel}</td>
      <td class="num total-score">${score}</td>
    </tr>`;
  }).join('');

  screen.innerHTML = `
    <section class="verdict-screen">
      <h2 class="verdict-title">${v.title}</h2>
      <p class="verdict-subtitle">${v.subtitle}</p>

      <article class="receipt" aria-label="Auction receipt">
        <div class="receipt-head">Final Bid Auction House<br>Verdict of the Appraisal</div>
        <table>
          <thead>
            <tr><th>Lot</th><th class="num">Appraisal</th><th class="num">Assessed</th><th class="num">Score</th></tr>
          </thead>
          <tbody>${rows}</tbody>
          <tfoot>
            <tr><td colspan="3">Total</td><td class="num total-score">${total} / ${MAX_SCORE}</td></tr>
          </tfoot>
        </table>
        <div class="receipt-foot">
          Seed ${state.seed} · replay the auction with the same address<br>
          Thank you for your custom. The house closes at dawn.
        </div>
      </article>

      <p class="seed-line">Auction seed: ${state.seed}</p>

      <div class="verdict-actions">
        <button id="btn-save-receipt" class="btn-ghost">Save receipt</button>
        <button id="btn-new-auction" class="btn-primary">New auction</button>
      </div>

      <!-- Off-screen canvas used for PNG export only (not visible). -->
      <canvas id="receipt-canvas" aria-hidden="true" style="display:none"></canvas>
    </section>`;

  // ── Receipt PNG export (impeccable: await fonts before drawing) ──────────
  const saveBtn = document.getElementById('btn-save-receipt');
  const receiptCanvas = document.getElementById('receipt-canvas');

  // Pre-draw immediately so the canvas is ready if Save is clicked quickly.
  document.fonts.ready.then(() => {
    drawReceipt(receiptCanvas, state, state.lots, total, v);
  });

  saveBtn.addEventListener('click', async () => {
    // bencho micro-interaction: wax-drip ripple flash on the button.
    saveBtn.classList.add('save-flash');
    saveBtn.disabled = true;
    saveBtn.textContent = 'Preparing…';

    try {
      await document.fonts.ready;
      drawReceipt(receiptCanvas, state, state.lots, total, v);
      await saveReceiptPNG(receiptCanvas, state.seed);
      saveBtn.textContent = 'Receipt saved';
    } catch (err) {
      console.error('[receipt]', err);
      saveBtn.textContent = 'Save receipt';
      saveBtn.disabled = false;
    }

    setTimeout(() => {
      saveBtn.classList.remove('save-flash');
      saveBtn.disabled = false;
      saveBtn.textContent = 'Save receipt';
    }, 2800);
  });

  document.getElementById('btn-new-auction').addEventListener('click', () => {
    const seed = (Math.random() * 0xFFFFFFFF) >>> 0;
    history.replaceState(null, '', `?seed=${seed}`);
    const lots = generateRound(seed, cpiData);
    state = startRound(seed, lots);
    sfx.creak();
    renderLot();
  });
}

boot();
