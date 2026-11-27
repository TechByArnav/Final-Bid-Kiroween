/**
 * screenshot.mjs — capture the three screens for visual review.
 * Run: node scripts/screenshot.mjs
 * Writes screenshots/*.png
 */

import { chromium } from 'playwright';
import { exec } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..');
const OUT = resolve(ROOT, 'screenshots');
mkdirSync(OUT, { recursive: true });

const PORT = 5202;
const BASE = `http://localhost:${PORT}`;

const wait = (ms) => new Promise(r => setTimeout(r, ms));

async function main() {
  const server = exec(`npx vite preview --port ${PORT} --strictPort`, { cwd: ROOT });
  await wait(2200);

  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 420, height: 900 } }); // phone-ish

  await page.goto(`${BASE}?seed=42`);
  await wait(2600); // let tagline words activate
  await page.screenshot({ path: `${OUT}/1-title.png` });

  await page.click('#btn-begin');
  await page.waitForSelector('#ghost');
  await wait(1200); // candle burning
  await page.screenshot({ path: `${OUT}/2-lot.png` });

  // drag the ghost somewhere
  const line = await page.locator('#number-line').boundingBox();
  if (line) {
    const y = line.y + line.height / 2;
    await page.mouse.move(line.x + 40, y);
    await page.mouse.down();
    await page.mouse.move(line.x + 160, y, { steps: 12 });
    await page.mouse.up();
  }
  await wait(400);
  await page.screenshot({ path: `${OUT}/3-dragged.png` });

  await page.click('#btn-submit');
  await wait(900); // spring reveal
  await page.screenshot({ path: `${OUT}/4-reveal.png` });

  // play through to verdict
  for (let i = 0; i < 5; i++) {
    await page.waitForSelector('#btn-submit', { timeout: 5000 });
    await page.click('#btn-submit');
    await page.waitForSelector('#btn-next', { timeout: 5000 });
    await page.click('#btn-next');
  }
  await page.waitForSelector('.verdict-screen');
  await wait(600);
  await page.screenshot({ path: `${OUT}/5-verdict.png`, fullPage: true });

  // desktop title too
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(`${BASE}?seed=42`);
  await wait(2600);
  await page.screenshot({ path: `${OUT}/6-title-desktop.png` });

  await browser.close();
  server.kill();
  console.log('Screenshots written to', OUT);
}

main().catch(e => { console.error(e); process.exit(1); });
