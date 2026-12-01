import React from "react";
import { AlertCircle, ArrowUpRight, BookMarked } from "lucide-react";
import { RouteLink } from "./RouteLink";

// Renders exact report-term quick matches (abbreviations, conclusion phrases,
// and multi-meaning context disambiguation) above general article/organ search results.
export default function ReportTermMatches({ matches, onOpen }) {
  const ambiguous = matches?.ambiguous || [];
  const terms = matches?.terms || [];
  if (!ambiguous.length && !terms.length) return null;

  return (
    <section className="search-term-matches" aria-label="报告原词精确速查">
      <div className="search-term-matches-head">
        <BookMarked size={14} aria-hidden="true" />
        <span>报告原词速查与子项目直达</span>
      </div>

      {ambiguous.map((entry) => (
        <article className="search-ambiguous-card" key={`amb-${entry.code}`}>
          <div className="search-ambiguous-title">
            <AlertCircle size={15} aria-hidden="true" />
            <b>多义缩写提示 · {entry.code}</b>
          </div>
          <p className="search-ambiguous-prompt">{entry.prompt}</p>
          <div className="search-ambiguous-grid">
            {entry.contexts.map((ctx) => (
              <div className="search-ambiguous-ctx" key={`${entry.code}-${ctx.context}`}>
                <span className="search-ambiguous-badge">{ctx.context}</span>
                <strong>{ctx.zh}</strong>
                <p>{ctx.summary}</p>
                {ctx.available ? (
                  <RouteLink
                    page="article"
                    id={ctx.articleId}
                    hash={ctx.hash}
                    className="search-term-jump"
                    onNavigate={() => onOpen?.(ctx.articleId, ctx.hash)}
                  >
                    定位对应子项目解释 <ArrowUpRight size={14} aria-hidden="true" />
                  </RouteLink>
                ) : (
                  <span className="search-term-muted">
                    {ctx.articleId ? "关联专题暂未在当前频道开放" : "站内暂未设独立专题"}
                  </span>
                )}
              </div>
            ))}
          </div>
        </article>
      ))}

      {terms.length > 0 && (
        <div className="search-term-list">
          {terms.map((item) => (
            <article className="search-term-card" key={item.key}>
              <div className="search-term-card-top">
                <span className={`search-term-pill kind-${item.kind}`}>{item.badge}</span>
                <span className="search-term-code">{item.code}</span>
                <span className="search-term-reason">{item.matchReason}</span>
              </div>
              <div className="search-term-card-body">
                <b>{item.title}</b>
                {item.subtitle && <small className="search-term-sub">{item.subtitle}</small>}
                <p>{item.summary}</p>
              </div>
              {item.available ? (
                <RouteLink
                  page="article"
                  id={item.articleId}
                  hash={item.hash}
                  className="search-term-jump"
                  onNavigate={() => onOpen?.(item.articleId, item.hash)}
                >
                  {item.kind === "glossary" ? `定位专题中的 ${item.code}` : "查看对应专题详解"}
                  <ArrowUpRight size={14} aria-hidden="true" />
                </RouteLink>
              ) : (
                <span className="search-term-muted">关联专题暂未在当前频道开放</span>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
