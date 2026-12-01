import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium, expect } from '@playwright/test';

const base = process.env.PLAYWRIGHT_BASE_URL || 'http://127.0.0.1:5174';
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined });
const errors = [];

try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  page.on('pageerror', err => errors.push(err.message));

  // 1. B02: Unified SearchDialog -> MCV exact term + sub-item anchor jump & highlight + reload persistence
  await page.goto(`${base}/`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: '搜索体检项目或器官', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('textbox').fill('MCV');
  await expect(dialog.locator('.search-term-matches')).toContainText('红细胞平均体积');
  await dialog.locator('.search-term-jump').first().click();
  await expect(page).toHaveURL(/\/article\/cbc#metric-mcv$/);
  await expect(page.locator('#metric-mcv')).toHaveClass(/highlighted/);
  await expect(page.locator('#metric-mcv .report-panel-pinned')).toHaveText('已定位');
  await page.reload({ waitUntil: 'networkidle' });
  await expect(page.locator('#metric-mcv')).toHaveClass(/highlighted/);

  // 2. B02: Multi-meaning abbreviation disambiguation (PCT -> CBC + infection context)
  await page.goto(`${base}/`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: '搜索体检项目或器官', exact: true }).click();
  await page.getByRole('dialog').getByRole('textbox').fill('PCT');
  await expect(page.locator('.search-ambiguous-card')).toContainText('多义缩写提示 · PCT');
  await expect(page.locator('.search-ambiguous-ctx')).toHaveCount(2);
  await expect(page.locator('.search-ambiguous-card')).toContainText('降钙素原');
  await page.keyboard.press('Escape');

  // 3. B02: /indicators?q=LDL deep link & reload persistence + URL cleanup when cleared
  await page.goto(`${base}/indicators?q=LDL`, { waitUntil: 'networkidle' });
  const libInput = page.getByRole('textbox', { name: '筛选体检项目', exact: true });
  await expect(libInput).toHaveValue('LDL');
  await expect(page.locator('.question-row').first()).toContainText('血脂');
  await expect(page.locator('.search-term-matches')).toContainText('低密度脂蛋白');
  await page.reload({ waitUntil: 'networkidle' });
  await expect(libInput).toHaveValue('LDL');
  await libInput.fill('');
  await expect.poll(() => new URL(page.url()).search).toBe('');

  // 4. B07: FigureLightbox focus moves into dialog, traps Tab, restores focus on Escape
  await page.goto(`${base}/article/cbc`, { waitUntil: 'networkidle' });
  const zoomBtn = page.locator('.figure-zoom-trigger').first();
  await zoomBtn.click();
  const closeBtn = page.locator('.figure-lightbox-close');
  await expect(closeBtn).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(closeBtn).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('.figure-lightbox')).toHaveCount(0);
  await expect(zoomBtn).toBeFocused();

  // 5. B07: Clear local data in ToolsModal immediately resets reading-large state
  await page.getByRole('button', { name: '偏好设置', exact: true }).click();
  await page.getByRole('dialog').getByRole('switch').click();
  await expect(page.locator('.app')).toHaveClass(/reading-large/);
  await page.getByRole('dialog').getByRole('button', { name: /清除本地数据/ }).click();
  await expect(page.locator('.app')).not.toHaveClass(/reading-large/);
  assert.equal(await page.evaluate(() => localStorage.getItem('zhiyu-reading')), null);

  // 6. B01: Glossary strips dead links when an article is withdrawn from catalog
  const catalog = JSON.parse(await readFile('public/content/index.json', 'utf8'));
  const withoutCbc = { ...catalog, items: catalog.items.filter(item => item.id !== 'cbc') };
  await page.route('**/content/index.json', route => route.fulfill({ json: withoutCbc }));
  await page.goto(`${base}/glossary`, { waitUntil: 'networkidle' });
  await page.locator('#glossary-search').fill('MCV');
  await expect(page.locator('.glossary-card').first()).toContainText('红细胞平均体积');
  await expect(page.locator('.glossary-card').first().locator('a[href="/article/cbc"]')).toHaveCount(0);
  await expect(page.locator('.glossary-card').first()).toContainText('关联专题暂未在当前频道开放');
  await page.unroute('**/content/index.json');

  assert.deepEqual(errors, []);
  console.log('PASS Stage A+B smoke: unified search, MCV #metric anchor & reload, PCT disambiguation, /indicators?q=, Lightbox focus trap/restore, ToolsModal clear-data reset, and withdrawn glossary link stripping');
} finally {
  await browser.close();
}
