import React from "react";
import { ArrowUpRight } from "lucide-react";
import ComparisonLink from "./ComparisonLink";
import { RouteLink } from "./RouteLink";
import { buildCoReadingPath, coReadingCheckPath } from "../services/co-reading";

// Shared by search and glossary: discovery candidates never become report selections.
export default function CoReadingMatches({ result, onNavigate }) {
  if (result?.sample) {
    return <ComparisonLink sample={result.sample} onNavigate={onNavigate} showLabel />;
  }
  if (!result?.query || !result.matches.length) return null;
  const exact = result.exactMatches.length > 0;
  return (
    <div className="search-coread-strip" aria-label="体检词共读匹配结果">
      <b>{exact ? "原词图解与分享" : "报告上写的是下面的完整表述吗？"}</b>
      {!exact && <p>只在报告写明完整限定时选择，拿不准可以先读专题。</p>}
      <div className="search-coread-links">
        {result.matches.slice(0, 3).map(item => {
          const path = exact ? buildCoReadingPath({ termIds: [item.id] }) : coReadingCheckPath(item.id);
          return <div key={item.id} className="coread-match-item">
            <RouteLink href={path} className="search-coread-pill" onNavigate={() => onNavigate?.(path)}>
              {exact ? "看图解／分享：" : "核对原词："}{item.term}<ArrowUpRight size={13} aria-hidden="true" />
            </RouteLink>
            {!exact && item.exactScopeNote && <small>{item.exactScopeNote}</small>}
          </div>;
        })}
      </div>
    </div>
  );
}
