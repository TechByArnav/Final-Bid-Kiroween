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
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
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
  osc.start(t); osc.stop(t + 0.75);
}

/**
 * Bell — three tiers based on the lot score.
 * score ≥ 90: bright major chord (C5–E5–G5).
 * score 60–89: neutral minor bell (original).
 * score < 60: cracked dissonant thud.
 * Default score = 75 (used when score is not yet known).
 */
function bell(score = 75) {
  if (!ctx) return;
  const t = ctx.currentTime;

  if (score >= 90) {
    // Bright major: C5, E5, G5
    [[523.25, 0.14, 2.2], [659.25, 0.09, 1.8], [783.99, 0.07, 1.4]].forEach(([f, g, d]) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = f;
      gain.gain.setValueAtTime(g, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + d);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t); osc.stop(t + d);
    });
  } else if (score >= 60) {
    // Neutral minor bell
    [[523.25, 0.12, 1.8], [784.0, 0.06, 1.4], [1046.5, 0.04, 1.0]].forEach(([f, g, d]) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = f;
      gain.gain.setValueAtTime(g, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + d);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t); osc.stop(t + d);
    });
  } else {
    // Cracked thud: low detuned sawtooth
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(180, t);
    osc.frequency.linearRampToValueAtTime(60, t + 0.3);
    gain.gain.setValueAtTime(0.1, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t); osc.stop(t + 0.6);
  }
}

/** Verdict chord: minor sonority for the final tally. */
function verdictChord() {
  if (!ctx) return;
  const t = ctx.currentTime;
  [220, 261.63, 329.63, 440].forEach((f, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = f;
    const start = t + i * 0.08;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(0.05, start + 0.1);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 2.2);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start); osc.stop(start + 2.3);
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
  osc.start(t); osc.stop(t + 0.12);
}

export const sfx = {
  get enabled() { return enabled; },
  toggle() {
    enabled = !enabled;
    if (enabled) ensureCtx();
    return enabled;
  },
  creak:    () => enabled && (ensureCtx(), creak()),
  bell:     (score = 75) => enabled && (ensureCtx(), bell(score)),
  verdict:  () => enabled && (ensureCtx(), verdictChord()),
  tickBlip: () => enabled && (ensureCtx(), tickBlip()),
};
