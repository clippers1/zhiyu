import React, { useMemo, useState } from "react";
import { ArrowRight, BookMarked, RefreshCw, Search, X } from "lucide-react";
import { useContent } from "../hooks";
import { BoundaryNote, RunHead } from "./ContentUI";
import { RouteLink } from "./RouteLink";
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

const ALL_LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

export default function Glossary({ go, onOpen }) {
  const [mode, setMode] = useState("codes"); // "codes" | "findings"
  const [query, setQuery] = useState("");
  const [letter, setLetter] = useState("");
  const [group, setGroup] = useState("all");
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

  function renderArticleLink(articleId, code = "") {
    const { available, linkState } = resolveLinkAvailability(articleId, {
      publishedIds,
      catalogState,
    });
    if (available) {
      const targets = code ? resolveGlossaryTargets(code, query) : [];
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
        <RouteLink
          page="article"
          id={articleId}
          hash={hash}
          className="text-link glossary-link"
          onNavigate={() => onOpen?.(articleId, hash)}
        >
          {hash ? `定位专题中的 ${label}` : "查看对应专题详解"} <ArrowRight size={14} aria-hidden="true" />
        </RouteLink>
      );
    }
    if (linkState === "loading") {
      return <span className="glossary-link-muted">正在核对专题开放状态…</span>;
    }
    if (linkState === "error") {
      return (
        <span className="glossary-link-muted search-term-retry-wrap">
          公开目录暂未连通，暂不跳转
          <button type="button" className="search-term-retry" onClick={publishedState.retry}>
            <RefreshCw size={12} aria-hidden="true" />
            重新核对
          </button>
        </span>
      );
    }
    return <span className="glossary-link-muted">关联专题暂未在当前频道开放</span>;
  }

  const filteredCodes = useMemo(
    () => filterGlossary({ query, letter, group }),
    [query, letter, group],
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

  const activeLetters = useMemo(() => new Set(GLOSSARY_LETTERS), []);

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
  const currentCount = isFindings ? filteredFindings.length : filteredCodes.length;

  return (
    <div className="glossary-page">
      <header className="glossary-head">
        <RunHead>
          <b>体检项目</b> / 缩写与报告结论词速查
        </RunHead>
        <h1 className="statement">对着体检单字母和结论词，3 秒查清它是什么。</h1>
        <p className="lede">
          收录 {GLOSSARY_ITEMS.length} 个常见英文缩写（如 ALT、NEUT%、MCV、eGFR、TPOAb、LVEF、hs-CRP）与 {FINDING_ITEMS.length} 个总检高频结论词（如钙化灶、单纯性囊肿、轻度反流、窦性心律不齐），先看白话含义，再直达专题详解。
        </p>
        <RouteLink
          page="coread"
          className="glossary-coread-link"
          onNavigate={() => go?.("coread")}
        >
          需要把几个报告词整理给家人一起看？试试「体检词共读与概念对照」
          <ArrowRight size={14} aria-hidden="true" />
        </RouteLink>
      </header>

      <div className="glossary-mode-switch" role="group" aria-label="切换速查词典分类">
        <button
          type="button"
          className={!isFindings ? "active" : ""}
          aria-pressed={!isFindings}
          onClick={() => switchMode("codes")}
        >
          <span>英文缩写 A–Z</span>
          <small>{GLOSSARY_ITEMS.length}</small>
        </button>
        <button
          type="button"
          className={isFindings ? "active" : ""}
          aria-pressed={isFindings}
          onClick={() => switchMode("findings")}
        >
          <span>体检结论高频词</span>
          <small>{FINDING_ITEMS.length}</small>
        </button>
      </div>

      <section className="glossary-controls" aria-label={isFindings ? "筛选体检结论词" : "筛选体检缩写"}>
        <label className="library-search">
          <Search size={18} aria-hidden="true" />
          <input
            id="glossary-search"
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              if (e.target.value.trim()) setLetter("");
            }}
            placeholder={
              isFindings
                ? "输入报告结论词（如 钙化灶、囊肿、轻度反流、肾盂分离、窦性心律不齐）"
                : "输入缩写或中文（如 ALT、NEUT%、MCV、eGFR、LVEF、BI-RADS）"
            }
            aria-label={isFindings ? "搜索体检结论高频词" : "搜索体检缩写"}
          />
          {query && (
            <button
              type="button"
              className="glossary-clear-input"
              aria-label="清空搜索"
              onClick={() => setQuery("")}
            >
              <X size={16} />
            </button>
          )}
        </label>

        <div className="category-filters" role="group" aria-label="按体检系统筛选">
          {GLOSSARY_GROUPS.map((g) => (
            <button
              key={g.id}
              type="button"
              className={group === g.id ? "active" : ""}
              aria-pressed={group === g.id}
              onClick={() => setGroup(g.id)}
            >
              {g.id === "all" ? (isFindings ? "全部结论词" : "全部缩写") : g.label}
            </button>
          ))}
        </div>

        {!isFindings && (
          <nav className="glossary-alpha" aria-label="按首字母快速筛选">
            <button
              type="button"
              className={!letter ? "active" : ""}
              onClick={() => setLetter("")}
            >
              全部
            </button>
            {ALL_LETTERS.map((ch) => {
              const available = activeLetters.has(ch);
              return (
                <button
                  key={ch}
                  type="button"
                  disabled={!available}
                  className={letter === ch ? "active" : ""}
                  onClick={() => setLetter(letter === ch ? "" : ch)}
                >
                  {ch}
                </button>
              );
            })}
          </nav>
        )}
      </section>

      <div className="result-count">
        找到 {currentCount} 个{isFindings ? "体检结论高频词" : "常见体检缩写"}
        {(query || letter || group !== "all") && (
          <button type="button" className="glossary-reset-btn" onClick={resetFilters}>
            重置筛选
          </button>
        )}
      </div>

      {catalogState === "error" && (
        <div className="search-catalog-warning" role="alert">
          <span>当前无法连接公开目录核对专题开放状态，以下保留术语基础释义，暂不开放专题跳转。</span>
          <button type="button" className="search-term-retry" onClick={publishedState.retry}>
            <RefreshCw size={12} aria-hidden="true" />
            重新核对目录
          </button>
        </div>
      )}

      {isFindings ? (
        filteredFindings.length > 0 ? (
          <div className="glossary-grid glossary-findings-grid">
            {filteredFindings.map((item) => (
              <article className="glossary-card finding-card" key={item.id}>
                <div className="finding-card-head">
                  <h3>{item.term}</h3>
                  <span className="finding-tag">{item.tag}</span>
                </div>
                <p className="glossary-summary">{item.summary}</p>
                {item.note && <p className="finding-note">{item.note}</p>}
                {renderArticleLink(item.articleId)}
              </article>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <BookMarked size={28} />
            <h2>未找到匹配的体检结论词</h2>
            <p>可以试试切换「英文缩写 A–Z」，或回到体检项目总目录搜索。</p>
            <button type="button" className="primary-button" onClick={resetFilters}>
              查看全部 {FINDING_ITEMS.length} 个结论词
            </button>
          </div>
        )
      ) : filteredCodes.length > 0 ? (
        query.trim() ? (
          <div className="glossary-grid glossary-search-results">
            {filteredCodes.map((item) => (
              <article className="glossary-card" key={item.code}>
                <div className="glossary-card-top">
                  <span className="glossary-code">{item.code}</span>
                  <div className="glossary-names">
                    <h3>{item.zh}</h3>
                    <p className="glossary-en">{item.en}</p>
                  </div>
                </div>
                <p className="glossary-summary">{item.summary}</p>
                {renderArticleLink(item.articleId, item.code)}
              </article>
            ))}
          </div>
        ) : (
          <div className="glossary-sections">
            {groupedByLetter.map(([ch, items]) => (
              <section className="glossary-letter-group" key={ch} id={`glossary-${ch}`} aria-labelledby={`glossary-h-${ch}`}>
                <h2 className="glossary-letter-heading" id={`glossary-h-${ch}`}>
                  <span>{ch}</span>
                  <small>{items.length} 项</small>
                </h2>
                <div className="glossary-grid">
                  {items.map((item) => (
                    <article className="glossary-card" key={item.code}>
                      <div className="glossary-card-top">
                        <span className="glossary-code">{item.code}</span>
                        <div className="glossary-names">
                          <h3>{item.zh}</h3>
                          <p className="glossary-en">{item.en}</p>
                        </div>
                      </div>
                      <p className="glossary-summary">{item.summary}</p>
                      {renderArticleLink(item.articleId, item.code)}
                    </article>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )
      ) : (
        <div className="empty-state">
          <BookMarked size={28} />
          <h2>未找到匹配的缩写</h2>
          <p>可以试试切换到「体检结论高频词」，或到体检项目目录里用日常说法搜索。</p>
          <button type="button" className="primary-button" onClick={resetFilters}>
            查看全部 {GLOSSARY_ITEMS.length} 个缩写
          </button>
        </div>
      )}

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
