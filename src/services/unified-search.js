import { normalizeSearch } from "./search.js";
import {
  AMBIGUOUS_GLOSSARY_TERMS,
  FINDING_ITEMS,
  GLOSSARY_ITEMS,
} from "./glossary.js";

function compactToken(text) {
  return normalizeSearch(text).replace(/[^a-z0-9\u4e00-\u9fff]+/g, "");
}

// Deterministic, URL-safe anchor ID for a metric card inside ReportPanelTable.
// Prefers parenthesized ASCII abbreviation (e.g., "平均红细胞体积（MCV）" -> "metric-mcv")
// and falls back to numbered row ID when purely Chinese.
export function metricAnchorId(name, index = 0) {
  const raw = String(name || "");
  const paren = raw.match(/[（(]([^）)]+)[）)]/);
  const candidate = paren ? paren[1] : raw;
  const codeMatch = candidate.match(/[A-Za-z][A-Za-z0-9\-/]+/);
  if (codeMatch) {
    const slug = codeMatch[0]
      .split("/")[0]
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    if (slug) return `metric-${slug}`;
  }
  return `metric-row-${index + 1}`;
}

export function glossaryMetricHash(code) {
  const slug = String(code || "")
    .split("/")[0]
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return slug ? `#metric-${slug}` : "#article-metrics";
}

// Resolves a #metric-... hash to a metric index inside a ReportPanelTable list.
export function findMetricIndexForHash(metrics, hash) {
  if (!Array.isArray(metrics) || !metrics.length || !hash) return -1;
  const clean = String(hash).replace(/^#/, "").trim().toLowerCase();
  if (!clean.startsWith("metric-")) return -1;

  // 1. Exact deterministic ID match
  const exact = metrics.findIndex((item, idx) => metricAnchorId(item.name, idx) === clean);
  if (exact >= 0) return exact;

  // 2. Token fallback (e.g., #metric-pct matches "MPV / PCT", #metric-hba1c matches "HbA1c")
  const token = clean.slice("metric-".length).replace(/[^a-z0-9]+/g, "");
  if (!token) return -1;
  return metrics.findIndex((item) => compactToken(item.name).includes(token));
}

function isAvailable(articleId, publishedIds) {
  if (!articleId) return false;
  if (!publishedIds) return true;
  return publishedIds.has(articleId);
}

// Unified report-term lookup over:
// 1. Multi-meaning ambiguous abbreviations (e.g. PCT, RBC, WBC, PR) -> requires context choice
// 2. Exact / alias glossary abbreviations (110 entries) -> direct sub-item anchor link
// 3. Report conclusion phrases (26 entries) -> plain explanation + topic link
// Respects publishedIds so withdrawn articles never produce dead jumps.
export function searchReportTerms(rawQuery, { publishedIds = null, limit = 4 } = {}) {
  const norm = normalizeSearch(rawQuery);
  const compact = compactToken(rawQuery);
  if (!norm || !compact) return { ambiguous: [], terms: [] };

  // 1. Multi-meaning disambiguation check
  const ambiguous = AMBIGUOUS_GLOSSARY_TERMS.filter((entry) => {
    const codeNorm = compactToken(entry.code);
    if (compact === codeNorm) return true;
    return entry.aliases.some((alias) => compact === compactToken(alias));
  }).map((entry) => ({
    ...entry,
    contexts: entry.contexts.map((ctx) => {
      const available = isAvailable(ctx.articleId, publishedIds);
      const hash = ctx.metricQuery ? glossaryMetricHash(ctx.metricQuery) : "#article-metrics";
      return {
        ...ctx,
        available,
        href: available ? `/article/${ctx.articleId}${hash}` : "",
        hash: available ? hash : "",
      };
    }),
  }));

  const ambiguousCodes = new Set(ambiguous.map((a) => compactToken(a.code)));

  // 2. Glossary abbreviations + Report conclusion phrases ranked by exactness
  const scored = [];

  for (const item of GLOSSARY_ITEMS) {
    const codeCompact = compactToken(item.code);
    const codeParts = item.code.split("/").map((p) => compactToken(p)).filter(Boolean);
    const zhCompact = compactToken(item.zh);
    const enCompact = compactToken(item.en);
    const aliasTokens = (item.aliases || "").split(/\s+/).map(compactToken).filter(Boolean);

    // Skip single-context duplicate if an ambiguous disambiguation card already covers this exact code
    if (ambiguousCodes.has(compact) && (codeCompact === compact || codeParts.includes(compact))) {
      continue;
    }

    let score = 0;
    let matchReason = "";
    if (codeCompact === compact || codeParts.includes(compact)) {
      score = 100;
      matchReason = "精确缩写";
    } else if (zhCompact === compact || aliasTokens.includes(compact)) {
      score = 92;
      matchReason = "精确中文名";
    } else if (compact.length >= 2 && (codeCompact.startsWith(compact) || codeParts.some((p) => p.startsWith(compact)))) {
      score = 78;
      matchReason = "缩写匹配";
    } else if (compact.length >= 2 && (zhCompact.includes(compact) || aliasTokens.some((t) => t.includes(compact)))) {
      score = 70;
      matchReason = "中文名/别名匹配";
    } else if (compact.length >= 3 && enCompact.includes(compact)) {
      score = 60;
      matchReason = "英文全称匹配";
    }

    if (score > 0) {
      const available = isAvailable(item.articleId, publishedIds);
      const hash = glossaryMetricHash(item.code);
      scored.push({
        score,
        kind: "glossary",
        key: `glossary:${item.code}`,
        code: item.code,
        title: item.zh,
        subtitle: item.en,
        summary: item.summary,
        badge: "报告缩写",
        matchReason,
        articleId: available ? item.articleId : "",
        hash: available ? hash : "",
        available,
      });
    }
  }

  for (const finding of FINDING_ITEMS) {
    const termCompact = compactToken(finding.term);
    const aliasTokens = (finding.aliases || "").split(/\s+/).map(compactToken).filter(Boolean);
    const summaryCompact = compactToken(`${finding.summary} ${finding.note || ""}`);

    let score = 0;
    let matchReason = "";
    if (termCompact === compact || aliasTokens.includes(compact)) {
      score = 98;
      matchReason = "精确结论词";
    } else if (compact.length >= 2 && (termCompact.includes(compact) || aliasTokens.some((t) => t.includes(compact)))) {
      score = 84;
      matchReason = "高频结论词";
    } else if (compact.length >= 3 && summaryCompact.includes(compact)) {
      score = 52;
      matchReason = "结论释义匹配";
    }

    if (score > 0) {
      const available = isAvailable(finding.articleId, publishedIds);
      scored.push({
        score,
        kind: "finding",
        key: `finding:${finding.id}`,
        code: finding.tag,
        title: finding.term,
        subtitle: finding.note || "",
        summary: finding.summary,
        badge: "体检结论词",
        matchReason,
        articleId: available ? finding.articleId : "",
        hash: "",
        available,
      });
    }
  }

  scored.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title, "zh-CN"));

  return {
    ambiguous,
    terms: scored.slice(0, limit),
  };
}
