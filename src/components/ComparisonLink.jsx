import React from "react";
import { ArrowRight, Columns2, Clock3, Layers, ScanLine } from "lucide-react";
import { buildCoReadingPath } from "../services/co-reading";
import { RouteLink } from "./RouteLink";

const icons = { "glucose-window": Clock3, "carotid-wall": ScanLine, "gastritis-layer": Layers };

export default function ComparisonLink({ sample, onNavigate, showLabel = false, showDetails = false }) {
  const path = buildCoReadingPath({ sampleId: sample.id });
  const Icon = icons[sample.id] || Columns2;
  const title = showDetails
    ? (sample.questionIds.length ? "查看逐项对照与提问示例" : "查看逐项对照")
    : sample.subtitle;
  return (
    <RouteLink href={path} className="comparison-link" onNavigate={onNavigate && (() => onNavigate(path))}>
      <span className="comparison-icon"><Icon size={19} aria-hidden="true" /></span>
      <span>
        {showLabel && <small>对照图解 · 公开科普示例</small>}
        <b>{title}</b>
      </span>
      <ArrowRight size={16} aria-hidden="true" />
    </RouteLink>
  );
}
