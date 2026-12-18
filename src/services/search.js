import { searchIntent } from "./search-intent.js";
import { AMBIGUOUS_GLOSSARY_TERMS, GLOSSARY_ITEMS } from "./glossary.js";

// Deliberately limited to Latin letters, digits and basic Chinese characters.
// Formatting tolerance is not a medical synonym/diagnosis inference engine.
export function normalizeSearch(value = "") {
  return String(value ?? "").normalize("NFKC").toLowerCase().replace(/[^a-z0-9\u4e00-\u9fff]/g, "");
}

// Only the printed name and code identify a test. Discovery aliases can
// describe a whole topic, e.g. 肺结节 is an alias for both LDCT and GGO.
const testsByName = new Map();
for (const test of GLOSSARY_ITEMS) {
  // Spaced slashes separate codes. Keep ratios such as FEV1/FVC intact.
  const names = [test.code, ...test.code.split(" / "), test.zh, ...test.zh.split(/[（）]/)];
  for (const name of new Set(names.map(normalizeSearch))) {
    if (name.length >= 2) testsByName.set(name, testsByName.has(name) ? null : test);
  }
}
for (const entry of AMBIGUOUS_GLOSSARY_TERMS) {
  for (const name of [entry.code, ...entry.aliases]) testsByName.delete(normalizeSearch(name));
}

export function topicSearch(query) {
  const raw = normalizeSearch(query);
  const needle = testsByName.has(raw) ? raw : normalizeSearch(searchIntent(query).keyword);
  return { raw, needle, expanded: needle !== raw, test: testsByName.get(needle) || null };
}

// Article shortcuts depend on the published summary, including when a topic
// has two different diagrams. Never infer an exact finding from a keyword.
function namedDiagram(item, needle) {
  if (!needle) return;
  return item?.diagramLinks?.find(link => normalizeSearch(link.title) === needle
    || link.keywords?.some(word => normalizeSearch(word) === needle));
}

export function articleDiagram(item, term, needle) {
  if (term) return item?.diagramLinks?.find(link => link.terms.includes(term));
  return namedDiagram(item, needle) || item?.diagramLinks?.[0];
}

// Use only catalog fields that are equally available in offline and API lists.
export function namedTopic(items, needle) {
  if (!needle || !items?.length) return null;
  return items.find(item => normalizeSearch(item.title) === needle)
    || items.find(item => normalizeSearch(item.english) === needle || item.tags?.some(tag => normalizeSearch(tag) === needle))
    || items.find(item => namedDiagram(item, needle))
    || null;
}

export function searchRank(item, needle, testTopicId) {
  if (!needle) return -1;
  const title = normalizeSearch(item.title);
  if (title === needle) return 0;
  if (item.kind === "indicator" && item.id === testTopicId) return 1;
  const english = normalizeSearch(item.english);
  const tags = (item.tags || []).map(normalizeSearch);
  if (english === needle || tags.includes(needle)) return 2;
  if (title.includes(needle)) return 3;
  if (english.includes(needle) || tags.some(tag => tag.includes(needle))) return 4;
  return [item.subtitle, item.searchText].some(text => normalizeSearch(text).includes(needle)) ? 5 : -1;
}

export const matchLabels = ["标题", "报告指标", "英文名称或标签", "标题", "英文名称或标签", "正文或别名"];

// A single insertion/deletion/substitution or adjacent transposition; no guesses
// for short Chinese terms or short abbreviations, where confusion is dangerous.
export function nearSearch(a, b) {
  if (a === b || a.length < 4 || b.length < 4 || Math.abs(a.length - b.length) > 1) return false;
  if (!/^[a-z0-9]+$/.test(a) || !/^[a-z0-9]+$/.test(b)) return false;
  if (a.length === b.length) {
    const differences = [...a].flatMap((char, i) => char === b[i] ? [] : [i]);
    if (differences.length === 1) return true;
    const [i, j] = differences;
    return differences.length === 2 && j === i + 1 && a[i] === b[j] && a[j] === b[i];
  }
  const [short, long] = a.length < b.length ? [a, b] : [b, a];
  let i = 0;
  while (i < short.length && short[i] === long[i]) i++;
  return short.slice(i) === long.slice(i + 1);
}

export function searchSuggestions(items, query) {
  const needle = normalizeSearch(query);
  const choices = new Set();
  for (const item of items.slice(0, 200)) {
    for (const label of [item.title, item.english, ...(item.tags || [])]) {
      if (!label) continue;
      const forms = [normalizeSearch(label), ...String(label).match(/[a-zA-Z][a-zA-Z0-9-]{3,}/g) || []].map(normalizeSearch);
      if (forms.some(form => nearSearch(needle, form))) choices.add(label);
      if (choices.size === 3) return [...choices];
    }
  }
  return [...choices];
}
