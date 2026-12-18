import { useMemo } from "react";
import { useContent } from "./hooks";
import { searchReportTerms, WHOLE_TOPIC_GLOSSARY_CODES } from "./services/unified-search";
import { listedCoReadingSamples, searchCoReadingTerms } from "./services/co-reading";

// Search, the project index and the glossary must use the same published snapshot
// to decide which explanations can link to an article or a co-reading page.
export function useReportSearch(query, limit = 4) {
  const catalog = useContent("list", [{ kind: "indicator", limit: 48 }]);
  const items = catalog.data?.items;
  const catalogState = catalog.error ? "error" : items ? "ready" : "loading";
  const publishedIds = useMemo(() => items ? new Set(items.map(item => item.id)) : null, [items]);
  const coReadTerms = useMemo(() => (items || []).flatMap(item =>
    (item.coReadingTerms || []).filter(term => term.topicId === item.id)
  ), [items]);
  const matches = useMemo(() =>
    searchReportTerms(query, { publishedIds, catalogState, limit }),
  [query, publishedIds, catalogState, limit]);
  const samples = useMemo(() => listedCoReadingSamples(items), [items]);
  const coRead = searchCoReadingTerms(query, { terms: coReadTerms, samples });
  const exactReading = Boolean(coRead.sample || coRead.exactMatches.length);
  // A named metric can lead a question without marking its result as exact.
  // A published finding or a comparison takes precedence over that shortcut.
  const leadingTerms = matches.terms.filter(term => term.exact);
  if (!leadingTerms.length && !exactReading) {
    const metric = matches.terms.find(term => term.testName && !WHOLE_TOPIC_GLOSSARY_CODES.has(term.code));
    if (metric) leadingTerms.push(metric);
  }
  const direct = {
    ambiguous: matches.ambiguous,
    terms: leadingTerms,
  };
  const hasDefinition = direct.ambiguous.length > 0 || direct.terms.length > 0;
  const related = matches.terms.filter(term => !leadingTerms.includes(term));
  return {
    catalog, catalogState, publishedIds, matches, direct, hasDefinition, related, coReadTerms, exactReading,
    diagramTerm: direct.terms[0]?.key.split(":")[1],
    coRead: coRead.query && (coRead.matches.length || coRead.sample) ? coRead : null,
  };
}
