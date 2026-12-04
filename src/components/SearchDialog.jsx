import React, { useMemo, useState } from "react";
import { ArrowUpRight, Search } from "lucide-react";
import { useContent } from "../hooks";
import { LoadState, Pagination } from "./ContentUI";
import { RouteLink } from "./RouteLink";
import { useSearchInput } from "../useSearchInput";
import SearchSuggestions from "./SearchSuggestions";
import ReportTermMatches from "./ReportTermMatches";
import { searchReportTerms } from "../services/unified-search";
import { buildCoReadingPath, searchCoReadingTerms } from "../services/co-reading";

export default function SearchDialog({ onOpen, onOrgan, onCoRead }) {
  const { query, setQuery, effective, pending, inputProps } = useSearchInput();
  const [cursor, setCursor] = useState("0");
  const changeQuery = (value) => {
    setQuery(value);
    setCursor("0");
  };
  const state = useContent("list", [{ query: effective, cursor, limit: 6 }]);
  const publishedIndicators = useContent("list", [{ kind: "indicator", limit: 48 }]);
  const catalogState = publishedIndicators.error
    ? "error"
    : publishedIndicators.data?.items
      ? "ready"
      : "loading";
  const publishedIds = useMemo(() => {
    if (!publishedIndicators.data?.items) return null;
    return new Set(publishedIndicators.data.items.map((item) => item.id));
  }, [publishedIndicators.data]);

  const termMatches = useMemo(() => {
    if (pending || !effective.trim()) return { ambiguous: [], terms: [] };
    return searchReportTerms(effective, { publishedIds, catalogState, limit: 3 });
  }, [effective, pending, publishedIds, catalogState]);

  const coReadMatches = useMemo(() => {
    if (pending || !effective.trim() || catalogState !== "ready" || !publishedIds) return [];
    const res = searchCoReadingTerms(effective);
    return res.matches.filter((item) => publishedIds.has(item.topicId)).slice(0, 2);
  }, [effective, pending, catalogState, publishedIds]);

  const hasTermMatches = termMatches.ambiguous.length > 0 || termMatches.terms.length > 0;

  return (
    <>
      <h2 id="dialog-title">你想弄懂什么？</h2>
      <div className="search-input-wrap">
        <Search size={21} />
        <input
          {...inputProps}
          value={query}
          onChange={(e) => changeQuery(e.target.value)}
          placeholder="试试“血糖”“MCV”“PCT”或“钙化灶”"
          aria-label="搜索体检项目或器官"
        />
      </div>
      <p className="search-safety">这里查找知识内容，不解读个人数值。请勿输入姓名、联系方式或完整体检报告。</p>
      {pending ? <p role="status" className="search-hint">输入完成后查找…</p> : <LoadState {...state} />}
      {!pending && !state.data && hasTermMatches && (
        <ReportTermMatches
          matches={termMatches}
          catalogState={catalogState}
          onRetryCatalog={() => {
            publishedIndicators.retry();
            state.retry();
          }}
          onOpen={onOpen}
        />
      )}
      {!pending && state.data && (
        <>
          {hasTermMatches && (
            <ReportTermMatches
              matches={termMatches}
              catalogState={catalogState}
              onRetryCatalog={publishedIndicators.retry}
              onOpen={onOpen}
            />
          )}
          {coReadMatches.length > 0 && (
            <div className="search-coread-strip" aria-label="体检词共读直达">
              <span>已支持「体检词共读」单题图解与家人分享：</span>
              <div className="search-coread-links">
                {coReadMatches.map((item) => {
                  const path = buildCoReadingPath({ termIds: [item.id] });
                  return (
                    <RouteLink
                      key={item.id}
                      href={path}
                      className="search-coread-pill"
                      onNavigate={() => onCoRead?.(path)}
                    >
                      {item.term}
                      <ArrowUpRight size={13} aria-hidden="true" />
                    </RouteLink>
                  );
                })}
              </div>
            </div>
          )}
          <p className="search-hint">
            {effective.trim()
              ? `找到 ${state.data.total} 个相关专题与器官`
              : "从一个项目名、英文缩写、结论词或你的问题开始"}
          </p>
          <div className="search-results">
            {state.data.items.map((result) => {
              const page = result.kind === "indicator" ? "article" : result.kind === "story" ? "article" : "organs";
              const type = result.kind === "indicator" ? "项目" : result.kind === "story" ? "长文" : "器官";
              return (
                <RouteLink
                  page={page}
                  id={result.id}
                  key={`${result.kind}-${result.id}`}
                  onNavigate={() => (
                    result.kind === "organ" ? onOrgan(result.id) : onOpen(result.id)
                  )}
                >
                  <span>
                    <span className="search-type">{type}</span>
                    <b>{result.kind !== "organ" && result.question ? result.question : result.title}</b>
                    <small>{result.kind !== "organ" ? result.questionAnswer || result.subtitle : result.subtitle}</small>
                    {result.match && <small className="search-match">匹配：{result.match}</small>}
                  </span>
                  <ArrowUpRight size={18} />
                </RouteLink>
              );
            })}
            {state.data.total === 0 && (
              <div className="search-empty">
                <Search size={26} />
                <p>
                  {hasTermMatches
                    ? "上方已列出对应的报告原词速查；站内暂未找到其他匹配的专题页。"
                    : "站内暂未覆盖该词条。试试“血糖”“肝功能”或常见缩写，也可以换一种问法。"}
                </p>
                <p>暂未收录不代表没有健康风险，本工具不能判断是否需要就医。</p>
                <SearchSuggestions suggestions={state.data.suggestions} onChoose={changeQuery} />
                <RouteLink page="indicators" className="text-link">浏览已开放的体检项目</RouteLink>
              </div>
            )}
          </div>
          <Pagination
            cursor={cursor}
            nextCursor={state.data.nextCursor}
            onChange={setCursor}
          />
        </>
      )}
    </>
  );
}
