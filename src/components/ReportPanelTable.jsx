import React, { useEffect, useMemo, useState } from "react";
import { ListFilter, Search, X } from "lucide-react";
import { Citation } from "./ContentUI";
import InlineGlossaryText from "./InlineGlossaryText";
import { buildMetricAnchorIds, findMetricIndexForHash } from "../services/unified-search";
import "./report-panel-table.css";

function normalize(text) {
  return String(text || "")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\s\-_()（）/·]+/g, "");
}

export default function ReportPanelTable({ detail, isStory = false, publishedIds = null, onOpen }) {
  const [filter, setFilter] = useState("");
  const [highlightedIdx, setHighlightedIdx] = useState(-1);
  const metrics = Array.isArray(detail?.metrics) ? detail.metrics : [];
  const anchorIds = useMemo(() => buildMetricAnchorIds(metrics), [metrics]);

  const [lastId, setLastId] = useState(detail?.id);
  if (detail?.id !== lastId) {
    setLastId(detail?.id);
    setFilter("");
    setHighlightedIdx(-1);
  }

  useEffect(() => {
    if (!metrics.length || typeof window === "undefined") return undefined;
    const focusHashMetric = () => {
      const idx = findMetricIndexForHash(metrics, window.location.hash);
      if (idx < 0) {
        setHighlightedIdx(-1);
        return;
      }
      setFilter("");
      setHighlightedIdx(idx);
      const targetId = anchorIds[idx];
      requestAnimationFrame(() => {
        const el = document.getElementById(targetId);
        if (el) el.scrollIntoView({ block: "center" });
      });
    };
    focusHashMetric();
    window.addEventListener("hashchange", focusHashMetric);
    return () => window.removeEventListener("hashchange", focusHashMetric);
  }, [detail?.id, metrics, anchorIds]);

  const showSearch = metrics.length >= 6;
  const filtered = useMemo(() => {
    const q = normalize(filter);
    if (!q) return metrics.map((item, idx) => ({ item, idx }));
    return metrics
      .map((item, idx) => ({ item, idx }))
      .filter(({ item }) => normalize(`${item.name} ${item.text}`).includes(q));
  }, [metrics, filter]);

  if (!metrics.length) return null;

  const placeholderHint = metrics
    .slice(0, 3)
    .map((m) => m.name.replace(/（[^）]*）/, "").trim())
    .join("、");

  return (
    <section
      className="report-panel-section"
      id="article-metrics"
      aria-labelledby="article-metrics-title"
    >
      <div className="report-panel-head">
        <div>
          <span className="report-panel-kicker">
            <ListFilter size={13} aria-hidden="true" />
            报告单逐行速查 · 共 {metrics.length} 项
          </span>
          <h2 id="article-metrics-title">
            {isStory ? "常见项目与分工" : "单子上的常见子项目与分工"}
          </h2>
        </div>
      </div>

      {showSearch && (
        <div className="report-panel-search-wrap">
          <label className="report-panel-search">
            <Search size={15} aria-hidden="true" />
            <input
              type="search"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder={`输入本项行名或缩写快速定位（如 ${placeholderHint}）`}
              aria-label={`在${detail.title}子项目中快速筛选`}
            />
            {filter && (
              <button
                type="button"
                className="report-panel-clear"
                aria-label="清空子项目筛选"
                onClick={() => setFilter("")}
              >
                <X size={14} aria-hidden="true" />
              </button>
            )}
          </label>
          {filter.trim() && (
            <span className="report-panel-match" role="status">
              匹配 {filtered.length} / {metrics.length} 项
            </span>
          )}
        </div>
      )}

      {filtered.length > 0 ? (
        <div className={`report-panel-grid${metrics.length >= 6 ? " dense" : ""}`}>
          {filtered.map(({ item, idx }) => {
            const anchorId = anchorIds[idx];
            const isHighlighted = highlightedIdx === idx;
            return (
              <article
                className={`report-panel-card${isHighlighted ? " highlighted" : ""}`}
                id={anchorId}
                key={item.name}
              >
                <div className="report-panel-card-head">
                  <span className="report-panel-no" aria-hidden="true">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <h3>{item.name}</h3>
                  {isHighlighted && <span className="report-panel-pinned">已定位</span>}
                </div>
                <p>
                  <InlineGlossaryText
                    text={item.text}
                    seen={new Set()}
                    currentArticleId={detail.id}
                    publishedIds={publishedIds}
                    onOpenArticle={onOpen}
                  />
                  <Citation
                    ids={item.sourceIds}
                    references={detail.references}
                    prefix="article-source"
                  />
                </p>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="report-panel-empty">
          <p>当前专题的子项目里没有找到「{filter}」。</p>
          <button type="button" onClick={() => setFilter("")}>
            显示全部 {metrics.length} 项
          </button>
        </div>
      )}
    </section>
  );
}
