import React, { useEffect, useState } from "react";
import { ArrowRight, BookOpen, Check, Plus } from "lucide-react";
import { RouteLink } from "./RouteLink";
import {
  buildCoReadingPath,
  CO_READING_MAX_TERMS,
  coReadingTermsByTopic,
  loadCoReadingDraft,
  saveCoReadingDraft,
  normalizeCoReadingDraft,
} from "../services/co-reading";

// Secondary co-reading entry rendered on supported indicator articles.
// Strictly requires users to pick the exact report wording (never auto-adds all
// terms of a topic when multiple terms exist, per §3.1 item 3).
export default function ArticleCoReadingEntry({ topic, go }) {
  const terms = coReadingTermsByTopic(topic);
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
      const next = normalizeCoReadingDraft({ ...current, termIds: current.termIds.filter((id) => id !== termId) });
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
        <h2 id="article-coread-title">选词发给家人</h2>
        {draft.termIds.length > 0 && (
          <RouteLink
            page="coread"
              hash="#coread-workspace"
            className="text-link"
              onNavigate={() => go?.("coread", "", "#coread-workspace")}
          >
            去整理已选（{draft.termIds.length} 项）
            <ArrowRight size={14} aria-hidden="true" />
          </RouteLink>
        )}
      </div>
      <p className="article-coread-note">
        {terms.length > 1
          ? "按报告原文选词。只讲一个词，直接打开单题共读。要合在一页，可以逐个加入。"
          : "先核对报告中的完整表述。可以单独分享，也可以和其他词一起整理。"}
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
                <small>{term.exactScopeNote}</small>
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
