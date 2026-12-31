#!/usr/bin/env node
/**
 * Real-GPU deterministic screenshot harness for Unruled (Stages 0–2).
 *
 * Usage:
 *   node tools/shot.mjs --out screenshots/before
 *   node tools/shot.mjs --out screenshots/after --url http://localhost:3000
 *
 * Requirements (run on a machine with a real GPU & display):
 *   npm i -D playwright
 *   npx playwright install chromium
 *
 * NOTE: Deliberately launches Chromium with `headless: false` and NO SwiftShader
 * fallback so screenshots reflect real GPU shading, CSM shadows, SMAA, and HDR tone mapping.
 */

import fs from 'node:fs';
import path from 'node:path';

const VIEWS = ['street', 'car_closeup', 'interior', 'night', 'far_distance'];

function parseArgs(argv) {
  let url = 'http://localhost:3000';
  let outDir = 'screenshots/before';
  let waitFrames = 8;
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--url' && argv[i + 1]) url = argv[++i];
    else if (a === '--out' && argv[i + 1]) outDir = argv[++i];
    else if (a === '--frames' && argv[i + 1]) waitFrames = Math.max(2, Number(argv[++i]) || 8);
  }
  return { url, outDir: path.resolve(process.cwd(), outDir), waitFrames };
}

async function main() {
  const { url, outDir, waitFrames } = parseArgs(process.argv);

  let playwright;
  try {
    playwright = await import('playwright');
  } catch {
    console.error(
      '[shot.mjs] Playwright is not installed in this environment.\n' +
      'Run on your real-GPU PC:\n' +
      '  npm i -D playwright && npx playwright install chromium\n' +
      `  node tools/shot.mjs --url ${url} --out ${path.relative(process.cwd(), outDir)}`
    );
    process.exit(1);
  }

  fs.mkdirSync(outDir, { recursive: true });

  const browser = await playwright.chromium.launch({
    headless: false,
    args: [
      '--ignore-gpu-blocklist',
      '--enable-webgl',
      '--enable-unsafe-webgpu',
      '--use-gl=angle',
    ],
  });

  const consoleWarnings = [];
  const consoleErrors = [];
  const failedRequests = [];

  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 810 }, deviceScaleFactor: 1 });
    const page = await context.newPage();

    page.on('console', (msg) => {
      const type = msg.type();
      const text = msg.text();
      if (type === 'warning') consoleWarnings.push(text);
      else if (type === 'error') consoleErrors.push(text);
    });
    page.on('pageerror', (err) => consoleErrors.push(String(err)));
    page.on('requestfailed', (req) => failedRequests.push(`FAILED ${req.url()} (${req.failure()?.errorText ?? 'unknown'})`));
    page.on('response', (res) => {
      if (res.status() >= 400) failedRequests.push(`HTTP ${res.status()} ${res.url()}`);
    });

    console.log(`[shot.mjs] Opening ${url} ...`);
    await page.goto(url, { waitUntil: 'networkidle', timeout: 60000 });

    // Start the game if sitting on title screen
    await page.waitForFunction(() => Boolean(window.__UNRULED_DEBUG__), { timeout: 30000 });
    await page.evaluate(async () => {
      if (window.__UNRULED_DEBUG__?.startGame) window.__UNRULED_DEBUG__.startGame();
    });

    // Wait a moment for CC0 Poly Haven HDRI + PBR maps to stream in
    await page.waitForTimeout(1800);

    const gpuInfo = await page.evaluate(() => window.__UNRULED_DEBUG__?.getStats?.() ?? null);
    console.log('[shot.mjs] Renderer stats (initial):', JSON.stringify(gpuInfo, null, 2));

    const results = [];
    for (const view of VIEWS) {
      const stats = await page.evaluate(
        async ({ v, frames }) => {
          const dbg = window.__UNRULED_DEBUG__;
          if (!dbg) return null;
          dbg.setView(v);
          for (let i = 0; i < frames; i++) {
            await new Promise((r) => requestAnimationFrame(r));
          }
          return dbg.getStats();
        },
        { v: view, frames: waitFrames },
      );

      const filePath = path.join(outDir, `${view}.png`);
      await page.screenshot({ path: filePath, fullPage: false });
      console.log(`[shot.mjs] Saved ${path.relative(process.cwd(), filePath)} | draws=${stats?.drawCalls} tris=${stats?.triangles} frameMs=${stats?.frameMs} car=${stats?.heroCarName}(${stats?.heroCarHex})`);
      results.push({ view, file: `${view}.png`, stats });
    }

    await page.evaluate(() => window.__UNRULED_DEBUG__?.restore?.());

    const report = {
      url,
      capturedAt: new Date().toISOString(),
      consoleWarnings,
      consoleErrors,
      failedRequests,
      results,
    };
    fs.writeFileSync(path.join(outDir, 'report.json'), JSON.stringify(report, null, 2));
    console.log(`[shot.mjs] Done. Warnings=${consoleWarnings.length}, Errors=${consoleErrors.length}, FailedRequests=${failedRequests.length}`);
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error('[shot.mjs] Fatal error:', err);
  process.exit(1);
});
