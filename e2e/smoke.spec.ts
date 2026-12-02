import { test, expect, type Page } from '@playwright/test';

async function ids(page: Page): Promise<{ games: string[]; notation: string[] }> {
  await page.goto('#/');
  await page.waitForFunction(() => (window as unknown as { __EC?: unknown }).__EC);
  return page.evaluate(() => (window as unknown as { __EC: { games: string[]; notation: string[] } }).__EC);
}

function watch(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && !/favicon|fonts\.g/.test(m.text()) && errors.push(m.text()));
  return errors;
}

test('every game loads and plays a round', async ({ page }) => {
  const errors = watch(page);
  const { games } = await ids(page);
  expect(games.length).toBeGreaterThan(20);
  for (const g of games) {
    await page.goto(`#/play/${g}`);
    await page.getByRole('button', { name: 'Start' }).click();
    await page.waitForTimeout(250);
    await expect(page.getByRole('button', { name: 'Hear again' }), g).toBeVisible();
    await page.getByRole('button', { name: 'Hear again' }).dispatchEvent('click', { detail: 0 });
    await page.waitForTimeout(150);
  }
  expect(errors).toEqual([]);
});

test('every notation exercise loads', async ({ page }) => {
  const errors = watch(page);
  const { notation } = await ids(page);
  expect(notation.length).toBeGreaterThan(25);
  for (const n of [...notation, 'sandbox']) {
    await page.goto(`#/notation/${n}`);
    await page.waitForTimeout(350);
    await expect(page.locator('.hw-screen').first(), n).toBeVisible();
  }
  expect(errors).toEqual([]);
});

test('gadgets fit small screens', async ({ browser }) => {
  for (const vp of [{ width: 360, height: 640 }, { width: 640, height: 360 }]) {
    const page = await browser.newPage({ viewport: vp });
    const { games, notation } = await ids(page);
    const bad: string[] = [];
    for (const g of games) {
      await page.goto(`#/play/${g}`);
      await page.getByRole('button', { name: 'Start' }).click();
      await page.waitForTimeout(200);
      const [sw, iw] = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
      if (sw > iw) bad.push(`${g} ${vp.width}: ${sw}>${iw}`);
    }
    for (const n of notation) {
      await page.goto(`#/notation/${n}`);
      await page.waitForTimeout(200);
      const [sw, iw] = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
      if (sw > iw) bad.push(`${n} ${vp.width}: ${sw}>${iw}`);
    }
    for (const r of ['#/', '#/map', '#/unit/1', '#/free', '#/settings', '#/tune', '#/gallery']) {
      await page.goto(r);
      await page.waitForTimeout(150);
      const [sw, iw] = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
      if (sw > iw) bad.push(`${r} ${vp.width}: ${sw}>${iw}`);
    }
    expect(bad).toEqual([]);
    await page.close();
  }
});

test('dev notes save with context', async ({ page }) => {
  await page.goto('#/play/lift');
  await page.getByRole('button', { name: 'Dev notes' }).click();
  await page.getByLabel('Note', { exact: true }).fill('Fader feels heavy');
  await page.getByRole('button', { name: 'Save note' }).dispatchEvent('pointerdown');
  await expect(page.getByText('Fader feels heavy')).toBeVisible();
  const stored = await page.evaluate(() => localStorage.getItem('ec.notes.v1'));
  expect(stored).toContain('#/play/lift');
});
