import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium, expect } from '@playwright/test';

const base = process.env.PLAYWRIGHT_BASE_URL || 'http://127.0.0.1:5174';
const screenshotDir = process.env.SCREENSHOT_DIR;
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined });
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(`${base}/indicators`, { waitUntil: 'networkidle' });
  await expect(page.locator('.result-count')).toContainText('找到 31 个项目专题');
  await expect(page.locator('.question-row')).toHaveCount(6);
  await page.getByRole('button', { name: '下一页', exact: true }).click();
  await expect(page.locator('.question-row')).toHaveCount(6);
  await expect(page.locator('.question-row .question-row-term b')).toHaveText(['尿酸', '甲状腺功能', '尿常规', '脂肪肝', '甲状腺结节', '肺结节']);
  await expect(page.locator('.result-count')).toBeFocused();
  await expect(page.locator('.result-count')).toContainText('第 7–12 项');
  await expect(page.locator('.question-row').first()).toBeInViewport({ ratio: 1 });
  await expect(page.locator('.pagination > span')).toHaveText('2 / 6');
  await page.getByRole('button', { name: '下一页', exact: true }).click();
  await expect(page.locator('.question-row')).toHaveCount(6);
  await expect(page.locator('.question-row .question-row-term b')).toHaveText(['心电图', '肿瘤标志物', '幽门螺杆菌', '颈动脉超声', '胆囊超声', '乳腺超声']);
  await page.getByRole('button', { name: '下一页', exact: true }).click();
  await expect(page.locator('.question-row')).toHaveCount(6);
  await expect(page.locator('.question-row .question-row-term b')).toHaveText(['便常规与便潜血', '骨密度检查', '乙肝两对半', '胃肠镜检查', '宫颈筛查', '妇科超声']);
  await page.getByRole('button', { name: '下一页', exact: true }).click();
  await expect(page.locator('.question-row')).toHaveCount(6);
  await expect(page.locator('.question-row .question-row-term b')).toHaveText(['前列腺超声与 PSA', '维生素 D 与铁蛋白', '心脏彩超', '泌尿系超声', '同型半胱氨酸与超敏 CRP', '眼科与眼底检查']);
  await page.getByRole('button', { name: '下一页', exact: true }).click();
  await expect(page.locator('.question-row')).toHaveCount(1);
  await expect(page.locator('.question-row .question-row-term b')).toHaveText(['肺功能检查']);
  await expect(page.locator('.result-count')).toContainText('第 31 项');
  await page.getByRole('button', { name: '上一页', exact: true }).click();
  await expect(page.locator('.question-row .question-row-term b').first()).toHaveText('前列腺超声与 PSA');
  await expect(page.locator('.pagination > span')).toHaveText('5 / 6');
  await page.getByRole('button', { name: '返回首页', exact: true }).click();
  await expect(page.locator('.question-row').first()).toBeInViewport({ ratio: 1 });

  const input = page.getByRole('textbox', { name: '筛选体检项目', exact: true });
  for (const [query, title] of [
    ['CBC', '血常规'],
    ['TBIL', '肝功能'],
    ['BUN', '肾功能'],
    ['SUA', '尿酸'],
    ['FT4', '甲状腺功能'],
    ['尿沉渣', '尿常规'],
    ['MASLD', '脂肪肝'],
    ['TI-RADS', '甲状腺结节'],
    ['GGO', '肺结节'],
    ['Holter', '心电图'],
    ['CEA', '肿瘤标志物'],
    ['C13', '幽门螺杆菌'],
    ['IMT', '颈动脉超声'],
    ['胆囊壁毛糙', '胆囊超声'],
    ['BI-RADS', '乳腺超声'],
    ['gFOBT', '便常规与便潜血'],
    ['DEXA', '骨密度检查'],
    ['HBsAg', '乙肝两对半'],
    ['无痛胃肠镜', '胃肠镜检查'],
    ['ASC-US', '宫颈筛查'],
    ['盆腔积液', '妇科超声'],
    ['tPSA', '前列腺超声与 PSA'],
    ['Ferritin', '维生素 D 与铁蛋白'],
    ['LVEF', '心脏彩超'],
    ['肾积水', '泌尿系超声'],
    ['hs-CRP', '同型半胱氨酸与超敏 CRP'],
    ['眼压', '眼科与眼底检查'],
    ['FEV1', '肺功能检查'],
  ]) {
    await input.fill(query);
    await expect(page.locator('.question-row')).toHaveCount(1);
    await expect(page.locator('.question-row .question-row-term b')).toHaveText(title);
  }
  await input.fill('白大衣');
  await expect(page.locator('.library-stories .index-row')).toHaveCount(2);
  await expect(page.locator('.library-stories')).toContainText('在家测血压挺正常');
  await input.fill('ALT');
  await expect(page.locator('.question-row')).toHaveCount(3);
  await expect(page.locator('.question-row .question-row-term b')).toHaveText(['肝功能', '脂肪肝', '乙肝两对半']);

  await input.fill('eGFR');
  await page.locator('.question-row').first().click();
  await expect(page.getByRole('heading', { name: '肌酐和肾功能是什么关系？', exact: true })).toBeVisible();
  await expect(page.locator('.source-list li')).toHaveCount(5);
  await expect(page.getByText(/^不覆盖：不提供分期阈值/)).toBeVisible();
  await expect(page.getByRole('link', { name: /继续了解肾脏|探索肾脏/ })).toBeVisible();
  await expect(page.locator('.related-indicator-card')).toHaveCount(3);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'mobile content expansion must not overflow');
  if (screenshotDir) {
    await mkdir(screenshotDir, { recursive: true });
    await page.screenshot({ path: `${screenshotDir}/kidney-function-mobile.png`, fullPage: true });
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(`${base}/indicators`, { waitUntil: 'networkidle' });
    await page.screenshot({ path: `${screenshotDir}/indicator-library-desktop.png`, fullPage: true });
  }

  const noJSBase = process.env.SSR_PLAYWRIGHT_BASE_URL;
  if (noJSBase) {
    const noJS = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
    await noJS.goto(`${noJSBase}/article/cbc`);
    await expect(noJS.getByRole('heading', { name: '血常规里常见名称各指什么？', exact: true })).toBeVisible();
    await expect(noJS.locator('.source-list')).toContainText('Complete Blood Count');
    await noJS.close();
  }
  assert.deepEqual(errors, []);
  console.log('PASS nine-topic question library, pagination, six search aliases, detail sources/limits/relations, responsive layout and no-JS SSR.');
} finally {
  await browser.close();
}
