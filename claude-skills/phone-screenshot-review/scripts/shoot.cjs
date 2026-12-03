#!/usr/bin/env node
/*
 * Phone screenshot review: drive a running web app through a plan of shots at
 * phone sizes, check each for page errors and sideways scroll, and stitch them
 * into one labelled contact sheet.
 *
 *   node shoot.cjs plan.json
 *
 * plan.json:
 * {
 *   "base": "http://localhost:5173/app/",
 *   "out": "/tmp/review",                      // folder for shots + sheet.png
 *   "viewports": [[390, 844], [844, 390]],     // default: portrait and landscape phone
 *   "scale": 1,                                // 2 for images a person will look at
 *   "setup": { "localStorage": { "key": "value" } },   // optional, applied with a reload
 *   "shots": [
 *     { "name": "home", "path": "#/" },
 *     { "name": "game-after-answer", "path": "#/play/lift", "steps": [
 *         { "click": "Start" },                 // button by accessible name
 *         { "wait": 1500 },
 *         { "press": "ArrowUp", "on": "Higher, lower or same" },  // key on a slider/textbox by name
 *         { "pointerdown": "Pad 1" },           // for controls that act on pointerdown
 *         { "drag": "Drawing pad", "path": [[0.1, 0.8], [0.5, 0.2], [0.9, 0.6]] },
 *         { "fill": "Note", "text": "hello" },
 *         { "scroll": 900 },
 *         { "eval": "window.scrollTo(0, 0)" }
 *     ], "fullPage": false, "crop": [0, 0, 390, 700] }
 *   ]
 * }
 *
 * Prints one line per shot (errors, overflow) and the sheet path. Exit code 1 if any shot had page errors or overflow.
 */
const fs = require('fs');
const path = require('path');

function loadPlaywright() {
  try { return require('playwright'); } catch { /* fall through */ }
  try { return require(require.resolve('playwright', { paths: [process.cwd()] })); } catch { /* fall through */ }
  console.error('playwright not found: run from a project that has it, or install it');
  process.exit(2);
}

(async () => {
  const plan = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
  const { chromium } = loadPlaywright();
  const exe = process.env.PW_CHROMIUM || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
  let browser;
  try { browser = await chromium.launch(); } catch { browser = await chromium.launch(exe ? { executablePath: exe } : {}); }
  const out = plan.out || path.join(process.cwd(), 'screens');
  fs.mkdirSync(out, { recursive: true });
  const viewports = plan.viewports || [[390, 844], [844, 390]];
  const files = [];
  let bad = 0;

  for (const [w, h] of viewports) {
    for (const shot of plan.shots) {
      const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: plan.scale || 1 });
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('console', (m) => m.type() === 'error' && !/favicon|fonts\.g/.test(m.text()) && errors.push(m.text()));
      const url = plan.base + (shot.path || '');
      await page.goto(url);
      if (plan.setup && plan.setup.localStorage) {
        await page.evaluate((kv) => { for (const [k, v] of Object.entries(kv)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); }, plan.setup.localStorage);
        // Hash-only navigation does not reload the app, so stored state would not be read: reload.
        await page.reload();
      }
      await page.waitForTimeout(shot.settle ?? 600);
      for (const s of shot.steps || []) {
        try {
          if (s.click) await page.getByRole('button', { name: s.click, exact: true }).first().click();
          else if (s.pointerdown) await page.getByRole('button', { name: s.pointerdown, exact: true }).first().dispatchEvent('pointerdown');
          else if (s.press) { if (s.on) await page.getByRole(s.role || 'slider', { name: s.on }).first().focus(); await page.keyboard.press(s.press); }
          else if (s.fill) await page.getByLabel(s.fill, { exact: true }).fill(s.text || '');
          else if (s.drag) {
            const box = await page.getByRole(s.role || 'img', { name: s.drag }).first().boundingBox();
            const pts = s.path.map(([x, y]) => [box.x + x * box.width, box.y + y * box.height]);
            await page.mouse.move(...pts[0]); await page.mouse.down();
            for (const p of pts.slice(1)) await page.mouse.move(p[0], p[1], { steps: 8 });
            await page.mouse.up();
          } else if (s.scroll) await page.mouse.wheel(0, s.scroll);
          else if (s.eval) await page.evaluate(s.eval);
          if (s.wait) await page.waitForTimeout(s.wait);
          else await page.waitForTimeout(150);
        } catch (e) {
          errors.push(`step ${JSON.stringify(s)} failed: ${e.message.split('\n')[0]}`);
        }
      }
      const [sw, iw] = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
      const file = path.join(out, `${shot.name}-${w}x${h}.png`);
      const opts = { path: file, fullPage: !!shot.fullPage };
      if (shot.crop) opts.clip = { x: shot.crop[0], y: shot.crop[1], width: shot.crop[2], height: shot.crop[3] };
      await page.screenshot(opts);
      const overflow = sw > iw;
      if (errors.length || overflow) bad++;
      console.log(`${errors.length || overflow ? '✗' : '✓'} ${shot.name} ${w}x${h}${overflow ? ` overflow ${sw}>${iw}` : ''}${errors.length ? ` errors: ${errors.slice(0, 3).join(' | ')}` : ''}`);
      files.push({ file, label: `${shot.name} · ${w}×${h}` });
      await page.close();
    }
  }

  // Contact sheet: lay the shots out in an HTML grid and screenshot it (no image library needed).
  const cols = Math.min(plan.columns || 4, files.length);
  const thumbW = plan.thumbWidth || 300;
  const html = `<!doctype html><body style="margin:0;background:#111;font:12px system-ui;color:#ddd">
    <div style="display:grid;grid-template-columns:repeat(${cols},${thumbW}px);gap:12px;padding:12px">
    ${files.map((f) => `<figure style="margin:0"><img src="data:image/png;base64,${fs.readFileSync(f.file).toString('base64')}" style="width:${thumbW}px;display:block;border-radius:6px"><figcaption style="padding-top:4px">${f.label}</figcaption></figure>`).join('')}
    </div></body>`;
  const sheetPage = await browser.newPage({ viewport: { width: cols * (thumbW + 12) + 12, height: 400 } });
  await sheetPage.setContent(html);
  await sheetPage.waitForTimeout(200);
  const sheet = path.join(out, 'sheet.png');
  await sheetPage.screenshot({ path: sheet, fullPage: true });
  await browser.close();
  console.log(`sheet: ${sheet}`);
  process.exit(bad ? 1 : 0);
})();
