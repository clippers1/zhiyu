import test from "node:test";
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import {
  AMBIGUOUS_GLOSSARY_TERMS,
  GLOSSARY_ITEMS,
} from "../src/services/glossary.js";
import {
  buildMetricAnchorIds,
  findMetricIndexForHash,
  glossaryMetricHash,
  searchReportTerms,
  WHOLE_TOPIC_GLOSSARY_CODES,
} from "../src/services/unified-search.js";

async function loadAllIndicatorArticles() {
  const map = new Map();
  for (const file of await readdir("public/content/indicator")) {
    if (!file.endsWith(".json")) continue;
    const data = JSON.parse(await readFile(`public/content/indicator/${file}`, "utf8"));
    map.set(data.id, data);
  }
  return map;
}

test("every indicator article generates 100% unique metric anchor IDs (including FEV1 vs FEV1/FVC)", async () => {
  const articles = await loadAllIndicatorArticles();
  for (const [id, data] of articles) {
    const ids = buildMetricAnchorIds(data.metrics || []);
    assert.equal(new Set(ids).size, ids.length, `Duplicate metric anchor IDs in ${id}: ${JSON.stringify(ids)}`);
  }

  const spiro = articles.get("spirometry").metrics;
  const fev1Idx = findMetricIndexForHash(spiro, glossaryMetricHash("FEV1"));
  const ratioIdx = findMetricIndexForHash(spiro, glossaryMetricHash("FEV1/FVC"));
  assert.notEqual(fev1Idx, ratioIdx, "FEV1 and FEV1/FVC must resolve to distinct metric cards");
  assert.match(spiro[fev1Idx].name, /第一秒用力呼气容积/);
  assert.match(spiro[ratioIdx].name, /一秒率/);
  assert.equal(glossaryMetricHash("FEV1"), "#metric-fev1");
  assert.equal(glossaryMetricHash("FEV1/FVC"), "#metric-fev1-fvc");
});

test("all 110 glossary entries either resolve to a verified sub-item card or explicitly fall back to topic level", async () => {
  const articles = await loadAllIndicatorArticles();
  const allPublished = new Set(articles.keys());

  for (const item of GLOSSARY_ITEMS) {
    const art = articles.get(item.articleId);
    assert.ok(art, `Glossary item ${item.code} points to unknown article ${item.articleId}`);
    const hash = glossaryMetricHash(item.code);
    if (!hash) {
      assert.ok(
        WHOLE_TOPIC_GLOSSARY_CODES.has(item.code),
        `Unexpected empty sub-item hash for ${item.code}`,
      );
      continue;
    }
    const idx = findMetricIndexForHash(art.metrics || [], hash);
    assert.ok(idx >= 0, `Glossary ${item.code} hash ${hash} did not resolve in ${item.articleId}`);
  }

  // Whole-topic code (CBC) must mark isSubItem=false and empty hash
  const cbcRes = searchReportTerms("CBC", { publishedIds: allPublished, catalogState: "ready" });
  assert.equal(cbcRes.terms[0].code, "CBC");
  assert.equal(cbcRes.terms[0].available, true);
  assert.equal(cbcRes.terms[0].isSubItem, false);
  assert.equal(cbcRes.terms[0].hash, "");

  // Mapped Chinese-named sub-items (SBP, DBP, UA) must resolve with isSubItem=true
  for (const [code, articleId] of [["SBP", "pressure"], ["DBP", "pressure"], ["UA", "uric-acid"]]) {
    const res = searchReportTerms(code, { publishedIds: allPublished, catalogState: "ready" });
    assert.equal(res.terms[0].articleId, articleId);
    assert.equal(res.terms[0].isSubItem, true);
    assert.ok(res.terms[0].hash.startsWith("#metric-"));
  }
});

test("all ambiguous abbreviation contexts point to verified anchors (including Urinalysis RBC/WBC)", async () => {
  const articles = await loadAllIndicatorArticles();
  const allPublished = new Set(articles.keys());

  for (const amb of AMBIGUOUS_GLOSSARY_TERMS) {
    const res = searchReportTerms(amb.code, { publishedIds: allPublished, catalogState: "ready" });
    assert.equal(res.ambiguous.length, 1, `Expected disambiguation card for ${amb.code}`);
    for (const ctx of res.ambiguous[0].contexts) {
      if (!ctx.articleId) {
        assert.equal(ctx.available, false);
        continue;
      }
      assert.equal(ctx.available, true);
      if (ctx.hash) {
        const art = articles.get(ctx.articleId);
        const idx = findMetricIndexForHash(art.metrics || [], ctx.hash);
        assert.ok(idx >= 0, `Ambiguous ${amb.code} [${ctx.context}] hash ${ctx.hash} unresolved in ${ctx.articleId}`);
      }
    }
  }

  const rbc = searchReportTerms("RBC", { publishedIds: allPublished, catalogState: "ready" });
  const urineRbc = rbc.ambiguous[0].contexts.find((c) => c.articleId === "urinalysis");
  assert.equal(urineRbc.isSubItem, true);
  assert.equal(urineRbc.hash, "#metric-row-9");
  const uMetrics = articles.get("urinalysis").metrics;
  assert.match(uMetrics[findMetricIndexForHash(uMetrics, urineRbc.hash)].name, /红细胞与白细胞/);
});

test("exact abbreviations, fullwidth inputs and Chinese report conclusion phrases match cleanly", async () => {
  const allPublished = new Set((await loadAllIndicatorArticles()).keys());

  const mcv = searchReportTerms("MCV", { publishedIds: allPublished, catalogState: "ready" });
  assert.equal(mcv.terms[0].code, "MCV");
  assert.equal(mcv.terms[0].articleId, "cbc");
  assert.equal(mcv.terms[0].hash, "#metric-mcv");
  assert.equal(mcv.terms[0].isSubItem, true);

  const fullwidth = searchReportTerms("ＭＣＶ", { publishedIds: allPublished, catalogState: "ready" });
  assert.equal(fullwidth.terms[0].code, "MCV");
  assert.equal(fullwidth.terms[0].hash, "#metric-mcv");

  for (const term of ["钙化灶", "窦性心律不齐", "视网膜动脉硬化"]) {
    const res = searchReportTerms(term, { publishedIds: allPublished, catalogState: "ready" });
    assert.ok(res.terms.some((t) => t.kind === "finding"), `expected finding match for ${term}`);
  }
});

test("fail-closed catalog filtering blocks jumps during loading, 503 error, and article withdrawal", () => {
  // Loading (publishedIds=null) -> fail closed
  const loading = searchReportTerms("MCV", { publishedIds: null, catalogState: "loading" });
  assert.equal(loading.terms[0].code, "MCV");
  assert.equal(loading.terms[0].available, false);
  assert.equal(loading.terms[0].linkState, "loading");
  assert.equal(loading.terms[0].articleId, "");
  assert.equal(loading.terms[0].hash, "");

  // 503 / transport error -> fail closed
  const errored = searchReportTerms("MCV", { publishedIds: null, catalogState: "error" });
  assert.equal(errored.terms[0].available, false);
  assert.equal(errored.terms[0].linkState, "error");
  assert.equal(errored.terms[0].articleId, "");

  const erroredPct = searchReportTerms("PCT", { publishedIds: null, catalogState: "error" });
  assert.equal(erroredPct.ambiguous[0].contexts[0].available, false);
  assert.equal(erroredPct.ambiguous[0].contexts[0].linkState, "error");
  assert.equal(erroredPct.ambiguous[0].contexts[0].href, "");

  // Confirmed catalog without cbc -> withdrawn
  const withdrawn = searchReportTerms("MCV", { publishedIds: new Set(["glucose"]), catalogState: "ready" });
  assert.equal(withdrawn.terms[0].available, false);
  assert.equal(withdrawn.terms[0].linkState, "withdrawn");
  assert.equal(withdrawn.terms[0].articleId, "");
});

test("unknown queries return empty results cleanly", () => {
  const empty = searchReportTerms("不存在的报告词xyz", { publishedIds: new Set(["glucose"]), catalogState: "ready" });
  assert.deepEqual(empty, { ambiguous: [], terms: [] });
});
