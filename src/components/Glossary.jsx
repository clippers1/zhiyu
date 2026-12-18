import React, { useMemo, useState } from "react";
import { ArrowRight, BookMarked, RefreshCw } from "lucide-react";
import { useReportSearch } from "../useReportSearch";
import SearchField from "./SearchField";
import ReportTermMatches from "./ReportTermMatches";
import { searchCoReadingTerms } from "../services/co-reading";
import { namedTopic, topicSearch } from "../services/search";
import { hasNonPositiveResult } from "../services/search-intent";
import { BoundaryNote } from "./ContentUI";
import { RouteLink } from "./RouteLink";
import ArticleDiagramLink from "./ArticleDiagramLink";
import {
  filterFindings,
  filterGlossary,
  FINDING_ITEMS,
  GLOSSARY_GROUPS,
  GLOSSARY_ITEMS,
  GLOSSARY_LETTERS,
  GLOSSARY_META,
} from "../services/glossary";
import { resolveGlossaryTargets, resolveLinkAvailability } from "../services/unified-search";
import "./glossary.css";
import CoReadingMatches from "./CoReadingMatches";

const ALL_LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

export default function Glossary({ go, onOpen, onCoRead }) {
  const [mode, setMode] = useState("codes"); // "codes" | "findings"
  const [query, setQuery] = useState("");
  const [letter, setLetter] = useState("");
  const [group, setGroup] = useState("all");
  const { catalog, catalogState, publishedIds, matches, direct, coReadTerms, coRead, hasDefinition, exactReading } = useReportSearch(query, Infinity);
  const { needle } = topicSearch(query);
  const topic = group === "all" && !hasDefinition && !exactReading
    ? namedTopic(catalog.data?.items, needle) : null;
  const showDiagram = !hasNonPositiveResult(query) && !coRead?.sample;

  function renderArticleLink(entry) {
    const { articleId, code, id } = entry;
    const { available, linkState } = resolveLinkAvailability(articleId, {
      publishedIds,
      catalogState,
    });
    if (available) {
      const targets = code ? resolveGlossaryTargets(code, needle) : [];
      if (targets.length > 1) {
        return (
          <div className="glossary-link-group">
            {targets.map((target) => (
              <RouteLink
                key={target.hash}
                page="article"
                id={articleId}
                hash={target.hash}
                className="text-link glossary-link"
                onNavigate={() => onOpen?.(articleId, target.hash)}
              >
                定位 {target.label} <ArrowRight size={14} aria-hidden="true" />
              </RouteLink>
            ))}
          </div>
        );
      }
      const single = targets[0] || null;
      const hash = single?.hash || "";
      const label = single?.label || code;
      return (
        <div className="glossary-link-group">
          <RouteLink
            page="article"
            id={articleId}
            hash={hash}
            className="text-link glossary-link"
            onNavigate={() => onOpen?.(articleId, hash)}
          >
            {hash ? `定位专题中的 ${label}` : "查看对应专题详解"} <ArrowRight size={14} aria-hidden="true" />
          </RouteLink>
          {showDiagram && (!searching || (!topic && entry === results[0])) && (
            <ArticleDiagramLink item={catalog.data.items.find(item => item.id === articleId)}
              term={code || id} onOpen={onOpen} />
          )}
        </div>
      );
    }
    if (linkState === "loading") {
      return <span className="glossary-link-muted">正在核对专题开放状态…</span>;
    }
    if (linkState === "error") {
      return (
        <span className="glossary-link-muted search-term-retry-wrap">
          公开目录暂未连通，暂不跳转
          <button type="button" className="search-term-retry" onClick={catalog.retry}>
            <RefreshCw size={12} aria-hidden="true" />
            重新核对
          </button>
        </span>
      );
    }
    return <span className="glossary-link-muted">关联专题暂未在当前频道开放</span>;
  }

  const matchedCodes = useMemo(() => new Set(matches.terms.filter(t => t.kind === "glossary").map(t => t.code)), [matches]);
  const filteredCodes = useMemo(
    () => {
      const filtered = filterGlossary({ query, letter, group });
      if (!query.trim()) return filtered;
      return [...filtered, ...filterGlossary({ letter, group }).filter(item => matchedCodes.has(item.code) && !filtered.includes(item))];
    },
    [query, letter, group, matchedCodes],
  );

  const filteredFindings = useMemo(
    () => filterFindings({ query, group }),
    [query, group],
  );

  const groupedByLetter = useMemo(() => {
    const map = new Map();
    for (const item of filteredCodes) {
      if (!map.has(item.letter)) map.set(item.letter, []);
      map.get(item.letter).push(item);
    }
    return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [filteredCodes]);

  const activeLetters = useMemo(() => group === "all" ? new Set(GLOSSARY_LETTERS)
    : new Set(GLOSSARY_ITEMS.filter(item => item.group === group).map(item => item.letter)), [group]);

  function resetFilters() {
    setQuery("");
    setLetter("");
    setGroup("all");
  }

  function switchMode(nextMode) {
    setMode(nextMode);
    setLetter("");
  }

  const isFindings = mode === "findings";
  const searching = Boolean(query.trim());
  const ambiguous = group === "all" ? matches.ambiguous : [];
  const reading = group === "all" ? coRead : null;
  const results = useMemo(() => {
    if (!searching) return [];
    const ranks = new Map(matches.terms.map(term => [term.key, term.score]));
    const score = item => ranks.get(item.code ? `glossary:${item.code}` : `finding:${item.id}`) || 0;
    if (group === "all" && matches.ambiguous.length) return [];
    return [...filteredCodes, ...filteredFindings].sort((a, b) => score(b) - score(a));
  }, [searching, matches, group, filteredCodes, filteredFindings]);
  const currentCount = searching
    ? results.length + ambiguous.length
    : isFindings ? filteredFindings.length : filteredCodes.length;

  function renderCard(item) {
    if (!item.code) {
      return (
        <article className="glossary-card finding-card" key={item.id}>
          {searching && !direct.terms.some(term => term.key === `finding:${item.id}`) && (
            <small className="search-term-reason">相关词，请核对报告中的完整表述</small>
          )}
          <div className="finding-card-head">
            <h3>{item.term}</h3>
            <span className="finding-tag">{item.tag}</span>
          </div>
          <p className="glossary-summary">{item.summary}</p>
          {item.note && <p className="finding-note">{item.note}</p>}
          {renderArticleLink(item)}
          {!searching && item.term.split(" / ").map(term => (
            <CoReadingMatches
              key={term}
              result={searchCoReadingTerms(term, { terms: coReadTerms })}
              onNavigate={onCoRead}
            />
          ))}
        </article>
      );
    }
    return (
      <article className="glossary-card" key={item.code}>
        <div className="glossary-card-top">
          <span className="glossary-code">{item.code}</span>
          <div className="glossary-names">
            <h3>{item.zh}</h3>
            <p className="glossary-en">{item.en}</p>
          </div>
        </div>
        <p className="glossary-summary">{item.summary}</p>
        {renderArticleLink(item)}
      </article>
    );
  }

  return (
    <div className="glossary-page">
      <header className="glossary-head">
        <h1 className="statement">体检词典</h1>
        {coReadTerms.length > 0 && <RouteLink page="coread" className="glossary-coread-link" onNavigate={() => go?.("coread")}>
          体检词共读 <ArrowRight size={14} aria-hidden="true" />
        </RouteLink>}
      </header>
      <section className="glossary-controls" aria-label="查找缩写和报告结论词">
        <SearchField
          id="glossary-search"
          value={query}
          onChange={value => {
            setQuery(value);
            setLetter("");
          }}
          placeholder="搜缩写或结论词，如 ALT"
          aria-label={isFindings ? "搜索体检结论高频词" : "搜索体检缩写"}
        />
        <div className="glossary-filters">
          {!searching && (
            <div className="glossary-mode-switch" role="group" aria-label="切换速查词典分类">
              <button
                type="button"
                className={!isFindings ? "active" : ""}
                aria-pressed={!isFindings}
                onClick={() => switchMode("codes")}
              >
                英文缩写 A–Z <small>{GLOSSARY_ITEMS.length}</small>
              </button>
              <button
                type="button"
                className={isFindings ? "active" : ""}
                aria-pressed={isFindings}
                onClick={() => switchMode("findings")}
              >
                体检结论高频词 <small>{FINDING_ITEMS.length}</small>
              </button>
            </div>
          )}
          <select aria-label="按体检系统筛选" value={group} onChange={event => {
            setGroup(event.target.value);
            setLetter("");
          }}>
            {GLOSSARY_GROUPS.map(g => (
              <option key={g.id} value={g.id}>{g.id === "all" ? "全部分类" : g.label}</option>
            ))}
          </select>
        </div>
        {!searching && !isFindings && (
          <nav className="glossary-alpha" aria-label="按首字母快速筛选">
            <button type="button" className={!letter ? "active" : ""} aria-pressed={!letter} onClick={() => setLetter("")}>
              全部
            </button>
            {ALL_LETTERS.map(ch => (
              <button
                key={ch}
                type="button"
                disabled={!activeLetters.has(ch)}
                className={letter === ch ? "active" : ""}
                aria-pressed={letter === ch}
                onClick={() => setLetter(letter === ch ? "" : ch)}
              >
                {ch}
              </button>
            ))}
          </nav>
        )}
      </section>

      <div className="result-count" role="status">
        {(reading || topic) && !currentCount
          ? (topic ? "找到相关专题" : "找到相关共读图解")
          : `找到 ${currentCount} 个${searching ? "相关词条" : isFindings ? "体检结论高频词" : "常见体检缩写"}`}
        {(query || letter || group !== "all") && (
          <button type="button" className="glossary-reset-btn" onClick={resetFilters}>
            重置筛选
          </button>
        )}
      </div>

      {catalogState === "error" && !ambiguous.length && (
        <div className="search-catalog-warning" role="alert">
          <span>当前无法连接公开目录核对专题开放状态，以下保留术语基础释义，暂不开放专题跳转。</span>
          <button type="button" className="search-term-retry" onClick={catalog.retry}>
            <RefreshCw size={12} aria-hidden="true" />
            重新核对目录
          </button>
        </div>
      )}

      {ambiguous.length > 0 && (
        <ReportTermMatches matches={{ ambiguous }} catalogState={catalogState} onRetryCatalog={catalog.retry} onOpen={onOpen} />
      )}
      {topic && (
        <div className="search-results search-topic">
          <RouteLink page="article" id={topic.id} onNavigate={() => onOpen?.(topic.id)}>
            <span>
              <span className="search-type">相关专题 · {topic.title}</span>
              {!hasNonPositiveResult(query) && topic.question && <b>{topic.question}</b>}
            </span>
            <ArrowRight size={18} aria-hidden="true" />
          </RouteLink>
        </div>
      )}
      {topic && showDiagram && <ArticleDiagramLink item={topic} needle={needle} onOpen={onOpen} />}
      {reading && (exactReading || !currentCount || results[0]?.term ? (
        <CoReadingMatches result={reading} onNavigate={onCoRead} />
      ) : (
        <details key={query} className="search-more">
          <summary>核对报告原词，查看相关图解</summary>
          <CoReadingMatches result={reading} onNavigate={onCoRead} />
        </details>
      ))}
      {!currentCount && !reading && !topic && !catalog.loading && (
        <div className="empty-state">
          <BookMarked size={28} />
          <h2>未找到匹配的词条</h2>
          <p>试试更短的报告原词，或清除分类限制后再查找。</p>
          <button type="button" className="primary-button" onClick={resetFilters}>重置筛选</button>
        </div>
      )}
      {currentCount > 0 && (searching || isFindings ? (
        <div className={`glossary-grid ${searching ? "glossary-search-results" : "glossary-findings-grid"}`}>
          {(searching ? results : filteredFindings).map(renderCard)}
        </div>
      ) : (
        <div className="glossary-sections">
          {groupedByLetter.map(([ch, items]) => (
            <section className="glossary-letter-group" key={ch} id={`glossary-${ch}`} aria-labelledby={`glossary-h-${ch}`}>
              <h2 className="glossary-letter-heading" id={`glossary-h-${ch}`}>
                <span>{ch}</span>
                <small>{items.length} 项</small>
              </h2>
              <div className="glossary-grid">{items.map(renderCard)}</div>
            </section>
          ))}
        </div>
      ))}

      <BoundaryNote trust={null}>
        {GLOSSARY_META.sourceBasis} 不提供参考数值范围、异常判定或诊疗建议；不同医院的措辞写法可能略有差异，请以报告单完整内容和接诊医生意见为准（词典整理日期：{GLOSSARY_META.updatedAt}）。
      </BoundaryNote>

      <section className="topic-followup" aria-label="继续阅读">
        <h2>继续读</h2>
        <p>查清字母和报告词后，可以看看化验单四列栏目的阅读方法，或回到体检项目总目录继续浏览。</p>
        <RouteLink page="guide" className="text-link" onNavigate={() => go?.("guide")}>
          单子怎么读（四列结构与四步阅读流程） <ArrowRight size={15} />
        </RouteLink>
        <RouteLink page="indicators" className="text-link" onNavigate={() => go?.("indicators")}>
          浏览全部体检专题 <ArrowRight size={15} />
        </RouteLink>
      </section>
    </div>
  );
}
