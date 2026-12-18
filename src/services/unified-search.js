import { hasNonPositiveResult } from "./search-intent.js";
import { normalizeSearch, topicSearch } from "./search.js";
import {
  AMBIGUOUS_GLOSSARY_TERMS,
  FINDING_ITEMS,
  GLOSSARY_ITEMS,
} from "./glossary.js";

function compactToken(text) {
  return normalizeSearch(text).replace(/[^a-z0-9\u4e00-\u9fff]+/g, "");
}

function slugifyAscii(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

// Known clinical ratio patterns (both operands define the parameter, unlike synonym slashes like "HGB / Hb").
const RATIO_PATTERN = /\b(FEV1\s*\/\s*FVC|A\s*\/\s*G|C\s*\/\s*D|E\s*\/\s*A|f\s*\/\s*t)\b/i;

// Glossary items that describe an entire exam/topic rather than one specific sub-item card.
// They link cleanly to the topic page ("查看对应专题详解") without promising sub-item pinning.
export const WHOLE_TOPIC_GLOSSARY_CODES = new Set([
  "BMD",
  "CBC",
  "ECG / EKG",
  "ECHO / UCG",
  "HBV-DNA",
  "Hp",
  "LDCT",
  "MASLD / NAFLD",
  "OCT",
  "QRS",
]);

// Merged glossary entries whose sub-items live on DIFFERENT metric cards in the article.
// Each target hash MUST match a real HTML id emitted by buildMetricAnchorIds() so both
// exact search and zero-JS native fragment links land on the intended card.
export const SPLIT_CARD_GLOSSARY_TARGETS = {
  "FT3 / FT4": [
    {
      label: "FT3",
      hash: "#metric-ft3",
      matchTokens: ["ft3", "tt3", "游离t3", "游离三碘甲状腺原氨酸", "三碘甲状腺原氨酸"],
    },
    {
      label: "FT4",
      hash: "#metric-ft4",
      matchTokens: ["ft4", "tt4", "游离t4", "游离甲状腺素", "甲状腺素"],
    },
  ],
  "T3 / T4": [
    {
      label: "T3",
      hash: "#metric-ft3",
      matchTokens: ["t3", "tt3", "总t3", "总三碘甲状腺原氨酸", "三碘甲状腺原氨酸"],
    },
    {
      label: "T4",
      hash: "#metric-ft4",
      matchTokens: ["t4", "tt4", "总t4", "总甲状腺素", "甲状腺素"],
    },
  ],
  "TPOAb / TgAb": [
    {
      label: "TPOAb",
      hash: "#metric-tpoab",
      matchTokens: ["tpoab", "tpo", "抗甲状腺过氧化物酶抗体", "抗过氧化物酶抗体", "过氧化物酶抗体"],
    },
    {
      label: "TgAb",
      hash: "#metric-tgab",
      matchTokens: ["tgab", "抗甲状腺球蛋白抗体", "抗球蛋白抗体", "球蛋白抗体"],
    },
  ],
  "tPSA / fPSA": [
    {
      label: "tPSA",
      hash: "#metric-tpsa",
      matchTokens: ["tpsa", "总psa", "总前列腺特异性抗原"],
    },
    {
      label: "fPSA",
      hash: "#metric-fpsa",
      matchTokens: ["fpsa", "游离psa", "游离前列腺特异性抗原"],
    },
  ],
};

// Explicit, test-verified real HTML anchor targets emitted by buildMetricAnchorIds().
// Every single hash here MUST match an exact id={anchorId} in SSR HTML so links work
// identically with or without JavaScript.
export const EXPLICIT_GLOSSARY_ANCHORS = {
  "FEV1/FVC": "#metric-fev1-fvc",
  "FEF25-75%": "#metric-pef",
  "C/D": "#metric-c-d",
  "E/A": "#metric-e-a",
  "A/G": "#metric-tp",
  SBP: "#metric-row-1",
  DBP: "#metric-row-2",
  UA: "#metric-row-1",
  SUA: "#metric-row-1",
  "VD / 25-OH-D": "#metric-25-oh-d",
  "T-Score / Z-Score": "#metric-row-2",
  "GGO / GGN": "#metric-row-1",
  BPH: "#metric-row-1",
  RBBB: "#metric-row-4",
  "ASC-US": "#metric-tct",
  NILM: "#metric-tct",
  "ApoB / ApoA1": "#metric-non-hdl-c",
  "BASO%": "#metric-eos",
  "BI-RADS": "#metric-row-3",
  "CA72-4": "#metric-ca15-3",
  "CYFRA21-1": "#metric-nse",
  "Ferritin / SF": "#metric-sf",
  FOBT: "#metric-gfobt",
  GLO: "#metric-tp",
  HBeAb: "#metric-hbeag",
  HPV: "#metric-row-2",
  IBIL: "#metric-dbil",
  "Lp(a)": "#metric-row-6",
  "MPV / PCT": "#metric-plt",
  NIT: "#metric-leu",
  PSA: "#metric-scc",
  "ST-T": "#metric-row-5",
};

// Base deterministic anchor ID for a single metric card inside ReportPanelTable.
// Distinguishes clinical ratios (e.g. "FEV1 / FVC 比值" -> "metric-fev1-fvc", "C/D" -> "metric-c-d")
// from synonym slashes (e.g. "HGB / Hb" -> "metric-hgb").
export function metricAnchorId(name, index = 0) {
  const raw = String(name || "");
  const paren = raw.match(/[（(]([^）)]+)[）)]/);
  const candidate = paren ? paren[1] : raw;

  // 1. Special numeric-prefixed vitamin D code: 25(OH)D
  if (/25\s*\(\s*OH\s*\)\s*D/i.test(raw)) {
    return "metric-25-oh-d";
  }

  // 2. Preserve clinical ratio pairs (do NOT truncate at "/")
  const ratioMatch = candidate.match(RATIO_PATTERN);
  if (ratioMatch) {
    const slug = slugifyAscii(ratioMatch[1]);
    if (slug) return `metric-${slug}`;
  }
  if (/比值|比$/.test(candidate)) {
    const genericRatio = candidate.match(/([A-Za-z][A-Za-z0-9]*)\s*\/\s*([A-Za-z][A-Za-z0-9]*)/);
    if (genericRatio) {
      const slug = slugifyAscii(`${genericRatio[1]}-${genericRatio[2]}`);
      if (slug) return `metric-${slug}`;
    }
  }

  // 3. First parenthesized Latin abbreviation (excluding standalone single-letter "T 值" / "Z 值" prose outside parens)
  if (paren) {
    const codeMatch = candidate.match(/[A-Za-z][A-Za-z0-9\-/]+/);
    if (codeMatch) {
      const primary = codeMatch[0].split("/")[0];
      const slug = slugifyAscii(primary);
      if (slug) return `metric-${slug}`;
    }
  }

  return `metric-row-${index + 1}`;
}

// Guarantees 100% unique anchor IDs across all metrics in an article.
export function buildMetricAnchorIds(metrics = []) {
  const used = new Map();
  return (metrics || []).map((item, idx) => {
    const base = metricAnchorId(item?.name, idx);
    const count = used.get(base) || 0;
    used.set(base, count + 1);
    return count === 0 ? base : `${base}-${count + 1}`;
  });
}

// Match only within the current article. Printed labels can be shorter than
// a metric heading, e.g. 白细胞（WBC） and 白细胞总数（WBC）.
export function reportRowAnchor(row, metrics, anchors = buildMetricAnchorIds(metrics)) {
  const label = row.split("（")[0].trim();
  const codes = row.match(/（(.+)）$/)?.[1] || row;
  const tokens = codes.split(/\s+\/\s+/);
  const hasCodes = tokens.every(token => /^[a-z][a-z0-9()#%\-/]+$/i.test(token));
  const indices = [];
  metrics.forEach(({ name }, index) => {
    const heading = name.split("（")[0].trim();
    const metricCodes = name.split(/[\s（）、，与]+/);
    if (heading === label || (hasCodes && tokens.every(code => metricCodes.includes(code)))) {
      indices.push(index);
    }
  });
  return indices.length === 1 ? anchors[indices[0]] : null;
}

// Resolves one or more verified real HTML anchor targets for a glossary code,
// optionally narrowed by the user's actual search query when a merged entry spans
// multiple independent cards (e.g. FT3/FT4, T3/T4, TPOAb/TgAb, tPSA/fPSA).
export function resolveGlossaryTargets(code, rawQuery = "") {
  const key = String(code || "").trim();
  if (!key || WHOLE_TOPIC_GLOSSARY_CODES.has(key)) return [];

  const splitTargets = SPLIT_CARD_GLOSSARY_TARGETS[key];
  if (splitTargets) {
    const compact = compactToken(rawQuery);
    if (compact) {
      const exactMatches = splitTargets.filter((target) =>
        target.matchTokens.some((tok) => compactToken(tok) === compact),
      );
      if (exactMatches.length === 1) {
        return [{ label: exactMatches[0].label, hash: exactMatches[0].hash }];
      }
      if (compact.length >= 2) {
        const fuzzyMatches = splitTargets.filter((target) =>
          target.matchTokens.some((tok) => {
            const ct = compactToken(tok);
            return ct.includes(compact) || compact.includes(ct);
          }),
        );
        if (fuzzyMatches.length === 1) {
          return [{ label: fuzzyMatches[0].label, hash: fuzzyMatches[0].hash }];
        }
      }
    }
    return splitTargets.map(({ label, hash }) => ({ label, hash }));
  }

  if (Object.prototype.hasOwnProperty.call(EXPLICIT_GLOSSARY_ANCHORS, key)) {
    return [{ label: key, hash: EXPLICIT_GLOSSARY_ANCHORS[key] }];
  }
  const ratioMatch = key.match(RATIO_PATTERN);
  if (ratioMatch) {
    const slug = slugifyAscii(ratioMatch[1]);
    return slug ? [{ label: key, hash: `#metric-${slug}` }] : [];
  }
  const slug = slugifyAscii(key.split("/")[0]);
  return slug ? [{ label: key, hash: `#metric-${slug}` }] : [];
}

// Returns the single verified sub-item hash for a glossary code (narrowed by optional query),
// or "" if the code represents a whole topic or resolves ambiguously to multiple independent cards.
export function glossaryMetricHash(code, rawQuery = "") {
  const targets = resolveGlossaryTargets(code, rawQuery);
  return targets.length === 1 ? targets[0].hash : "";
}

// Resolves a #metric-... hash to a metric index inside a ReportPanelTable list.
export function findMetricIndexForHash(metrics, hash) {
  if (!Array.isArray(metrics) || !metrics.length || !hash) return -1;
  const clean = String(hash).replace(/^#/, "").trim().toLowerCase();
  if (!clean.startsWith("metric-")) return -1;

  // 1. Exact deterministic anchor ID match (unique across the article)
  const anchors = buildMetricAnchorIds(metrics);
  const exact = anchors.indexOf(clean);
  if (exact >= 0) return exact;

  // 2. Exact token match inside parenthesized/slash-delimited abbreviations
  // (e.g. #metric-pct matches "PLT / MPV / PCT / PDW" without confusing "fev1" with "fev1-fvc")
  const token = clean.slice("metric-".length).replace(/[^a-z0-9]+/g, "");
  if (!token) return -1;
  const exactTokenIdx = metrics.findIndex((item) => {
    const tokens = String(item.name || "")
      .split(/[\s/、，,（()）:：]+/)
      .map((part) => compactToken(part))
      .filter(Boolean);
    return tokens.includes(token);
  });
  if (exactTokenIdx >= 0) return exactTokenIdx;

  // 3. Substring fallback only when no exact token exists and token is >= 3 chars
  if (token.length < 3) return -1;
  return metrics.findIndex((item) => compactToken(item.name).includes(token));
}

// Fail-closed catalog availability check:
// ONLY returns available=true when publishedIds is a confirmed Set containing articleId
// and catalogState === "ready". While loading or after 503/network failure, jumps stay disabled.
export function resolveLinkAvailability(articleId, { publishedIds = null, catalogState } = {}) {
  if (!articleId) return { available: false, linkState: "none" };
  const state = catalogState || (publishedIds instanceof Set ? "ready" : "loading");
  if (state === "error") return { available: false, linkState: "error" };
  if (state !== "ready" || !(publishedIds instanceof Set)) {
    return { available: false, linkState: "loading" };
  }
  if (publishedIds.has(articleId)) return { available: true, linkState: "ready" };
  return { available: false, linkState: "withdrawn" };
}

// Unified report-term lookup over:
// 1. Multi-meaning ambiguous abbreviations (e.g. PCT, RBC, WBC, PR) -> requires context choice
// 2. Exact / alias glossary abbreviations (110 entries) -> verified sub-item anchor or whole-topic link
// 3. Report conclusion phrases (26 entries) -> plain explanation + topic link
// Strictly fail-closed when catalog is loading or unavailable (error).
export function searchReportTerms(rawQuery, { publishedIds = null, catalogState, limit = 4 } = {}) {
  const norm = normalizeSearch(rawQuery);
  const compact = compactToken(rawQuery);
  if (!norm || !compact) return { ambiguous: [], terms: [] };

  const { needle, expanded, test } = topicSearch(rawQuery);
  const lookup = expanded && needle.length >= 2 ? needle : compact;
  const effectiveState = catalogState || (publishedIds instanceof Set ? "ready" : "loading");

  // 1. Multi-meaning disambiguation check
  const ambiguous = AMBIGUOUS_GLOSSARY_TERMS.filter((entry) => {
    const codeNorm = compactToken(entry.code);
    if (lookup === codeNorm) return true;
    return entry.aliases.some((alias) => lookup === compactToken(alias));
  }).map((entry) => ({
    ...entry,
    contexts: entry.contexts.map((ctx) => {
      const { available, linkState } = resolveLinkAvailability(ctx.articleId, {
        publishedIds,
        catalogState: effectiveState,
      });
      const hash = available ? (ctx.metricAnchor || "") : "";
      const isSubItem = Boolean(available && hash);
      return {
        ...ctx,
        available,
        linkState,
        isSubItem,
        href: available ? `/article/${ctx.articleId}${hash}` : "",
        hash,
      };
    }),
  }));

  // Never let an alias (e.g. GLU → FPG) compete with a specimen choice.
  if (ambiguous.length) return { ambiguous, terms: [] };

  // 2. Glossary abbreviations + Report conclusion phrases ranked by exactness
  const scored = [];

  for (const item of GLOSSARY_ITEMS) {
    const codeCompact = compactToken(item.code);
    const codeParts = item.code.split("/").map((p) => compactToken(p)).filter(Boolean);
    const zhCompact = compactToken(item.zh);
    const enCompact = compactToken(item.en);
    const aliasTokens = (item.aliases || "").split(/\s+/).map(compactToken).filter(Boolean);

    let score = 0;
    let matchReason = "";
    const exactCode = codeCompact === compact || (!RATIO_PATTERN.test(item.code) && codeParts.includes(compact));
    const testName = test === item && !exactCode && zhCompact !== compact;
    if (exactCode) {
      score = 100;
      matchReason = "精确缩写";
    } else if (zhCompact === compact) {
      score = 92;
      matchReason = "精确中文名";
    } else if (testName || (lookup !== compact && aliasTokens.includes(lookup))) {
      score = testName ? 91 : 74;
      matchReason = "相关检查，未判断结果";
    } else if (aliasTokens.includes(compact)) {
      score = zhCompact.includes(compact) ? 91 : 90;
      matchReason = "相关别名";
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
      const { available, linkState } = resolveLinkAvailability(item.articleId, {
        publishedIds,
        catalogState: effectiveState,
      });
      const resolvedTargets = available ? resolveGlossaryTargets(item.code, lookup) : [];
      const hash = resolvedTargets.length === 1 ? resolvedTargets[0].hash : "";
      const targetLabel = resolvedTargets.length === 1 ? resolvedTargets[0].label : item.code;
      const isSubItem = Boolean(available && resolvedTargets.length > 0);
      scored.push({
        score,
        exact: exactCode || zhCompact === compact,
        testName,
        kind: "glossary",
        key: `glossary:${item.code}`,
        code: item.code,
        title: item.zh,
        subtitle: item.en,
        summary: item.summary,
        badge: "报告缩写",
        matchReason,
        articleId: available ? item.articleId : "",
        hash,
        targetLabel,
        targets: resolvedTargets,
        isSubItem,
        available,
        linkState,
      });
    }
  }

  // Symbols such as ± and + are part of the published finding.
  const findingQuery = String(rawQuery).normalize("NFKC").replace(/\s/g, "").toLowerCase();
  const negative = hasNonPositiveResult(rawQuery);
  for (const finding of negative ? [] : FINDING_ITEMS) {
    const termCompact = compactToken(finding.term);
    const aliasTokens = (finding.aliases || "").split(/\s+/).map(compactToken).filter(Boolean);
    const summaryCompact = compactToken(`${finding.summary} ${finding.note || ""}`);

    let score = 0;
    let matchReason = "";
    const exact = finding.term.normalize("NFKC").replace(/\s/g, "").toLowerCase() === findingQuery;
    if (exact) {
      score = 98;
      matchReason = "精确结论词";
    } else if (aliasTokens.includes(compact)) {
      score = 88;
      matchReason = "相关词，需核对原文";
    } else if (compact.length >= 2 && (termCompact.includes(compact) || aliasTokens.some((t) => t.includes(compact)))) {
      score = 84;
      matchReason = "高频结论词";
    } else if (compact.length >= 3 && summaryCompact.includes(compact)) {
      score = 52;
      matchReason = "结论释义匹配";
    }

    if (score > 0) {
      const { available, linkState } = resolveLinkAvailability(finding.articleId, {
        publishedIds,
        catalogState: effectiveState,
      });
      scored.push({
        score,
        exact,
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
        isSubItem: false,
        available,
        linkState,
      });
    }
  }

  scored.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title, "zh-CN"));

  return {
    ambiguous,
    terms: scored.slice(0, limit),
  };
}
