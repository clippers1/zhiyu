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
} from "../src/services/co-reading.js";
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

test("8 foundational terms and 3 comparisons bind to live topic references without forbidden clinical advice", async () => {
  assert.equal(CO_READING_TERMS.length, 8);
  assert.equal(CO_READING_COMPARISONS.length, 3);
  assert.equal(CO_READING_SAMPLES.length, 3);

  const topicMap = await loadPublishedTopicMap();

  for (const term of CO_READING_TERMS) {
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

  for (const comp of CO_READING_COMPARISONS) {
    const topic = topicMap.get(comp.topicId);
    assert.ok(topic, `${comp.id}: missing topic`);
    const refIds = new Set(topic.references.map((r) => r.id));
    for (const sid of comp.sourceIds) {
      assert.ok(refIds.has(sid), `${comp.id}: missing source ${sid}`);
    }
  }

  for (const q of CO_READING_QUESTIONS) {
    assert.doesNotMatch(q.text, /复测还是肠镜/, `${q.id}: forbidden false binary`);
  }
});

test("exact-wording guards warn on partial terms and never substitute unsupported terms", () => {
  const cyst = searchCoReadingTerms("肾囊肿");
  assert.ok(cyst.ambiguousHints.some((h) => h.title.includes("单纯性")));

  const exactCyst = searchCoReadingTerms("单纯性肾囊肿");
  assert.equal(exactCyst.ambiguousHints.length, 0);
  assert.equal(exactCyst.matches.length, 1);
  assert.equal(exactCyst.matches[0].id, "simple-renal-cyst");

  const glucose = searchCoReadingTerms("血糖");
  assert.ok(glucose.ambiguousHints.length >= 1);
  assert.equal(glucose.matches.length, 2);

  const gastritis = searchCoReadingTerms("胃炎");
  assert.ok(gastritis.ambiguousHints.length >= 1);
  assert.equal(gastritis.matches.length, 2);

  const unsupported = searchCoReadingTerms("肝囊肿");
  assert.equal(unsupported.unsupported, true);
  assert.equal(unsupported.matches.length, 0);

  const unsupportedLung = searchCoReadingTerms("肺结节");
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

test("routing, URL building, question cap, and privacy structured-data boundaries", () => {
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
  assert.ok(candidateQuestionsForTerms(["fobt-positive"]).length >= 2);

  // Structured data: null for private ?terms= links, CollectionPage for public /coread
  const privateLd = buildStructuredData(
    { channel: "official", route: { page: "coread", id: "", search: "?terms=fasting-glucose-high" }, canonical: "https://zhiyu.anron.fun/coread" },
    "https://zhiyu.anron.fun"
  );
  assert.equal(privateLd, null);

  const publicLd = buildStructuredData(
    { channel: "official", route: { page: "coread", id: "", search: "" }, canonical: "https://zhiyu.anron.fun/coread" },
    "https://zhiyu.anron.fun"
  );
  assert.ok(publicLd);
  assert.equal(publicLd["@graph"][2]["@type"], "CollectionPage");
});
