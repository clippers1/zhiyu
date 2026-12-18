import React, { useRef, useState } from "react";
import { ArrowUpRight, Search } from "lucide-react";
import { useContent } from "../hooks";
import { LoadState, Pagination, RESULTS_PER_PAGE } from "./ContentUI";
import { RouteLink } from "./RouteLink";
import ArticleDiagramLink from "./ArticleDiagramLink";
import { useSearchInput } from "../useSearchInput";
import SearchSuggestions from "./SearchSuggestions";
import ReportTermMatches from "./ReportTermMatches";
import { namedTopic, topicSearch } from "../services/search";
import { hasNonPositiveResult } from "../services/search-intent";
import { useReportSearch } from "../useReportSearch";
import SearchField from "./SearchField";
import CoReadingMatches from "./CoReadingMatches";

function SearchResult({ result, onOpen, onOrgan, primary = false, compact = false, topicOnly = false }) {
  const isOrgan = result.kind === "organ";
  const type = isOrgan ? "器官" : result.kind === "story" ? "长文" : "项目";
  return (
    <RouteLink
      page={isOrgan ? "organs" : "article"}
      id={result.id}
      onNavigate={() => isOrgan ? onOrgan(result.id) : onOpen(result.id)}
    >
      <span>
        {!compact && <span className="search-type">{type}</span>}
        <b>{topicOnly ? result.title : result.question || result.title}</b>
        {!compact && !topicOnly && <small>{result.questionAnswer || result.subtitle}</small>}
        {!primary && result.match && <small className="search-match">匹配：{result.match}</small>}
      </span>
      <ArrowUpRight size={18} aria-hidden="true" />
    </RouteLink>
  );
}

export default function SearchDialog({ onOpen, onOrgan, onCoRead }) {
  const { query, setQuery, effective, pending, inputProps } = useSearchInput();
  const [cursor, setCursor] = useState("0");
  const resultsRef = useRef(null);
  const changeQuery = (value) => {
    setQuery(value);
    setCursor("0");
  };
  const state = useContent("list", [{ query: effective, cursor, limit: RESULTS_PER_PAGE }]);
  const firstPage = cursor === "0";
  const search = pending || !firstPage ? "" : effective.trim();
  const { catalog, catalogState, direct, hasDefinition, related, coRead, exactReading, diagramTerm } = useReportSearch(search, 3);
  const data = pending ? null : state.data;
  const items = data?.items || [];
  const { needle, expanded } = topicSearch(search);
  const topicId = direct.terms[0]?.articleId || coRead?.exactMatches[0]?.topicId;
  // A term can be published even if it isn't in the first page of full-text hits.
  const linkedTopic = topicId && catalog.data?.items.find(item => item.id === topicId);
  const primary = direct.ambiguous.length ? null
    : linkedTopic || namedTopic(items, needle) || (expanded ? items[0] : null);
  const topicOnly = Boolean(direct.ambiguous.length || hasNonPositiveResult(effective));
  const hasLead = Boolean(hasDefinition || primary || exactReading);
  const results = items.filter(item => item.kind !== primary?.kind || item.id !== primary?.id);
  const visibleTerms = !hasLead && results.length ? related.slice(0, 1) : related;
  const remainingTerms = related.slice(visibleTerms.length);
  function changePage(nextCursor) {
    setCursor(nextCursor);
    resultsRef.current?.focus({ preventScroll: true });
    if (resultsRef.current) resultsRef.current.scrollTop = 0;
  }
  const showMore = hasLead && (visibleTerms.length > 0 || results.length > 0 || data?.nextCursor);
  const termProps = {
    catalogState,
    onOpen,
    onRetryCatalog: () => {
      catalog.retry();
      if (state.error) state.retry();
    },
  };
  const otherResults = (
    <>
      {visibleTerms.length > 0 && (
        <ReportTermMatches matches={{ terms: visibleTerms }} {...termProps} />
      )}
      {remainingTerms.length > 0 && (
        <details className="search-more">
          <summary>更多相关释义（{remainingTerms.length}）</summary>
          <ReportTermMatches matches={{ terms: remainingTerms }} {...termProps} />
        </details>
      )}
      {results.length > 0 && (
        <div className="search-results">
          {results.map(result => (
            <SearchResult key={`${result.kind}-${result.id}`} result={result} onOpen={onOpen} onOrgan={onOrgan} topicOnly={topicOnly} compact={!effective.trim()} />
          ))}
        </div>
      )}
      {data && <Pagination cursor={cursor} nextCursor={data.nextCursor} total={data.total} onChange={changePage} />}
    </>
  );

  return (
    <>
      <h2 id="dialog-title">查体检单上的词</h2>
      <SearchField
        {...inputProps}
        className="search-input-wrap"
        data-initial-focus
        value={query}
        onChange={changeQuery}
        placeholder="试试 ALT 偏高、空腹和糖化的区别"
        aria-label="搜索体检项目或器官"
        aria-describedby="search-privacy"
      />
      <p className="search-safety" id="search-privacy">仅查科普知识，请勿填写姓名、联系方式、数值或完整报告。</p>
      <div className="search-scroll" key={query} ref={resultsRef} tabIndex={-1} role="region" aria-label="搜索结果">
        {!query.trim() && !pending && firstPage && (
          <div className="search-examples">
            <b>常查的报告词</b>
            <div>
              {["HbA1c", "LDL-C", "ALT", "eGFR", "MCV", "钙化灶", "单纯性囊肿"].map(word => (
                <button key={word} type="button" onClick={() => changeQuery(word)}>{word}</button>
              ))}
            </div>
            <b>浏览体检项目和器官</b>
          </div>
        )}
        {pending ? <p role="status" className="search-hint">输入完成后查找…</p> : <LoadState {...state} />}
        {hasDefinition && <ReportTermMatches matches={direct} {...termProps} />}
        {exactReading && <CoReadingMatches result={coRead} onNavigate={onCoRead} />}
        {primary && (
          <div className="search-results search-topic">
            <SearchResult result={primary} onOpen={onOpen} onOrgan={onOrgan} topicOnly={topicOnly} primary />
          </div>
        )}
        {primary && !topicOnly && !coRead?.sample && (
          <ArticleDiagramLink item={primary} term={diagramTerm} needle={needle} onOpen={onOpen} />
        )}
        {!exactReading && <CoReadingMatches result={coRead} onNavigate={onCoRead} />}
        {showMore ? (
          <details className="search-more">
            <summary>其他相关内容</summary>
            {otherResults}
          </details>
        ) : otherResults}
        {data?.total === 0 && !catalog.loading && !hasLead && !related.length && !coRead && (
          <div className="search-empty" role="status">
            <Search size={26} aria-hidden="true" />
            <p>站内暂未覆盖该词条。试试“血糖”“肝功能”或常见缩写，也可以换一种问法。</p>
            <p>暂未收录不代表没有健康风险，本工具不能判断是否需要就医。</p>
            <SearchSuggestions suggestions={data.suggestions} onChoose={changeQuery} />
            <RouteLink page="indicators" className="text-link">浏览已开放的体检项目</RouteLink>
          </div>
        )}
      </div>
    </>
  );
}
