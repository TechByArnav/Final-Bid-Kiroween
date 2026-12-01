/**
 * main.js â€” the auctioneer. Binds the pure core to the haunted UI.
 */

import { generateRound } from './generator.js';
import { scoreRound, verdictTitle, MAX_SCORE } from './core/scoring.js';
import {
  startRound, setGuess, tickTimer, submitGuess, advanceLot, totalScore,
  LOT_DURATION_MS, dailySeed,
} from './core/state.js';
import {
  boundsForTruth, initialGuess, valueToX, xToValue,
  generateTicks, formatTickLabel,
} from './core/line.js';
import { createCandle, updateCandle } from './ui/candle.js';
import { createFog } from './ui/fog.js';
import { sfx } from './ui/sfx.js';
import { GHOST_SVG, mountTagline } from './ui/ghost.js';
import { drawReceipt, saveReceiptPNG } from './ui/receipt-canvas.js';

const screen    = document.getElementById('screen');
const cpiCredit = document.getElementById('cpi-credit');
const sfxToggle = document.getElementById('sfx-toggle');
const fogCanvas = document.getElementById('fog');

const fmtMoney = (v) => `$${v.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const fmtPlain = (v) => v.toLocaleString(undefined, { maximumFractionDigits: 2 });

const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;

let state        = null;
let cpiData      = null;
let fog          = null;
let onTimerExpire = null;

// â”€â”€â”€ Score encoding for shareable URLs â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function encodeScores(lotScores) {
  return lotScores.map(s => s.toString(36)).join('-');
}
function decodeScores(str) {
  if (!str) return null;
  const parts = str.split('-');
  if (parts.length !== 5) return null;
  const scores = parts.map(p => parseInt(p, 36));
  if (scores.some(s => !Number.isFinite(s) || s < 0 || s > 100)) return null;
  return scores;
}

// â”€â”€â”€ Sound toggle â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

sfxToggle.addEventListener('click', () => {
  const on = sfx.toggle();
  sfxToggle.setAttribute('aria-pressed', String(on));
  sfxToggle.setAttribute('aria-label', `Sound: ${on ? 'on' : 'off'}`);
  sfxToggle.querySelector('.sfx-bell').textContent = on ? 'â—‰' : 'â—';
  if (on) sfx.creak();
});

// â”€â”€â”€ Seed handling â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function seedFromUrl() {
  const p = new URLSearchParams(location.search);
  const s = Number(p.get('seed'));
  if (Number.isInteger(s) && s >= 0 && s <= 0xFFFFFFFF) return s;
  return dailySeed(); // default: today's auction
}

// â”€â”€â”€ Boot â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

async function boot() {
  const res = await fetch(`${import.meta.env.BASE_URL}data/cpi.json`);
  cpiData = await res.json();
  const [y, m] = cpiData.as_of.split('-').map(Number);
  const monthName = new Date(y, m - 1, 1).toLocaleString('en-US', { month: 'long' });
  cpiCredit.textContent = `CPI-U data: US Bureau of Labor Statistics, as of ${monthName} ${y}.`;
  if (cpiData.placeholder) {
    cpiCredit.textContent += ' PLACEHOLDER DATA â€” regenerate via scripts/fetch-cpi.mjs.';
  }
  fog = createFog(fogCanvas, (seedFromUrl() ^ (Date.now() & 0xFFFFF)) >>> 0);
  await renderTitle();
}

// â”€â”€â”€ Intro cinematic (first visit only) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function runIntro() {
  return new Promise(resolve => {
    screen.innerHTML = `<div class="intro-cinematic" id="intro" aria-hidden="true"></div>`;
    setTimeout(() => {
      const el = document.getElementById('intro');
      if (el) el.classList.add('intro-out');
      setTimeout(resolve, 420);
    }, 2800);
  });
}

// â”€â”€â”€ Title screen â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

const TITLE_CANDLE_SVG = `
  <svg class="title-candle-svg" viewBox="0 0 32 52" aria-hidden="true">
    <path d="M16 2 C12.5 8 11 12 11.5 15.5 C12 18.5 14 20 16 20 C18 20 20 18.5 20.5 15.5 C21 12 19.5 8 16 2 Z"
          fill="var(--candle)"/>
    <path d="M16 8 C14.5 10.5 14 12.5 14.4 14.5 C14.8 16.4 15.4 17 16 17 C16.6 17 17.2 16.4 17.6 14.5 C18 12.5 17.5 10.5 16 8 Z"
          fill="oklch(93% 0.09 90)"/>
    <line x1="16" y1="20" x2="16" y2="23" stroke="oklch(25% 0.03 70)" stroke-width="1.5"/>
    <rect x="10" y="23" width="12" height="26" rx="2.5" fill="var(--parchment-dim)"/>
    <path d="M10 27 q-1.5 4 0 7 q1.5-2 0-7" fill="var(--parchment-dim)" opacity="0.8"/>
    <path d="M22 29 q1.5 5 0 9 q-1.5-2.5 0-9" fill="var(--parchment-dim)" opacity="0.7"/>
    <ellipse cx="16" cy="49.5" rx="9" ry="1.6" fill="var(--parchment-dim)" opacity="0.5"/>
  </svg>`;

async function renderTitle() {
  document.title = 'Final Bid â€” a haunted auction house';

  const params     = new URLSearchParams(location.search);
  const hasSeed    = params.has('seed');
  const today      = dailySeed();
  const seed       = seedFromUrl();
  const isDaily    = (seed === today);
  const sharedScores = decodeScores(params.get('scores'));

  // First-visit cinematic: no seed in URL, never visited before.
  if (!hasSeed && !localStorage.getItem('fb-visited') && !REDUCED) {
    localStorage.setItem('fb-visited', '1');
    await runIntro();
  }

  screen.innerHTML = `
    <section class="title-screen">
      <p class="title-eyebrow">The auction house is open</p>
      ${isDaily ? '<p class="daily-badge">Today\'s auction</p>' : ''}
      <h2>Five lots. One verdict.<br>No second chances.</h2>
      <div class="title-candle">${TITLE_CANDLE_SVG}</div>
      <p class="tagline" id="tagline"></p>
      <p class="title-rules">
        Each lot has a true value. Drag the ghost along the line, or type
        your figure. The candle is your only clock. When it dies, your
        appraisal is entered as it stands.
      </p>
      ${sharedScores ? `
        <div class="challenger-banner">
          <span class="challenger-label">A previous appraiser scored</span>
          <span class="challenger-score">${sharedScores.reduce((a, b) => a + b, 0)} / 500</span>
          <span class="challenger-label">on this auction. Can you beat it?</span>
        </div>` : ''}
      <button id="btn-begin" class="btn-primary">Begin the auction</button>
    </section>`;

  mountTagline(
    document.getElementById('tagline'),
    'Every lot has a true value. How close can you get before the candle burns out?'
  );

  document.getElementById('btn-begin').addEventListener('click', () => {
    const lots = generateRound(seed, cpiData);
    state = startRound(seed, lots);
    sfx.creak();
    renderLot();
  });
}

// â”€â”€â”€ Lot screen â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

const docketStamp = (n) => `
  <svg class="docket-stamp" viewBox="0 0 52 52" aria-hidden="true">
    <circle cx="26" cy="26" r="24" fill="none" stroke="var(--ink)" stroke-width="1.5"/>
    <circle cx="26" cy="26" r="20" fill="none" stroke="var(--ink)" stroke-width="0.75" stroke-dasharray="2 2"/>
    <text x="26" y="22" text-anchor="middle" fill="var(--ink)"
          font-family="Cormorant Garamond, serif" font-size="6"
          font-variant="small-caps" letter-spacing="1.5">Lot</text>
    <text x="26" y="35" text-anchor="middle" fill="var(--ink)"
          font-family="Cormorant Garamond, serif" font-size="13" font-weight="700">${n}</text>
  </svg>`;

function renderLot() {
  const lot       = state.lots[state.currentLot];
  const bounds    = boundsForTruth(lot.truth);
  state           = setGuess(state, initialGuess(bounds, lot.truth));
  history.replaceState(null, '', `?seed=${state.seed}`);
  document.title  = `Lot ${state.currentLot + 1} of ${state.lots.length} â€” Final Bid`;

  const isLast    = state.currentLot === state.lots.length - 1;
  const totalLots = state.lots.length;
  const curLot    = state.currentLot;
  const dots      = Array.from({ length: totalLots }, (_, i) =>
    `<span class="lot-dot ${i < curLot ? 'done' : i === curLot ? 'current' : ''}"></span>`
  ).join('');

  screen.innerHTML = `
    <section class="lot-screen">
      <div class="lot-topbar">
        <div class="lot-progress" aria-label="Lot ${curLot + 1} of ${totalLots}">
          <span class="lot-progress-label">Lot ${curLot + 1} of ${totalLots}</span>
          <div class="lot-dots" aria-hidden="true">${dots}</div>
        </div>
        <div class="candle-slot" id="candle-slot">
          ${REDUCED
            ? `<div class="candle-fallback"><progress id="candle-progress" max="${LOT_DURATION_MS}" value="0" aria-label="Candle"></progress></div>`
            : ''}
        </div>
      </div>

      <div class="docket-flip-container">
        <article class="docket">
          <div class="docket-front">
            <div class="docket-rule"><span>Auction docket</span><span>Lot ${curLot + 1}</span></div>
            ${docketStamp(curLot + 1)}
            <p class="lot-question">${lot.question}</p>
          </div>
          <div class="docket-back">
            <span class="docket-back-label">Assessed value</span>
            <span class="docket-back-value" id="docket-back-value"></span>
          </div>
        </article>
      </div>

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
          <div id="truth-tag" class="truth-tag" aria-hidden="true"></div>
          <div id="ghost" class="ghost" aria-hidden="true">${GHOST_SVG}</div>
        </div>
      </div>
      <div class="tick-row" id="tick-row" aria-hidden="true"></div>

      <div class="typed-wrap" id="typed-wrap">
        <button class="typed-toggle" id="typed-toggle" aria-expanded="false" aria-controls="typed-field">Enter a figure</button>
        <div class="typed-field" id="typed-field" hidden>
          <label for="typed-guess">Figure:</label>
          <input id="typed-guess" type="number" step="any" inputmode="decimal"
                 placeholder="${lot.unit === 'years' ? 'years' : 'amount'}">
        </div>
      </div>

      <div class="guess-buttons">
        <button id="btn-submit" class="btn-primary">Submit appraisal</button>
      </div>

      <div id="reveal-panel" class="reveal-panel hidden">
        <p class="score-line"><span id="reveal-score">0</span><small> / 100</small></p>
        <p class="truth-line" id="reveal-truth"></p>
        <p class="explanation" id="reveal-explanation"></p>
        <p class="verdict-note" id="reveal-note"></p>
        <button id="btn-next" class="btn-primary"></button>
      </div>
    </section>`;

  const line        = document.getElementById('number-line');
  const ghost       = document.getElementById('ghost');
  const truthGhost  = document.getElementById('truth-ghost');
  const truthTag    = document.getElementById('truth-tag');
  const bullseye    = document.getElementById('bullseye');
  const typed       = document.getElementById('typed-guess');
  const typedToggle = document.getElementById('typed-toggle');
  const typedField  = document.getElementById('typed-field');
  const readout     = document.getElementById('guess-readout');
  const submitBtn   = document.getElementById('btn-submit');
  const panel       = document.getElementById('reveal-panel');
  const candleSlot  = document.getElementById('candle-slot');

  if (!REDUCED) {
    candleSlot.appendChild(createCandle());
  }

  // Mobile typed-input toggle
  typedToggle.addEventListener('click', () => {
    const show = typedField.hasAttribute('hidden');
    typedToggle.setAttribute('aria-expanded', String(show));
    if (show) typedField.removeAttribute('hidden');
    else typedField.setAttribute('hidden', '');
    if (show) typed.focus();
  });

  // Screen-reader announcement
  let announceTimer = null;
  const announceGuess = () => {
    clearTimeout(announceTimer);
    announceTimer = setTimeout(() => {
      line.setAttribute('aria-valuetext', formatGuess(lot, state.guess));
    }, 120);
  };

  const renderTicks = () => {
    const ticks = generateTicks(bounds);
    const row   = document.getElementById('tick-row');
    row.innerHTML = '';
    for (const t of ticks) {
      const x  = valueToX(t.value, bounds, line.clientWidth || 600);
      const el = document.createElement('span');
      el.className  = t.major ? 'tick major' : 'tick';
      el.style.left = `${x}px`;
      el.textContent = formatTickLabel(t.value);
      row.appendChild(el);
    }
  };

  const positionGhost = () => {
    const w = line.clientWidth || 600;
    ghost.style.left = `${valueToX(state.guess, bounds, w)}px`;
    line.setAttribute('aria-valuenow', String(Math.round(state.guess)));
  };

  let lastPuff = 0;
  const spawnPuff = (x) => {
    const now = performance.now();
    if (now - lastPuff < 60 || REDUCED) return;
    lastPuff = now;
    const puff = document.createElement('div');
    puff.className  = 'trail-puff';
    puff.style.left = `${x}px`;
    line.appendChild(puff);
    setTimeout(() => puff.remove(), 500);
  };

  let lastMajorBelow = null;
  const maybeBlip = () => {
    const majors = generateTicks(bounds).filter(t => t.major).map(t => t.value);
    const below  = majors.filter(v => v <= state.guess).length;
    if (lastMajorBelow !== null && below !== lastMajorBelow) sfx.tickBlip();
    lastMajorBelow = below;
  };

  const updateGuess = (value, { fromDrag = false } = {}) => {
    if (state.phase !== 'lot') return;
    const clamped = Math.max(bounds.lo, Math.min(bounds.hi, value));
    state = setGuess(state, clamped);
    readout.textContent   = formatGuess(lot, state.guess);
    typed.value           = fmtPlain(state.guess);
    positionGhost();
    announceGuess();
    const w = line.clientWidth || 600;
    const x = valueToX(state.guess, bounds, w);
    ghost.classList.toggle('ghost-at-limit', x <= w * 0.01 || x >= w * 0.99);
    if (fromDrag) { spawnPuff(x); maybeBlip(); }
  };

  // Pointer drag
  const xFromEvent = (e) => e.clientX - line.getBoundingClientRect().left;
  line.addEventListener('pointerdown', (e) => {
    if (state.phase !== 'lot') return;
    line.setPointerCapture(e.pointerId);
    ghost.style.animationPlayState = 'paused';
    updateGuess(xToValue(xFromEvent(e), bounds, line.clientWidth || 600), { fromDrag: true });
  });
  line.addEventListener('pointermove', (e) => {
    if (state.phase !== 'lot' || !line.hasPointerCapture?.(e.pointerId)) return;
    updateGuess(xToValue(xFromEvent(e), bounds, line.clientWidth || 600), { fromDrag: true });
  });
  const resumeFloat = () => { ghost.style.animationPlayState = 'running'; };
  line.addEventListener('pointerup', resumeFloat);
  line.addEventListener('lostpointercapture', resumeFloat);

  // Keyboard slider
  line.addEventListener('keydown', (e) => {
    if (state.phase !== 'lot') return;
    const step = e.shiftKey ? 0.25 : 0.05;
    if      (e.key === 'ArrowRight' || e.key === 'ArrowUp')   { updateGuess(state.guess * Math.pow(10,  step)); e.preventDefault(); }
    else if (e.key === 'ArrowLeft'  || e.key === 'ArrowDown')  { updateGuess(state.guess * Math.pow(10, -step)); e.preventDefault(); }
    else if (e.key === 'Home')  { updateGuess(bounds.lo); e.preventDefault(); }
    else if (e.key === 'End')   { updateGuess(bounds.hi); e.preventDefault(); }
    else if (e.key === 'Enter' || e.key === ' ') {
      stopTimer(); state = submitGuess(state); sfx.bell(); doReveal(); e.preventDefault();
    }
  });

  // Typed input
  typed.addEventListener('input', () => {
    const v = Number(typed.value);
    if (Number.isFinite(v) && v > 0) updateGuess(v);
  });

  submitBtn.addEventListener('click', () => {
    stopTimer(); state = submitGuess(state); sfx.bell(); doReveal();
  });

  onTimerExpire = doReveal;

  // â”€â”€ Reveal â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  let revealStarted = false;

  function countUpScore(el, target, durationMs) {
    if (REDUCED || target === 0) { el.textContent = String(target); return; }
    const t0 = performance.now();
    const tick = (now) => {
      const pct = Math.min(1, (now - t0) / durationMs);
      el.textContent = String(Math.round(target * pct));
      if (pct < 1) requestAnimationFrame(tick);
      else el.textContent = String(target);
    };
    requestAnimationFrame(tick);
  }

  function doReveal() {
    if (revealStarted) return;
    if (state.phase !== 'reveal') return;
    revealStarted = true;
    stopTimer();

    const guess = state.guesses[state.currentLot];
    const score = state.lotScores[state.currentLot];
    const w     = line.clientWidth || 600;
    const gx    = valueToX(guess,     bounds, w);
    const tx    = valueToX(lot.truth, bounds, w);

    // Score-aware bell
    sfx.bell(score);

    // Wire next button immediately (tests click it before timeouts)
    const nextBtn = document.getElementById('btn-next');
    nextBtn.textContent = isLast ? 'Render the verdict' : 'Next lot';
    nextBtn.addEventListener('click', () => {
      state = advanceLot(state);
      if (state.phase === 'verdict') renderVerdict();
      else { sfx.creak(); renderLot(); }
    });

    // Content
    const truthLabel = lot.unit === 'years' ? `${fmtPlain(lot.truth)} years` : fmtMoney(lot.truth);
    document.getElementById('reveal-truth').innerHTML =
      `The assessed value: <strong>${truthLabel}</strong>.`;
    document.getElementById('reveal-explanation').textContent = lot.explanation;
    document.getElementById('reveal-note').textContent =
      state.timedOut ? 'The candle burned out; your standing appraisal was entered.' : '';

    // Disable input
    submitBtn.disabled   = true;
    typed.disabled       = true;
    typedToggle.disabled = true;
    line.setAttribute('aria-disabled', 'true');
    line.removeAttribute('tabindex');

    // Ghost positions
    ghost.style.left = `${gx}px`;
    ghost.style.animation = 'none';
    truthGhost.style.left = `${tx}px`;

    // Docket back-face value
    const backVal = document.getElementById('docket-back-value');
    if (backVal) backVal.textContent = truthLabel;

    if (REDUCED) {
      requestAnimationFrame(() => {
        truthGhost.classList.add('revealed');
        truthTag.style.left = `${tx}px`;
        truthTag.textContent = truthLabel;
        truthTag.classList.add('revealed');
        const ratio     = Math.max(guess, lot.truth) / Math.min(guess, lot.truth);
        const closeness = Math.max(0, Math.min(1, 1 - Math.log(ratio) / Math.log(2.5)));
        bullseye.style.left   = `${tx}px`;
        bullseye.style.width  = bullseye.style.height = `${68 - closeness * 40}px`;
        bullseye.classList.toggle('perfect', score === 100);
        bullseye.classList.add('revealed');
        document.getElementById('reveal-score').textContent = String(score);
        panel.classList.remove('hidden');
        panel.classList.add('reveal-step-2');
        nextBtn.focus();
      });
      return;
    }

    // t=0: truth ghost
    requestAnimationFrame(() => truthGhost.classList.add('revealed'));
    truthTag.style.left = `${tx}px`;
    truthTag.textContent = truthLabel;
    requestAnimationFrame(() => truthTag.classList.add('revealed'));

    // t=200ms: docket flips
    setTimeout(() => {
      const docket = document.querySelector('.docket');
      if (docket) docket.classList.add('flipped');
    }, 200);

    // t=600ms: bullseye
    setTimeout(() => {
      const ratio     = Math.max(guess, lot.truth) / Math.min(guess, lot.truth);
      const closeness = Math.max(0, Math.min(1, 1 - Math.log(ratio) / Math.log(2.5)));
      bullseye.style.left   = `${tx}px`;
      bullseye.style.width  = bullseye.style.height = `${68 - closeness * 40}px`;
      bullseye.classList.toggle('perfect', score === 100);
      requestAnimationFrame(() => bullseye.classList.add('revealed'));
    }, 600);

    // t=800ms: panel + count-up
    const scoreEl = document.getElementById('reveal-score');
    setTimeout(() => {
      scoreEl.textContent = '0';
      panel.classList.remove('hidden');
      countUpScore(scoreEl, score, 400);
    }, 800);

    // t=1200ms: explanation + next button
    setTimeout(() => {
      panel.classList.add('reveal-step-2');
      nextBtn.focus();
    }, 1200);
  }

  requestAnimationFrame(() => { renderTicks(); positionGhost(); });
  startTimer();
}

function formatGuess(lot, v) {
  return lot.unit === 'years' ? `${fmtPlain(v)} years` : fmtMoney(v);
}

// â”€â”€â”€ Timer â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

let timer = null;

function startTimer() {
  let last = performance.now();
  const candleEl = document.querySelector('.candle-svg');
  const progress = document.getElementById('candle-progress');
  const tick = (now) => {
    if (state?.phase !== 'lot') return;
    const delta = now - last; last = now;
    state = tickTimer(state, delta);
    if (candleEl) updateCandle(candleEl, state.elapsedMs, now);
    if (progress) progress.value = state.elapsedMs;
    if (state.timedOut) {
      state = submitGuess(state);
      sfx.bell(state.lotScores[state.currentLot]);
      onTimerExpire?.();
      return;
    }
    timer.rafId = requestAnimationFrame(tick);
  };
  timer = { rafId: null };
  timer.rafId = requestAnimationFrame(tick);
}

function stopTimer() {
  if (timer) cancelAnimationFrame(timer.rafId);
  timer = null;
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopTimer();
  else if (state?.phase === 'lot' && !timer) startTimer();
});

// â”€â”€â”€ Ash confetti on the fog canvas â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function spawnAsh(canvas) {
  if (REDUCED || !canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const W = canvas.width, H = canvas.height;
  const particles = Array.from({ length: 28 }, () => ({
    x:    Math.random() * W,
    y:    -10 - Math.random() * 60,
    vx:   (Math.random() - 0.5) * 1.4,
    vy:   1.2 + Math.random() * 2.2,
    r:    1.5 + Math.random() * 3,
    alpha: 0.4 + Math.random() * 0.5,
    rot:  Math.random() * Math.PI * 2,
    rotV: (Math.random() - 0.5) * 0.09,
  }));
  let frame = 0;
  const draw = () => {
    if (frame++ > 100) return;
    for (const p of particles) {
      p.x += p.vx; p.y += p.vy; p.rot += p.rotV; p.alpha -= 0.007;
      if (p.alpha <= 0) continue;
      ctx.save();
      ctx.globalAlpha = p.alpha * 0.55;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = '#28231e';
      ctx.fillRect(-p.r, -p.r * 1.6, p.r * 2, p.r * 3.2);
      ctx.restore();
    }
    requestAnimationFrame(draw);
  };
  requestAnimationFrame(draw);
}

// â”€â”€â”€ Verdict screen â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function renderVerdict() {
  const total = totalScore(state);
  const v     = verdictTitle(total);
  sfx.verdict();
  document.title = `${v.title} â€” ${total}/500 â€” Final Bid`;

  // Update URL with encoded scores for sharing
  const encoded = encodeScores(state.lotScores);
  history.replaceState(null, '', `?seed=${state.seed}&scores=${encoded}`);

  const rows = state.lots.map((lot, i) => {
    const guess      = state.guesses[i];
    const score      = state.lotScores[i];
    const truthLabel = lot.unit === 'years' ? `${fmtPlain(lot.truth)} yr` : fmtMoney(lot.truth);
    const guessLabel = lot.unit === 'years' ? `${fmtPlain(guess)} yr`     : fmtMoney(guess);
    return `<tr>
      <td>Lot ${i + 1}</td>
      <td class="num">${guessLabel}</td>
      <td class="num">${truthLabel}</td>
      <td class="num total-score">${score}</td>
      <td class="bar-cell"><div class="accuracy-bar" style="width:${score}%"></div></td>
    </tr>`;
  }).join('');

  const perfectSeal = total === MAX_SCORE ? `
    <div class="perfect-seal" aria-label="Perfect score">
      <svg viewBox="0 0 60 60" aria-hidden="true">
        <circle cx="30" cy="30" r="28" fill="oklch(28% 0.12 20)" opacity="0.9"/>
        <circle cx="30" cy="30" r="23" fill="none" stroke="oklch(78% 0.158 77)" stroke-width="1.5" stroke-dasharray="3 2"/>
        <text x="30" y="27" text-anchor="middle" font-family="Cormorant Garamond,serif" font-size="7"
              fill="oklch(78% 0.158 77)" font-variant="small-caps" letter-spacing="1">perfect</text>
        <text x="30" y="37" text-anchor="middle" font-family="Cormorant Garamond,serif" font-size="10"
              fill="oklch(78% 0.158 77)" font-weight="600">500</text>
      </svg>
    </div>` : '';

  screen.innerHTML = `
    <section class="verdict-screen">
      <h2 class="verdict-title">${v.title}</h2>
      <p class="verdict-subtitle">${v.subtitle}</p>

      <article class="receipt" aria-label="Auction receipt">
        <div class="receipt-head">Final Bid Auction House<br>Verdict of the Appraisal</div>
        <table>
          <thead>
            <tr><th>Lot</th><th class="num">Appraisal</th><th class="num">Assessed</th><th class="num">Score</th><th class="bar-cell"></th></tr>
          </thead>
          <tbody>${rows}</tbody>
          <tfoot>
            <tr><td colspan="4">Total</td><td class="num total-score">${total} / ${MAX_SCORE}</td><td class="bar-cell"></td></tr>
          </tfoot>
        </table>
        <div class="receipt-foot">
          Seed ${state.seed} Â· replay the auction with the same address<br>
          Thank you for your custom. The house closes at dawn.
        </div>
        ${perfectSeal}
      </article>

      <p class="seed-line">Auction seed: <button class="copy-seed" id="btn-copy-seed" title="Copy replay link">${state.seed}</button></p>

      <div class="verdict-actions">
        <button id="btn-save-receipt" class="btn-ghost">Save receipt</button>
        <button id="btn-new-auction" class="btn-primary">New auction</button>
      </div>

      <canvas id="receipt-canvas" aria-hidden="true" style="display:none"></canvas>
    </section>`;

  // Copy link
  const copyBtn = document.getElementById('btn-copy-seed');
  copyBtn.addEventListener('click', async () => {
    const original = copyBtn.textContent;
    try {
      await navigator.clipboard.writeText(location.href);
      copyBtn.textContent = 'Copied';
    } catch {
      copyBtn.textContent = 'Copy failed';
    }
    setTimeout(() => { copyBtn.textContent = original; }, 1600);
  });

  // Receipt canvas
  const saveBtn       = document.getElementById('btn-save-receipt');
  const receiptCanvas = document.getElementById('receipt-canvas');
  document.fonts.ready.then(() => drawReceipt(receiptCanvas, state, state.lots, total, v));

  saveBtn.addEventListener('click', async () => {
    saveBtn.classList.add('save-flash');
    saveBtn.disabled    = true;
    saveBtn.textContent = 'Preparingâ€¦';
    try {
      await document.fonts.ready;
      drawReceipt(receiptCanvas, state, state.lots, total, v);
      await saveReceiptPNG(receiptCanvas, state.seed);
      saveBtn.textContent = 'Receipt saved';
    } catch (err) {
      console.error('[receipt]', err);
      saveBtn.textContent = 'Save receipt';
      saveBtn.disabled    = false;
    }
    setTimeout(() => {
      saveBtn.classList.remove('save-flash');
      saveBtn.disabled    = false;
      saveBtn.textContent = 'Save receipt';
    }, 2800);
  });

  document.getElementById('btn-new-auction').addEventListener('click', () => {
    spawnAsh(fogCanvas);
    setTimeout(() => {
      const seed = (Math.random() * 0xFFFFFFFF) >>> 0;
      history.replaceState(null, '', `?seed=${seed}`);
      const lots = generateRound(seed, cpiData);
      state = startRound(seed, lots);
      sfx.creak();
      renderLot();
    }, 300);
  });
}

boot();

