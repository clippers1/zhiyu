import React, { useEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import { useContent } from "../hooks";
import { IndexRow, LoadState, Pagination, QuestionRow, RESULTS_PER_PAGE } from "./ContentUI";
import { RouteLink } from "./RouteLink";
import { useSearchInput } from "../useSearchInput";
import SearchSuggestions from "./SearchSuggestions";
import ReportTermMatches from "./ReportTermMatches";
import { hasNonPositiveResult } from "../services/search-intent";
import { namedTopic, topicSearch } from "../services/search";
import { useReportSearch } from "../useReportSearch";
import SearchField from "./SearchField";
import CoReadingMatches from "./CoReadingMatches";

// 体检项目：搜索置顶，支持 /indicators?q=... 深链与刷新保留；
// 输入报告原词时优先给出缩写、结论词、多义词提示与子项目直达，并同步匹配项目专题与日常长文。
export default function Library({ initialQuery = "", onOpen, onCoRead }) {
  const { query, setQuery, effective, pending, inputProps } = useSearchInput(initialQuery);
  const [category, setCategory] = useState("");
  const [cursor, setCursor] = useState("0");
  const resultCount = useRef(null);
  const paging = useRef(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.location.pathname.replace(/\/$/, "") !== "/indicators") return;
    const trimmed = effective.trim();
    const params = new URLSearchParams(window.location.search);
    const current = (params.get("q") || "").trim();
    if (current === trimmed) return;
    if (trimmed) params.set("q", trimmed);
    else params.delete("q");
    const nextSearch = params.toString();
    const nextUrl = `/indicators${nextSearch ? `?${nextSearch}` : ""}${window.location.hash}`;
    window.history.replaceState(window.history.state, "", nextUrl);
  }, [effective]);

  const state = useContent("list", [
    {
      kind: "indicator",
      query: effective,
      category,
      cursor,
      limit: RESULTS_PER_PAGE,
    },
  ]);
  const report = useReportSearch(pending ? "" : effective);
  const { catalog, catalogState, direct, diagramTerm } = report;
  // Filtering or paging hides the standalone definition but should never
  // change the destination of an article's diagram link.
  const showLead = !category && cursor === "0";
  const hasDefinition = showLead && report.hasDefinition;
  const related = showLead ? report.related : [];
  const coRead = showLead ? report.coRead : null;
  const exactReading = showLead && report.exactReading;
  const topicOnly = Boolean(direct.ambiguous.length || hasNonPositiveResult(effective));
  const { needle } = topicSearch(effective);
  const topic = namedTopic(catalog.data?.items, needle);
  const crossStorySearch = Boolean(effective.trim() && !category);
  const storyState = useContent("list", [
    crossStorySearch
      ? { kind: "story", query: effective, limit: 6 }
      : { kind: "story", ids: [], limit: 6 },
  ]);
  const data = pending ? null : state.data;
  const start = Number(cursor) + 1;
  const matchedStories = !pending && crossStorySearch ? (storyState.data?.items || []) : [];

  // Wait for the new page to render before repositioning. Typing or changing
  // filters should keep the reader at the controls instead.
  useEffect(() => {
    if (!paging.current || !data) return;
    paging.current = false;
    resultCount.current?.focus({ preventScroll: true });
    resultCount.current?.scrollIntoView({ block: "start" });
  }, [data]);

  const termProps = {
    catalogState,
    onOpen,
    onRetryCatalog: () => {
      catalog.retry();
      if (state.error) state.retry();
    },
  };
  const relatedTerms = related.length > 0 && (
    <ReportTermMatches matches={{ terms: related }} {...termProps} />
  );
  const reading = coRead && <CoReadingMatches result={coRead} onNavigate={onCoRead} />;
  const hasRelatedReading = Boolean(coRead && !exactReading);
  const extraContent = related.length > 0 || hasRelatedReading;

  function filter(setter, value) {
    paging.current = false;
    setter(value);
    setCursor("0");
  }
  return (
    <>
      <header className="library-head">
        <h1 className="statement">体检项目</h1>
        <RouteLink page="glossary" className="text-link">
          查词典 <ArrowRight size={15} aria-hidden="true" />
        </RouteLink>
      </header>
      <section className="library-controls" aria-labelledby="library-title-label">
        <h2 id="library-title-label" className="visually-hidden">查找体检项目</h2>
        <SearchField
          {...inputProps}
          id="indicator-search"
          value={query}
          onChange={value => filter(setQuery, value)}
          placeholder="搜项目或提问，如尿酸高怎么办"
          aria-label="筛选体检项目"
        />
        <div className="category-filters" aria-label="按分类筛选">
          <button
            aria-pressed={!category}
            className={!category ? "active" : ""}
            onClick={() => filter(setCategory, "")}
          >
            全部项目
          </button>
          {(catalog.data?.categories || data?.categories || []).map((c) => (
            <button
              aria-pressed={category === c.id}
              className={category === c.id ? "active" : ""}
              key={c.id}
              onClick={() => filter(setCategory, c.id)}
            >
              {c.name}
            </button>
          ))}
        </div>
        <p className="library-help">这里解释检查项目的含义，不判断个人检查结果。</p>
      </section>
      {pending ? <p className="search-hint" role="status">输入完成后查找…</p> : <LoadState {...state} />}
      {hasDefinition && <ReportTermMatches matches={direct} {...termProps} />}
      {exactReading && reading}
      {extraContent && (data?.total || hasDefinition || exactReading ? (
        <details className="search-more" key={effective}>
          <summary>{hasRelatedReading ? "相关词条与共读图解" : `相关词条释义（${related.length}）`}</summary>
          {!exactReading && reading}
          {relatedTerms}
        </details>
      ) : <>{reading}{relatedTerms}</>)}
      {data && (
        <>
          {data.total > 0 && (
            <>
              <div className="result-count" role="status" ref={resultCount} tabIndex={-1}>
                找到 {data.total} 个项目专题
                {data.total > RESULTS_PER_PAGE && (
                  <small>第 {data.items.length === 1 ? start : `${start}–${start + data.items.length - 1}`} 项</small>
                )}
              </div>
              <div className="question-list">
                {data.items.map((item) => (
                  <QuestionRow key={item.id} item={item} onOpen={onOpen} topicOnly={topicOnly}
                    showDiagram={!report.coRead?.sample && (!topic || topic.id === item.id)}
                    term={diagramTerm} needle={needle} />
                ))}
              </div>
            </>
          )}
          <Pagination
            cursor={cursor}
            nextCursor={data.nextCursor}
            total={data.total}
            onChange={next => {
              paging.current = true;
              setCursor(next);
            }}
          />
          {matchedStories.length > 0 && (
            <section className="library-stories" aria-labelledby="library-stories-title">
              <div className="result-count">
                <span id="library-stories-title">相关的体检准备与日常长文（{matchedStories.length} 篇）</span>
              </div>
              <div className="index-list">
                {matchedStories.map((item) => (
                  <IndexRow key={item.id} item={item} onOpen={onOpen} />
                ))}
              </div>
            </section>
          )}
          {data.total === 0 && matchedStories.length === 0 && !hasDefinition && !related.length && !coRead && (
            <section className="empty-state">
              <h2>没有匹配的项目</h2>
              <p>试试常用名称或检查缩写。没有匹配结果不代表健康状况异常或正常。</p>
              {query && category && (
                <button className="clear-category" onClick={() => filter(setCategory, "")}>
                  保留关键词，清除分类限制
                </button>
              )}
              <SearchSuggestions suggestions={data.suggestions} onChoose={(s) => filter(setQuery, s)} />
              {(query || category) && (
                <button
                  className="primary-button"
                  onClick={() => {
                    setQuery("");
                    setCategory("");
                    setCursor("0");
                  }}
                >
                  查看全部项目
                </button>
              )}
            </section>
          )}
        </>
      )}
    </>
  );
}
