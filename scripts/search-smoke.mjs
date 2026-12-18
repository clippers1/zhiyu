import assert from 'node:assert/strict';
import { chromium, expect } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
const base = process.env.PLAYWRIGHT_BASE_URL || 'http://127.0.0.1:5174';
const screenshotDir = process.env.SCREENSHOT_DIR || 'artifacts';
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined });
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
const errors = [];
page.on('pageerror', error => errors.push(error.message));
try {
  await mkdir(screenshotDir, { recursive: true });
  await page.goto(`${base}/indicators`, { waitUntil: 'networkidle' });
  const input = page.getByRole('textbox', { name: '筛选体检项目', exact: true });
  await expect(input).toHaveAttribute('maxlength', '200');
  for (const [query, title] of [['ＬＤＬ－Ｃ', '血脂'], ['l d l c', '血脂'], ['ＨｂＡ１ｃ', '血糖'], ['blood glucose', '血糖'], ['高压', '血压'], ['CBC', '血常规'], ['eGFR', '肾功能'], ['FT4', '甲状腺功能'], ['尿检', '尿常规']]) {
    await input.fill(query);
    await expect(page.locator('.question-row').first().locator('.question-row-term b')).toHaveText(title);
    await expect(page.locator('.question-row').first().locator('.search-match')).toBeVisible();
  }
  await input.fill('glcuose');
  await expect(page.locator('.question-row')).toHaveCount(0);
  await page.getByRole('button', { name: '查找BLOOD GLUCOSE', exact: true }).click();
  await expect(input).toHaveValue('BLOOD GLUCOSE');
  await expect(page.locator('.question-row .question-row-term b')).toHaveText('血糖');
  await page.getByRole('button', { name: '心血管健康', exact: true }).click();
  await expect(page.getByRole('heading', { name: '没有匹配的项目' })).toBeVisible();
  await page.getByRole('button', { name: '保留关键词，清除分类限制' }).click();
  await expect(input).toHaveValue('BLOOD GLUCOSE');
  await expect(page.locator('.question-row .question-row-term b')).toHaveText('血糖');
  await input.fill('%');
  await expect(page.getByRole('heading', { name: '没有匹配的项目' })).toBeVisible();
  await expect(page.locator('.question-row')).toHaveCount(0);
  await input.fill('血红蛋白偏低');
  await expect(page.locator('.question-row').first()).toHaveAttribute('href', '/article/cbc');
  await expect(page.locator('.search-term-jump').first()).toHaveAttribute('href', '/article/cbc#metric-hgb');
  await input.fill('便潜血阴性');
  await expect(page.locator('.question-row').first()).toContainText('便常规与便潜血');
  await expect(page.locator('.question-row').first()).not.toContainText('阳性');
  await expect(page.locator('.search-coread-pill')).toHaveCount(0);

  await page.getByRole('button', { name: '搜索体检项目或器官', exact: true }).click();
  const dialog = page.getByRole('dialog');
  const search = dialog.getByRole('textbox');
  await expect(search).toBeFocused();
  await dialog.getByRole('button', { name: 'HbA1c', exact: true }).click();
  await expect(dialog.locator('.search-term-jump').first()).toHaveAttribute('href', '/article/glucose#metric-hba1c');
  await expect(dialog.locator('.search-topic a')).toHaveAttribute('href', '/article/glucose');
  await expect(dialog.locator('.search-more')).not.toHaveAttribute('open');
  await expect(dialog.getByText('视网膜动脉硬化', { exact: true })).toBeHidden();
  await dialog.locator('.search-more summary').click();
  await expect(dialog.getByText('视网膜动脉硬化', { exact: true })).toBeVisible();
  await dialog.getByRole('button', { name: '下一页' }).click();
  await expect(dialog.locator('.search-results a').first()).toBeVisible();
  await expect(dialog.locator('.search-topic')).toHaveCount(0);
  await dialog.getByRole('button', { name: '返回首页' }).click();
  await expect(dialog.locator('.search-topic')).toBeVisible();
  await search.fill('空腹血糖升高');
  await expect(dialog.locator('.search-coread-pill')).toHaveAttribute('href', /terms=fasting-glucose-high/);
  await expect(dialog.locator('.search-topic a')).toHaveAttribute('href', '/article/glucose');
  await expect(dialog.locator('.search-empty')).toHaveCount(0);
  for (const [name, question, target] of [
    ['nodule', '肺结节严重吗', '/article/lung-nodule'],
    ['alt', 'ALT偏高怎么办', '/article/liver-function#metric-alt'],
    ['hgb', '血红蛋白偏低', '/article/cbc#metric-hgb'],
    ['pair', '空腹血糖高，糖化正常', '/coread?sample=glucose-window'],
    ['ob', 'OB弱阳性', '/article/urinalysis#metric-bld'],
    ['urine-ob', '尿常规 OB 阳性', '/article/urinalysis#metric-bld'],
    ['stool-ob', '粪便 OB 阳性', '/article/stool-fobt'],
    ['postmeal', '餐后血糖和糖化的区别', '/article/glucose'],
    ['cyst', '肾囊肿', '/article/urinary-ultrasound'],
  ]) {
    await search.fill(question);
    const firstLink = dialog.locator('.search-scroll a:visible').first();
    await expect(firstLink).toHaveAttribute('href', target);
    await expect(firstLink).toBeInViewport();
    if (name === 'nodule') await expect(dialog.getByText(/低剂量胸部 CT/).first()).toBeHidden();
    if (name === 'ob') await expect(dialog.locator('.search-ambiguous-ctx')).toHaveCount(2);
    if (name === 'cyst') await expect(dialog.locator('.search-coread-pill')).toHaveAttribute('href', '/coread?check=simple-renal-cyst');
    else await expect(dialog.locator('.search-coread-pill')).toHaveCount(0);
    await page.screenshot({ path: `${screenshotDir}/${name}-search.png` });
  }
  await search.fill('便潜血阴性');
  await expect(dialog.locator('.search-topic a')).toHaveAttribute('href', '/article/stool-fobt');
  await expect(dialog.locator('.search-topic')).not.toContainText('阳性');
  await expect(dialog.locator('.search-coread-pill')).toHaveCount(0);
  await dialog.getByRole('button', { name: '清空搜索' }).click();
  await expect(search).toBeFocused();
  await expect(search).toHaveValue('');
  await search.fill('liver');
  await expect(dialog.locator('.search-results > a')).toHaveCount(3);
  await expect(dialog.locator('.search-results > a[href="/organs/liver"]')).toContainText('肝脏');
  await expect(dialog.locator('.search-results > a[href="/article/liver-function"]')).toContainText('肝功能');
  await expect(dialog.locator('.search-results > a[href="/article/fatty-liver"]')).toContainText('脂肪肝');
  await search.dispatchEvent('compositionstart');
  await search.fill('血');
  await page.waitForTimeout(350);
  await expect(dialog.locator('.search-results > a')).toHaveCount(0);
  await expect(dialog.getByRole('status')).toContainText('输入完成后查找');
  await search.fill('血糖');
  await search.dispatchEvent('compositionend');
  await expect(dialog.locator('.search-results > a').first()).toContainText('项目血糖');
  await expect(dialog.locator('.search-topic a')).toBeInViewport();
  await expect(dialog.locator('.search-term-card').first()).toBeHidden();
  await search.fill('glcuose');
  await expect(dialog.locator('.search-results > a')).toHaveCount(0);
  await dialog.getByRole('button', { name: '查找BLOOD GLUCOSE', exact: true }).click();
  await expect(dialog.locator('.search-results > a')).toHaveCount(1);
  for (const width of [320, 390, 768]) {
    await page.setViewportSize({ width, height: 844 });
    await search.fill('glcuose');
    await expect(dialog.getByRole('button', { name: '查找BLOOD GLUCOSE', exact: true })).toBeVisible();
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: `${screenshotDir}/search-mobile.png` });
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: '搜索体检项目或器官', exact: true })).toBeFocused();
  await page.goto(`${base}/glossary`);
  const glossary = page.locator('#glossary-search');
  await glossary.fill('肺结节严重吗');
  await expect(page.locator('.search-topic a')).toHaveAttribute('href', '/article/lung-nodule');
  await glossary.fill('便潜血阴性');
  await expect(page.locator('.search-topic a')).toHaveAttribute('href', '/article/stool-fobt');
  await expect(page.locator('.search-topic a')).not.toContainText('阳性');
  await expect(page.locator('.search-coread-pill')).toHaveCount(0);
  await glossary.fill('---');
  await expect(page.locator('.empty-state')).toContainText('未找到匹配的词条');
  await glossary.fill('ＰＣＴ');
  await expect(page.locator('.search-ambiguous-ctx')).toHaveCount(2);
  await glossary.fill('ＨｂＡ１ｃ');
  await expect(page.locator('.glossary-card').first()).toContainText('糖化血红蛋白');
  await glossary.fill('钙化灶');
  await expect(page.locator('.glossary-card').first()).toContainText('钙化灶');
  await glossary.fill('空腹血糖升高');
  await expect(page.locator('.search-coread-pill')).toBeVisible();
  await expect(page.locator('.empty-state')).toHaveCount(0);
  const stored = await page.evaluate(() => JSON.stringify({ ...localStorage }));
  assert.ok(!stored.includes('glcuose') && !stored.includes('BLOOD GLUCOSE'));
  assert.deepEqual(errors, []);
  console.log('PASS normalized search, match labels, confirmed suggestions, filter reset, punctuation safety, IME/stale-result handling, mobile layout and no search history.');
} finally { await browser.close(); }
