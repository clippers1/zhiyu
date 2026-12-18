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
  reportRowAnchor,
  resolveGlossaryTargets,
  searchReportTerms,
  WHOLE_TOPIC_GLOSSARY_CODES,
} from "../src/services/unified-search.js";

test("a related finding is never marked as a direct report result", () => {
  const terms = query => searchReportTerms(query).terms;
  assert.equal(terms("肾囊肿")[0].title, "单纯性囊肿");
  assert.equal(terms("肾囊肿")[0].exact, false);
  assert.equal(terms("单纯性囊肿")[0].exact, true);
  assert.equal(terms("尿隐血").some(item => item.exact), false);
  assert.equal(terms("尿隐血（± / +）")[0].exact, true);
  assert.equal(terms("ＨｂＡ１ｃ")[0].exact, true);
  assert.equal(terms("血糖").some(item => item.exact), false);
  assert.equal(terms("FEV1").find(item => item.code === "FEV1/FVC").exact, false);
  assert.equal(terms("肌酐")[0].code, "CREA / Cr");
});

test("questions distinguish named metrics, general topics and ambiguous specimens", () => {
  const publishedIds = new Set(["thyroid-function", "cbc", "liver-function", "lung-nodule"]);
  const search = query => searchReportTerms(query, { publishedIds });
  for (const [query, hash] of [
    ["ALT 偏高怎么办", "#metric-alt"], ["谷丙转氨酶偏高", "#metric-alt"],
    ["血红蛋白偏低", "#metric-hgb"], ["FT4偏高是什么意思", "#metric-ft4"],
  ]) {
    const [metric] = search(query).terms;
    assert.equal(metric.testName, true, query);
    assert.equal(metric.exact, false, query);
    assert.equal(metric.hash, hash, query);
  }
  for (const query of ["肺结节严重吗", "血糖高怎么办", "转氨酶高"]) {
    assert.ok(!search(query).terms.some(t => t.testName || t.exact), query);
  }
  for (const query of ["OB弱阳性", "GLU正常吗", "PCT偏高怎么办"]) {
    const result = search(query);
    assert.equal(result.ambiguous[0]?.contexts.length, 2, query);
    assert.deepEqual(result.terms, [], query);
  }
  for (const query of ["尿隐血（-）", "未见颈动脉斑块", "便潜血阴性"]) {
    assert.ok(!search(query).terms.some(term => term.kind === "finding"), query);
  }
});

test("printed names only link to uniquely matching report cards", async () => {
  const articles = await loadAllIndicatorArticles();
  assert.equal(reportRowAnchor("白细胞（WBC）", articles.get("cbc").metrics), "metric-wbc");
  assert.equal(reportRowAnchor("血小板（PLT / MPV）", articles.get("cbc").metrics), "metric-plt");
  assert.equal(reportRowAnchor("C 反应蛋白（CRP）", articles.get("hcy-crp").metrics), "metric-crp");
  assert.equal(reportRowAnchor("一秒率（FEV1/FVC）", articles.get("spirometry").metrics), "metric-fev1-fvc");
  assert.equal(reportRowAnchor("尿沉渣镜检", articles.get("urinalysis").metrics), null);
  assert.equal(reportRowAnchor("白细胞（WBC）", [{ name: "A（WBC）" }, { name: "B（WBC）" }]), null);
});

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

test("all 110 glossary entries emit ONLY exact real SSR HTML id anchors or explicit whole-topic fallbacks", async () => {
  const articles = await loadAllIndicatorArticles();
  const allPublished = new Set(articles.keys());

  for (const item of GLOSSARY_ITEMS) {
    const art = articles.get(item.articleId);
    assert.ok(art, `Glossary item ${item.code} points to unknown article ${item.articleId}`);
    const realHtmlIds = buildMetricAnchorIds(art.metrics || []);
    const targets = resolveGlossaryTargets(item.code);

    if (targets.length === 0) {
      assert.ok(
        WHOLE_TOPIC_GLOSSARY_CODES.has(item.code),
        `Unexpected empty target list for ${item.code}`,
      );
      continue;
    }

    for (const target of targets) {
      assert.ok(target.hash.startsWith("#metric-"), `Invalid hash ${target.hash} for ${item.code}`);
      const rawId = target.hash.slice(1);
      assert.ok(
        realHtmlIds.includes(rawId),
        `Glossary ${item.code} (${target.label}) emitted ${target.hash}, which is NOT a real HTML id in ${item.articleId} (real ids: ${realHtmlIds.join(", ")})`,
      );
    }
  }

  // Whole-topic code (CBC) must mark isSubItem=false and empty hash
  const cbcRes = searchReportTerms("CBC", { publishedIds: allPublished, catalogState: "ready" });
  assert.equal(cbcRes.terms[0].code, "CBC");
  assert.equal(cbcRes.terms[0].available, true);
  assert.equal(cbcRes.terms[0].isSubItem, false);
  assert.equal(cbcRes.terms[0].hash, "");

  // Spot-check previously mismatched entries resolve to exact real HTML IDs AND correct card meaning
  const realIdChecks = [
    ["MPV / PCT", "cbc", "#metric-plt", /血小板.*MPV/],
    ["BASO%", "cbc", "#metric-eos", /嗜碱性粒细胞|BASO/],
    ["BI-RADS", "breast-ultrasound", "#metric-row-3", /BI-RADS/],
    ["Lp(a)", "lipids", "#metric-row-6", /Lp\(a\)/],
    ["ApoB / ApoA1", "lipids", "#metric-non-hdl-c", /ApoA1.*ApoB|载脂蛋白/],
    ["Ferritin / SF", "vitamin-d-ferritin", "#metric-sf", /铁蛋白/],
    ["FOBT", "stool-fobt", "#metric-gfobt", /便潜血/],
    ["GLO", "liver-function", "#metric-tp", /球蛋白/],
    ["IBIL", "liver-function", "#metric-dbil", /间接胆红素/],
    ["HBeAb", "hepatitis-b", "#metric-hbeag", /HBeAb/],
    ["HPV", "cervical-screening", "#metric-row-2", /HPV/],
    ["NIT", "urinalysis", "#metric-leu", /亚硝酸盐|NIT/],
    ["PSA", "tumor-markers", "#metric-scc", /PSA/],
    ["ST-T", "ecg", "#metric-row-5", /ST-T/],
    ["CA72-4", "tumor-markers", "#metric-ca15-3", /CA72-4/],
    ["CYFRA21-1", "tumor-markers", "#metric-nse", /CYFRA21-1/],
    ["SBP", "pressure", "#metric-row-1", /收缩压/],
    ["DBP", "pressure", "#metric-row-2", /舒张压/],
    ["UA", "uric-acid", "#metric-row-1", /尿酸/],
  ];
  for (const [code, articleId, expectedHash, expectedCardRe] of realIdChecks) {
    const art = articles.get(articleId);
    const ids = buildMetricAnchorIds(art.metrics);
    const targets = resolveGlossaryTargets(code);
    assert.equal(targets.length, 1, `${code}: expected single target`);
    assert.equal(targets[0].hash, expectedHash, `${code}: expected real HTML hash ${expectedHash}`);
    const idx = ids.indexOf(expectedHash.slice(1));
    assert.ok(idx >= 0, `${code}: ${expectedHash} missing from ${articleId} real HTML IDs`);
    assert.match(art.metrics[idx].name, expectedCardRe, `${code}: landed on wrong metric card "${art.metrics[idx].name}"`);
  }
});

test("split-card merged entries route FT3/FT4, T3/T4, TPOAb/TgAb and tPSA/fPSA to their exact distinct cards", async () => {
  const articles = await loadAllIndicatorArticles();
  const allPublished = new Set(articles.keys());

  const exactCases = [
    ["FT3", "thyroid-function", "#metric-ft3", "FT3", /游离三碘甲状腺原氨酸|FT3/],
    ["ft3", "thyroid-function", "#metric-ft3", "FT3", /游离三碘甲状腺原氨酸|FT3/],
    ["FT4", "thyroid-function", "#metric-ft4", "FT4", /游离甲状腺素|FT4/],
    ["ＦＴ４", "thyroid-function", "#metric-ft4", "FT4", /游离甲状腺素|FT4/],
    ["游离甲状腺素", "thyroid-function", "#metric-ft4", "FT4", /游离甲状腺素|FT4/],
    ["游离三碘甲状腺原氨酸", "thyroid-function", "#metric-ft3", "FT3", /游离三碘甲状腺原氨酸|FT3/],
    ["TPOAb", "thyroid-function", "#metric-tpoab", "TPOAb", /抗甲状腺过氧化物酶抗体|TPOAb/],
    ["抗甲状腺过氧化物酶抗体", "thyroid-function", "#metric-tpoab", "TPOAb", /抗甲状腺过氧化物酶抗体|TPOAb/],
    ["TgAb", "thyroid-function", "#metric-tgab", "TgAb", /抗甲状腺球蛋白抗体|TgAb/],
    ["ｔｇａｂ", "thyroid-function", "#metric-tgab", "TgAb", /抗甲状腺球蛋白抗体|TgAb/],
    ["抗甲状腺球蛋白抗体", "thyroid-function", "#metric-tgab", "TgAb", /抗甲状腺球蛋白抗体|TgAb/],
    ["T3", "thyroid-function", "#metric-ft3", "T3", /TT3|T3/],
    ["T4", "thyroid-function", "#metric-ft4", "T4", /TT4|甲状腺素/],
    ["总甲状腺素", "thyroid-function", "#metric-ft4", "T4", /TT4|甲状腺素/],
    ["tPSA", "prostate-check", "#metric-tpsa", "tPSA", /总前列腺特异性抗原|tPSA/],
    ["fPSA", "prostate-check", "#metric-fpsa", "fPSA", /游离 PSA|fPSA/],
    ["游离PSA", "prostate-check", "#metric-fpsa", "fPSA", /游离 PSA|fPSA/],
  ];

  for (const [query, articleId, expectedHash, expectedLabel, expectedCardRe] of exactCases) {
    const res = searchReportTerms(query, { publishedIds: allPublished, catalogState: "ready" });
    assert.ok(res.terms.length > 0, `No term match for "${query}"`);
    const top = res.terms[0];
    assert.equal(top.articleId, articleId, `Query "${query}" routed to wrong article ${top.articleId}`);
    assert.equal(top.hash, expectedHash, `Query "${query}" routed to ${top.hash}, expected ${expectedHash}`);
    assert.equal(top.targetLabel, expectedLabel, `Query "${query}" targetLabel mismatch`);
    assert.equal(top.targets.length, 1, `Query "${query}" should narrow to 1 exact target`);

    const art = articles.get(articleId);
    const ids = buildMetricAnchorIds(art.metrics);
    const cardIdx = ids.indexOf(expectedHash.slice(1));
    assert.ok(cardIdx >= 0, `${expectedHash} missing from real HTML IDs of ${articleId}`);
    assert.match(
      art.metrics[cardIdx].name,
      expectedCardRe,
      `Query "${query}" landed on "${art.metrics[cardIdx].name}" which does not match ${expectedCardRe}`,
    );
  }

  // Querying a whole merged code offers BOTH verified sub-item targets rather than misdirecting to only the first
  const wholePair = searchReportTerms("FT3 / FT4", { publishedIds: allPublished, catalogState: "ready" });
  assert.deepEqual(
    wholePair.terms[0].targets.map((t) => t.hash),
    ["#metric-ft3", "#metric-ft4"],
  );
  const antibodyPair = searchReportTerms("TPOAb / TgAb", { publishedIds: allPublished, catalogState: "ready" });
  assert.deepEqual(
    antibodyPair.terms[0].targets.map((t) => t.hash),
    ["#metric-tpoab", "#metric-tgab"],
  );
});

test("all ambiguous abbreviation contexts point to exact real HTML id anchors (including Urinalysis RBC/WBC)", async () => {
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
        const realIds = buildMetricAnchorIds(art.metrics || []);
        assert.ok(
          realIds.includes(ctx.hash.slice(1)),
          `Ambiguous ${amb.code} [${ctx.context}] hash ${ctx.hash} is not a real HTML id in ${ctx.articleId}`,
        );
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
  const loading = searchReportTerms("MCV", { publishedIds: null, catalogState: "loading" });
  assert.equal(loading.terms[0].code, "MCV");
  assert.equal(loading.terms[0].available, false);
  assert.equal(loading.terms[0].linkState, "loading");
  assert.equal(loading.terms[0].articleId, "");
  assert.equal(loading.terms[0].hash, "");

  const errored = searchReportTerms("MCV", { publishedIds: null, catalogState: "error" });
  assert.equal(errored.terms[0].available, false);
  assert.equal(errored.terms[0].linkState, "error");
  assert.equal(errored.terms[0].articleId, "");

  const erroredPct = searchReportTerms("PCT", { publishedIds: null, catalogState: "error" });
  assert.equal(erroredPct.ambiguous[0].contexts[0].available, false);
  assert.equal(erroredPct.ambiguous[0].contexts[0].linkState, "error");
  assert.equal(erroredPct.ambiguous[0].contexts[0].href, "");

  const withdrawn = searchReportTerms("MCV", { publishedIds: new Set(["glucose"]), catalogState: "ready" });
  assert.equal(withdrawn.terms[0].available, false);
  assert.equal(withdrawn.terms[0].linkState, "withdrawn");
  assert.equal(withdrawn.terms[0].articleId, "");
});

test("unknown queries return empty results cleanly", () => {
  const empty = searchReportTerms("不存在的报告词xyz", { publishedIds: new Set(["glucose"]), catalogState: "ready" });
  assert.deepEqual(empty, { ambiguous: [], terms: [] });
});
