import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { chromium, expect } from "@playwright/test";

const BASE_URL = (process.env.PLAYWRIGHT_BASE_URL || "http://127.0.0.1:5173").replace(/\/$/, "");
const OUT_DIR = process.env.COREAD_SCREENSHOT_DIR || "artifacts/coread-smoke";

async function assertNoOverflow(page, label) {
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  assert.ok(
    metrics.scrollWidth <= metrics.clientWidth + 1,
    `${label}: horizontal overflow detected (${metrics.scrollWidth} > ${metrics.clientWidth})`
  );
}

async function run() {
  await fs.mkdir(OUT_DIR, { recursive: true });
  const browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined,
  });

  const consoleErrors = [];
  const pageErrors = [];

  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 860 } });
    const page = await context.newPage();
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => pageErrors.push(err.message));

    // 1. Secondary entry on /article/glucose (must show 2 distinct terms, never auto-add all)
    await page.goto(`${BASE_URL}/article/glucose`, { waitUntil: "networkidle" });
    const entry = page.locator("#article-coread-entry");
    await entry.waitFor({ state: "visible" });
    const firstFAQ = page.locator('#article-questions details').first();
    await firstFAQ.locator('summary').click();
    assert.ok((await firstFAQ.locator('p').textContent())?.trim(), 'published FAQ answer must be visible');
    assert.equal(await entry.locator(".article-coread-row").count(), 2, "glucose article should expose 2 distinct terms");
    await entry.locator(".article-coread-row").first().getByRole("button", { name: "加入共读" }).click();

    // Verify sessionStorage used and localStorage untouched for co-reading
    const storageCheck = await page.evaluate(() => ({
      session: sessionStorage.getItem("zhiyu_coread_draft_v1"),
      local: localStorage.getItem("zhiyu_coread_draft_v1"),
    }));
    assert.ok(storageCheck.session?.includes("fasting-glucose-high"), "draft must live in sessionStorage");
    assert.equal(storageCheck.local, null, "draft must never persist in localStorage");

    // 2. Navigate to /coread organizer
    await entry.getByRole("link", { name: /去整理已选/ }).click();
    await expect(page.locator("#coread-workspace-title")).toBeInViewport();
    await page.getByRole("link", { name: "返回选词" }).click();
    await expect(page.locator("#coread-picker-title")).toBeInViewport();
    await page.screenshot({ path: path.join(OUT_DIR, "01-builder-desktop.png"), fullPage: true });

    // Exact-wording guards in builder search
    const searchInput = page.getByLabel("筛选支持加入共读的报告原词");
    await searchInput.fill("肾囊肿");
    await page.locator(".coread-ambiguous-hint").waitFor({ state: "visible" });
    await searchInput.fill("肝囊肿");
    await page.locator(".coread-unsupported-box").waitFor({ state: "visible" });
    await searchInput.fill("");

    // Add second term (HbA1c) & select 2 questions
    const hba1cCard = page.locator(".coread-pick-card", { hasText: "糖化血红蛋白（HbA1c）升高" });
    await hba1cCard.getByRole("button", { name: "加入共读" }).click();
    const checkboxes = page.locator(".coread-q-picker input[type='checkbox']");
    await checkboxes.nth(0).check();
    await checkboxes.nth(1).check();

    // Preview shareable reader (Sample 1: Glucose + HbA1c)
    await page.getByRole("link", { name: /预览接收者页面/ }).click();
    await page.locator(".coread-reader").waitFor({ state: "visible" });
    assert.equal(await page.title(), "体检词共读 · 知愈", "shared view title must remain neutral");
    assert.equal(await page.locator(".coread-overview").count(), 1, "2-term share must show overview");
    assert.equal(await page.locator("[data-comparison-id='glucose-window']").count(), 1, "pair must show auto comparison");
    assert.equal(await page.locator(".coread-consult-box").count(), 1, "selected questions must render consultation box");
    await page.screenshot({ path: path.join(OUT_DIR, "02-sample1-glucose-pair.png"), fullPage: true });

    // 3. Sample 2: Carotid IMT + Plaque
    await page.goto(`${BASE_URL}/coread?terms=carotid-imt-thickening,carotid-plaque`, { waitUntil: "networkidle" });
    assert.equal(await page.locator("[data-comparison-id='carotid-wall']").count(), 1);
    assert.equal(await page.locator(".coread-consult-box").count(), 0, "omitting questions must omit consultation box");
    await page.screenshot({ path: path.join(OUT_DIR, "03-sample2-carotid-pair.png"), fullPage: true });

    // 4. Sample 3: Simple Renal Cyst + FOBT Positive (no comparison card, no overall reassurance)
    await page.goto(`${BASE_URL}/coread?terms=simple-renal-cyst,fobt-positive`, { waitUntil: "networkidle" });
    assert.equal(await page.locator(".coread-comparison-card").count(), 0, "unrelated pair must not show comparison");
    assert.equal(await page.locator(".coread-term-card").count(), 2);
    await page.screenshot({ path: path.join(OUT_DIR, "04-sample3-mixed-pair.png"), fullPage: true });

    // 5. Boundary: Single-term share (no redundant overview) + opt-in comparison
    await page.goto(`${BASE_URL}/coread?terms=carotid-plaque`, { waitUntil: "networkidle" });
    assert.equal(await page.locator(".coread-overview").count(), 0, "single-term share must skip redundant overview");
    assert.equal(await page.locator(".coread-comparison-card").count(), 0, "single term must not auto-inject partner");
    assert.ok(!(await page.locator('.coread-diagram').textContent()).includes('内中膜增厚'), 'single-term figure must exclude the unselected partner');
    await page.getByRole("link", { name: /查看这项对照/ }).click();
    await page.locator("[data-comparison-id='carotid-wall']").waitFor({ state: "visible" });
    const h1Text = await page.locator("h1").textContent();
    assert.ok(h1Text?.includes("共 1 项"), "opt-in comparison must not change selected count");
    const refTag = await page.locator(".coread-role-tag.reference").textContent();
    assert.ok(refTag?.includes("对照知识，不代表报告发现"), "unselected partner must carry reference-only badge");

    // 6. Boundary: Truncated/invalid URL must show explicit integrity alert
    await page.goto(`${BASE_URL}/coread?terms=fasting-glucose-high,carotid-pl`, { waitUntil: "networkidle" });
    const alertBox = page.locator(".coread-integrity-alert");
    await alertBox.waitFor({ state: "visible" });
    assert.ok((await alertBox.textContent())?.includes("carotid-pl"));

    // 7. Boundary: Public educational sample clearly marked non-personal
    await page.goto(`${BASE_URL}/coread?sample=gastritis-layer`, { waitUntil: "networkidle" });
    assert.ok((await page.locator(".coread-sample-badge").textContent())?.includes("科普示例"));
    await page.screenshot({ path: path.join(OUT_DIR, "05-sample-gastritis-public.png"), fullPage: true });

    // 8. Clear local data clears sessionStorage draft
    await page.goto(`${BASE_URL}/coread`, { waitUntil: "networkidle" });
    assert.equal(await page.locator(".coread-workspace").count(), 1);
    await page.getByRole("button", { name: "偏好设置" }).click();
    await page.getByRole("button", { name: /清除本地数据/ }).click();
    assert.equal(await page.locator(".coread-workspace").count(), 0, "clearing local data must clear session draft");

    // 9. Mobile 320px + large text mode overflow check
    const mobileCtx = await browser.newContext({ viewport: { width: 320, height: 667 } });
    const mobilePage = await mobileCtx.newPage();
    await mobilePage.goto(`${BASE_URL}/coread?terms=fasting-glucose-high,hba1c-high&q=q-glucose-diff`, { waitUntil: "networkidle" });
    await assertNoOverflow(mobilePage, "320px coread reader");
    await mobilePage.getByRole("button", { name: "偏好设置" }).click();
    await mobilePage.getByRole("switch").click();
    await mobilePage.keyboard.press("Escape");
    await assertNoOverflow(mobilePage, "320px coread reader (large text)");
    await mobilePage.screenshot({ path: path.join(OUT_DIR, "06-mobile-320-large.png"), fullPage: true });
    await mobileCtx.close();

    // 10. Removing a term from the article frees its hidden question slots.
    await page.evaluate(() => sessionStorage.setItem('zhiyu_coread_draft_v1', JSON.stringify({
      termIds: ['fasting-glucose-high', 'simple-renal-cyst'], compareIds: ['glucose-window'],
      questionIds: ['q-glucose-diff', 'q-glucose-bg', 'q-general-past'],
    })));
    await page.goto(`${BASE_URL}/article/glucose`, { waitUntil: 'networkidle' });
    await page.locator('#article-coread-entry').getByRole('button', { name: '已加入', exact: true }).click();
    await page.locator('#article-coread-entry').getByRole('link', { name: /去整理已选/ }).click();
    await page.locator('.coread-q-picker').waitFor({ state: 'visible' });
    assert.equal(await page.getByRole('heading', { name: /已选 1 \/ 3/ }).count(), 1);
    await page.locator('.coread-q-picker input:not(:checked)').first().check();
    const cleanedDraft = await page.evaluate(() => JSON.parse(sessionStorage.getItem('zhiyu_coread_draft_v1')));
    assert.deepEqual(cleanedDraft.compareIds, []);
    assert.ok(cleanedDraft.questionIds.includes('q-cyst-detail'));

    // 11–12. Intercept bundled publications, without changing files or a database.
    const catalog = JSON.parse(await fs.readFile(new URL('../public/content/index.json', import.meta.url), 'utf8'));
    const carotid = JSON.parse(await fs.readFile(new URL('../public/content/indicator/carotid-ultrasound.json', import.meta.url), 'utf8'));
    let publicationState = 'empty';
    await page.route('**/content/index.json', route => route.fulfill({ json: {
      ...catalog, items: catalog.items.filter(item => {
        if (publicationState === 'empty') return !item.coReadingTerms;
        return publicationState !== 'withdrawn' || item.id !== carotid.id;
      }),
    } }));
    await page.goto(`${BASE_URL}/glossary`, { waitUntil: 'networkidle' });
    await expect(page.locator('.glossary-coread-link')).toHaveCount(0);
    await page.goto(`${BASE_URL}/coread`, { waitUntil: 'networkidle' });
    await expect(page.getByRole('link', { name: '浏览体检项目' })).toBeVisible();
    await expect(page.locator('.coread-picker, .coread-preview-bar')).toHaveCount(0);
    await page.route('**/content/indicator/carotid-ultrasound.json', route => {
      const body = structuredClone(carotid);
      if (publicationState === 'legacy') delete body.coReading;
      if (publicationState === 'revised') body.coReading.terms.find(term => term.id === 'carotid-plaque').paragraphs[0] = 'SYNTHETIC_PUBLISHED_REVISION';
      Object.assign(body, { demo: false, publicationBasis: 'source-curated', sourceCheck: { checkedAt: '2026-12-11' } });
      return route.fulfill({ json: body });
    });
    for (const state of ['withdrawn', 'legacy']) {
      publicationState = state;
      await page.goto(`${BASE_URL}/coread`, { waitUntil: 'networkidle' });
      assert.equal(await page.locator('.coread-pick-card', { hasText: '颈动脉斑块' }).count(), 0, `${state}: picker must hide medical copy`);
      assert.equal(await page.locator('.comparison-link[href*="carotid-wall"]').count(), 0);
      await page.goto(`${BASE_URL}/coread?terms=carotid-plaque`, { waitUntil: 'networkidle' });
      assert.equal(await page.locator('.coread-term-card').count(), 0);
      assert.equal(await page.locator('.coread-integrity-alert').count(), 1);
      const topicLink = page.locator('.coread-empty-box a[href="/article/carotid-ultrasound"]');
      await expect(topicLink).toHaveCount(state === 'legacy' ? 1 : 0);
      await page.goto(`${BASE_URL}/coread?sample=carotid-wall`, { waitUntil: 'networkidle' });
      await expect(topicLink).toHaveCount(state === 'legacy' ? 1 : 0);
      await expect(page.locator('.coread-comparison-card, .coread-reader-share')).toHaveCount(0);
      if (state === 'legacy') {
        await topicLink.click();
        await expect(page).toHaveURL(`${BASE_URL}/article/carotid-ultrasound`);
        assert.equal(await page.locator('#article-coread-entry').count(), 0);
      }
    }
    for (const state of ['revised', 'restored']) {
      publicationState = state;
      await page.goto(`${BASE_URL}/coread?terms=carotid-plaque`, { waitUntil: 'networkidle' });
      const term = await page.locator('.coread-term-card').textContent();
      assert.equal(term.includes('SYNTHETIC_PUBLISHED_REVISION'), state === 'revised');
      assert.ok(term.includes('依据具体来源整理'), 'formal source publication must retain its trust label');
    }

    assert.equal(consoleErrors.length, 0, `Console errors: ${consoleErrors.join("; ")}`);
    assert.equal(pageErrors.length, 0, `Page errors: ${pageErrors.join("; ")}`);
    console.log("Co-reading Playwright smoke passed across all 12 checks (desktop + 320px large-text, removal, withdrawal and publication revisions).");
  } finally {
    await browser.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
