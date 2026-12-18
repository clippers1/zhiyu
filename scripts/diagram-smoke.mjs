import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium, expect } from "@playwright/test";

const base = process.env.PLAYWRIGHT_BASE_URL || "http://127.0.0.1:5174";
const catalog = JSON.parse(await readFile("public/content/index.json", "utf8"));
const articles = catalog.items.filter(item => item.diagramLinks);
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined });
const errors = [];
const models = [];
try {
  const page = await browser.newPage({ viewport: { width: 320, height: 710 }, reducedMotion: "reduce" });
  page.on("pageerror", error => errors.push(error.message));
  page.on("request", req => {
    if (/\.glb$|\/(three[.-]|GLTFLoader|OrbitControls|meshopt_decoder).*\.js$/i.test(new URL(req.url()).pathname)) models.push(req.url());
  });
  await page.addInitScript(() => localStorage.setItem("zhiyu-reading", '{"large":true}'));
  const go = path => page.goto(base + path);
  const fit = async () => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), page.url());
  const follow = async (scope, id, anchor = "article-comparison") => {
    const link = page.locator(scope).locator(".article-diagram-link");
    const target = `/article/${id}#${anchor}`;
    await expect(link).toHaveAttribute("href", target);
    await fit();
    await link.click();
    await expect(page).toHaveURL(base + target);
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.locator(`#${anchor} .diagram-title`)).toBeInViewport();
    await fit();
  };

  await go("/");
  await follow(".feature-block", "glucose");
  await go("/organs/liver");
  await follow(".organ-related-row:has(a[href='/article/fatty-liver'])", "fatty-liver");
  await go("/indicators?q=BMD");
  await follow(".question-list", "bone-density", "article-bone-structure");

  // A repeated same-page link must return to the diagram after reading elsewhere.
  for (const [word, anchor] of [["T 值", "article-comparison"], ["骨小梁", "article-bone-structure"], ["BMD", "article-bone-structure"]]) {
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.keyboard.press("Control+k");
    await page.getByRole("dialog").getByRole("textbox").fill(word);
    await follow(".search-scroll", "bone-density", anchor);
  }
  await go("/glossary");
  const field = page.locator("#glossary-search");
  await field.fill("未见颈动脉斑块");
  await expect(page.locator(".search-topic a")).toBeVisible();
  await expect(page.locator(".article-diagram-link")).toHaveCount(0);
  await field.fill("IMT");
  await expect(page.locator(".glossary-link").first()).toHaveAttribute("href", /#metric-imt$/);
  await follow("main", "carotid-ultrasound");
  await go("/");
  await page.locator(".home-search-trigger").click();
  const search = page.getByRole("dialog").getByRole("textbox");
  await search.fill("HbA1c");
  await expect(page.locator(".search-term-jump").first()).toHaveAttribute("href", /#metric-hba1c$/);
  await expect(page.locator(".search-scroll .article-diagram-link")).toHaveCount(0);
  await search.fill("磨玻璃结节");
  await follow(".search-scroll", "lung-nodule");

  for (const { id, diagramLinks } of articles) {
    for (const { anchor, label } of diagramLinks) {
      await go(`/article/${id}#${anchor}`);
      const card = page.locator(`#${anchor}`);
      await expect(card.locator(".diagram-title")).toBeInViewport();
      await expect(card.locator(".diagram-label")).toHaveText(label);
      await expect(page.locator(`.reading-toc a[href="#${anchor}"]`)).toHaveCount(1);
      await expect(page.locator(".reading-large")).toBeVisible();
      assert.ok(await card.locator(".citations a").evaluateAll(links =>
        links.length && links.every(a => document.getElementById(a.hash.slice(1)))));
      await fit();
      if (id === "bone-density" && anchor === "article-comparison") {
        await expect(card.locator("strong")).toHaveText(["T 值", "Z 值"]);
        await expect(card.locator("img")).toHaveCount(0);
        continue;
      }
      const zoom = card.locator(".comparison-plate button");
      await expect(zoom.first()).toBeVisible();
      assert.ok(await zoom.locator("img").evaluateAll(images =>
        images.every(img => img.naturalWidth === 960 && img.naturalHeight === 564)));
      await zoom.last().click();
      const dialog = page.getByRole("dialog");
      const verifySlide = async index => {
        await expect(dialog.locator("img")).toHaveAttribute("src", await zoom.nth(index).locator("img").getAttribute("src"));
        await expect(dialog.locator(".figure-lightbox-title")).toHaveText(await card.locator("h3").nth(index).textContent());
        await expect(dialog.locator("img")).toBeInViewport({ ratio: 0.99 });
      };
      await dialog.getByRole("button", { name: "下一张" }).click();
      await verifySlide(0);
      await page.keyboard.press("ArrowLeft");
      await verifySlide(-1);
      if (id === "urinary-ultrasound") {
        await page.setViewportSize({ width: 568, height: 320 });
        await verifySlide(-1);
        await fit();
        await page.setViewportSize({ width: 320, height: 710 });
      }
      await page.keyboard.press("Escape");
      await expect(zoom.last()).toBeFocused();
      await card.getByRole("button", { name: "平面图" }).click();
      await expect(zoom.first()).toBeHidden();
      await expect(card.locator(".comparison-plate > svg:visible")).toHaveCount(await zoom.count());
      await fit();
    }
  }
  // One failure keeps both panels in the same flat style, without blank slots.
  await page.route("**/comparisons/glucose-uptake.webp", route => route.abort());
  await go("/article/glucose#article-comparison");
  const card = page.locator("#article-comparison");
  await expect(card.getByRole("status")).toContainText("已显示平面图");
  await expect(card.locator(".comparison-plate > svg:visible")).toHaveCount(2);
  await expect(card.getByRole("button")).toHaveCount(0);
  await fit();
  assert.deepEqual(errors, []);
  assert.deepEqual(models, []);
  if (process.env.TEST_SSR === "true") {
    // Real Next HTML must include the diagram CSS even before lazy JS loads.
    const staticPage = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
    for (const { id, diagramLinks } of articles) {
      for (const { anchor } of diagramLinks) {
        await staticPage.goto(`${base}/article/${id}#${anchor}`);
        const diagram = staticPage.locator(`#${anchor}`);
        await expect(diagram.locator(".diagram-title")).toBeInViewport();
        await expect(diagram.getByRole("button")).toHaveCount(0);
        if (id === "bone-density" && anchor === "article-comparison") {
          await expect(diagram.locator("strong")).toHaveText(["T 值", "Z 值"]);
        } else {
          await expect(diagram.locator(".comparison-plate > svg").first()).toBeInViewport();
        }
        await expect(diagram.locator(".citations a").first()).toBeVisible();
      }
    }
    await staticPage.close();
    console.log("PASS server-rendered diagrams with JavaScript disabled.");
  }
  console.log(`PASS diagram links, same-page search, large text, gallery, landscape and fallback across ${articles.length} topics.`);
} finally {
  await browser.close();
}
