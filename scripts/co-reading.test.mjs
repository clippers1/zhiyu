import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import {
  buildCoReadingPath,
  candidateQuestionsForTerms,
  CO_READING_COMPARISONS,
  CO_READING_MAX_QUESTIONS,
  CO_READING_MAX_TERMS,
  CO_READING_QUESTIONS,
  CO_READING_SAMPLES,
  CO_READING_TERMS,
  parseCoReadingParams,
  requiredTopicIdsForTerms,
  resolveCoReadingState,
  searchCoReadingTerms,
  publishedCoReadingCatalog,
  publishedCoReading,
  normalizeCoReadingDraft,
  coReadingTermsByTopic,
  coReadingShare,
} from "../src/services/co-reading.js";
import { validateCoReadingContent } from "../src/services/co-reading-content.js";
import { contentTrust } from "../src/services/content-status.js";
import { coReadingSummary } from "../src/services/co-reading-content.js";
import { parseRoute, routePath } from "../src/services/routes.js";
import { buildStructuredData } from "../src/services/structured-data.js";

async function loadPublishedTopicMap(excludeTopicIds = []) {
  const excluded = new Set(excludeTopicIds);
  const topicIds = requiredTopicIdsForTerms(CO_READING_TERMS.map((t) => t.id));
  const map = new Map();
  for (const id of topicIds) {
    if (excluded.has(id)) continue;
    const raw = await fs.readFile(`public/content/indicator/${id}.json`, "utf8");
    map.set(id, JSON.parse(raw));
  }
  return map;
}

test("search preserves result polarity and separates exact wording from discovery aliases on every entry", async () => {
  const topics = await loadPublishedTopicMap();
  const catalogs = [publishedCoReadingCatalog(topics), { terms: [...topics.values()].flatMap(t => coReadingSummary(t.coReading)) }];
  for (const catalog of catalogs) {
    for (const query of ['空腹血糖正常', '糖化血红蛋白正常', '便潜血阴性', '未见颈动脉斑块', '复杂性肾囊肿']) {
      assert.deepEqual(searchCoReadingTerms(query, catalog).matches, [], query);
    }
    for (const query of ['慢性非萎缩性胃炎', '非萎缩性胃炎', '浅表性胃炎']) {
      assert.deepEqual(searchCoReadingTerms(query, catalog).exactMatches.map(t => t.id), ['chronic-non-atrophic-gastritis']);
    }
    assert.deepEqual(searchCoReadingTerms('萎缩性胃炎', catalog).matches.map(t => t.id), ['chronic-atrophic-gastritis']);
    for (const query of ['肾囊肿', '空腹血糖', 'FPG', 'HbA1c']) {
      const found = searchCoReadingTerms(query, catalog);
      assert.equal(found.exactMatches.length, 0, query);
      assert.ok(found.relatedMatches.length, query);
    }
    assert.equal(searchCoReadingTerms('左肾单纯性囊肿', catalog).exactMatches[0].id, 'simple-renal-cyst');
  }
  assert.equal(parseCoReadingParams('?check=simple-renal-cyst').mode, 'builder');
  assert.deepEqual(parseCoReadingParams('?check=simple-renal-cyst').termIds, []);
});

test("comparison questions need both selected terms and describe hypothetical differences conditionally", async () => {
  const topics = await loadPublishedTopicMap();
  assert.ok(!candidateQuestionsForTerms(['fasting-glucose-high'], topics).some(q => q.id === 'q-glucose-diff'));
  const pair = ['fasting-glucose-high', 'hba1c-high'];
  assert.match(candidateQuestionsForTerms(pair, topics).find(q => q.id === 'q-glucose-diff').text, /^如果/);
  const single = normalizeCoReadingDraft({ termIds: pair.slice(0, 1), questionIds: ['q-glucose-diff', 'q-glucose-bg'] });
  assert.deepEqual(single.questionIds, ['q-glucose-bg']);
  const shared = resolveCoReadingState({ params: parseCoReadingParams('?terms=fasting-glucose-high&q=q-glucose-diff'), publishedTopicMap: topics });
  assert.deepEqual(shared.selectedQuestions, []);
});

test("responsive figures keep readable labels in publication-owned text and validate panel artwork", async () => {
  const topics = await loadPublishedTopicMap();
  for (const topic of topics.values()) {
    for (const diagram of topic.coReading.diagrams) {
      assert.ok(diagram.panels?.length, diagram.id);
      const visit = node => {
        if (typeof node !== 'object' || !node) return;
        assert.notEqual(node.tag, 'text', 'panel annotations must reflow as text');
        node.children.forEach(visit);
      };
      diagram.panels.forEach(panel => { assert.ok(panel.title && panel.notes.length); visit(panel.svg); });
    }
  }
  const topic = structuredClone(topics.get('glucose'));
  topic.coReading.diagrams[0].panels[0].svg.attrs.onLoad = 'unsafe';
  assert.throws(() => validateCoReadingContent(topic.coReading, topic.id, topic.references), /属性/);
});

test("8 foundational terms and 3 comparisons bind to live topic references without forbidden clinical advice", async () => {
  assert.equal(CO_READING_TERMS.length, 8);
  assert.equal(CO_READING_COMPARISONS.length, 3);
  assert.equal(CO_READING_SAMPLES.length, 3);

  const topicMap = await loadPublishedTopicMap();

  const catalog = publishedCoReadingCatalog(topicMap);
  for (const term of catalog.terms) {
    const topic = topicMap.get(term.topicId);
    assert.ok(topic, `${term.id}: missing backing indicator topic ${term.topicId}`);
    assert.equal(topic.contentRisk, "foundational", `${term.id}: backing topic must be foundational`);
    const refIds = new Set(topic.references.map((r) => r.id));
    assert.ok(term.sourceIds.length >= 2, `${term.id}: must cite at least 2 verified sources`);
    for (const sid of term.sourceIds) {
      assert.ok(refIds.has(sid), `${term.id}: missing source ${sid} in ${term.topicId}.json`);
    }
    const combinedCopy = [
      term.observing,
      term.exactScopeNote,
      ...term.paragraphs,
      term.cannotConclude,
      term.doctorContext,
    ].join("\n");
    assert.doesNotMatch(combinedCopy, /放心|不用担心|没事|复测还是肠镜/, `${term.id}: forbidden reassurance or false binary`);
    assert.doesNotMatch(combinedCopy, /3\s*秒消除恐惧|安心简报|优先挂号/, `${term.id}: forbidden marketing claim`);
  }

  for (const comp of catalog.comparisons) {
    const topic = topicMap.get(comp.topicId);
    assert.ok(topic, `${comp.id}: missing topic`);
    const refIds = new Set(topic.references.map((r) => r.id));
    for (const sid of comp.sourceIds) {
      assert.ok(refIds.has(sid), `${comp.id}: missing source ${sid}`);
    }
  }

  for (const q of [...topicMap.values()].flatMap(t => t.coReading.questions)) {
    assert.doesNotMatch(q.text, /复测还是肠镜/, `${q.id}: forbidden false binary`);
  }
});

test("exact-wording guards warn on partial terms and never substitute unsupported terms", async () => {
  const catalog = publishedCoReadingCatalog(await loadPublishedTopicMap());
  const search = query => searchCoReadingTerms(query, catalog);
  const cyst = search("肾囊肿");
  assert.ok(cyst.ambiguousHints.some((h) => h.title.includes("单纯性")));

  const exactCyst = search("单纯性肾囊肿");
  assert.equal(exactCyst.ambiguousHints.length, 0);
  assert.equal(exactCyst.matches.length, 1);
  assert.equal(exactCyst.matches[0].id, "simple-renal-cyst");

  const glucose = search("血糖");
  assert.ok(glucose.ambiguousHints.length >= 1);
  assert.equal(glucose.matches.length, 2);

  const gastritis = search("胃炎");
  assert.ok(gastritis.ambiguousHints.length >= 1);
  assert.equal(gastritis.matches.length, 2);

  const unsupported = search("肝囊肿");
  assert.equal(unsupported.unsupported, true);
  assert.equal(unsupported.matches.length, 0);

  const unsupportedLung = search("肺结节");
  assert.equal(unsupportedLung.unsupported, true);
  assert.equal(unsupportedLung.matches.length, 0);
});

test("comparison rules: auto on pair, opt-in with reference-only badge on single, none on unrelated pair", async () => {
  const topicMap = await loadPublishedTopicMap();

  // 1. Both terms of a pair -> auto comparison
  const pairParams = parseCoReadingParams("?terms=fasting-glucose-high,hba1c-high");
  const pairState = resolveCoReadingState({ params: pairParams, publishedTopicMap: topicMap });
  assert.equal(pairState.activeTerms.length, 2);
  assert.equal(pairState.comparisons.length, 1);
  assert.equal(pairState.comparisons[0].id, "glucose-window");
  assert.equal(pairState.comparisons[0].bothSelected, true);
  assert.equal(pairState.comparisons[0].referenceOnlyTermId, null);

  // 2. Single term -> NO auto comparison; exposes optional comparison
  const singleParams = parseCoReadingParams("?terms=carotid-plaque");
  const singleState = resolveCoReadingState({ params: singleParams, publishedTopicMap: topicMap });
  assert.equal(singleState.activeTerms.length, 1);
  assert.equal(singleState.comparisons.length, 0);
  assert.equal(singleState.optionalComparisons.length, 1);
  assert.equal(singleState.optionalComparisons[0].id, "carotid-wall");

  // 3. Single term with opt-in compare -> shows comparison with referenceOnlyTermId, activeTerms stays 1
  const optInParams = parseCoReadingParams("?terms=carotid-plaque&compare=carotid-wall");
  const optInState = resolveCoReadingState({ params: optInParams, publishedTopicMap: topicMap });
  assert.equal(optInState.activeTerms.length, 1);
  assert.equal(optInState.comparisons.length, 1);
  assert.equal(optInState.comparisons[0].bothSelected, false);
  assert.equal(optInState.comparisons[0].referenceOnlyTermId, "carotid-imt-thickening");

  // 4. Unrelated pair (simple renal cyst + FOBT positive) -> zero comparisons
  const mixedParams = parseCoReadingParams("?terms=simple-renal-cyst,fobt-positive");
  const mixedState = resolveCoReadingState({ params: mixedParams, publishedTopicMap: topicMap });
  assert.equal(mixedState.activeTerms.length, 2);
  assert.equal(mixedState.comparisons.length, 0);
  assert.equal(mixedState.optionalComparisons.length, 0);
});

test("fail-closed integrity: detects truncated URLs, overflow > 6, withdrawn topics, and catalog errors", async () => {
  const topicMap = await loadPublishedTopicMap();

  // Truncated / invalid URL token
  const truncatedParams = parseCoReadingParams("?terms=fasting-glucose-high,carotid-pl");
  assert.equal(truncatedParams.hasInvalidTokens, true);
  assert.deepEqual(truncatedParams.invalidTermTokens, ["carotid-pl"]);
  const truncatedState = resolveCoReadingState({ params: truncatedParams, publishedTopicMap: topicMap });
  assert.equal(truncatedState.hasIntegrityWarning, true);
  assert.equal(truncatedState.activeTerms.length, 1);

  // Overflow > 6 terms
  const all8 = CO_READING_TERMS.map((t) => t.id).join(",");
  const overflowParams = parseCoReadingParams(`?terms=${all8}`);
  assert.equal(overflowParams.termIds.length, CO_READING_MAX_TERMS);
  assert.equal(overflowParams.overflowTruncated, true);
  assert.equal(overflowParams.hasInvalidTokens, true);

  // Withdrawn backing topic -> never renders withdrawn term, sets integrity alert
  const withdrawnMap = await loadPublishedTopicMap(["urinary-ultrasound"]);
  const withdrawnParams = parseCoReadingParams("?terms=simple-renal-cyst,fobt-positive");
  const withdrawnState = resolveCoReadingState({ params: withdrawnParams, publishedTopicMap: withdrawnMap });
  assert.equal(withdrawnState.activeTerms.length, 1);
  assert.equal(withdrawnState.activeTerms[0].id, "fobt-positive");
  assert.equal(withdrawnState.withdrawnTerms.length, 1);
  assert.equal(withdrawnState.withdrawnTerms[0].id, "simple-renal-cyst");
  assert.equal(withdrawnState.hasIntegrityWarning, true);

  // Catalog failure -> fail-closed
  const errorState = resolveCoReadingState({
    params: parseCoReadingParams("?terms=fasting-glucose-high"),
    publishedTopicMap: new Map(),
    catalogStatus: "error",
  });
  assert.equal(errorState.blockedByCatalogError, true);
  assert.equal(errorState.activeTerms.length, 0);
});

test("routing, URL building, question cap, and privacy structured-data boundaries", async () => {
  assert.deepEqual(parseRoute("/coread"), { page: "coread", id: "" });
  assert.equal(routePath("coread"), "/coread");
  assert.deepEqual(parseRoute("/coread/extra"), { page: "not-found", id: "" });

  const path = buildCoReadingPath({
    termIds: ["fasting-glucose-high", "hba1c-high"],
    compareIds: ["glucose-window"], // auto-triggered on pair, not duplicated in URL
    questionIds: ["q-glucose-diff", "q-glucose-bg", "q-general-past", "q-cyst-detail"],
  });
  assert.equal(path, "/coread?terms=fasting-glucose-high%2Chba1c-high&q=q-glucose-diff%2Cq-glucose-bg%2Cq-general-past");

  const parsed = parseCoReadingParams(path.split("?")[1]);
  assert.equal(parsed.questionIds.length, CO_READING_MAX_QUESTIONS);
  assert.ok(candidateQuestionsForTerms(["fobt-positive"], await loadPublishedTopicMap()).length >= 2);

  // Structured data: null for private ?terms= links, CollectionPage for public /coread
  const privateLd = buildStructuredData(
    { channel: "official", route: { page: "coread", id: "", search: "?terms=fasting-glucose-high" }, canonical: "https://zhiyu.anron.fun/coread" },
    "https://zhiyu.anron.fun"
  );
  assert.equal(privateLd, null);
  for (const search of ['?check=carotid-plaque', '?terms=bad', '?q=q-general-past', '?sample=glucose-window&check=carotid-plaque']) {
    assert.equal(buildStructuredData({ channel: "official", route: { page: "coread", search } }, "https://zhiyu.anron.fun"), null);
  }

  const publicLd = buildStructuredData(
    { channel: "official", route: { page: "coread", id: "", search: "" }, canonical: "https://zhiyu.anron.fun/coread" },
    "https://zhiyu.anron.fun"
  );
  assert.ok(publicLd);
  assert.equal(publicLd["@graph"][2]["@type"], "CollectionPage");
});

test("co-reading requires its own published body and never borrows approval from an older topic", async () => {
  const topics = await loadPublishedTopicMap();
  const topic = topics.get("carotid-ultrasound");
  const { coReading, ...legacy } = topic;
  const params = parseCoReadingParams("?terms=carotid-imt-thickening");
  const resolve = t => resolveCoReadingState({ params, publishedTopicMap: new Map([[t.id, t]]) });
  const oldReviewed = { ...legacy, reviewStatus: "reviewed", review: { name: "Synthetic reviewer" }, version: 100 };
  const old = resolve(oldReviewed);
  assert.equal(old.activeTerms.length, 0);
  assert.equal(old.hasIntegrityWarning, true);
  assert.deepEqual(coReadingTermsByTopic(oldReviewed), []);
  assert.deepEqual(publishedCoReadingCatalog(new Map([[topic.id, oldReviewed]])).terms, []);

  const missingSource = { ...topic, references: topic.references.filter(r => r.id !== "mannheim-imt") };
  assert.equal(resolve(missingSource).activeTerms.length, 0);
  assert.equal(publishedCoReading(missingSource), null);
  assert.throws(() => validateCoReadingContent(missingSource.coReading, topic.id, missingSource.references), /来源/);

  const revision = structuredClone(topic);
  revision.version = 101;
  revision.coReading.terms[0].paragraphs[0] = "Synthetic revised published definition";
  revision.coReading.diagrams[0].caption = "Synthetic revised figure caption";
  assert.equal(resolve(revision).activeTerms[0].paragraphs[0], "Synthetic revised published definition");
  assert.equal(resolve(topic).activeTerms[0].paragraphs[0], coReading.terms[0].paragraphs[0], "rollback must restore the old body");
});

test("trust states are taken from the exact publication carrying the co-reading body", async () => {
  const topics = await loadPublishedTopicMap();
  const topic = topics.get("glucose");
  const params = parseCoReadingParams("?terms=fasting-glucose-high");
  for (const metadata of [
    { publicationBasis: "source-curated", sourceCheck: { checkedAt: "2026-12-10" }, reviewStatus: "pending", demo: false },
    { publicationBasis: "professional-review", reviewStatus: "reviewed", review: { name: "Synthetic reviewer" }, demo: false },
    { publicationBasis: "demo", reviewStatus: "pending", demo: true },
  ]) {
    const published = { ...topic, ...metadata, version: 101, releaseID: 101 };
    const result = resolveCoReadingState({ params, publishedTopicMap: new Map([[topic.id, published]]) });
    assert.deepEqual(contentTrust(result.activeTerms[0]), contentTrust(published));
    assert.equal(result.activeTerms[0].releaseID, 101);
  }
});

test("single-term diagrams exclude the unselected comparison partner before opt-in", async () => {
  const topics = await loadPublishedTopicMap();
  for (const pair of CO_READING_COMPARISONS) {
    for (const selectedId of pair.termIds) {
      const partner = CO_READING_TERMS.find(t => pair.termIds.includes(t.id) && t.id !== selectedId);
      const state = resolveCoReadingState({ params: parseCoReadingParams(`?terms=${selectedId}`), publishedTopicMap: topics });
      const diagram = state.activeTerms[0].diagram;
      assert.ok(diagram);
      assert.equal(state.comparisons.length, 0);
      assert.ok(!JSON.stringify(diagram).includes(partner.term));
      assert.notEqual(diagram.id, pair.id);
      const compared = resolveCoReadingState({ params: parseCoReadingParams(`?terms=${selectedId}&compare=${pair.id}`), publishedTopicMap: topics });
      assert.equal(compared.comparisons[0].referenceOnlyTermId, partner.id);
      assert.equal(compared.comparisons[0].diagram.id, pair.id);
    }
  }
});

test("removing a term cleans orphaned questions and comparisons on every draft path", () => {
  const next = normalizeCoReadingDraft({
    termIds: ["simple-renal-cyst"],
    compareIds: ["glucose-window"],
    questionIds: ["q-glucose-diff", "q-glucose-bg", "q-general-past"],
  });
  assert.deepEqual(next, { termIds: ["simple-renal-cyst"], compareIds: [], questionIds: ["q-general-past"] });
  const empty = normalizeCoReadingDraft({ ...next, termIds: [] });
  assert.deepEqual(empty, { termIds: [], compareIds: [], questionIds: [] });
});

test("published SVG trees reject executable markup and malformed cross-topic references", async () => {
  const topic = (await loadPublishedTopicMap()).get("glucose");
  for (const mutate of [
    c => { c.diagrams[0].svg.attrs.onLoad = "alert(1)"; },
    c => { c.diagrams[0].svg.children.push({ tag: "script", attrs: {}, children: ["alert(1)"] }); },
    c => { c.diagrams[0].svg.attrs.fill = "url(https://example.com/image.svg)"; },
    c => { c.terms[0].topicId = "stool-fobt"; },
    c => { c.questions[0].sourceIds = ["not-a-source"]; },
    c => { delete c.questions.find(q => q.id === 'q-glucose-diff').requiredTermIds; },
  ]) {
    const copy = structuredClone(topic.coReading); mutate(copy);
    assert.throws(() => validateCoReadingContent(copy, topic.id, topic.references));
  }
});

test('comparison queries open only the live public illustration and never select findings', async () => {
  const catalog = publishedCoReadingCatalog(await loadPublishedTopicMap());
  for (const [sampleId, questions] of [
    ['glucose-window', ['空腹血糖和糖化血红蛋白的区别', '血糖正常为什么糖化高', '糖化高空腹正常', '空腹血糖高糖化正常', 'FPG vs HbA1c']],
    ['carotid-wall', ['内中膜增厚和斑块有什么区别', '颈动脉斑块和IMT增厚一样吗']],
    ['gastritis-layer', ['萎缩和非萎缩性胃炎有什么区别', '非萎缩性胃炎和萎缩性胃炎', '浅表性胃炎和萎缩性胃炎一样吗']],
  ]) {
    for (const query of questions) {
      const result = searchCoReadingTerms(query, catalog);
      assert.equal(result.sample?.id, sampleId, query);
      assert.deepEqual(result.matches, []);
      assert.equal(result.unsupported, false);
      assert.ok(!searchCoReadingTerms(query, { ...catalog, samples: [] }).sample);
    }
  }
  for (const query of ['慢性非萎缩性胃炎', '非萎缩性胃炎严重吗', '糖化血红蛋白偏高', '颈动脉斑块', '糖化血红蛋白需要空腹吗',
    '餐后血糖高糖化正常', '随机血糖和糖化有什么区别', '非空腹血糖与糖化', '糖化和平均血糖的关系']) {
    assert.ok(!searchCoReadingTerms(query, catalog).sample, query);
  }
});

test('sharing keeps the meaning of the original selection even when the pair is reversed', async () => {
  const publishedTopicMap = await loadPublishedTopicMap();
  const share = search => coReadingShare(resolveCoReadingState({ params: parseCoReadingParams(search), publishedTopicMap }));
  const sample = share('?sample=glucose-window');
  assert.equal(sample.path, '/coread?sample=glucose-window');
  assert.match(sample.message, /不对应个人报告/);
  assert.doesNotMatch(sample.message, /空腹血糖正常|糖化血红蛋白正常/);
  const one = share('?terms=carotid-plaque&compare=carotid-wall');
  assert.doesNotMatch(one.message, /内中膜增厚/);
  assert.ok(!one.path.includes('carotid-imt-thickening'));
  const pair = share('?terms=carotid-plaque,carotid-imt-thickening');
  assert.ok(pair.path.endsWith('carotid-plaque%2Ccarotid-imt-thickening'));
  assert.doesNotMatch(pair.message, /前者|后者/);
  assert.equal(share('?terms=carotid-plaque,unknown'), null);
  assert.equal(share('?terms=carotid-plaque&q=q-glucose-diff'), null);
});

test('questions and ambiguous shorthand never become exact findings', async () => {
  const catalog = publishedCoReadingCatalog(await loadPublishedTopicMap());
  for (const [query, id] of [
    ['肾囊肿要紧吗', 'simple-renal-cyst'], ['空腹血糖高', 'fasting-glucose-high'],
    ['颈动脉有斑块怎么办', 'carotid-plaque'], ['糖化血红蛋白偏高', 'hba1c-high'],
    ['非萎缩性胃炎严重吗', 'chronic-non-atrophic-gastritis'],
  ]) {
    const result = searchCoReadingTerms(query, catalog);
    assert.deepEqual(result.exactMatches, [], query);
    assert.deepEqual(result.relatedMatches.map(t => t.id), [id], query);
  }
  for (const query of ['血红蛋白', '血红蛋白偏高', 'Hb偏低', 'OB阳性', 'GLU', 'OB', '便潜血（-）', 'FOBT(-)', '血糖正常吗', '未见颈动脉斑块是什么意思', '肝囊肿怎么办', '复杂性肾囊肿怎么办', '空腹血糖6.5偏高吗', '尿隐血阳性']) {
    assert.deepEqual(searchCoReadingTerms(query, catalog).matches, [], query);
  }
});
