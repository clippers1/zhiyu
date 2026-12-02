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

  // 2. B02: FEV1/FVC must highlight 一秒率 (NOT 第一秒用力呼气容积!)
  await page.goto(`${base}/`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: '搜索体检项目或器官', exact: true }).click();
  await page.getByRole('dialog').getByRole('textbox').fill('FEV1/FVC');
  await expect(page.getByRole('dialog').locator('.search-term-jump').first()).toContainText('定位专题中的 FEV1/FVC');
  await page.getByRole('dialog').locator('.search-term-jump').first().click();
  await expect(page).toHaveURL(/\/article\/spirometry#metric-fev1-fvc$/);
  await expect(page.locator('#metric-fev1-fvc')).toHaveClass(/highlighted/);
  await expect(page.locator('#metric-fev1-fvc')).toContainText('一秒率');
  await expect(page.locator('#metric-fev1')).not.toHaveClass(/highlighted/);

  // 3. B02: Whole-topic code CBC shows honest "查看对应专题详解" (not fake sub-item pin)
  await page.goto(`${base}/`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: '搜索体检项目或器官', exact: true }).click();
  await page.getByRole('dialog').getByRole('textbox').fill('CBC');
  await expect(page.getByRole('dialog').locator('.search-term-jump').first()).toHaveText(/查看对应专题详解/);
  await expect(page.getByRole('dialog').locator('.search-term-jump').first()).toHaveAttribute('href', '/article/cbc');
  await page.keyboard.press('Escape');

  // 3b. B02: Split-card merged glossary targets (FT4, TgAb, fPSA) land on exact distinct cards + Glossary real HTML IDs (MPV -> #metric-plt, BASO% -> #metric-eos)
  await page.goto(`${base}/`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: '搜索体检项目或器官', exact: true }).click();
  await page.getByRole('dialog').getByRole('textbox').fill('FT4');
  await expect(page.getByRole('dialog').locator('.search-term-jump').first()).toHaveAttribute('href', '/article/thyroid-function#metric-ft4');
  await page.getByRole('dialog').locator('.search-term-jump').first().click();
  await expect(page).toHaveURL(/\/article\/thyroid-function#metric-ft4$/);
  await expect(page.locator('#metric-ft4')).toHaveClass(/highlighted/);
  await expect(page.locator('#metric-ft4')).toContainText('游离甲状腺素');
  await expect(page.locator('#metric-ft3')).not.toHaveClass(/highlighted/);

  await page.goto(`${base}/`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: '搜索体检项目或器官', exact: true }).click();
  await page.getByRole('dialog').getByRole('textbox').fill('TgAb');
  await expect(page.getByRole('dialog').locator('.search-term-jump').first()).toHaveAttribute('href', '/article/thyroid-function#metric-tgab');
  await page.getByRole('dialog').locator('.search-term-jump').first().click();
  await expect(page).toHaveURL(/\/article\/thyroid-function#metric-tgab$/);
  await expect(page.locator('#metric-tgab')).toHaveClass(/highlighted/);
  await expect(page.locator('#metric-tgab')).toContainText('抗甲状腺球蛋白抗体');

  await page.goto(`${base}/glossary`, { waitUntil: 'networkidle' });
  await page.locator('#glossary-search').fill('MPV');
  await expect(page.locator('.glossary-card').first().locator('a.glossary-link')).toHaveAttribute('href', '/article/cbc#metric-plt');
  await page.locator('#glossary-search').fill('BASO%');
  await expect(page.locator('.glossary-card').first().locator('a.glossary-link')).toHaveAttribute('href', '/article/cbc#metric-eos');
  await page.locator('#glossary-search').fill('甲状腺自身抗体');
  await expect(page.locator('.glossary-card').first().locator('a.glossary-link')).toHaveCount(2);

  // 4. B02: Multi-meaning disambiguation (PCT & Urinalysis RBC sub-item jump)
  await page.goto(`${base}/`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: '搜索体检项目或器官', exact: true }).click();
  await page.getByRole('dialog').getByRole('textbox').fill('PCT');
  await expect(page.locator('.search-ambiguous-card')).toContainText('多义缩写提示 · PCT');
  await expect(page.locator('.search-ambiguous-ctx')).toHaveCount(2);
  await expect(page.locator('.search-ambiguous-card')).toContainText('降钙素原');
  await page.getByRole('dialog').getByRole('textbox').fill('RBC');
  await page.locator('.search-ambiguous-ctx').filter({ hasText: '尿常规' }).locator('.search-term-jump').click();
  await expect(page).toHaveURL(/\/article\/urinalysis#metric-row-9$/);
  await expect(page.locator('#metric-row-9')).toHaveClass(/highlighted/);
  await expect(page.locator('#metric-row-9')).toContainText('红细胞与白细胞');

  // 5. B02: /indicators?q=LDL deep link & reload persistence + URL cleanup when cleared
  await page.goto(`${base}/indicators?q=LDL`, { waitUntil: 'networkidle' });
  const libInput = page.getByRole('textbox', { name: '筛选体检项目', exact: true });
  await expect(libInput).toHaveValue('LDL');
  await expect(page.locator('.question-row').first()).toContainText('血脂');
  await expect(page.locator('.search-term-matches')).toContainText('低密度脂蛋白');
  await page.reload({ waitUntil: 'networkidle' });
  await expect(libInput).toHaveValue('LDL');
  await libInput.fill('');
  await expect.poll(() => new URL(page.url()).search).toBe('');

  // 6. B07: FigureLightbox focus moves into dialog, traps Tab, restores focus on Escape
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

  // 7. B07: Clear local data in ToolsModal immediately resets reading-large state
  await page.getByRole('button', { name: '偏好设置', exact: true }).click();
  await page.getByRole('dialog').getByRole('switch').click();
  await expect(page.locator('.app')).toHaveClass(/reading-large/);
  await page.getByRole('dialog').getByRole('button', { name: /清除本地数据/ }).click();
  await expect(page.locator('.app')).not.toHaveClass(/reading-large/);
  assert.equal(await page.evaluate(() => localStorage.getItem('zhiyu-reading')), null);

  // 8. B01: Glossary strips dead links when an article is withdrawn from catalog
  const catalog = JSON.parse(await readFile('public/content/index.json', 'utf8'));
  const withoutCbc = { ...catalog, items: catalog.items.filter(item => item.id !== 'cbc') };
  await page.route('**/content/index.json', route => route.fulfill({ json: withoutCbc }));
  await page.goto(`${base}/glossary`, { waitUntil: 'networkidle' });
  await page.locator('#glossary-search').fill('MCV');
  await expect(page.locator('.glossary-card').first()).toContainText('红细胞平均体积');
  await expect(page.locator('.glossary-card').first().locator('a[href^="/article/cbc"]')).toHaveCount(0);
  await expect(page.locator('.glossary-card').first()).toContainText('关联专题暂未在当前频道开放');
  await page.unroute('**/content/index.json');

  // 9. B01/B02 Fail-Closed: when catalog returns 503, Search & Glossary keep explanations, disable jumps, and recover on retry
  let failCatalog = true;
  await page.route('**/content/index.json', route => (
    failCatalog ? route.fulfill({ status: 503, body: 'unavailable' }) : route.fulfill({ json: catalog })
  ));
  await page.goto(`${base}/glossary`, { waitUntil: 'networkidle' });
  await page.locator('#glossary-search').fill('MCV');
  await expect(page.locator('.glossary-card').first()).toContainText('红细胞平均体积');
  await expect(page.locator('.glossary-card').first().locator('a[href^="/article/"]')).toHaveCount(0);
  await expect(page.locator('.search-catalog-warning')).toBeVisible();
  failCatalog = false;
  await page.locator('.search-catalog-warning .search-term-retry').click();
  await expect(page.locator('.glossary-card').first().locator('a[href="/article/cbc#metric-mcv"]')).toHaveCount(1);

  failCatalog = true;
  await page.goto(`${base}/`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: '搜索体检项目或器官', exact: true }).click();
  await page.getByRole('dialog').getByRole('textbox').fill('MCV');
  await expect(page.getByRole('dialog').locator('.search-term-matches')).toContainText('红细胞平均体积');
  await expect(page.getByRole('dialog').locator('.search-term-matches a[href^="/article/"]')).toHaveCount(0);
  await expect(page.getByRole('dialog').locator('.search-catalog-warning')).toBeVisible();
  failCatalog = false;
  await page.getByRole('dialog').locator('.search-catalog-warning .search-term-retry').click();
  await expect(page.getByRole('dialog').locator('.search-term-jump').first()).toHaveAttribute('href', '/article/cbc#metric-mcv');
  await page.unroute('**/content/index.json');

  // 10. B04/B07: Missing leadFigure or diagram-only summary must NOT collapse companion card text into fixed thumb column
  const noThumbCatalog = {
    ...catalog,
    items: catalog.items.map((item, idx) => (
      idx % 2 === 0
        ? { ...item, leadFigure: undefined }
        : { ...item, leadFigure: { diagram: 'concept', caption: '示意图' } }
    )),
  };
  await page.route('**/content/index.json', route => route.fulfill({ json: noThumbCatalog }));
  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto(`${base}/topics`, { waitUntil: 'networkidle' });
    const topicWidthCheck = await page.evaluate(() => {
      const card = document.querySelector('.persona-companion-item');
      const copy = card?.querySelector('.persona-companion-copy');
      return {
        cardW: card?.getBoundingClientRect().width || 0,
        copyW: copy?.getBoundingClientRect().width || 0,
        hasThumbClass: card?.classList.contains('has-thumb') || false,
        overflow: document.documentElement.scrollWidth - innerWidth,
      };
    });
    assert.equal(topicWidthCheck.hasThumbClass, false, 'Expected no .has-thumb when leadFigure.src missing on /topics');
    assert.ok(topicWidthCheck.copyW >= topicWidthCheck.cardW * 0.78, `Topic companion text crushed at ${width}px: ${JSON.stringify(topicWidthCheck)}`);
    assert.ok(topicWidthCheck.overflow <= 0, `Topics overflow at ${width}px without thumbs`);

    await page.goto(`${base}/article/parents-report`, { waitUntil: 'networkidle' });
    if (width === 390) {
      await page.evaluate(() => localStorage.setItem('zhiyu-reading', JSON.stringify({ large: true })));
      await page.reload({ waitUntil: 'networkidle' });
      await expect(page.locator('.app')).toHaveClass(/reading-large/);
    }
    const guideWidthCheck = await page.evaluate(() => {
      const card = document.querySelector('#article-persona-companions .related-indicator-card');
      const copy = card?.querySelector('.related-indicator-copy');
      return {
        cardW: card?.getBoundingClientRect().width || 0,
        copyW: copy?.getBoundingClientRect().width || 0,
        hasThumbClass: card?.classList.contains('has-thumb') || false,
        overflow: document.documentElement.scrollWidth - innerWidth,
      };
    });
    assert.equal(guideWidthCheck.hasThumbClass, false, 'Expected no .has-thumb when leadFigure.src missing on guide');
    assert.ok(guideWidthCheck.copyW >= guideWidthCheck.cardW * 0.78, `Guide companion text crushed at ${width}px: ${JSON.stringify(guideWidthCheck)}`);
    assert.ok(guideWidthCheck.overflow <= 0, `Guide overflow at ${width}px without thumbs`);
    if (width === 390) {
      await page.evaluate(() => localStorage.removeItem('zhiyu-reading'));
    }
  }
  await page.unroute('**/content/index.json');

  assert.deepEqual(errors, []);
  console.log('PASS Stage A+B smoke: MCV/FEV1-FVC/FT4/TgAb/RBC real HTML anchors, CBC topic fallback, /indicators?q=, Lightbox focus, clear-data reset, withdrawn & 503 fail-closed retry, and no-thumb full-width fallback');
} finally {
  await browser.close();
}
