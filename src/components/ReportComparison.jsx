import React, { useEffect, useRef, useState } from "react";
import { Box, ZoomIn } from "lucide-react";
import { Citation } from "./ContentUI";
import DiagramLabel from "./DiagramLabel";
import ComparisonDiagram from "./ComparisonDiagrams";
import "./report-comparison.css";

export default function ReportComparison({ detail, spec, onZoom }) {
  const { question, shared, plate, items, takeaway, sourceIds, note, anchor } = spec;
  const titleId = `${anchor}-title`;
  const gallery = plate && items.map(([type, caption, alt]) => ({
    src: `/media/comparisons/${plate}-${type}.webp`, caption, alt, credit: `${alt} ${note}`,
  }));
  const list = useRef(null);
  const [status, setStatus] = useState("loading");
  const ready = status === "ready";
  const [depth, setDepth] = useState(true);
  // Swap the plates together. SSR, disabled scripts and failed requests
  // keep the original inline diagrams, with the same aspect ratio and anchors.
  useEffect(() => {
    if (!plate) return;
    const images = Array.from(list.current.querySelectorAll("img"));
    const check = () => {
      if (images.some(img => img.complete && !img.naturalWidth)) setStatus("failed");
      else if (images.every(img => img.complete)) setStatus("ready");
      else setStatus("loading");
    };
    for (const img of images) {
      img.addEventListener("load", check);
      img.addEventListener("error", check);
    }
    check();
    return () => {
      for (const img of images) {
        img.removeEventListener("load", check);
        img.removeEventListener("error", check);
      }
    };
  }, [plate]);

  return (
    <section id={anchor} className="report-comparison diagram-card" aria-labelledby={titleId}>
      <div className="comparison-header">
        <DiagramLabel>{spec.label}</DiagramLabel>
        {status === "failed" ? (
          <span className="comparison-fallback" role="status">立体图暂不可用，已显示平面图</span>
        ) : plate && (
          <div className="comparison-modes" role="group" aria-label="图解视图" style={{ visibility: ready ? "visible" : "hidden" }}>
            <button type="button" aria-pressed={depth} onClick={() => setDepth(true)}>
              <Box size={15} aria-hidden="true" />立体图
            </button>
            <button type="button" aria-pressed={!depth} onClick={() => setDepth(false)}>平面图</button>
          </div>
        )}
      </div>
      <h2 className="diagram-title" id={titleId}>{question}</h2>
      {shared && <p className="comparison-common">{shared}</p>}
      <ul className="comparison-items" ref={list}>
        {items.map(([type, label, text], index) => {
          return (
            <li key={type}>
              {plate ? (
                <div className="comparison-plate">
                  <ComparisonDiagram plate={plate} type={type} />
                  <button
                    type="button"
                    aria-label={`放大查看${label}立体图`}
                    aria-haspopup="dialog"
                    disabled={!ready || !depth}
                    onClick={() => onZoom({ gallery, index })}
                  >
                    <img src={gallery[index].src} width="960" height="564" loading="lazy" decoding="async" alt="" />
                    <ZoomIn size={14} aria-hidden="true" />
                  </button>
                </div>
              ) : <strong>{type} 值</strong>}
              <div><h3>{label}</h3><p>{text}</p></div>
            </li>
          );
        })}
      </ul>
      <p className="comparison-takeaway">
        {takeaway}
        <Citation ids={sourceIds} references={detail.references} prefix="article-source" />
      </p>
      <p className="comparison-note">{plate && "知愈自制示意图 · "}{note}</p>
    </section>
  );
}
