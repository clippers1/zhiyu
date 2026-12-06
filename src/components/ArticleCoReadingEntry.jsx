import React, { useEffect, useState } from "react";
import { ArrowRight, BookOpen, Check, Plus } from "lucide-react";
import { RouteLink } from "./RouteLink";
import {
  buildCoReadingPath,
  CO_READING_MAX_TERMS,
  coReadingTermsByTopic,
  loadCoReadingDraft,
  saveCoReadingDraft,
} from "../services/co-reading";

// Secondary co-reading entry rendered on supported indicator articles.
// Strictly requires users to pick the exact report wording (never auto-adds all
// terms of a topic when multiple terms exist, per §3.1 item 3).
export default function ArticleCoReadingEntry({ topicId, go }) {
  const terms = coReadingTermsByTopic(topicId);
  const [draft, setDraft] = useState({ termIds: [], compareIds: [], questionIds: [] });
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const sync = () => setDraft(loadCoReadingDraft());
    sync();
    window.addEventListener("zhiyu:storage-cleared", sync);
    return () => window.removeEventListener("zhiyu:storage-cleared", sync);
  }, []);

  if (!terms.length) return null;

  function toggle(termId) {
    setNotice("");
    const current = loadCoReadingDraft();
    if (current.termIds.includes(termId)) {
      const next = { ...current, termIds: current.termIds.filter((id) => id !== termId) };
      saveCoReadingDraft(next);
      setDraft(next);
      return;
    }
    if (current.termIds.length >= CO_READING_MAX_TERMS) {
      setNotice(`已达单份共读上限（${CO_READING_MAX_TERMS} 项），请前往整理页查看或分开整理。`);
      return;
    }
    const next = { ...current, termIds: [...current.termIds, termId] };
    saveCoReadingDraft(next);
    setDraft(next);
  }

  function openPath(path) {
    const [, search = ""] = path.split("?");
    go?.("coread", "", "", search ? `?${search}` : "");
  }

  return (
    <section
      id="article-coread-entry"
      className="article-coread-entry"
      aria-labelledby="article-coread-title"
    >
      <div className="article-coread-head">
        <h2 id="article-coread-title">体检词共读 · 整理给家人一起看</h2>
        {draft.termIds.length > 0 && (
          <RouteLink
            page="coread"
            className="text-link"
            onNavigate={() => go?.("coread")}
          >
            去整理已选（{draft.termIds.length} 项）
            <ArrowRight size={14} aria-hidden="true" />
          </RouteLink>
        )}
      </div>
      <p className="article-coread-note">
        {terms.length > 1
          ? "本专题包含多个易混报告原词，请按原报告实际写到的表述单独选择（不会自动全选），可直接单题分享或合并最多 6 项。"
          : "可直接打开以下报告原词的单题共读页发给家人，或先加入本次共读清单与其他原词合并。"}
      </p>
      {notice && (
        <p className="coread-limit-notice" role="status">
          {notice}
        </p>
      )}
      <div className="article-coread-terms">
        {terms.map((term) => {
          const selected = draft.termIds.includes(term.id);
          const singlePath = buildCoReadingPath({ termIds: [term.id] });
          return (
            <div className="article-coread-row" key={term.id}>
              <div>
                <b>{term.term}</b>
                <small>{term.observing}</small>
              </div>
              <div className="article-coread-btns">
                <button
                  type="button"
                  className={selected ? "secondary-button is-active" : "primary-button"}
                  aria-pressed={selected}
                  onClick={() => toggle(term.id)}
                >
                  {selected ? <Check size={14} aria-hidden="true" /> : <Plus size={14} aria-hidden="true" />}
                  <span>{selected ? "已加入" : "加入共读"}</span>
                </button>
                <RouteLink
                  href={singlePath}
                  className="secondary-button"
                  onNavigate={() => openPath(singlePath)}
                >
                  <BookOpen size={14} aria-hidden="true" />
                  单题共读
                </RouteLink>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
