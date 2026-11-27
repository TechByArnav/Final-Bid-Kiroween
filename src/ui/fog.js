/**
 * fog.js — drifting candle-smoke fog on a fixed canvas.
 *
 * bencho-micro-interactions: canvas particle system with a strict
 * budget — at most 20 particles, and the loop skips a frame whenever
 * the previous tick cost more than 2ms of JS.
 *
 * remotion-bootstrap (by principle): particle seeds are deterministic
 * for a given round seed, so the same round always starts with the
 * same fog.
 *
 * Disabled entirely under prefers-reduced-motion.
 */

const MAX_PARTICLES = 20;
const FRAME_BUDGET_MS = 2;

export function createFog(canvas, seed = 42) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced || !canvas) return { destroy() {} };

  const ctx = canvas.getContext('2d');
  let width = 0, height = 0;
  let rafId = null;
  let lastTickCost = 0;
  let running = false;

  // Seeded pseudo-random for initial particle layout (mulberry32-lite).
  let s = seed >>> 0;
  const rand = () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const particles = [];

  function spawn(initial = false) {
    particles.push({
      x: rand() * width,
      y: height - rand() * height * (initial ? 1 : 0.25),
      r: 60 + rand() * 120,
      vx: (rand() - 0.5) * 6,      // px per second
      vy: -3 - rand() * 5,
      alpha: initial ? rand() * 0.16 : 0,
      maxAlpha: 0.06 + rand() * 0.12,
      age: 0,
      life: 14 + rand() * 22,       // seconds
    });
  }

  function resize() {
    width = canvas.width = canvas.clientWidth * devicePixelRatio;
    height = canvas.height = canvas.clientHeight * devicePixelRatio;
    ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
  }

  let last = performance.now();
  function frame(now) {
    if (!running) return;
    const t0 = performance.now();

    // Budget guard: if the last frame's JS cost too much, skip this one.
    if (lastTickCost > FRAME_BUDGET_MS) {
      last = now;
      lastTickCost = 0;
      rafId = requestAnimationFrame(frame);
      return;
    }

    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    ctx.clearRect(0, 0, width, height);

    // Keep the population topped up, slowly.
    if (particles.length < MAX_PARTICLES && rand() < 0.05) spawn();

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      // Fade in over the first tenth of life, out over the last third.
      const lifeFrac = p.age / p.life;
      const fade = lifeFrac < 0.1
        ? lifeFrac / 0.1
        : lifeFrac > 0.66
          ? 1 - (lifeFrac - 0.66) / 0.34
          : 1;
      p.alpha = p.maxAlpha * Math.max(0, fade);

      if (p.age > p.life || p.y + p.r < 0) {
        particles.splice(i, 1);
        continue;
      }

      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
      g.addColorStop(0, `oklch(80% 0.03 85 / ${p.alpha})`);
      g.addColorStop(1, 'oklch(80% 0.03 85 / 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }

    lastTickCost = performance.now() - t0;
    rafId = requestAnimationFrame(frame);
  }

  resize();
  addEventListener('resize', resize);

  // Initial population, deterministic from the seed.
  for (let i = 0; i < MAX_PARTICLES; i++) spawn(true);

  running = true;
  rafId = requestAnimationFrame(frame);

  return {
    destroy() {
      running = false;
      cancelAnimationFrame(rafId);
      removeEventListener('resize', resize);
      ctx.clearRect(0, 0, width, height);
    }
  };
}
