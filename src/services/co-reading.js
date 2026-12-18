import { hasNonPositiveResult, searchIntent } from "./search-intent.js";
import { CO_READING_TERMS, CO_READING_COMPARISONS, CO_READING_QUESTIONS, CO_READING_SAMPLES } from "./co-reading-registry.js";
import { validateCoReadingContent } from "./co-reading-content.js";
export { CO_READING_TERMS, CO_READING_COMPARISONS, CO_READING_QUESTIONS, CO_READING_SAMPLES };

// Co-reading ("体检词共读") domain model, exact-wording guards, governance
// binding, and URL/session state helpers.
// Strictly follows docs/family-brief-plan-2026-12.md:
// - 8 independent foundational terms (one choice = one distinct concept)
// - 3 explicit binary comparisons (auto only when both chosen; opt-in otherwise)
// - No diagnostic thresholds, no blanket reassurance, no clinical triage rules
// - Fail-closed publication & withdrawal binding against live topic snapshots

export const CO_READING_MAX_TERMS = 6;
export const CO_READING_MAX_QUESTIONS = 3;
export const CO_READING_STORAGE_KEY = "zhiyu_coread_draft_v1";

export const CO_READING_NOTICE =
  "这里解释本次所选词的意思，不是完整报告，也没有判断个人病情。请结合原报告建议和医生说明理解。";

export const CO_READING_INTEGRITY_WARNING =
  "链接可能不完整，或其中部分词条已下线修订，以下内容未覆盖原链接的全部项目，请结合原报告核对或请发送者重新确认。";

export const CO_READING_PRIVACY_PROMPT =
  "链接包含本次所选体检词，获得链接的人可阅读，也可能继续转发，建议先确认家人愿意分享。";

export const CO_READING_TERM_MAP = new Map(CO_READING_TERMS.map((item) => [item.id, item]));
export const CO_READING_COMPARISON_MAP = new Map(CO_READING_COMPARISONS.map((item) => [item.id, item]));
export const CO_READING_QUESTION_MAP = new Map(CO_READING_QUESTIONS.map((item) => [item.id, item]));
export const CO_READING_SAMPLE_MAP = new Map(CO_READING_SAMPLES.map((item) => [item.id, item]));

function normalizeQuery(value) {
  return String(value || "")
    .normalize("NFKC")
    .trim()
    .toLowerCase()
    .replace(/[\u3000\s\-_/()（）]+/g, "");
}

// A legacy/invalid snapshot has no co-reading content. It cannot borrow definitions
// or approval metadata from the frontend bundle.
const snapshotCache = new WeakMap();
export function publishedCoReading(topic) {
  if (!topic || typeof topic !== "object") return null;
  if (snapshotCache.has(topic)) return snapshotCache.get(topic);
  let content = null;
  try { content = validateCoReadingContent(topic.coReading, topic.id, topic.references); } catch { /* fail closed */ }
  snapshotCache.set(topic, content);
  return content;
}

export function coReadingTermsByTopic(topic) {
  return publishedCoReading(topic)?.terms || [];
}

export function publishedCoReadingCatalog(topicMap = new Map()) {
  const contents = [...topicMap.values()].map(publishedCoReading).filter(Boolean);
  return {
    terms: contents.flatMap(c => c.terms),
    comparisons: contents.flatMap(c => c.comparisons),
    samples: contents.flatMap(c => c.samples),
    hints: contents.flatMap(c => c.hints),
  };
}

export function candidateQuestionsForTerms(termIds = [], topicMap = new Map()) {
  const selected = new Set(termIds), seen = new Set(), result = [];
  for (const topic of topicMap.values()) {
    for (const q of publishedCoReading(topic)?.questions || []) {
      if (!seen.has(q.id) && q.termIds.some(id => selected.has(id)) && (q.requiredTermIds || []).every(id => selected.has(id))) {
        seen.add(q.id); result.push(q);
      }
    }
  }
  return result;
}

// Use the same normalization on every editing surface. This only checks stable
// relationships; medical text always comes from the current published snapshot.
export function normalizeCoReadingDraft(draft = {}) {
  const termIds = [...new Set((Array.isArray(draft.termIds) ? draft.termIds : []).filter(id => CO_READING_TERM_MAP.has(id)))].slice(0, CO_READING_MAX_TERMS);
  const compareIds = [...new Set((Array.isArray(draft.compareIds) ? draft.compareIds : []).filter(id => CO_READING_COMPARISON_MAP.get(id)?.termIds.some(tid => termIds.includes(tid))))];
  const questionIds = [...new Set((Array.isArray(draft.questionIds) ? draft.questionIds : []).filter(id => CO_READING_QUESTION_MAP.get(id)?.termIds.some(tid => termIds.includes(tid)) && (CO_READING_QUESTION_MAP.get(id)?.requiredTermIds || []).every(tid => termIds.includes(tid))))].slice(0, CO_READING_MAX_QUESTIONS);
  return { termIds, compareIds, questionIds };
}

// A catalog entry may be from a legacy release with no public sample.
export function listedCoReadingSamples(items = []) {
  return items.flatMap(item => (item.coReadingSamples || []).filter(sample => {
    const pair = CO_READING_COMPARISON_MAP.get(sample.id);
    return pair?.topicId === item.id && Array.isArray(sample.termIds) && pair.termIds.every(id =>
      sample.termIds.includes(id) && item.coReadingTerms?.some(t => t.id === id && t.topicId === item.id)
    );
  }));
}

// Exact matches must be complete published wordings. A question may suggest
// an illustration or an explicit check, but never adds a report finding.
export function searchCoReadingTerms(rawQuery, { terms = [], hints = [], samples = [] } = {}) {
  const query = String(rawQuery || "").trim();
  const result = { query, matches: [], exactMatches: [], relatedMatches: [], ambiguousHints: [], unsupported: true };
  if (!query) return { ...result, matches: terms, unsupported: false };
  const { sampleId, wording } = searchIntent(query);
  if (sampleId) {
    const sample = samples.find(item => item.id === sampleId && item.termIds.every(id => terms.some(t => t.id === id)));
    return sample ? { ...result, sample, unsupported: false } : result;
  }
  const norm = normalizeQuery(query);
  // Do not erase negative signs, or resolve OB/GLU without a specimen type,
  // even if an older snapshot listed them as aliases.
  if (!norm || hasNonPositiveResult(query) || /[−–—+±↑]|复杂性|分隔|实性/.test(query.normalize("NFKC")) ||
    /^(?:ob|glu)(?![a-z])/.test(norm)) return result;
  const equivalents = term => [term.term, ...(term.exactAliases || [])];
  const exactMatches = terms.filter(item => equivalents(item).some(entry => normalizeQuery(entry) === norm));
  if (exactMatches.length === 1) return { ...result, matches: exactMatches, exactMatches, unsupported: false };

  const key = normalizeQuery(wording).replace(/^高血糖$/, "血糖").replace(/(?:偏高|升高|增高|高)了?$/, "");
  // Hemoglobin alone is a different test from glycated hemoglobin.
  if (key.length < 2 || /^(?:ob|glu|阳性|弱阳性|异常|hb|血红蛋白)$/.test(key)) return result;
  const named = terms.filter(item => equivalents(item).some(entry => normalizeQuery(entry) === normalizeQuery(wording)));
  const relatedMatches = named.length ? named : terms.filter(item =>
    [...equivalents(item), item.examType, item.organ, ...(item.aliases || [])].filter(Boolean)
      .some(entry => normalizeQuery(entry).includes(key))
  );
  const ambiguousHints = hints.filter(hint => hint.candidateIds.some(id => relatedMatches.some(term => term.id === id)));
  return { ...result, matches: relatedMatches, relatedMatches, ambiguousHints, unsupported: relatedMatches.length === 0 };
}

export function coReadingCheckPath(termId) {
  return CO_READING_TERM_MAP.has(termId) ? `/coread?check=${encodeURIComponent(termId)}` : "/coread";
}

function splitCsv(raw) {
  if (typeof raw !== "string") return [];
  const trimmed = raw.trim();
  if (!trimmed) return [];
  return trimmed.split(",").map((part) => part.trim());
}

export function parseCoReadingParams(searchInput = "") {
  const params =
    searchInput instanceof URLSearchParams
      ? searchInput
      : new URLSearchParams(typeof searchInput === "string" ? searchInput.replace(/^\?/, "") : "");

  const keys = [...params.keys()];
  const malformed = keys.some(key => !["terms", "compare", "q", "sample", "check"].includes(key) || !params.get(key)?.trim())
    || new Set(keys).size !== keys.length
    || (params.has("sample") && keys.length > 1)
    || (params.has("check") && (keys.length > 1 || !CO_READING_TERM_MAP.has(params.get("check"))))
    || (!params.has("terms") && (params.has("compare") || params.has("q")));
  const rawSample = (params.get("sample") || "").trim();
  const hasSampleParam = params.has("sample");
  const sample = rawSample ? CO_READING_SAMPLE_MAP.get(rawSample) || null : null;
  const invalidSample = hasSampleParam && !sample;

  const hasTermsParam = params.has("terms");
  const rawTermTokens = splitCsv(params.get("terms") || "");
  const validTerms = [];
  const invalidTermTokens = [];
  const seenTerms = new Set();
  let overflowTruncated = false;

  if (sample) {
    for (const tid of sample.termIds) validTerms.push(tid);
  } else {
    for (const token of rawTermTokens) {
      if (!token) {
        invalidTermTokens.push("(空词项)");
        continue;
      }
      if (!CO_READING_TERM_MAP.has(token)) {
        invalidTermTokens.push(token);
        continue;
      }
      if (seenTerms.has(token)) continue;
      if (validTerms.length >= CO_READING_MAX_TERMS) {
        overflowTruncated = true;
        continue;
      }
      seenTerms.add(token);
      validTerms.push(token);
    }
  }

  const rawCompareTokens = splitCsv(params.get("compare") || "");
  const validCompareIds = [];
  const invalidCompareTokens = [];
  const seenCompare = new Set();
  if (sample) {
    validCompareIds.push(sample.comparisonId);
  } else {
    for (const token of rawCompareTokens) {
      if (!token) {
        invalidCompareTokens.push("(空对照)");
        continue;
      }
      if (!CO_READING_COMPARISON_MAP.has(token)) {
        invalidCompareTokens.push(token);
        continue;
      }
      if (seenCompare.has(token)) continue;
      seenCompare.add(token);
      validCompareIds.push(token);
    }
  }

  const rawQuestionTokens = splitCsv(params.get("q") || "");
  const validQuestionIds = [];
  const invalidQuestionTokens = [];
  const seenQuestions = new Set();
  if (sample) {
    for (const qid of sample.questionIds) validQuestionIds.push(qid);
  } else {
    for (const token of rawQuestionTokens) {
      if (!token) {
        invalidQuestionTokens.push("(空问题)");
        continue;
      }
      if (!CO_READING_QUESTION_MAP.has(token)) {
        invalidQuestionTokens.push(token);
        continue;
      }
      if (seenQuestions.has(token)) continue;
      if (validQuestionIds.length >= CO_READING_MAX_QUESTIONS) {
        overflowTruncated = true;
        continue;
      }
      seenQuestions.add(token);
      validQuestionIds.push(token);
    }
  }

  const hasInvalidTokens =
    malformed || invalidSample ||
    invalidTermTokens.length > 0 ||
    invalidCompareTokens.length > 0 ||
    invalidQuestionTokens.length > 0 ||
    overflowTruncated ||
    (hasTermsParam && rawTermTokens.length === 0);

  const isReaderView = Boolean(hasSampleParam || hasTermsParam || hasInvalidTokens);
  const mode = sample ? "sample" : isReaderView ? "share" : "builder";

  return {
    mode,
    checkTermId: CO_READING_TERM_MAP.has(params.get("check")) ? params.get("check") : null,
    sample,
    termIds: validTerms,
    compareIds: validCompareIds,
    questionIds: validQuestionIds,
    invalidTermTokens,
    invalidCompareTokens,
    invalidQuestionTokens,
    overflowTruncated,
    hasInvalidTokens,
  };
}

export function buildCoReadingPath({ termIds = [], compareIds = [], questionIds = [], sampleId = "" } = {}) {
  const params = new URLSearchParams();
  if (sampleId && CO_READING_SAMPLE_MAP.has(sampleId)) {
    params.set("sample", sampleId);
    return `/coread?${params.toString()}`;
  }
  const cleanTerms = [];
  const seenT = new Set();
  for (const id of termIds) {
    if (CO_READING_TERM_MAP.has(id) && !seenT.has(id) && cleanTerms.length < CO_READING_MAX_TERMS) {
      seenT.add(id);
      cleanTerms.push(id);
    }
  }
  if (!cleanTerms.length) return "/coread";
  params.set("terms", cleanTerms.join(","));

  // Only persist optional single-sided comparisons in URL; both-selected comparisons trigger automatically.
  const termSet = new Set(cleanTerms);
  const cleanCompares = [];
  for (const cid of compareIds) {
    const comp = CO_READING_COMPARISON_MAP.get(cid);
    if (!comp) continue;
    const hitCount = comp.termIds.filter((tid) => termSet.has(tid)).length;
    if (hitCount === 1 && !cleanCompares.includes(cid)) {
      cleanCompares.push(cid);
    }
  }
  if (cleanCompares.length) params.set("compare", cleanCompares.join(","));

  const cleanQuestions = [];
  for (const qid of questionIds) {
    if (CO_READING_QUESTION_MAP.has(qid) && !cleanQuestions.includes(qid) && cleanQuestions.length < CO_READING_MAX_QUESTIONS) {
      cleanQuestions.push(qid);
    }
  }
  if (cleanQuestions.length) params.set("q", cleanQuestions.join(","));

  return `/coread?${params.toString()}`;
}

export function requiredTopicIdsForTerms(termIds = []) {
  const set = new Set();
  for (const tid of termIds) {
    const term = CO_READING_TERM_MAP.get(tid);
    if (term) set.add(term.topicId);
  }
  return [...set];
}

// Fail-closed resolver binding co-reading terms to live published topic records.
// - Never renders a term whose backing topic is withdrawn / 404
// - Never silently drops invalid or withdrawn tokens without surfacing an explicit alert
// - Blocks unverified rendering when the catalog cannot be reached
export function resolveCoReadingState({
  params,
  publishedTopicMap,
  catalogStatus = "ready",
}) {
  const parsed = params || parseCoReadingParams("");
  if (catalogStatus === "error") {
    return {
      mode: parsed.mode,
      sample: parsed.sample,
      catalogStatus: "error",
      blockedByCatalogError: true,
      activeTerms: [],
      withdrawnTerms: [],
      comparisons: [],
      optionalComparisons: [],
      selectedQuestions: [],
      hasIntegrityWarning: parsed.hasInvalidTokens,
      invalidTermTokens: parsed.invalidTermTokens,
      overflowTruncated: parsed.overflowTruncated,
    };
  }

  const liveSample = parsed.sample
    ? publishedCoReadingCatalog(publishedTopicMap).samples.find(sample => sample.id === parsed.sample.id)
    : null;
  const activeTerms = [];
  const withdrawnTerms = [];

  const diagramFor = (content, id) => content.diagrams.find(d => d.id === id);
  for (const tid of parsed.sample && !liveSample ? [] : parsed.termIds) {
    const identity = CO_READING_TERM_MAP.get(tid);
    if (!identity) continue;
    const topic = publishedTopicMap?.get(identity.topicId);
    const content = publishedCoReading(topic);
    const term = content?.terms.find(item => item.id === tid);
    if (!term) {
      if (catalogStatus === "ready") withdrawnTerms.push(identity);
      continue;
    }
    const refMap = new Map(topic.references.map(ref => [ref.id, ref]));
    activeTerms.push({
      ...term,
      diagram: diagramFor(content, term.diagramKey),
      topicTitle: topic.title, topicVersion: topic.version, topicUpdatedAt: topic.updatedAt,
      reviewStatus: topic.reviewStatus || "pending", review: topic.review || null,
      publicationBasis: topic.publicationBasis || null, sourceCheck: topic.sourceCheck || null,
      demo: Boolean(topic.demo), releaseID: topic.releaseID || null,
      references: [...new Set([...term.sourceIds, ...diagramFor(content, term.diagramKey).sourceIds])].map(id => refMap.get(id)),
    });
  }
  const activeTermSet = new Set(activeTerms.map(item => item.id));
  const optedCompareSet = new Set(parsed.compareIds);
  const comparisons = [], optionalComparisons = [];
  for (const topic of publishedTopicMap?.values() || []) {
    const content = publishedCoReading(topic);
    for (const comp of content?.comparisons || []) {
      const [leftId, rightId] = comp.termIds;
      const hasLeft = activeTermSet.has(leftId), hasRight = activeTermSet.has(rightId);
      if (!hasLeft && !hasRight) continue;
      const enriched = {
        ...comp, diagram: diagramFor(content, comp.diagramKey),
        leftTerm: content.terms.find(t => t.id === leftId),
        rightTerm: content.terms.find(t => t.id === rightId),
        hasLeft, hasRight, bothSelected: hasLeft && hasRight,
        referenceOnlyTermId: hasLeft && !hasRight ? rightId : !hasLeft && hasRight ? leftId : null,
        references: [...new Set([...comp.sourceIds, ...diagramFor(content, comp.diagramKey).sourceIds])]
          .map(id => topic.references.find(ref => ref.id === id)),
      };
      if (enriched.bothSelected || optedCompareSet.has(comp.id)) comparisons.push(enriched);
      else optionalComparisons.push(enriched);
    }
  }
  const candidates = candidateQuestionsForTerms([...activeTermSet], publishedTopicMap);
  const questionIds = liveSample?.questionIds || parsed.questionIds;
  const selectedQuestions = questionIds.map(id => candidates.find(q => q.id === id)).filter(Boolean);
  const materials = new Map();
  for (const term of activeTerms) {
    for (const item of publishedCoReading(publishedTopicMap.get(term.topicId)).materials) {
      if (!materials.has(item.id)) materials.set(item.id, item);
    }
  }
  const missingExtras = selectedQuestions.length !== questionIds.length ||
    parsed.compareIds.some(id => !comparisons.some(item => item.id === id));
  return {
    mode: parsed.mode,
    sample: liveSample || (parsed.sample ? { id: parsed.sample.id, title: "科普示例暂未开放", subtitle: "对应内容需重新核对发布。" } : null),
    catalogStatus, blockedByCatalogError: false, activeTerms, withdrawnTerms,
    comparisons, optionalComparisons, selectedQuestions, materials: [...materials.values()],
    hasIntegrityWarning: parsed.hasInvalidTokens || missingExtras || withdrawnTerms.length > 0 || Boolean(parsed.sample && !liveSample),
    invalidTermTokens: parsed.invalidTermTokens, overflowTruncated: parsed.overflowTruncated,
  };
}

// Compose only from the resolved publication. Never include search input,
// the session draft, optional comparison partners or any tracking parameters.
export function coReadingShare(resolved) {
  const { activeTerms, comparisons, sample, selectedQuestions } = resolved;
  if (resolved.hasIntegrityWarning || !activeTerms.length || resolved.catalogStatus !== "ready") return null;
  const path = buildCoReadingPath({
    sampleId: sample?.id,
    termIds: activeTerms.map(t => t.id),
    compareIds: comparisons.map(c => c.id),
    questionIds: selectedQuestions.map(q => q.id),
  });
  const pair = activeTerms.length === 2 && comparisons.find(c => c.bothSelected);
  let text;
  if (sample && pair) {
    text = [sample.subtitle, pair.summary, pair.boundaryNote, "这是一份公开科普示例，不对应个人报告。"];
  } else {
    const title = activeTerms.map(t => t.term).join("、");
    text = [`一起看看这份图解，了解「${title}」的意思。`];
    if (pair) text.push(pair.summary, pair.boundaryNote);
    if (activeTerms.length === 1) text.push(activeTerms[0].observing, activeTerms[0].cannotConclude);
    if (selectedQuestions.length) text.push(`末尾有 ${selectedQuestions.length} 个可以问医生的问题。`);
    text.push("图解只解释所选词，个人情况还要结合原报告和医生的说明。");
  }
  return { path, message: text.join("\n"), isSample: Boolean(sample) };
}

// Session-only staging (§3.1 item 7): NEVER persists to localStorage.
export function loadCoReadingDraft() {
  if (typeof window === "undefined") {
    return { termIds: [], compareIds: [], questionIds: [] };
  }
  try {
    const raw = window.sessionStorage.getItem(CO_READING_STORAGE_KEY);
    if (!raw) return { termIds: [], compareIds: [], questionIds: [] };
    const parsed = JSON.parse(raw);
    return normalizeCoReadingDraft(parsed);
  } catch {
    return { termIds: [], compareIds: [], questionIds: [] };
  }
}

export function saveCoReadingDraft(draft) {
  if (typeof window === "undefined") return;
  try {
    const clean = normalizeCoReadingDraft(draft);
    window.sessionStorage.setItem(CO_READING_STORAGE_KEY, JSON.stringify(clean));
  } catch {
    // Ignore storage quota or privacy-mode errors; keep in-memory state working.
  }
}

export function clearCoReadingDraft() {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(CO_READING_STORAGE_KEY);
  } catch {
    // Ignore storage errors.
  }
}
