import React from "react";
import { CalendarClock, FileText, Stethoscope } from "lucide-react";
import { visitPrepFor } from "../services/visit-prep";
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
        <span className="visit-prep-kicker">复诊实用贴士 · 针对「{detail.title}」</span>
        <h2 id="visit-prep-title">如果打算去门诊复核，先看这 3 件事</h2>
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
            复查时机与避开干扰
          </dt>
          <dd>{prep.timing}</dd>
        </div>
        <div className="visit-prep-item">
          <dt>
            <FileText size={15} aria-hidden="true" />
            门诊建议随身携带
          </dt>
          <dd>{prep.bring}</dd>
        </div>
      </dl>
      <p className="visit-prep-disclaimer">
        科室选择与复查时机因个人伴随症状及医院分科略有差异，具体以挂号导诊与接诊医生建议为准。
      </p>
    </section>
  );
}
