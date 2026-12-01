import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  findMetricIndexForHash,
  metricAnchorId,
  searchReportTerms,
} from "../src/services/unified-search.js";

test("exact abbreviations and fullwidth inputs match with direct sub-item anchors", () => {
  const mcv = searchReportTerms("MCV");
  assert.equal(mcv.ambiguous.length, 0);
  assert.ok(mcv.terms.length >= 1);
  assert.equal(mcv.terms[0].code, "MCV");
  assert.equal(mcv.terms[0].articleId, "cbc");
  assert.equal(mcv.terms[0].hash, "#metric-mcv");

  const fullwidth = searchReportTerms("ＭＣＶ");
  assert.equal(fullwidth.terms[0].code, "MCV");
  assert.equal(fullwidth.terms[0].hash, "#metric-mcv");
});

test("multi-meaning abbreviations require context disambiguation (PCT, RBC, WBC, PR)", () => {
  const pct = searchReportTerms("PCT");
  assert.equal(pct.ambiguous.length, 1);
  assert.equal(pct.ambiguous[0].code, "PCT");
  assert.equal(pct.ambiguous[0].contexts.length, 2);
  assert.equal(pct.ambiguous[0].contexts[0].articleId, "cbc");
  assert.equal(pct.ambiguous[0].contexts[0].available, true);
  assert.equal(pct.ambiguous[0].contexts[1].articleId, "");
  assert.equal(pct.ambiguous[0].contexts[1].available, false);

  const rbc = searchReportTerms("RBC");
  assert.equal(rbc.ambiguous.length, 1);
  assert.deepEqual(rbc.ambiguous[0].contexts.map((c) => c.articleId), ["cbc", "urinalysis"]);
});

test("Chinese report conclusion phrases surface cleanly", () => {
  for (const term of ["钙化灶", "窦性心律不齐", "视网膜动脉硬化"]) {
    const res = searchReportTerms(term);
    assert.ok(res.terms.some((t) => t.kind === "finding"), `expected finding match for ${term}`);
  }
});

test("withdrawn articles strip broken jumps while preserving independent glossary meaning", () => {
  const onlyGlucose = new Set(["glucose"]);
  const mcv = searchReportTerms("MCV", { publishedIds: onlyGlucose });
  assert.equal(mcv.terms[0].code, "MCV");
  assert.equal(mcv.terms[0].available, false);
  assert.equal(mcv.terms[0].articleId, "");
  assert.equal(mcv.terms[0].hash, "");

  const pct = searchReportTerms("PCT", { publishedIds: onlyGlucose });
  assert.equal(pct.ambiguous[0].contexts[0].available, false);
  assert.equal(pct.ambiguous[0].contexts[0].href, "");
});

test("metric anchor resolution locates MCV and MPV/PCT inside CBC panel JSON", async () => {
  const cbc = JSON.parse(await readFile("public/content/indicator/cbc.json", "utf8"));
  const mcvIdx = findMetricIndexForHash(cbc.metrics, "#metric-mcv");
  assert.ok(mcvIdx >= 0);
  assert.match(cbc.metrics[mcvIdx].name, /MCV/);
  assert.equal(metricAnchorId(cbc.metrics[mcvIdx].name, mcvIdx), "metric-mcv");

  const pctIdx = findMetricIndexForHash(cbc.metrics, "#metric-pct");
  assert.ok(pctIdx >= 0);
  assert.match(cbc.metrics[pctIdx].name, /PCT/);
});

test("unknown queries return empty results cleanly", () => {
  const empty = searchReportTerms("不存在的报告词xyz");
  assert.deepEqual(empty, { ambiguous: [], terms: [] });
});
