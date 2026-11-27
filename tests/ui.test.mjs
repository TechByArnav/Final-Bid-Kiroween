/**
 * ui.test.mjs — smoke test the built UI in a real browser.
 * Uses Playwright (Chromium), runs against the built /dist via
 * a local vite preview server on a fixed port.
 *
 * Each test opens its own page so a crash in one does not cascade.
 */

import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..');
const PORT = 5201;
const BASE = `http://localhost:${PORT}`;

let server, browser;

async function wait(ms) {
  return new Promise(r => setTimeout(r, ms));
}

/** Open a fresh page for each test. */
async function newPage() {
  const p = await browser.newPage();
  p.on('console', msg => {
    if (msg.type() === 'error') console.error('[browser]', msg.text());
  });
  return p;
}

/**
 * Start vite preview and wait until it answers. stdio is ignored so an
 * orphaned child can never hold the test runner's pipes open (the Linux CI
 * hang); on POSIX we spawn detached and kill the whole process group.
 */
async function startServer() {
  const isWin = process.platform === 'win32';
  server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], {
    cwd: ROOT,
    stdio: 'ignore',
    shell: true,          // needed on Windows for npx.cmd; harmless on POSIX
    detached: !isWin,     // POSIX: own process group so we can kill the whole tree
  });

  for (let i = 0; i < 60; i++) {
    try {
      const ctrl = new AbortController();
      const id = setTimeout(() => ctrl.abort(), 500);
      const res = await fetch(`${BASE}/`, { signal: ctrl.signal }).finally(() => clearTimeout(id));
      if (res.ok || res.status === 404) return; // 404 from vite still means the server is up
    } catch { /* not up yet */ }
    await wait(250);
  }
  throw new Error(`vite preview did not answer on ${BASE} within 15s`);
}

function stopServer() {
  if (!server) return;
  try {
    if (process.platform === 'win32') server.kill();
    else process.kill(-server.pid, 'SIGTERM');
  } catch { /* already gone */ }
  server = null;
}

/** Navigate through all 5 lots and reach the verdict screen. */
async function completeRound(p) {
  await p.click('#btn-begin');
  for (let i = 0; i < 5; i++) {
    await p.waitForSelector('#btn-submit');
    await p.click('#btn-submit');
    await p.waitForSelector('#btn-next', { timeout: 4000 });
    await wait(80);  // let reveal animation settle
    // DOM click: the final click replaces the whole screen; a synthetic
    // .click() avoids Playwright actionability hangs on detached elements.
    await p.evaluate(() => document.getElementById('btn-next').click());
    if (i === 4) await p.waitForSelector('.verdict-screen', { timeout: 5000 });
  }
}

test.before(async () => {
  await startServer();
  browser = await chromium.launch();
});

test.after(async () => {
  await browser.close();
  stopServer();
});

test('title screen: house mark and begin button visible', async () => {
  const page = await newPage();
  try {
    await page.goto(`${BASE}?seed=42`);
    await page.waitForSelector('.house-mark');
    const hm = await page.locator('.house-mark').textContent();
    assert.match(hm, /FINAL BID/);
    assert.ok(await page.locator('#btn-begin').isVisible());
  } finally { await page.close(); }
});

test('title screen: tagline words are present', async () => {
  const page = await newPage();
  try {
    await page.goto(`${BASE}?seed=42`);
    await page.waitForSelector('.tagline');
    const words = await page.locator('.tagline .word').count();
    assert.ok(words > 5, `expected >5 tagline words, got ${words}`);
  } finally { await page.close(); }
});

test('lot screen: question appears after clicking begin', async () => {
  const page = await newPage();
  try {
    await page.goto(`${BASE}?seed=42`);
    await page.click('#btn-begin');
    await page.waitForSelector('.lot-question');
    const q = await page.locator('.lot-question').textContent();
    assert.ok(q.length > 10);
  } finally { await page.close(); }
});

test('lot screen: ghost and number line present', async () => {
  const page = await newPage();
  try {
    await page.goto(`${BASE}?seed=42`);
    await page.click('#btn-begin');
    await page.waitForSelector('#ghost');
    assert.ok(await page.locator('#number-line').isVisible());
    assert.ok(await page.locator('#ghost').isVisible());
  } finally { await page.close(); }
});

test('lot screen: submit appraisal shows reveal panel', async () => {
  const page = await newPage();
  try {
    await page.goto(`${BASE}?seed=42`);
    await page.click('#btn-begin');
    await page.waitForSelector('#btn-submit');
    await page.click('#btn-submit');
    await page.waitForSelector('#reveal-score', { timeout: 2000 });
    const scoreText = await page.locator('#reveal-score').textContent();
    const score = Number(scoreText);
    assert.ok(score >= 0 && score <= 100, `score ${score} out of range`);
  } finally { await page.close(); }
});

test('full round: 5 lots then verdict screen', async () => {
  const page = await newPage();
  try {
    await page.goto(`${BASE}?seed=42`);
    await completeRound(page);
    const title = await page.locator('.verdict-title').textContent();
    assert.ok(title.length > 2, `empty verdict title`);
    // Receipt should contain 5 lot rows.
    const rows = await page.locator('.receipt tbody tr').count();
    assert.equal(rows, 5);
  } finally { await page.close(); }
});

test('a11y: skip link present in DOM', async () => {
  const page = await newPage();
  try {
    await page.goto(`${BASE}?seed=42`);
    assert.ok(await page.locator('.skip-link').count() > 0);
  } finally { await page.close(); }
});

test('a11y: number line has role=slider and aria-valuenow', async () => {
  const page = await newPage();
  try {
    await page.goto(`${BASE}?seed=42`);
    await page.click('#btn-begin');
    await page.waitForSelector('#number-line');
    const role = await page.locator('#number-line').getAttribute('role');
    const valuenow = await page.locator('#number-line').getAttribute('aria-valuenow');
    assert.equal(role, 'slider');
    assert.ok(Number(valuenow) > 0);
  } finally { await page.close(); }
});

test('seed in URL: same seed reproduces same first question', async () => {
  const page = await newPage();
  try {
    await page.goto(`${BASE}?seed=1234567`);
    await page.click('#btn-begin');
    await page.waitForSelector('.lot-question');
    const q1 = await page.locator('.lot-question').textContent();

    await page.goto(`${BASE}?seed=1234567`);
    await page.click('#btn-begin');
    await page.waitForSelector('.lot-question');
    const q2 = await page.locator('.lot-question').textContent();
    assert.equal(q1, q2, 'same seed should give same question');
  } finally { await page.close(); }
});

test('receipt: save button present on verdict screen', async () => {
  const page = await newPage();
  try {
    await page.goto(`${BASE}?seed=42`);
    await completeRound(page);
    await page.waitForSelector('#btn-save-receipt');
    assert.ok(await page.locator('#btn-save-receipt').isVisible());
  } finally { await page.close(); }
});

test('receipt: canvas is drawn with non-zero dimensions after verdict', async () => {
  const page = await newPage();
  try {
    await page.goto(`${BASE}?seed=42`);
    await completeRound(page);
    // Wait for fonts.ready to resolve, then check canvas dimensions.
    await wait(600);
    const result = await page.evaluate(() => {
      const c = document.getElementById('receipt-canvas');
      if (!c) return { error: 'canvas not found' };
      return { w: c.width, h: c.height };
    });
    assert.ok(!result.error, `canvas error: ${JSON.stringify(result)}`);
    assert.ok(result.w > 0, `canvas width is 0`);
    assert.ok(result.h > 0, `canvas height is 0`);
  } finally { await page.close(); }
});

test('mobile (390px): no horizontal overflow on lot screen', async () => {
  const page = await newPage();
  try {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${BASE}?seed=42`);
    await page.click('#btn-begin');
    await page.waitForSelector('#number-line');
    const overflowing = await page.evaluate(() => {
      const doc = document.documentElement;
      return doc.scrollWidth > doc.clientWidth + 1;
    });
    assert.ok(!overflowing, 'horizontal overflow on 390px viewport');
  } finally { await page.close(); }
});

test('mobile (390px): ghost position changes after drag', async () => {
  const page = await newPage();
  try {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${BASE}?seed=42`);
    await page.click('#btn-begin');
    await page.waitForSelector('#ghost');
    const before = await page.locator('#ghost').getAttribute('style');
    // Simulate a pointer drag on the number line.
    const line = await page.locator('#number-line').boundingBox();
    const startX = line.x + line.width * 0.5;
    const startY = line.y + 50;
    await page.mouse.move(startX, startY);
    await page.mouse.down();
    await page.mouse.move(line.x + line.width * 0.8, startY, { steps: 10 });
    await page.mouse.up();
    const after = await page.locator('#ghost').getAttribute('style');
    assert.notEqual(before, after, 'ghost position should change after drag');
  } finally { await page.close(); }
});

test('verdict: verdict title is visible and non-empty', async () => {
  const page = await newPage();
  try {
    await page.goto(`${BASE}?seed=42`);
    await completeRound(page);
    const title = await page.locator('.verdict-title');
    assert.ok(await title.isVisible());
    const text = await title.textContent();
    assert.ok(text && text.length > 2, `empty verdict title: "${text}"`);
  } finally { await page.close(); }
});
