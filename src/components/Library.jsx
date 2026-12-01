import React, { useEffect, useMemo, useState } from "react";
import { ArrowRight, Search } from "lucide-react";
import { useContent } from "../hooks";
import { IndexRow, LoadState, Pagination, QuestionRow, RunHead } from "./ContentUI";
import { RouteLink } from "./RouteLink";
import { useSearchInput } from "../useSearchInput";
import SearchSuggestions from "./SearchSuggestions";
import ReportTermMatches from "./ReportTermMatches";
import { searchReportTerms } from "../services/unified-search";

// 体检项目：搜索置顶，支持 /indicators?q=... 深链与刷新保留；
// 输入报告原词时优先给出缩写、结论词、多义词提示与子项目直达，并同步匹配项目专题与日常长文。
export default function Library({ initialQuery = "", onOpen }) {
  const { query, setQuery, effective, pending, inputProps } = useSearchInput(initialQuery);
  const [category, setCategory] = useState("");
  const [cursor, setCursor] = useState("0");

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
      limit: 6,
    },
  ]);
  const publishedState = useContent("list", [{ kind: "indicator", limit: 48 }]);
  const catalogState = publishedState.error
    ? "error"
    : publishedState.data?.items
      ? "ready"
      : "loading";
  const publishedIds = useMemo(() => {
    if (!publishedState.data?.items) return null;
    return new Set(publishedState.data.items.map((item) => item.id));
  }, [publishedState.data]);

  const crossStorySearch = Boolean(effective.trim() && !category);
  const storyState = useContent("list", [
    crossStorySearch
      ? { kind: "story", query: effective, limit: 6 }
      : { kind: "story", ids: [], limit: 6 },
  ]);
  const data = pending ? null : state.data;
  const matchedStories = !pending && crossStorySearch ? (storyState.data?.items || []) : [];

  const termMatches = useMemo(() => {
    if (pending || !effective.trim() || category) return { ambiguous: [], terms: [] };
    return searchReportTerms(effective, { publishedIds, catalogState, limit: 4 });
  }, [effective, pending, category, publishedIds, catalogState]);
  const hasTermMatches = termMatches.ambiguous.length > 0 || termMatches.terms.length > 0;

  function filter(setter, value) {
    setter(value);
    setCursor("0");
  }
  return (
    <>
      <header className="library-head">
        <RunHead><b>体检项目</b> / 索引</RunHead>
        <h1 className="statement library-title">读懂数字背后的身体语言。</h1>
      </header>
      <section className="library-controls" aria-labelledby="library-title-label">
        <h2 id="library-title-label" className="visually-hidden">查找体检项目</h2>
        <label className="library-search">
          <Search size={18} aria-hidden="true" />
          <input
            {...inputProps}
            id="indicator-search"
            value={query}
            onChange={(e) => filter(setQuery, e.target.value)}
            placeholder="搜索项目名称、缩写（如 MCV、PCT）或结论词（如 钙化灶）"
            aria-label="筛选体检项目"
          />
        </label>
        <div className="category-filters" aria-label="按分类筛选">
          <button
            className={!category ? "active" : ""}
            onClick={() => filter(setCategory, "")}
          >
            全部项目
          </button>
          {(data?.categories || []).map((c) => (
            <button
              className={category === c.id ? "active" : ""}
              key={c.id}
              onClick={() => filter(setCategory, c.id)}
            >
              {c.name}
            </button>
          ))}
        </div>
        <p className="library-help">可用项目名、英文缩写、报告结论词或日常说法查找；这里不判断个人检查结果。</p>
        <div className="glossary-entry-banner">
          <p>
            <b>报告单上只印了英文字母？</b>如 ALT、eGFR、TSH、HbA1c、TI-RADS、BI-RADS，可用 A–Z 词典 3 秒定位。
          </p>
          <RouteLink page="glossary">
            A–Z 缩写速查 <ArrowRight size={14} aria-hidden="true" />
          </RouteLink>
        </div>
      </section>
      {pending ? <p className="search-hint" role="status">输入完成后查找…</p> : <LoadState {...state} />}
      {!pending && !data && hasTermMatches && (
        <ReportTermMatches
          matches={termMatches}
          catalogState={catalogState}
          onRetryCatalog={() => {
            publishedState.retry();
            state.retry();
          }}
          onOpen={onOpen}
        />
      )}
      {data && (
        <>
          {hasTermMatches && (
            <ReportTermMatches
              matches={termMatches}
              catalogState={catalogState}
              onRetryCatalog={publishedState.retry}
              onOpen={onOpen}
            />
          )}
          <div className="result-count">
            找到 {data.total} 个项目专题
            <span>按问题慢慢了解，不必一次记住</span>
          </div>
          <div className="question-list">
            {data.items.map((item) => (
              <QuestionRow key={item.id} item={item} onOpen={onOpen} />
            ))}
          </div>
          <Pagination
            cursor={cursor}
            nextCursor={data.nextCursor}
            onChange={setCursor}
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
          {data.total === 0 && matchedStories.length === 0 && (
            <section className="empty-state">
              <h2>没有匹配的项目</h2>
              <p>
                {hasTermMatches
                  ? "上方已列出对应的报告原词释义；当前筛选下暂未匹配到独立项目专题。"
                  : "站内暂未覆盖该词条，可换一个常用词或检查缩写；没有匹配结果不代表健康状况异常或正常。"}
              </p>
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
