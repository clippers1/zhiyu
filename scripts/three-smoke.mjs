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
  const modelRequests = [];
  if (screenshotDir) await mkdir(screenshotDir, { recursive: true });
  const failedModels = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("request", req => {
    const path = new URL(req.url()).pathname;
    if (/\.glb$|\/(three[.-].*\.js$|three_examples|GLTFLoader|OrbitControls|RoomEnvironment|meshopt_decoder)/i.test(path)) {
      modelRequests.push(path);
    }
  });
  page.on("response", res => {
    if (/\/media\/models\/.+\.glb/i.test(res.url()) && res.status() >= 400) {
      failedModels.push(`${res.status()} ${res.url()}`);
    }
  });

  // Reading, the one-minute tour and the six learning diagrams require no WebGL.
  await page.goto(base, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: /1 分钟认识身体/ }).click();
  await expect(page.getByRole("dialog").locator(".tour-art")).toBeVisible();
  await expect(page.getByRole("dialog").getByText(/3D/)).toHaveCount(0);
  await page.keyboard.press("Escape");

  for (const slug of ["heart", "kidney", "lung", "liver", "pancreas", "thyroid"]) {
    await page.goto(`${base}/organs/${slug}`, { waitUntil: "networkidle" });
    const learning = page.locator("#organ-learning");
    await expect(learning.locator("svg[role=img]")).toBeVisible();
    await expect(learning.getByRole("button", { name: /3D|2D/ })).toHaveCount(0);
    await learning.getByRole("button", { name: "下一步" }).click();
    await expect(learning.locator(".learning-current")).toContainText("第 2 /");
    await expect(page.locator("#organ-body-map > p")).not.toBeEmpty();
    await expect(page.locator("canvas")).toHaveCount(0);
  }
  assert.deepEqual(modelRequests, [], "3D resources should wait for the position button");

  const trigger = page.getByRole("button", { name: "查看人体位置" });
  await trigger.click();
  const bodyMap = page.getByRole("dialog", { name: "器官在身体的哪里？" });
  const ready = async () => {
    await expect(bodyMap.locator(".three-stage-canvas")).toBeVisible({ timeout: 15000 });
    await expect(bodyMap.locator(".three-stage-loading")).toHaveCount(0, { timeout: 15000 });
    await expect(bodyMap.locator(".three-stage-attribution")).toContainText("NIH HuBMAP");
    await expect(bodyMap.locator(".three-pin")).toBeVisible();
  };
  await ready();
  await expect(bodyMap.locator(".three-pin-card")).toHaveText("甲状腺");
  assert.ok(modelRequests.some(path => path.endsWith("/torso.glb")));
  if (screenshotDir) await bodyMap.screenshot({ path: `${screenshotDir}/three-body-map-overview.png` });
  for (const name of ["肺", "心脏", "肝脏", "胰腺", "甲状腺", "肾脏"]) {
    const button = bodyMap.getByRole("button", { name, exact: true });
    await button.click();
    await expect(button).toHaveAttribute("aria-pressed", "true");
    await expect(bodyMap.locator(".body-map-info h3")).toHaveText(name);
    await expect(bodyMap.locator(".three-pin-card")).toHaveText(name);
  }
  await expect(bodyMap.locator(".three-stage-badge")).toHaveText("背面");
  await bodyMap.getByRole("button", { name: "重置 3D 视角" }).click();
  await expect(bodyMap.locator(".three-stage-badge")).toHaveText("正面");
  await page.keyboard.press("Escape");
  await expect(page.locator("canvas")).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await trigger.click();
  await ready();
  await expect(bodyMap.locator(".body-map-info h3")).toHaveText("甲状腺");
  await bodyMap.getByRole("button", { name: "肝脏", exact: true }).click();
  await bodyMap.getByRole("link", { name: "进入肝脏专题" }).click();
  await expect(page).toHaveURL(/\/organs\/liver$/);
  await expect(bodyMap).toHaveCount(0);

  // Users without WebGL can still read locations and switch organs.
  const plain = await browser.newPage({ viewport: { width: 320, height: 700 } });
  await plain.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type.startsWith("webgl") ? null : getContext.call(this, type, ...args);
    };
  });
  await plain.goto(`${base}/organs/kidney`, { waitUntil: "networkidle" });
  await plain.locator(".body-map-toggle").click();
  await expect(plain.locator(".three-stage-fallback")).toBeVisible();
  await plain.locator(".body-map-pills").getByRole("button", { name: "心脏" }).click();
  await expect(plain.locator(".body-map-region")).toContainText("两肺之间");
  await plain.close();

  // Old slice bookmarks and the new TOC both land on directly readable comparisons.
  modelRequests.length = 0;
  const comparisons = [
    ["lung-nodule", ["纯磨玻璃结节", "部分实性结节", "实性结节"]],
    ["bone-density", ["T 值", "Z 值"]],
    ["carotid-ultrasound", ["平滑管壁", "内中膜增厚", "颈动脉斑块"]],
  ];
  for (const [slug, labels] of comparisons) {
    await page.goto(`${base}/article/${slug}#article-concept-3d`, { waitUntil: "networkidle" });
    const box = page.locator("#article-comparison");
    await expect(box).toBeInViewport();
    await expect(box.getByRole("listitem")).toHaveCount(labels.length);
    for (const label of labels) await expect(box.getByText(label, { exact: true })).toBeVisible();
    await expect(page.locator("canvas")).toHaveCount(0);
    await expect(page.locator(".reading-toc a[href='#article-comparison']")).toHaveText("对照图解");
    await expect(box.locator(".citations a").first()).toBeVisible();
    assert.ok(await box.locator(".citations a").evaluateAll(links =>
      links.every(link => document.getElementById(link.hash.slice(1)))));
    const modes = box.getByRole("group", { name: "图解视图" });
    if (slug === "bone-density") {
      await expect(modes).toHaveCount(0);
      await expect(box.locator("img")).toHaveCount(0);
    } else {
      const depth = modes.getByRole("button", { name: "立体图" });
      const flat = modes.getByRole("button", { name: "平面图" });
      const zoom = box.getByRole("button", { name: /放大查看/ });
      await expect(depth).toBeVisible();
      await expect(depth).toHaveAttribute("aria-pressed", "true");
      await expect(zoom).toHaveCount(3);
      assert.ok(await box.locator("img").evaluateAll(images =>
        images.length === 3 && images.every(img => img.complete && img.naturalWidth === 960 && img.naturalHeight === 564)));
      const last = zoom.last();
      const src = await last.locator("img").getAttribute("src");
      await last.click();
      const preview = page.getByRole("dialog", { name: labels.at(-1), exact: true });
      await expect(preview.locator("img")).toHaveAttribute("src", src);
      await page.keyboard.press("Escape");
      await expect(last).toBeFocused();
      const before = await box.boundingBox();
      await flat.click();
      await expect(flat).toHaveAttribute("aria-pressed", "true");
      await expect(zoom).toHaveCount(0);
      await expect(box.locator(".comparison-plate > svg:visible")).toHaveCount(3);
      assert.equal((await box.boundingBox()).height, before.height);
      await depth.click();
      await expect(zoom).toHaveCount(3);
    }
    if (screenshotDir) await box.screenshot({ path: `${screenshotDir}/comparison-${slug}.png` });
    const flowchart = page.locator("#article-flowchart");
    await expect(flowchart).toBeVisible();
    await flowchart.getByRole("tab", { name: /看单四步路径/ }).click();
    await expect(flowchart.locator(".flowchart-detail")).toContainText("看单第 01 步");
    await flowchart.getByRole("tab", { name: /原理与检测流程/ }).click();
  }
  assert.deepEqual(modelRequests, [], "Article comparisons must not load the 3D engine or meshes");

  // A missing plate must not leave an empty slot or mix two perspectives.
  const missing = await browser.newPage({ viewport: { width: 320, height: 740 } });
  await missing.route("**/comparisons/artery-thick.webp", route => route.abort());
  await missing.goto(`${base}/article/carotid-ultrasound#article-comparison`, { waitUntil: "networkidle" });
  const fallback = missing.locator("#article-comparison");
  await expect(fallback.locator("img")).toHaveCount(3);
  await expect.poll(() => fallback.locator("img").evaluateAll(images =>
    images.map(img => img.complete && img.naturalWidth > 0))).toEqual([true, false, true]);
  await expect(fallback.locator(".comparison-plate > svg:visible")).toHaveCount(3);
  await expect(fallback.getByRole("button")).toHaveCount(0);
  await missing.close();

  // Remaining interactive indicator and story diagrams.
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
  await page.getByRole("button", { name: "清空搜索" }).click();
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
    for (const [slug] of comparisons) {
      await page.goto(`${base}/article/${slug}`, { waitUntil: "networkidle" });
      await page.getByRole("button", { name: "章节目录" }).click();
      await page.locator("#article-toc-drawer").getByRole("link", { name: "对照图解", exact: true }).click();
      const box = page.locator("#article-comparison");
      await expect(box).toBeInViewport();
      if (slug !== "bone-density") {
        await expect(box.getByRole("button", { name: /放大查看/ })).toHaveCount(3);
        await box.getByRole("button", { name: "平面图" }).click();
        await expect(box.locator(".comparison-plate img:visible")).toHaveCount(0);
        await box.getByRole("button", { name: "立体图", exact: true }).click();
        await expect(box.locator(".comparison-plate img:visible")).toHaveCount(3);
      }
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        `${slug} comparison overflow at ${width}px`);
      if (screenshotDir) await box.screenshot({ path: `${screenshotDir}/comparison-${slug}-${width}.png` });
    }
    await page.goto(`${base}/organs/kidney`, { waitUntil: "networkidle" });
    await trigger.click();
    await ready();
    await expect(bodyMap.locator(".three-pin-card")).toBeInViewport({ ratio: 1 });
    assert.ok(await bodyMap.evaluate(el => el.scrollWidth <= el.clientWidth && document.documentElement.scrollWidth <= innerWidth));
    if (screenshotDir) await page.screenshot({ path: `${screenshotDir}/body-map-${width}.png` });
    await bodyMap.getByRole("button", { name: "返回肾脏专题" }).click();
    await expect(trigger).toBeFocused();
  }

  assert.deepEqual(failedModels, [], `Failed GLB model requests: ${failedModels.join(", ")}`);
  assert.deepEqual(errors, []);
  console.log("PASS NIH HuBMAP GLB models, lazy loading, 6 organ diagrams, optional 3D body map and fallback, 3 report comparisons, 28 indicator + 11 story visual labs, inline glossary popover, figure lightbox, chapter drawer, A-Z glossary, indicator flowcharts and 320px responsive layout.");
} finally {
  await browser.close();
}
