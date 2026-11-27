/**
 * ghost.js — SVG markup for the two ghosts, and the B11 tagline reveal.
 *
 * Player ghost: pale wisp with dark eyes, glowing candlelight.
 * Truth ghost: burgundy wraith with candlelight eyes.
 */

export const GHOST_SVG = `
  <svg viewBox="0 0 44 56" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <!-- body: wavy hem -->
    <path class="ghost-body" d="
      M 22 4
      C 12 4 7 12 7 22
      L 7 46
      C 9 44 11 50 13 48
      C 15 46 17 52 20 50
      C 22 49 24 52 26 50
      C 28 48 30 52 32 48
      C 34 44 37 48 37 46
      L 37 22
      C 37 12 32 4 22 4
      Z"/>
    <!-- eyes -->
    <circle class="ghost-eyes" cx="16" cy="24" r="2.6"/>
    <circle class="ghost-eyes" cx="28" cy="24" r="2.6"/>
    <!-- small o mouth -->
    <ellipse class="ghost-mouth" cx="22" cy="34" rx="2.4" ry="3.2"/>
  </svg>`;

/**
 * B11 tagline reveal: each word starts at ~30% opacity and
 * activates in reading order as the section scrolls into view.
 * Uses IntersectionObserver, never an unthrottled scroll listener.
 * Under prefers-reduced-motion: full colour immediately.
 *
 * @param {HTMLElement} container — element holding the raw text
 * @param {string} text — the tagline copy
 * @param {string} highlight — substring to tint candlelight (optional)
 */
export function mountTagline(container, text, highlight = '') {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const words = text.split(/\s+/);

  container.innerHTML = '';
  const spans = words.map((w, i) => {
    const span = document.createElement('span');
    span.className = 'word';
    span.textContent = w;
    container.appendChild(span);
    if (i < words.length - 1) container.appendChild(document.createTextNode(' '));
    return span;
  });

  if (reduced) {
    for (const s of spans) s.classList.add('active');
    return;
  }

  // Reveal each word 90ms after the previous, once visible.
  const io = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      io.disconnect();
      spans.forEach((s, i) => {
        setTimeout(() => s.classList.add('active'), i * 90);
      });
    }
  }, { threshold: 0.4 });

  io.observe(container);
}
