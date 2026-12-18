import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { chromium, expect } from '@playwright/test';

const base = process.env.PLAYWRIGHT_BASE_URL || 'http://127.0.0.1:5173';
const out = process.env.COREAD_SCREENSHOT_DIR || 'artifacts/coread-business';
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined });
const errors = [];
try {
  await fs.mkdir(out, { recursive: true });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  const visit = path => page.goto(`${base}${path}`, { waitUntil: 'networkidle' });
  const search = async query => {
    await page.getByRole('button', { name: '搜索体检项目或器官', exact: true }).click();
    await page.getByRole('textbox', { name: '搜索体检项目或器官' }).fill(query);
    await page.getByText('输入完成后查找…', { exact: true }).waitFor({ state: 'hidden' });
  };
  await visit('/');
  const examples = page.locator('.home-comparisons .comparison-link');
  await expect(examples).toHaveCount(3);
  await page.locator('.home-comparisons').evaluate(node => node.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await page.screenshot({ path: `${out}/home.png` });
  await examples.locator('b', { hasText: '空腹血糖' }).click();
  await expect(page.locator('.coread-reader h1')).toContainText('为什么结果可能不一致');
  await expect(page.getByRole('button', { name: '把这个词加入清单' })).toHaveCount(0);
  await page.screenshot({ path: `${out}/compare.png` });
  const topShare = page.locator('.coread-reader-share');
  await topShare.locator('summary').click();
  await topShare.getByRole('button', { name: '复制说明和链接' }).click();
  const text = await topShare.getByLabel('共读说明和链接').inputValue();
  assert.ok(text.endsWith('/coread?sample=glucose-window'));
  assert.ok(text.includes('不对应个人报告'));
  assert.equal(await page.evaluate(() => sessionStorage.getItem('zhiyu_coread_draft_v1')), null);
  await visit('/coread');
  await search('慢性非萎缩性胃炎');
  await page.locator('.search-coread-strip').waitFor();
  assert.equal(await page.locator('.search-coread-pill').count(), 1);
  assert.ok((await page.locator('.search-coread-pill').getAttribute('href')).includes('terms=chronic-non-atrophic-gastritis'));
  await page.keyboard.press('Escape');
  await search('空腹血糖正常');
  assert.equal(await page.locator('.search-coread-strip').count(), 0);
  await page.keyboard.press('Escape');
  await search('肾囊肿');
  const candidate = page.locator('.search-coread-pill');
  await candidate.waitFor();
  assert.equal(await candidate.getAttribute('href'), '/coread?check=simple-renal-cyst');
  await candidate.click();
  await page.locator('.coread-pick-card').waitFor();
  assert.equal(await page.getByRole('button', { name: '加入共读', exact: true }).count(), 0);
  assert.equal(await page.getByRole('link', { name: '单题阅读', exact: true }).count(), 0);
  await page.getByRole('checkbox', { name: /我已核对原报告/ }).check();
  await page.getByRole('link', { name: '单题阅读', exact: true }).click();
  await page.locator('.coread-term-card').waitFor();
  assert.equal(await page.locator('.coread-term-card').count(), 1);
  assert.ok(page.url().includes('terms=simple-renal-cyst'));

  // The glossary carries the searched term into a published direct link.
  await visit('/glossary');
  await page.getByLabel('搜索体检缩写', { exact: true }).fill('颈动脉斑块');
  await page.getByRole('link', { name: '看图解／分享：颈动脉斑块' }).click();
  await page.locator('[data-term-id="carotid-plaque"]').waitFor();
  assert.equal(await page.locator('.coread-workspace').count(), 0);

  // A single-term reader can add to an existing draft. Sharing the current
  // page never includes the other terms, even after adding to the draft.
  await page.getByRole('button', { name: '把这个词加入清单' }).click();
  await search('HbA1c升高');
  await page.locator('.search-coread-pill').click();
  await expect(page.locator('[data-term-id="hba1c-high"]')).toBeVisible();
  await page.screenshot({ path: `${out}/one.png` });
  await expect(page.getByText('确认替换清单')).toBeHidden();
  await page.getByText('用本页内容重新整理').click();
  await expect(page.getByText('确认替换清单')).toBeVisible();
  const staged = () => page.evaluate(() => JSON.parse(sessionStorage.getItem('zhiyu_coread_draft_v1')).termIds);
  assert.deepEqual(await staged(), ['carotid-plaque']);
  await page.getByRole('button', { name: '把这个词加入清单' }).click();
  assert.deepEqual(await staged(), ['carotid-plaque', 'hba1c-high']);
  await topShare.locator('summary').click();
  await page.screenshot({ path: `${out}/message.png` });
  await topShare.getByRole('button', { name: '复制说明和链接' }).click();
  const message = await topShare.getByLabel('共读说明和链接').inputValue();
  assert.ok(message.endsWith('/coread?terms=hba1c-high'));
  assert.doesNotMatch(message, /carotid|斑块|HbA1c升高/);
  await topShare.locator('summary').click();
  await page.getByRole('link', { name: /已加入，查看清单/ }).click();
  await expect(page.locator('#coread-workspace-title')).toBeInViewport();
  await expect(page.locator('.coread-staged-item')).toHaveCount(2);
  await visit('/coread?terms=fasting-glucose-high');
  await page.getByText('用本页内容重新整理').click();
  await page.getByText('确认替换清单').click();
  await expect(page.locator('#coread-workspace-title')).toBeInViewport();
  assert.deepEqual(await staged(), ['fasting-glucose-high']);
  await page.getByRole('button', { name: '清空已选' }).click();

  await visit('/coread');
  await page.locator('.coread-pick-card', { hasText: '空腹血糖偏高' }).getByRole('button', { name: '加入共读', exact: true }).click();
  assert.ok(!(await page.locator('.coread-q-picker').innerText()).includes('如果空腹血糖'));
  await page.locator('.coread-pick-card', { hasText: '糖化血红蛋白（HbA1c）升高' }).getByRole('button', { name: '加入共读', exact: true }).click();
  assert.ok((await page.locator('.coread-q-picker').innerText()).includes('如果空腹血糖'));

  await visit('/coread?terms=fasting-glucose-high,hba1c-high');
  const before = await page.evaluate(() => ({
    height: document.documentElement.scrollHeight,
    share: document.querySelector('.coread-reader-share').getBoundingClientRect().top,
    boundary: document.querySelector('.coread-boundary-box').getBoundingClientRect().top,
  }));
  assert.ok(before.share < 844, 'share must be accessible in the first screen');
  assert.ok(before.boundary < 2710, 'the first specific limit must precede its old position');
  assert.ok(before.height < 5180, 'default pair reading must be shorter without removing boundaries');
  await page.locator('.coread-reader-share > summary').click();
  assert.ok(await page.locator('.coread-reader-share .coread-privacy-tip').isVisible());
  await page.locator('.coread-reader-share').getByRole('button', { name: '复制本次共读链接' }).click();
  assert.ok((await page.locator('.coread-reader-share input').inputValue()).includes('terms=fasting-glucose-high%2Chba1c-high'));
  await page.locator('.coread-reader-share > summary').click();
  assert.equal(await page.locator('.coread-boundary-box:visible').count(), 2);
  assert.equal(await page.locator('.coread-term-body:visible').count(), 0);
  await page.getByText('进一步了解这个词的机制', { exact: true }).first().click();
  assert.equal(await page.locator('.coread-term-body:visible').count(), 1);
  await page.screenshot({ path: `${out}/pair-390.png`, fullPage: true });

  const terms = ['fasting-glucose-high','hba1c-high','carotid-plaque','carotid-imt-thickening','chronic-non-atrophic-gastritis','chronic-atrophic-gastritis','simple-renal-cyst','fobt-positive'];
  await visit('/coread');
  for (let i = 2; i < 6; i++) {
    await page.getByRole('button', { name: '加入共读', exact: true }).first().click();
  }
  const full = page.getByRole('link', { name: /清单已满，去整理/ });
  await expect(full).toHaveCount(2);
  await full.last().click();
  await expect(page.locator('#coread-workspace-title')).toBeInViewport();
  assert.equal((await staged()).length, 6);
  await page.getByRole('button', { name: /^移除 / }).first().click();
  await page.getByRole('link', { name: '返回选词' }).click();
  await expect(page.locator('#coread-picker-title')).toBeInViewport();
  await expect(full).toHaveCount(0);
  await expect(page.getByRole('button', { name: '加入共读', exact: true })).toHaveCount(3);
  await page.getByRole('button', { name: '清空已选' }).click();
  for (const width of [320, 430]) {
    await page.setViewportSize({ width, height: 844 });
    for (const term of [...terms, 'fasting-glucose-high,hba1c-high', 'carotid-plaque,carotid-imt-thickening', 'chronic-non-atrophic-gastritis,chronic-atrophic-gastritis']) {
      await visit(`/coread?terms=${term}`);
      const measurements = await page.evaluate(() => ({
        overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
        sizes: [...document.querySelectorAll('.coread-diagram-panel > b,.coread-diagram-panel > p')].map(e => parseFloat(getComputedStyle(e).fontSize)),
        vectorLabels: document.querySelectorAll('.coread-diagram svg text').length,
      }));
      assert.equal(measurements.overflow, false, `${width}: ${term}`);
      assert.ok(measurements.sizes.length && measurements.sizes.every(size => size >= 16), `${width}: readable labels for ${term}`);
      assert.equal(measurements.vectorLabels, 0, 'labels must reflow instead of shrinking with the picture');
    }
  }
  await page.setViewportSize({ width: 320, height: 667 });
  await visit('/coread?terms=fasting-glucose-high,hba1c-high');
  await page.getByRole('button', { name: '偏好设置' }).click();
  await page.getByRole('switch').click();
  await page.keyboard.press('Escape');
  assert.ok(await page.locator('.coread-diagram-panel > b').first().evaluate(e => parseFloat(getComputedStyle(e).fontSize) > 16));
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1));
  await page.screenshot({ path: `${out}/pair-320-large.png`, fullPage: true });
  assert.deepEqual(errors, []);
  console.log('Co-reading business regressions passed: exact wording, confirmation, glossary, question prerequisites, compact reading and all mobile figures.', before);
} finally {
  await browser.close();
}
