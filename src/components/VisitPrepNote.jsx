import React from "react";
import { CalendarClock, FileText, Stethoscope } from "lucide-react";
import { visitPrepFor, VISIT_PREP_META } from "../services/visit-prep";
import "./visit-prep-note.css";

export default function VisitPrepNote({ detail }) {
  if (!detail || detail.kind !== "indicator") return null;
  const prep = visitPrepFor(detail.id);
  if (!prep) return null;

  return (
    <section
      className="visit-prep-note"
      id="article-visit-prep"
      aria-labelledby="visit-prep-title"
    >
      <div className="visit-prep-head">
        <span className="visit-prep-kicker">复诊准备参考 · 针对「{detail.title}」</span>
        <h2 id="visit-prep-title">如果打算去门诊复核，可以先了解这 3 件事</h2>
      </div>
      <dl className="visit-prep-grid">
        <div className="visit-prep-item">
          <dt>
            <Stethoscope size={15} aria-hidden="true" />
            常见对应科室参考
          </dt>
          <dd>{prep.dept}</dd>
        </div>
        <div className="visit-prep-item">
          <dt>
            <CalendarClock size={15} aria-hidden="true" />
            常见干扰与检查准备
          </dt>
          <dd>{prep.timing}</dd>
        </div>
        <div className="visit-prep-item">
          <dt>
            <FileText size={15} aria-hidden="true" />
            就诊常备历史材料
          </dt>
          <dd>{prep.bring}</dd>
        </div>
      </dl>
      <p className="visit-prep-disclaimer">
        {VISIT_PREP_META.sourceBasis} 科室分科与具体复查安排请以挂号导诊及接诊医生意见为准（整理日期：{VISIT_PREP_META.updatedAt}）。
      </p>
    </section>
  );
}
