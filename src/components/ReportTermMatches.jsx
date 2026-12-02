import React from "react";
import { AlertCircle, ArrowUpRight, BookMarked, RefreshCw } from "lucide-react";
import { RouteLink } from "./RouteLink";

function UnavailableHint({ linkState, hasArticleId, onRetryCatalog }) {
  if (!hasArticleId) {
    return <span className="search-term-muted">站内暂未设独立专题</span>;
  }
  if (linkState === "loading") {
    return <span className="search-term-muted">正在核对专题开放状态…</span>;
  }
  if (linkState === "error") {
    return (
      <span className="search-term-muted search-term-retry-wrap">
        公开目录暂未连通，暂不跳转
        {onRetryCatalog && (
          <button type="button" className="search-term-retry" onClick={onRetryCatalog}>
            <RefreshCw size={12} aria-hidden="true" />
            重新核对
          </button>
        )}
      </span>
    );
  }
  return <span className="search-term-muted">关联专题暂未在当前频道开放</span>;
}

// Renders exact report-term quick matches (abbreviations, conclusion phrases,
// and multi-meaning context disambiguation) above general article/organ search results.
// Strictly fail-closed: only renders jumps when catalog verification succeeds.
export default function ReportTermMatches({ matches, catalogState, onRetryCatalog, onOpen }) {
  const ambiguous = matches?.ambiguous || [];
  const terms = matches?.terms || [];
  if (!ambiguous.length && !terms.length) return null;

  return (
    <section className="search-term-matches" aria-label="报告原词精确速查">
      <div className="search-term-matches-head">
        <BookMarked size={14} aria-hidden="true" />
        <span>报告原词速查与专题入口</span>
      </div>

      {catalogState === "error" && (
        <div className="search-catalog-warning" role="alert">
          <span>当前无法连接公开目录核对专题状态，以下保留术语基础释义，暂不开放专题跳转。</span>
          {onRetryCatalog && (
            <button type="button" className="search-term-retry" onClick={onRetryCatalog}>
              <RefreshCw size={12} aria-hidden="true" />
              重新核对目录
            </button>
          )}
        </div>
      )}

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
                    {ctx.isSubItem ? "定位对应子项目解释" : "查看对应专题详解"}
                    <ArrowUpRight size={14} aria-hidden="true" />
                  </RouteLink>
                ) : (
                  <UnavailableHint
                    linkState={ctx.linkState}
                    hasArticleId={Boolean(ctx.articleId)}
                    onRetryCatalog={onRetryCatalog}
                  />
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
                item.targets?.length > 1 ? (
                  <div className="search-term-jump-group">
                    {item.targets.map((target) => (
                      <RouteLink
                        key={target.hash}
                        page="article"
                        id={item.articleId}
                        hash={target.hash}
                        className="search-term-jump"
                        onNavigate={() => onOpen?.(item.articleId, target.hash)}
                      >
                        定位专题中的 {target.label}
                        <ArrowUpRight size={14} aria-hidden="true" />
                      </RouteLink>
                    ))}
                  </div>
                ) : (
                  <RouteLink
                    page="article"
                    id={item.articleId}
                    hash={item.hash}
                    className="search-term-jump"
                    onNavigate={() => onOpen?.(item.articleId, item.hash)}
                  >
                    {item.isSubItem ? `定位专题中的 ${item.targetLabel || item.code}` : "查看对应专题详解"}
                    <ArrowUpRight size={14} aria-hidden="true" />
                  </RouteLink>
                )
              ) : (
                <UnavailableHint
                  linkState={item.linkState}
                  hasArticleId={true}
                  onRetryCatalog={onRetryCatalog}
                />
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
