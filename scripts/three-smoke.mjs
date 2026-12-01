import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium, expect } from "@playwright/test";

const base = process.env.PLAYWRIGHT_BASE_URL || "http://127.0.0.1:5174";
const screenshotDir = process.env.SCREENSHOT_DIR;
const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined,
});
const errors = [];

try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const loadedScripts = [];
  const failedModels = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("request", req => {
    if (req.resourceType() === "script") loadedScripts.push(req.url());
  });
  page.on("response", res => {
    if (/\/media\/models\/.+\.glb/i.test(res.url()) && res.status() >= 400) {
      failedModels.push(`${res.status()} ${res.url()}`);
    }
  });

  // 1. Homepage must NOT load Three.js on initial paint.
  await page.goto(base, { waitUntil: "networkidle" });
  assert.ok(
    !loadedScripts.some(url => /three/i.test(url)),
    `Homepage should not load three chunk eagerly: ${loadedScripts.join(", ")}`,
  );

  // 2. Organ 3D sandbox switch on ALL 6 organs!
  for (const [slug, shotName] of [
    ["heart", "three-heart-3d.png"],
    ["kidney", "three-kidney-3d.png"],
    ["lung", "three-lung-3d.png"],
    ["thyroid", "three-thyroid-3d.png"],
    ["liver", "three-liver-3d.png"],
    ["pancreas", "three-pancreas-3d.png"],
  ]) {
    await page.goto(`${base}/organs/${slug}`, { waitUntil: "networkidle" });
    const learning = page.locator("#organ-learning");
    await learning.scrollIntoViewIfNeeded();
    await learning.getByRole("button", { name: /3D 互动沙盘/ }).click();
    const canvas = learning.locator(".three-stage-canvas");
    await expect(canvas).toBeVisible({ timeout: 15000 });
    await expect(learning.locator(".three-stage-loading")).toHaveCount(0, { timeout: 15000 });
    await expect(learning.locator(".three-stage-attribution")).toContainText("NIH HuBMAP");
    const box = await canvas.boundingBox();
    assert.ok(box && box.width >= 240 && box.height >= 240, `${slug}: 3D canvas has invalid size`);
    await learning.getByRole("button", { name: "下一步" }).click();
    await learning.getByRole("button", { name: "重置 3D 视角" }).click();
    if (screenshotDir) {
      await mkdir(screenshotDir, { recursive: true });
      await page.waitForTimeout(550);
      await learning.screenshot({ path: `${screenshotDir}/${shotName}` });
    }
    await learning.getByRole("button", { name: /2D 原理图/ }).click();
    await expect(learning.locator(".three-stage-canvas")).toHaveCount(0);
  }

  // 3. 3D Body Map on organ page (real NIH HuBMAP torso + 6 organs + callout pin)
  await page.goto(`${base}/organs/thyroid`, { waitUntil: "networkidle" });
  const bodyMap = page.locator("#organ-body-map");
  await bodyMap.scrollIntoViewIfNeeded();
  await bodyMap.getByRole("button", { name: /展开 3D 人体位置图/ }).click();
  await expect(bodyMap.locator(".three-stage-canvas")).toBeVisible({ timeout: 15000 });
  await expect(bodyMap.locator(".three-stage-loading")).toHaveCount(0, { timeout: 15000 });
  await expect(bodyMap.locator(".three-stage-attribution")).toContainText("NIH HuBMAP");
  await expect(bodyMap.locator(".three-pin")).toBeVisible({ timeout: 10000 });
  if (screenshotDir) {
    await page.waitForTimeout(600);
    await bodyMap.screenshot({ path: `${screenshotDir}/three-body-map-overview.png` });
  }
  await bodyMap.getByRole("button", { name: "肝脏", exact: true }).click();
  await expect(bodyMap.locator(".body-map-info h3")).toHaveText("肝脏");
  if (screenshotDir) {
    await page.waitForTimeout(750);
    await bodyMap.screenshot({ path: `${screenshotDir}/three-body-map.png` });
  }

  // 4. Three high-spatial concept slices + interactive indicator flowchart on articles
  for (const [slug, secondMode, shotName] of [
    ["lung-nodule", "部分实性（混合型）", "three-lung-nodule.png"],
    ["bone-density", "稀疏多孔支架", "three-bone-density.png"],
    ["carotid-ultrasound", "局部斑块隆起", "three-carotid-plaque.png"],
  ]) {
    await page.goto(`${base}/article/${slug}`, { waitUntil: "networkidle" });
    const flowchart = page.locator("#article-flowchart");
    await expect(flowchart).toBeVisible();
    await flowchart.getByRole("tab", { name: /看单四步路径/ }).click();
    await expect(flowchart.locator(".flowchart-detail")).toContainText("看单第 01 步");
    await flowchart.getByRole("tab", { name: /原理与检测流程/ }).click();

    const box = page.locator("#article-concept-3d");
    await box.scrollIntoViewIfNeeded();
    await expect(box.locator(".three-stage-canvas")).toHaveCount(0);
    await box.getByRole("button", { name: /打开 3D 观察/ }).click();
    await expect(box.locator(".three-stage-canvas")).toBeVisible({ timeout: 15000 });
    await expect(box.locator(".three-stage-loading")).toHaveCount(0, { timeout: 15000 });
    await box.getByRole("button", { name: secondMode, exact: true }).click();
    if (screenshotDir) {
      await page.waitForTimeout(550);
      await box.screenshot({ path: `${screenshotDir}/${shotName}` });
    }
  }

  // 5. Specialized Interactive Visual Labs across ALL 17 indicator labs + ALL 7 story labs (24 total!)
  for (const [slug, btnRegex, shotName] of [
    ["ecg", /P 波/, "vlab-ecg.png"],
    ["pressure", /舒张压/, "vlab-pressure.png"],
    ["lipids", /HDL-C/, "vlab-lipids.png"],
    ["liver-function", /胆红素与胆汁通路/, "vlab-liver-function.png"],
    ["glucose", /餐后 \/ OGTT/, "vlab-glucose.png"],
    ["thyroid-nodule", /多条可疑特征组合/, "vlab-thyroid-nodule.png"],
    ["breast-ultrasound", /规整实性/, "vlab-breast-ultrasound.png"],
    ["cbc", /白细胞与分类/, "vlab-cbc.png"],
    ["urinalysis", /显微镜沉渣检查/, "vlab-urinalysis.png"],
    ["uric-acid", /肾脏排出减慢/, "vlab-uric-acid.png"],
    ["h-pylori", /假阴性/, "vlab-h-pylori.png"],
    ["fatty-liver", /超声之外还要看什么/, "vlab-fatty-liver.png"],
    ["gallbladder", /胆囊结石/, "vlab-gallbladder.png"],
    ["tumor-markers", /动态趋势比单次值更关键/, "vlab-tumor-markers.png"],
    ["kidney-function", /肌肉量大/, "vlab-kidney-function.png"],
    ["thyroid-function", /激素偏低/, "vlab-thyroid-function.png"],
    ["stool-fobt", /化学法/, "vlab-stool-fobt.png"],
    ["hepatitis-b", /大三阳/, "vlab-hepatitis-b.png"],
    ["gi-endoscopy", /增生性息肉/, "vlab-gi-endoscopy.png"],
    ["cervical-screening", /HPV 阳性/, "vlab-cervical-screening.png"],
    ["gynecologic-ultrasound", /子宫肌瘤/, "vlab-gynecologic-ultrasound.png"],
    ["prostate-check", /前列腺增生/, "vlab-prostate-check.png"],
    ["vitamin-d-ferritin", /维生素 D/, "vlab-vitamin-d-ferritin.png"],
    ["echocardiography", /射血分数/, "vlab-echocardiography.png"],
    ["urinary-ultrasound", /肾盂分离/, "vlab-urinary-ultrasound.png"],
    ["hcy-crp", /感冒/, "vlab-hcy-crp.png"],
    ["eye-exam", /玻璃体混浊/, "vlab-eye-exam.png"],
    ["spirometry", /气道变窄/, "vlab-spirometry.png"],
    ["imaging-guide", /核磁共振/, "vlab-story-imaging.png"],
    ["lab-range", /两家医院仪器/, "vlab-story-lab-range.png"],
    ["pre-test-factors", /剧烈运动/, "vlab-story-pre-test.png"],
    ["fasting-test", /降压药/, "vlab-story-fasting.png"],
    ["report-history", /串联近三年/, "vlab-story-history.png"],
    ["stairs-heart", /连爬几层楼梯/, "vlab-story-stairs.png"],
    ["white-coat-bp", /居家安静/, "vlab-story-white-coat.png"],
    ["parents-report", /第三叠/, "vlab-story-parents.png"],
    ["women-checkup-guide", /月经期/, "vlab-story-women.png"],
    ["checkup-addons-guide", /担心肺部/, "vlab-story-addons.png"],
    ["pre-employment-pitfalls", /熬夜赶工/, "vlab-story-preemp.png"],
  ]) {
    await page.goto(`${base}/article/${slug}`, { waitUntil: "networkidle" });
    const vlab = page.locator("#article-visual-lab");
    await expect(vlab).toBeVisible();
    await vlab.scrollIntoViewIfNeeded();
    await vlab.getByRole("button", { name: btnRegex }).click();
    if (slug === "ecg") {
      await vlab.getByRole("button", { name: /偶发早搏/ }).click();
    }
    if (slug === "gallbladder") {
      await vlab.getByRole("button", { name: /左侧卧/ }).click();
    }
    if (screenshotDir) {
      await page.waitForTimeout(200);
      await vlab.screenshot({ path: `${screenshotDir}/${shotName}` });
    }
  }

  // 5a. Reading UX Enhancements: inline glossary popover, figure lightbox zoom, and quick chapter jump drawer
  await page.goto(`${base}/article/kidney-function`, { waitUntil: "networkidle" });
  const glossaryTrigger = page.locator(".glossary-inline-trigger").first();
  await glossaryTrigger.scrollIntoViewIfNeeded();
  await glossaryTrigger.click();
  await expect(page.locator(".glossary-inline-popover")).toBeVisible();
  if (screenshotDir) {
    await page.waitForTimeout(150);
    await page.screenshot({ path: `${screenshotDir}/ux-inline-glossary.png` });
  }
  await page.keyboard.press("Escape");
  await expect(page.locator(".glossary-inline-popover")).toHaveCount(0);

  await page.locator("#article-figure .figure-zoom-trigger").click();
  await expect(page.locator(".figure-lightbox")).toBeVisible();
  if (screenshotDir) {
    await page.waitForTimeout(150);
    await page.screenshot({ path: `${screenshotDir}/ux-figure-lightbox.png` });
  }
  await page.keyboard.press("Escape");
  await expect(page.locator(".figure-lightbox")).toHaveCount(0);

  await page.getByRole("button", { name: "章节目录" }).click();
  await expect(page.locator("#article-toc-drawer")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("#article-toc-drawer")).toHaveCount(0);

  // 5b. A-Z Checkup Abbreviation Glossary (/glossary)
  await page.goto(`${base}/glossary`, { waitUntil: "networkidle" });
  await expect(page.locator(".glossary-card").first()).toBeVisible();
  if (screenshotDir) {
    await page.waitForTimeout(200);
    await page.screenshot({ path: `${screenshotDir}/glossary-az.png`, fullPage: false });
  }
  await page.locator("#glossary-search").fill("eGFR");
  await expect(page.locator(".glossary-card").first()).toContainText("eGFR");
  await expect(page.locator(".glossary-card").first()).toContainText("估算肾小球滤过率");
  await page.locator(".glossary-clear-input").click();
  await page.locator(".glossary-alpha").getByRole("button", { name: "T", exact: true }).click();
  await expect(page.locator(".glossary-letter-heading span")).toHaveText("T");
  await page.locator(".glossary-mode-switch").getByRole("button", { name: /体检结论高频词/ }).click();
  await expect(page.locator(".finding-card").first()).toBeVisible();
  await page.locator("#glossary-search").fill("轻度反流");
  await expect(page.locator(".finding-card").first()).toContainText("三尖瓣轻度反流");

  // 5c. Deepened multi-row report panel search (CBC 12 items) + tailored VisitPrepNote
  await page.goto(`${base}/article/cbc`, { waitUntil: "networkidle" });
  const cbcPanel = page.locator("#article-metrics");
  await expect(cbcPanel.locator(".report-panel-card")).toHaveCount(12);
  await cbcPanel.locator('input[type="search"]').fill("MPV");
  await expect(cbcPanel.locator(".report-panel-card")).toHaveCount(1);
  await expect(cbcPanel.locator(".report-panel-card")).toContainText("血小板计数与体积参数");
  await expect(page.locator("#article-visit-prep")).toContainText("血液内科");

  // 5d. Audience Persona Hubs: 1-click from Home directly into full guide (3 editorial plates + lab + illustrated companion hub) + rich /topics overview
  await page.goto(`${base}/`, { waitUntil: "networkidle" });
  await expect(page.locator("#home-personas .home-persona-card")).toHaveCount(4);
  await expect(page.locator("#home-personas .home-persona-art img")).toHaveCount(4);
  await page.locator("#home-personas .home-persona-card").filter({ hasText: "帮父母看报告" }).click();
  await expect(page).toHaveURL(/\/article\/parents-report$/);
  await expect(page.locator(".article-figure")).toHaveCount(3);
  await expect(page.locator("#article-visual-lab")).toBeVisible();
  await expect(page.locator("#article-persona-companions .related-indicator-card")).toHaveCount(8);
  await expect(page.locator("#article-persona-companions .related-indicator-thumb img")).toHaveCount(8);
  await expect(page.locator("#article-persona-companions .persona-switch-pill")).toHaveCount(3);
  await page.goto(`${base}/topics`, { waitUntil: "networkidle" });
  await expect(page.locator(".persona-card")).toHaveCount(4);
  await expect(page.locator("#persona-parents")).toContainText("帮父母看体检单");
  await expect(page.locator("#persona-parents .persona-highlights li")).toHaveCount(3);
  await expect(page.locator("#persona-parents .persona-companion-thumb img")).toHaveCount(8);

  // 6. Mobile 320px/390px overflow safety check with 3D + visual lab + glossary open
  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto(`${base}/glossary`, { waitUntil: "networkidle" });
    await expect(page.locator(".glossary-card").first()).toBeVisible();
    assert.ok(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      `Glossary overflow at ${width}px`,
    );
    await page.goto(`${base}/article/gallbladder`, { waitUntil: "networkidle" });
    await expect(page.locator("#article-visual-lab")).toBeVisible();
    assert.ok(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      `Gallbladder visual lab overflow at ${width}px`,
    );
    await page.goto(`${base}/article/imaging-guide`, { waitUntil: "networkidle" });
    await expect(page.locator("#article-visual-lab")).toBeVisible();
    assert.ok(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      `Story visual lab overflow at ${width}px`,
    );
    await page.goto(`${base}/article/kidney-function`, { waitUntil: "networkidle" });
    await page.locator(".glossary-inline-trigger").first().click();
    await expect(page.locator(".glossary-inline-popover")).toBeVisible();
    assert.ok(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      `Inline glossary popover overflow at ${width}px`,
    );
    await page.keyboard.press("Escape");
    await page.goto(`${base}/article/lung-nodule`, { waitUntil: "networkidle" });
    await page.locator("#article-concept-3d").getByRole("button", { name: /打开 3D 观察/ }).click();
    await expect(page.locator("#article-concept-3d .three-stage-canvas")).toBeVisible({ timeout: 15000 });
    assert.ok(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      `3D slice + flowchart overflow at ${width}px`,
    );
  }

  assert.deepEqual(failedModels, [], `Failed GLB model requests: ${failedModels.join(", ")}`);
  assert.deepEqual(errors, []);
  console.log("PASS NIH HuBMAP GLB models, lazy loading, 6/6 organ 3D sandboxes, 3D body map, 3 article concept slices, 23 indicator + 7 story visual labs, inline glossary popover, figure lightbox, chapter drawer, A-Z glossary, indicator flowcharts and 320px responsive layout.");
} finally {
  await browser.close();
}
