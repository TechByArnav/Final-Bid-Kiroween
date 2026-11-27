/**
 * sfx.js — optional haunted sounds via Web Audio.
 *
 * Off by default; enabled by the visible toggle (aria-pressed).
 * Never autoplays: the AudioContext is only created on the first
 * user-initiated toggle-on, satisfying the autoplay policy.
 *
 * Sounds are synthesised: no audio files, no network.
 */

let ctx = null;
let enabled = false;

function ensureCtx() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (ctx.state === 'suspended') ctx.resume();
}

/** Creak: filtered sawtooth wobble. Plays on each new lot. */
function creak() {
  if (!ctx) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const filter = ctx.createBiquadFilter();

  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(140, t);
  osc.frequency.linearRampToValueAtTime(90, t + 0.5);
  filter.type = 'lowpass';
  filter.frequency.value = 700;
  filter.Q.value = 6;

  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(0.08, t + 0.05);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);

  osc.connect(filter).connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + 0.75);
}

/** Bell: decaying inharmonic partials. Plays on submit. */
function bell() {
  if (!ctx) return;
  const t = ctx.currentTime;
  const partials = [
    { f: 523.25, g: 0.12, d: 1.8 },   // C5
    { f: 784.0,  g: 0.06, d: 1.4 },   // G5
    { f: 1046.5, g: 0.04, d: 1.0 },   // C6
  ];
  for (const p of partials) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = p.f;
    gain.gain.setValueAtTime(p.g, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + p.d);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + p.d);
  }
}

/** Verdict chord: minor sonority for the final tally. */
function verdictChord() {
  if (!ctx) return;
  const t = ctx.currentTime;
  const notes = [220, 261.63, 329.63, 440]; // A minor
  notes.forEach((f, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = f;
    const start = t + i * 0.08;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(0.05, start + 0.1);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 2.2);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 2.3);
  });
}

/** Short ghost-blip when the player's ghost passes a decade tick. */
function tickBlip() {
  if (!ctx) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(880, t);
  osc.frequency.exponentialRampToValueAtTime(660, t + 0.08);
  gain.gain.setValueAtTime(0.03, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + 0.12);
}

export const sfx = {
  get enabled() { return enabled; },
  /** Toggle sound on/off. Returns the new state. */
  toggle() {
    enabled = !enabled;
    if (enabled) ensureCtx();
    return enabled;
  },
  creak:      () => enabled && (ensureCtx(), creak()),
  bell:       () => enabled && (ensureCtx(), bell()),
  verdict:    () => enabled && (ensureCtx(), verdictChord()),
  tickBlip:   () => enabled && (ensureCtx(), tickBlip()),
};
