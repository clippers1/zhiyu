import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  BookOpen,
  Check,
  Eye,
  FileText,
  Layers,
  Plus,
  RefreshCw,
  Search,
  Share2,
  Trash2,
  X,
} from "lucide-react";
import { useContent } from "../hooks";
import { contentKey, useReader } from "../reader-context";
import { RouteLink } from "./RouteLink";
import { BoundaryNote, RunHead } from "./ContentUI";
import ComparisonLink from "./ComparisonLink";
import CoReadingShare from "./CoReadingShare";
import CoReadingDiagram from "./CoReadingDiagrams";
import { contentTrust } from "../services/content-status";
import {
  buildCoReadingPath,
  candidateQuestionsForTerms,
  clearCoReadingDraft,
  CO_READING_INTEGRITY_WARNING,
  CO_READING_MAX_QUESTIONS,
  CO_READING_MAX_TERMS,
  CO_READING_NOTICE,
  coReadingShare,
  CO_READING_TERM_MAP,
  CO_READING_TERMS,
  loadCoReadingDraft,
  parseCoReadingParams,
  requiredTopicIdsForTerms,
  resolveCoReadingState,
  saveCoReadingDraft,
  searchCoReadingTerms,
  publishedCoReadingCatalog,
  normalizeCoReadingDraft,
  coReadingCheckPath,
} from "../services/co-reading";

// Loads live published indicator topic records for the requested topic IDs.
// Uses SSR preloaded data synchronously when present and respects publishedIdSet
// so withdrawn topics are never rendered from stale state.
function usePublishedTopics(topicIds, publishedIdSet, catalogStatus) {
  const { preloaded, repository } = useReader();
  const stableIds = useMemo(() => {
    const uniq = [...new Set(topicIds)].sort();
    return uniq.filter((id) => !publishedIdSet || publishedIdSet.has(id));
  }, [topicIds, publishedIdSet]);
  const key = stableIds.join(",");

  const initialMap = useMemo(() => {
    const map = new Map();
    for (const id of stableIds) {
      const hit = preloaded[contentKey("get", ["indicator", id])];
      if (hit) map.set(id, hit);
    }
    return map;
  }, [key, preloaded]);

  const allPreloaded = stableIds.every((id) => initialMap.has(id));
  const [loaded, setLoaded] = useState(null);
  const [loading, setLoading] = useState(!allPreloaded && catalogStatus === "ready" && stableIds.length > 0);
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (catalogStatus !== "ready") return;
    if (allPreloaded) {
      setLoaded(null);
      setLoading(false);
      setError(null);
      return;
    }
    let active = true;
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    Promise.all(
      stableIds.map(async (id) => {
        if (initialMap.has(id)) return [id, initialMap.get(id)];
        try {
          const detail = await repository.get("indicator", id, { signal: controller.signal, refresh: true });
          return [id, detail];
        } catch (err) {
          if (err?.name === "AbortError") throw err;
          if (/404|不存在|找不到/i.test(String(err?.message || ""))) {
            return [id, null];
          }
          throw err;
        }
      })
    )
      .then((entries) => {
        if (!active) return;
        const next = new Map();
        for (const [id, detail] of entries) {
          if (detail) next.set(id, detail);
        }
        setLoaded({ key, map: next });
        setLoading(false);
      })
      .catch((err) => {
        if (!active || err?.name === "AbortError") return;
        setError(err?.message || "无法读取公开专题信息");
        setLoading(false);
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [key, catalogStatus, allPreloaded, attempt, repository, initialMap]);

  return {
    topicMap: allPreloaded ? initialMap : loaded?.map,
    loading: loading || (!allPreloaded && loaded?.key !== key),
    error,
    retry: () => setAttempt((n) => n + 1),
  };
}

function Sources({ references, label }) {
  if (!references?.length) return null;
  return (
    <details className="coread-sources-details">
      <summary>{label}（{references.length} 份）</summary>
      <ul className="coread-source-list">
        {references.map(ref => (
          <li key={ref.id}>
            <a href={ref.url} target="_blank" rel="noreferrer">
              {ref.title}<ArrowUpRight size={13} aria-hidden="true" />
            </a>
            <small>
              {ref.publisher}
              {ref.locator && ` · ${ref.locator}`}
              {ref.accessedAt && ` · 链接核验 ${ref.accessedAt}`}
            </small>
          </li>
        ))}
      </ul>
    </details>
  );
}

function ComparisonCard({ comparison, isSample }) {
  const leftLabel = comparison.leftTerm.term;
  const rightLabel = comparison.rightTerm.term;

  return (
    <section
      className="coread-comparison-card"
      aria-labelledby={`comp-title-${comparison.id}`}
      data-comparison-id={comparison.id}
    >
      <div className="coread-comparison-head">
        {!isSample && <span className="coread-pill coread-pill-compare">
          <Layers size={13} aria-hidden="true" />
          概念对照
        </span>}
        <h2 id={`comp-title-${comparison.id}`} className={isSample ? "visually-hidden" : undefined}>{comparison.title}</h2>
        <p className="coread-comparison-summary">{comparison.summary}</p>
        {!isSample && <div className="coread-comparison-badges">
          <span className={`coread-role-tag ${comparison.hasLeft ? "selected" : "reference"}`}>
            {leftLabel} · {comparison.hasLeft ? "本次所选词" : "对照知识，不代表报告发现"}
          </span>
          <span className={`coread-role-tag ${comparison.hasRight ? "selected" : "reference"}`}>
            {rightLabel} · {comparison.hasRight ? "本次所选词" : "对照知识，不代表报告发现"}
          </span>
        </div>}
      </div>

      <p className="coread-comparison-boundary">{comparison.boundaryNote}</p>
      <CoReadingDiagram diagram={comparison.diagram} compact />

      <details className="coread-more coread-comparison-details">
        <summary>逐项对照看区别</summary>
      <div className="coread-comparison-table-wrap">
        <table className="coread-comparison-table">
          <thead>
            <tr>
              <th scope="col">观察维度</th>
              <th scope="col">
                {leftLabel}
                {!comparison.hasLeft && <small className="coread-th-ref">（对照知识，不代表报告发现）</small>}
              </th>
              <th scope="col">
                {rightLabel}
                {!comparison.hasRight && <small className="coread-th-ref">（对照知识，不代表报告发现）</small>}
              </th>
            </tr>
          </thead>
          <tbody>
            {comparison.rows.map((row) => (
              <tr key={row.dimension}>
                <th scope="row">{row.dimension}</th>
                <td data-label={comparison.hasLeft ? leftLabel : `${leftLabel}（对照知识，不代表报告发现）`}>{row.left}</td>
                <td data-label={comparison.hasRight ? rightLabel : `${rightLabel}（对照知识，不代表报告发现）`}>{row.right}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      </details>
      <Sources references={comparison.references} label="查看对照与图示来源" />
    </section>
  );
}

function TermDetailCard({ term, showDiagram, compact, index, totalCount, onOpen }) {
  const trust = contentTrust(term);
  const checkedAt = trust.kind === "reviewed" ? term.review.reviewedAt :
    trust.kind === "source-curated" ? term.sourceCheck.checkedAt : null;

  return (
    <article
      className="coread-term-card"
      id={`coread-term-${term.id}`}
      data-term-id={term.id}
    >
      <header className="coread-term-head">
        <div className="coread-term-meta">
          {totalCount > 1 && <span className="coread-term-index">0{index + 1}</span>}
          <span className="coread-pill">{term.examType}</span>
          <span className="coread-meta-muted">{term.organ}</span>
        </div>
        <h2>{term.term}</h2>
        <p className="coread-observing">{term.observing}</p>
        <p className="coread-exact-scope">{term.exactScopeNote}</p>
      </header>

      <div className="coread-boundary-box" role="note" aria-label={`${term.term}的解释限制`}>
        <p><b>仅凭这个词能判断吗？</b><br />{term.cannotConclude}</p>
        <p>{term.doctorContext}</p>
      </div>
      {showDiagram && <CoReadingDiagram diagram={term.diagram} compact />}
      {compact ? <details className="coread-more">
        <summary>进一步了解这个词的机制</summary>
        <div className="coread-term-body">{term.paragraphs.map((text, idx) => <p key={idx}>{text}</p>)}</div>
      </details> : <div className="coread-term-body">{term.paragraphs.map((text, idx) => <p key={idx}>{text}</p>)}</div>}

      <footer className="coread-term-footer">
        <div className="coread-trust-line">
          <span className={`coread-trust-badge tone-${trust.trusted ? "ok" : "warm"}`}>{trust.label}{checkedAt && ` · ${checkedAt.slice(0, 10)}`}</span>
          <span>
            专题 v{term.topicVersion} · 更新 {term.topicUpdatedAt?.slice(0, 10)}
          </span>
        </div>

        <Sources references={term.references} label="查看本词核对来源" />

        <div className="coread-term-links">
          <RouteLink
            page="article"
            id={term.topicId}
            className="text-link"
            onNavigate={() => onOpen?.(term.topicId)}
          >
            深入阅读《{term.topicTitle}》完整专题与纠错反馈
            <ArrowRight size={14} aria-hidden="true" />
          </RouteLink>
        </div>
      </footer>
    </article>
  );
}

function ReaderDocument({
  resolved,
  parsed,
  publishedTopics,
  draft,
  onAddTerm,
  go,
  onOpen,
  onEditDraft,
  onToggleOptionalCompare,
}) {
  const isSample = resolved.mode === "sample";
  const count = resolved.activeTerms.length;
  const share = coReadingShare(resolved);
  const single = share && !isSample && count === 1 ? resolved.activeTerms[0] : null;
  const staged = single && draft.termIds.includes(single.id);
  const full = draft.termIds.length >= CO_READING_MAX_TERMS;
  const replacesDraft = share && !isSample && draft.termIds.length > 0 && buildCoReadingPath(draft) !== share.path;
  function editSelection() {
    onEditDraft({
      termIds: resolved.activeTerms.map(t => t.id),
      compareIds: resolved.comparisons.filter(c => !c.bothSelected).map(c => c.id),
      questionIds: resolved.selectedQuestions.map(q => q.id),
    });
  }

  return (
    <div className="coread-reader" data-coread-mode={resolved.mode}>
      {resolved.hasIntegrityWarning && (
        <div className="coread-integrity-alert" role="alert">
          <AlertTriangle size={18} aria-hidden="true" />
          <div>
            <strong>链接不完整或部分内容已下线</strong>
            <p>{CO_READING_INTEGRITY_WARNING}</p>
            {resolved.withdrawnTerms.length > 0 && (
              <p className="coread-alert-detail">
                当前频道暂未开放的词条：{resolved.withdrawnTerms.map((t) => t.term).join("、")}
              </p>
            )}
            {resolved.invalidTermTokens.length > 0 && (
              <p className="coread-alert-detail">
                未能识别的参数片段：{resolved.invalidTermTokens.join("、")}
              </p>
            )}
            {resolved.overflowTruncated && (
              <p className="coread-alert-detail">
                原链接超出首版单页上限（最多 {CO_READING_MAX_TERMS} 项词条、{CO_READING_MAX_QUESTIONS} 条问题），超出部分未静默合并，请分开整理。
              </p>
            )}
          </div>
        </div>
      )}

      {count > 0 && <header className="coread-reader-head">
        {isSample ? (
          <>
            <span className="coread-sample-badge">科普示例 · 不对应任何人的报告</span>
            <h1>{resolved.sample.subtitle}</h1>
          </>
        ) : (
          <>
            <RunHead>
              <b>体检词共读</b> / 概念与边界说明
            </RunHead>
            <h1>体检词共读 · 共 {count} 项</h1>
          </>
        )}
        <p className="coread-opening-notice" role="note">
          {isSample ? "图解用于区分两个概念。个人情况请结合原报告和医生的说明理解。" : CO_READING_NOTICE}
        </p>
      </header>}

      {share && <div className="coread-reader-tools">
        <details className="coread-reader-share coread-more">
          <summary><Share2 size={16} aria-hidden="true" />分享本页</summary>
          <CoReadingShare share={share} />
        </details>
        {single && (staged || full ? (
          <RouteLink page="coread" hash="#coread-workspace" className="text-link" onNavigate={() => go("coread", "", "#coread-workspace")}>
            {staged ? "已加入，查看清单" : "清单已满，去整理"}（{draft.termIds.length}）
            <ArrowRight size={15} aria-hidden="true" />
          </RouteLink>
        ) : (
          <button type="button" className="text-link" onClick={() => onAddTerm(single.id)}>
            <Plus size={15} aria-hidden="true" />把这个词加入清单
          </button>
        ))}
      </div>}

      {count === 0 ? (
        <section className="coread-empty-box">
          <h1>{isSample ? "这组对照图解暂未开放" : "这份共读内容暂时无法查看"}</h1>
          {publishedTopics.length > 0 && <>
            <p>你可以先阅读相关体检专题，了解检查的用途和限制。</p>
            {publishedTopics.map(topic => (
              <p key={topic.id}>
                <RouteLink page="article" id={topic.id} className="text-link" onNavigate={() => onOpen(topic.id)}>
                  阅读《{topic.title}》<ArrowRight size={15} aria-hidden="true" />
                </RouteLink>
              </p>
            ))}
          </>}
          <RouteLink page="indicators" className="text-link" onNavigate={() => go("indicators")}>
            浏览体检项目 <ArrowRight size={14} aria-hidden="true" />
          </RouteLink>
        </section>
      ) : (
        <>
          {/* Overview table only when > 1 term (per §3.3: N=1 skips redundant overview) */}
          {count > 1 && !isSample && (
            <section className="coread-overview" aria-labelledby="coread-overview-title">
              <h2 id="coread-overview-title">本次所选词概览</h2>
              <p className="coread-overview-note">
                按选词顺序排列，点词名查看解释。
              </p>
              <ol className="coread-overview-list">
                {resolved.activeTerms.map((term, idx) => (
                  <li key={term.id}>
                    <a href={`#coread-term-${term.id}`}>
                      <span className="coread-ov-num">0{idx + 1}</span>
                      <span className="coread-ov-copy"><b>{term.term}</b></span>
                    </a>
                  </li>
                ))}
              </ol>
            </section>
          )}

          <div className="coread-terms-stack">
            {resolved.activeTerms.map((term, index) => {
              const comparison = resolved.comparisons.find(c => c.termIds.includes(term.id));
              const showComparison = comparison && resolved.activeTerms.find(t => comparison.termIds.includes(t.id))?.id === term.id;
              return <React.Fragment key={term.id}>
                {showComparison && <ComparisonCard comparison={comparison} isSample={isSample} />}
                <TermDetailCard term={term} showDiagram={!comparison} compact={Boolean(comparison)}
                  index={index} totalCount={count} onOpen={onOpen} />
              </React.Fragment>;
            })}
          </div>

          {/* Optional single-sided comparison opt-in (§4: never auto-insert unselected partner) */}
          {share && !isSample && resolved.optionalComparisons.length > 0 && (
            <section className="coread-optin-strip" aria-label="可选概念对照">
              {resolved.optionalComparisons.map((comp) => {
                const partner =
                  comp.referenceOnlyTermId === comp.leftTerm.id
                    ? comp.leftTerm
                    : comp.rightTerm;
                const nextCompareIds = [
                  ...new Set([...parsed.compareIds, comp.id]),
                ];
                const nextPath = buildCoReadingPath({
                  termIds: resolved.activeTerms.map((t) => t.id),
                  compareIds: nextCompareIds,
                  questionIds: resolved.selectedQuestions.map((q) => q.id),
                });
                return (
                  <div className="coread-optin-card" key={comp.id}>
                    <div>
                      <b>想了解它与「{partner.term}」有什么不同？</b>
                      <p>
                        点击后将补充概念对照，并醒目标注「{partner.term}」仅为对照知识，不代表报告发现。
                      </p>
                    </div>
                    <RouteLink
                      href={nextPath}
                      className="secondary-button"
                      onNavigate={() => onToggleOptionalCompare(comp.id)}
                    >
                      查看这项对照
                      <ArrowRight size={14} aria-hidden="true" />
                    </RouteLink>
                  </div>
                );
              })}
            </section>
          )}

          {/* Optional consultation preparation (§6: omitted completely if 0 questions chosen) */}
          {resolved.selectedQuestions.length > 0 && (
            <section className="coread-consult-box" aria-labelledby="coread-consult-title">
              <div className="coread-consult-head">
                <span className="coread-pill">咨询准备</span>
                <h2 id="coread-consult-title">沟通备忘与可带资料</h2>
                <p>{isSample ? "这些是提问示例，可按自己的情况选择。" : "以下是整理者想向医生核对的问题。"}</p>
              </div>
              <ol className="coread-question-list">
                {resolved.selectedQuestions.map((q) => (
                  <li key={q.id}>{q.text}</li>
                ))}
              </ol>
              <div className="coread-materials">
                <h3>
                  <FileText size={15} aria-hidden="true" />
                  咨询时可一并带上的已有资料
                </h3>
                <p className="coread-materials-note">
                  如已有，带上供医生对照；不需要为凑齐清单自行增加检查。本页不收集、不上传个人资料或药名。
                </p>
                <ul>
                  {resolved.materials.map((item) => (
                    <li key={item.id}>
                      <b>{item.title}：</b>
                      <span>{item.detail}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          )}

          {/* Share & actions */}
          <section className="coread-reader-actions" aria-label="分享与调整">
            {share && <CoReadingShare share={share} />}
            <div className="coread-secondary-actions">
              {isSample || !share ? (
                <RouteLink
                  page="coread"
                  className="secondary-button"
                  onNavigate={() => go("coread")}
                >
                  按我的报告原词自己整理
                </RouteLink>
              ) : replacesDraft ? (
                <details className="coread-more">
                  <summary>用本页内容重新整理</summary>
                  <p>这会替换当前标签页暂存的 {draft.termIds.length} 个词、对照和问题。</p>
                  <button type="button" className="secondary-button" onClick={editSelection}>确认替换清单</button>
                </details>
              ) : (
                <button type="button" className="secondary-button" onClick={editSelection}>
                  调整选词或补充问题
                </button>
              )}
              {!isSample && share && <RouteLink
                page="coread"
                className="text-link"
                hash={replacesDraft ? "#coread-workspace" : ""}
                onNavigate={() => go("coread", "", replacesDraft ? "#coread-workspace" : "")}
              >
                <ArrowLeft size={14} aria-hidden="true" />
                {replacesDraft ? "继续整理已有清单" : "查看其他体检词"}
              </RouteLink>}
            </div>
          </section>
        </>
      )}

      <BoundaryNote>
        本页内容用于帮助理解报告常见术语与概念边界，不作个体诊断或诊疗安排。如发现表述或来源问题，可点开对应专题页底部的匿名纠错入口向编辑反馈。
      </BoundaryNote>
    </div>
  );
}

export default function CoReading({ route, go, onOpen }) {
  const searchString =
    route?.search !== undefined
      ? route.search
      : typeof window !== "undefined"
        ? window.location.search
        : "";
  const parsed = useMemo(() => parseCoReadingParams(searchString), [searchString]);

  const publishedCatalog = useContent("list", [{ kind: "indicator", limit: 48 }]);
  const catalogStatus = publishedCatalog.error
    ? "error"
    : publishedCatalog.data?.items
      ? "ready"
      : "loading";

  const publishedIdSet = useMemo(() => {
    if (!publishedCatalog.data?.items) return null;
    return new Set(publishedCatalog.data.items.map((item) => item.id));
  }, [publishedCatalog.data]);

  const neededTopicIds = useMemo(() => {
    if (parsed.mode === "builder") {
      return requiredTopicIdsForTerms(CO_READING_TERMS.map((t) => t.id));
    }
    return requiredTopicIdsForTerms(parsed.termIds);
  }, [parsed.mode, parsed.termIds]);

  const topicsState = usePublishedTopics(neededTopicIds, publishedIdSet, catalogStatus);
  const effectiveStatus =
    catalogStatus === "error" || topicsState.error
      ? "error"
      : catalogStatus === "loading" || topicsState.loading
        ? "loading"
        : "ready";

  // Builder state (session-only via sessionStorage, hydrated post-mount to keep SSR HTML identical)
  const [draft, setDraft] = useState({ termIds: [], compareIds: [], questionIds: [] });
  const [draftReady, setDraftReady] = useState(false);
  const [filterQuery, setFilterQuery] = useState("");
  const [confirmedTermId, setConfirmedTermId] = useState(null);
  useEffect(() => setConfirmedTermId(null), [searchString, filterQuery]);
  useEffect(() => setFilterQuery(""), [searchString]);

  // The native fragment jump may run before the catalog or draft is available.
  useEffect(() => {
    if (effectiveStatus !== "ready" || !draftReady) return;
    const hash = window.location.hash;
    if (hash !== "#coread-picker" && hash !== "#coread-workspace") return;
    const target = document.getElementById(hash.slice(1));
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({ block: "start" });
  }, [effectiveStatus, searchString, draftReady]);

  useEffect(() => {
    setDraft(loadCoReadingDraft());
    setDraftReady(true);
    const onClear = () => {
      clearCoReadingDraft();
      setDraft({ termIds: [], compareIds: [], questionIds: [] });
    };
    window.addEventListener("zhiyu:storage-cleared", onClear);
    return () => window.removeEventListener("zhiyu:storage-cleared", onClear);
  }, []);

  function updateDraft(updater) {
    // Persist before following a real link in the server-rendered reader.
    const next = normalizeCoReadingDraft(typeof updater === "function" ? updater(draft) : updater);
    saveCoReadingDraft(next);
    setDraft(next);
  }

  function toggleTerm(termId) {
    updateDraft((prev) => {
      if (prev.termIds.includes(termId)) {
        const termIds = prev.termIds.filter((id) => id !== termId);
        const validQ = new Set(candidateQuestionsForTerms(termIds, topicsState.topicMap).map((q) => q.id));
        const questionIds = prev.questionIds.filter((qid) => validQ.has(qid));
        return { ...prev, termIds, questionIds };
      }
      if (prev.termIds.length >= CO_READING_MAX_TERMS) return prev;
      return { ...prev, termIds: [...prev.termIds, termId] };
    });
  }

  function moveTerm(index, direction) {
    updateDraft((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.termIds.length) return prev;
      const next = [...prev.termIds];
      [next[index], next[target]] = [next[target], next[index]];
      return { ...prev, termIds: next };
    });
  }

  function toggleCompare(compareId) {
    updateDraft((prev) => ({
      ...prev,
      compareIds: prev.compareIds.includes(compareId)
        ? prev.compareIds.filter((id) => id !== compareId)
        : [...prev.compareIds, compareId],
    }));
  }

  function toggleQuestion(questionId) {
    updateDraft((prev) => {
      if (prev.questionIds.includes(questionId)) {
        return {
          ...prev,
          questionIds: prev.questionIds.filter((id) => id !== questionId),
        };
      }
      if (prev.questionIds.length >= CO_READING_MAX_QUESTIONS) {
        return prev;
      }
      return { ...prev, questionIds: [...prev.questionIds, questionId] };
    });
  }

  function clearDraft() {
    clearCoReadingDraft();
    setDraft({ termIds: [], compareIds: [], questionIds: [] });
  }

  function navigateToCoReadingPath(path) {
    const [, search = ""] = path.split("?");
    go("coread", "", "", search ? `?${search}` : "");
  }

  // Fail-closed catalog error gate
  if (effectiveStatus === "error") {
    return (
      <div className="coread-page">
        <div className="coread-integrity-alert" role="alert">
          <AlertTriangle size={18} aria-hidden="true" />
          <div>
            <strong>公开目录暂未连通，无法核对词条发布状态</strong>
            <p>
              为避免展示已撤回或未经确认的医学内容，系统在无法核实公开目录状态时暂不放行页面内容，请稍后重试。
            </p>
            <button
              type="button"
              className="secondary-button"
              onClick={() => {
                publishedCatalog.retry();
                topicsState.retry();
              }}
            >
              <RefreshCw size={14} aria-hidden="true" />
              重新加载核对
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (effectiveStatus === "loading") {
    return (
      <div className="coread-page">
        <p role="status" className="coread-loading">
          正在核对公开专题与共读内容…
        </p>
      </div>
    );
  }

  // Reader View (Shareable single/multi-term link or Public Educational Sample)
  if (parsed.mode === "share" || parsed.mode === "sample") {
    const resolved = resolveCoReadingState({
      params: parsed,
      publishedTopicMap: topicsState.topicMap,
      catalogStatus: "ready",
    });

    return (
      <div className="coread-page">
        <ReaderDocument
          key={searchString}
          resolved={resolved}
          parsed={parsed}
          publishedTopics={neededTopicIds.map(id => topicsState.topicMap?.get(id)).filter(Boolean)}
          draft={draft}
          onAddTerm={toggleTerm}
          go={go}
          onOpen={onOpen}
          onEditDraft={(nextDraft) => {
            updateDraft(nextDraft);
            go("coread", "", "#coread-workspace");
          }}
          onToggleOptionalCompare={(compId) => {
            const nextCompareIds = [...new Set([...parsed.compareIds, compId])];
            const nextPath = buildCoReadingPath({
              termIds: resolved.activeTerms.map((t) => t.id),
              compareIds: nextCompareIds,
              questionIds: resolved.selectedQuestions.map((q) => q.id),
            });
            navigateToCoReadingPath(nextPath);
          }}
        />
      </div>
    );
  }

  // Builder / Workspace View (/coread)
  const liveCatalog = publishedCoReadingCatalog(topicsState.topicMap);
  const canPick = liveCatalog.terms.length > 0;
  const full = draft.termIds.length >= CO_READING_MAX_TERMS;
  const checkTerm = liveCatalog.terms.find(term => term.id === parsed.checkTermId);
  const checkPair = checkTerm && liveCatalog.samples.find(sample => sample.termIds.includes(checkTerm.id));
  const searchResult = parsed.checkTermId
    ? { query: checkTerm?.term || "", matches: checkTerm ? [checkTerm] : [], exactMatches: [], relatedMatches: checkTerm ? [checkTerm] : [], ambiguousHints: [], unsupported: false }
    : searchCoReadingTerms(filterQuery, liveCatalog);
  const draftResolved = resolveCoReadingState({
    params: parseCoReadingParams(buildCoReadingPath(draft).split("?")[1]),
    publishedTopicMap: topicsState.topicMap,
    catalogStatus: "ready",
  });
  const candidateQuestions = candidateQuestionsForTerms(draft.termIds, topicsState.topicMap);
  const draftShare = coReadingShare(draftResolved);

  // Eligible single-sided comparisons for current draft
  const draftTermSet = new Set(draft.termIds);
  const draftSingleComparisons = liveCatalog.comparisons.filter((comp) => {
    const hits = comp.termIds.filter((tid) => draftTermSet.has(tid)).length;
    return hits === 1;
  });

  return (
    <div className="coread-page">
      <header className="coread-hero">
        {canPick && <RunHead><b>体检词共读</b></RunHead>}
        <h1 className="statement">{!canPick ? "体检词共读" : parsed.checkTermId ? "对照报告，核对原词" : "看懂报告里的词，讲给家人听"}</h1>
        {canPick && <p className="coread-reader-lede">
          {parsed.checkTermId
            ? "先看检查类型，再逐字核对报告。限定词不同，意思也可能不同。"
            : "一个词就能分享，也可以把几个词和想问医生的问题放在一起。"}
        </p>}
        {draft.termIds.length > 0 && (
          <a href="#coread-workspace" className="text-link">查看已选清单（{draft.termIds.length} 项）<ArrowDown size={15} aria-hidden="true" /></a>
        )}
      </header>

      {!parsed.checkTermId && liveCatalog.samples.length > 0 && (
        <section className="coread-samples" aria-labelledby="coread-samples-title">
          <div className="coread-section-head">
            <h2 id="coread-samples-title">对照图解</h2>
            <span className="coread-sample-pill">科普示例 · 不对应任何人的报告</span>
          </div>
          <div className="coread-samples-grid">
            {liveCatalog.samples.map(sample => (
              <ComparisonLink key={sample.id} sample={sample} onNavigate={navigateToCoReadingPath} />
            ))}
          </div>
        </section>
      )}

      {!canPick && (
        <section className="coread-empty-box">
          <h2>当前暂无可选的共读词条</h2>
          <p>可以先查阅已开放的体检项目，了解检查的用途和限制。</p>
          <RouteLink page="indicators" className="text-link" onNavigate={() => go("indicators")}>
            浏览体检项目 <ArrowRight size={14} aria-hidden="true" />
          </RouteLink>
        </section>
      )}
      {canPick && <section id="coread-picker" tabIndex={-1} className="coread-picker" aria-labelledby="coread-picker-title">
        <div className="coread-section-head">
          <h2 id="coread-picker-title">{parsed.checkTermId ? "报告上写的是这个词吗？" : `按报告原词选择（${liveCatalog.terms.length} 项）`}</h2>
          <span className="coread-counter" role="status">
            已暂存 {draft.termIds.length} / {CO_READING_MAX_TERMS} 项
          </span>
        </div>
        {!parsed.checkTermId && <p className="coread-picker-note">
          请只输入项目名或问题，不要输入姓名、数值或整份报告。
        </p>}
        {!parsed.checkTermId && <div className="coread-search-wrap">
          <Search size={18} aria-hidden="true" />
          <input
            type="search"
            value={filterQuery}
            onChange={(e) => setFilterQuery(e.target.value)}
            placeholder="试试糖化、内中膜、胃炎"
            autoComplete="off"
            maxLength={200}
            aria-label="筛选支持加入共读的报告原词"
          />
          {filterQuery && (
            <button
              type="button"
              className="coread-clear-search"
              aria-label="清空筛选词"
              onClick={() => setFilterQuery("")}
            >
              <X size={15} aria-hidden="true" />
            </button>
          )}
        </div>}
        {parsed.checkTermId && !checkTerm && <p role="status">该词的共读内容当前未开放，请返回已发布专题查询。</p>}
        {searchResult.sample && <ComparisonLink sample={searchResult.sample} onNavigate={navigateToCoReadingPath} showLabel />}

        {/* Exact-wording disambiguation hints (§3.2) */}
        {searchResult.ambiguousHints.map((hint) => (
          <div className="coread-ambiguous-hint" role="note" key={hint.title}>
            <AlertTriangle size={16} aria-hidden="true" />
            <div>
              <b>{hint.title}</b>
              <p>{hint.message}</p>
            </div>
          </div>
        ))}

        {searchResult.unsupported ? (
          <div className="coread-unsupported-box" role="status">
            <p>
              <strong>「{searchResult.query}」暂未支持加入共读</strong>，系统不会用最相近词替代。
            </p>
            <p>
              你可以前往全站专题继续查词；已选的其他词条仍可照常分享（页面会写明只解释所选词，不代表覆盖整份报告）。
            </p>
            <RouteLink
              page="indicators"
              search={`?q=${encodeURIComponent(searchResult.query)}`}
              className="text-link"
              onNavigate={() => go("indicators", "", "", `?q=${encodeURIComponent(searchResult.query)}`)}
            >
              去全站体检项目中查找「{searchResult.query}」
              <ArrowRight size={14} aria-hidden="true" />
            </RouteLink>
          </div>
        ) : (
          <div className="coread-term-grid">
            {searchResult.matches.map((term) => {
              const needsCheck = searchResult.relatedMatches.some(item => item.id === term.id);
              const confirmed = confirmedTermId === term.id;
              const selected = draft.termIds.includes(term.id);
              const singlePath = buildCoReadingPath({ termIds: [term.id] });
              return (
                <article
                  key={term.id}
                  className={`coread-pick-card${selected ? " is-selected" : ""}`}
                >
                  <div className="coread-pick-top">
                    <span className="coread-pill">{term.examType}</span>
                    <span className="coread-meta-muted">{term.organ}</span>
                  </div>
                  <h3>{term.term}</h3>
                  <p className="coread-pick-obs">{term.observing}</p>
                  <small className="coread-pick-scope">{term.exactScopeNote}</small>

                  {checkTerm && term.exactAliases?.length > 0 && (
                    <div className="coread-aliases">
                      <b>也可能这样写</b>
                      <ul>{term.exactAliases.map(alias => <li key={alias}>{alias}</li>)}</ul>
                    </div>
                  )}
                  {checkTerm && <label className="coread-check-row">
                    <input type="checkbox" checked={confirmed} onChange={e => setConfirmedTermId(e.target.checked ? term.id : null)} />
                    我已核对原报告，确实写有「{term.term}」或上述同义限定
                  </label>}
                  {needsCheck && !confirmed ? (checkTerm ? null : <RouteLink href={coReadingCheckPath(term.id)} className="text-link"
                    onNavigate={() => navigateToCoReadingPath(coReadingCheckPath(term.id))}>核对原词后再加入或分享</RouteLink>) :
                  <div className="coread-pick-actions">
                    {full && !selected ? (
                      <a href="#coread-workspace" className="text-link">
                        清单已满，去整理（{CO_READING_MAX_TERMS} 项）<ArrowDown size={14} aria-hidden="true" />
                      </a>
                    ) : <button
                      type="button"
                      className={selected ? "secondary-button is-active" : "primary-button"}
                      aria-pressed={selected}
                      onClick={() => toggleTerm(term.id)}
                    >
                      {selected ? <Check size={15} aria-hidden="true" /> : <Plus size={15} aria-hidden="true" />}
                      <span>{selected ? "已加入共读" : "加入共读"}</span>
                    </button>}
                    <RouteLink
                      href={singlePath}
                      className="text-link coread-single-link"
                      onNavigate={() => navigateToCoReadingPath(singlePath)}
                    >
                      <BookOpen size={14} aria-hidden="true" />
                      单题阅读
                    </RouteLink>
                    {selected && <a href="#coread-workspace" className="text-link">去整理和分享 <ArrowDown size={14} aria-hidden="true" /></a>}
                  </div>}
                  {checkTerm && <RouteLink page="article" id={term.topicId} className="text-link" onNavigate={() => onOpen?.(term.topicId)}>
                    不确定，先读相关专题 <ArrowRight size={14} aria-hidden="true" />
                  </RouteLink>}
                </article>
              );
            })}
          </div>
        )}
        {checkPair && <ComparisonLink sample={checkPair} onNavigate={navigateToCoReadingPath} showLabel />}
        {parsed.checkTermId && <RouteLink page="coread" className="text-link" onNavigate={() => go("coread")}>
          <ArrowLeft size={15} aria-hidden="true" />查看全部可选词
        </RouteLink>}
      </section>}

      {/* Session-staged organizer workspace */}
      {draft.termIds.length > 0 && (
        <section id="coread-workspace" tabIndex={-1} className="coread-workspace" aria-labelledby="coread-workspace-title">
          <div className="coread-section-head">
            <h2 id="coread-workspace-title">已暂存的共读清单（{draft.termIds.length} 项）</h2>
            <button type="button" className="coread-clear-btn" onClick={clearDraft}>
              <Trash2 size={14} aria-hidden="true" />
              清空已选
            </button>
          </div>
          {canPick && (parsed.checkTermId ? (
            <RouteLink page="coread" hash="#coread-picker" className="text-link" onNavigate={() => go("coread", "", "#coread-picker")}>
              <ArrowUp size={15} aria-hidden="true" />查看全部可选词
            </RouteLink>
          ) : (
            <a href="#coread-picker" className="text-link"><ArrowUp size={15} aria-hidden="true" />返回选词</a>
          ))}
          <p className="coread-session-note">
            清单只保存在当前标签页。共用设备上，用完请点“清空已选”。
          </p>

          <ol className="coread-staged-list">
            {draft.termIds.map((tid, idx) => {
              const term = draftResolved.activeTerms.find(item => item.id === tid);
              const label = term?.term || CO_READING_TERM_MAP.get(tid)?.term;
              return (
                <li key={tid} className="coread-staged-item">
                  <div className="coread-staged-info">
                    <span className="coread-ov-num">0{idx + 1}</span>
                    <div>
                      <b>{label}</b>
                      <small>{term ? `${term.examType} · ${term.organ}` : "词条当前不可用，请移除后再分享"}</small>
                    </div>
                  </div>
                  <div className="coread-staged-controls">
                    <button
                      type="button"
                      aria-label={`上移 ${label}`}
                      disabled={idx === 0}
                      onClick={() => moveTerm(idx, -1)}
                    >
                      <ArrowUp size={15} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label={`下移 ${label}`}
                      disabled={idx === draft.termIds.length - 1}
                      onClick={() => moveTerm(idx, 1)}
                    >
                      <ArrowDown size={15} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label={`移除 ${label}`}
                      onClick={() => toggleTerm(tid)}
                    >
                      <X size={15} aria-hidden="true" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ol>

          {/* Optional single-sided comparison toggle (§4) */}
          {draftSingleComparisons.length > 0 && (
            <div className="coread-option-block">
              <h3>可选概念对照</h3>
              <p>想一起看区别，可以勾选对照。对照词不计入已选项。</p>
              {draftSingleComparisons.map((comp) => {
                const partnerId = draftTermSet.has(comp.termIds[0]) ? comp.termIds[1] : comp.termIds[0];
                const partner = liveCatalog.terms.find(term => term.id === partnerId);
                const checked = draft.compareIds.includes(comp.id);
                return (
                  <label key={comp.id} className="coread-check-row">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleCompare(comp.id)}
                    />
                    <span>
                      附带「{comp.title.replace(/^概念对照：/, "")}」对照
                      <small>（接收页会醒目标注「{partner?.term}」仅为对照知识，不代表报告发现）</small>
                    </span>
                  </label>
                );
              })}
            </div>
          )}

          {/* Optional consultation questions picker (§6) */}
          <div className="coread-option-block">
            <h3>
              可选咨询问题（已选 {draft.questionIds.length} / {CO_READING_MAX_QUESTIONS} 条，可跳过）
            </h3>
            <p>
              挑选最想问医生的问题，最多 3 条。
            </p>
            <div className="coread-q-picker">
              {candidateQuestions.map((q) => {
                const checked = draft.questionIds.includes(q.id);
                const disabled = !checked && draft.questionIds.length >= CO_READING_MAX_QUESTIONS;
                return (
                  <label
                    key={q.id}
                    className={`coread-check-row${disabled ? " is-disabled" : ""}`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={disabled}
                      onChange={() => toggleQuestion(q.id)}
                    />
                    <span>{q.text}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {draftShare ? (
            <div className="coread-preview-bar">
              <div className="coread-preview-meta">
                <b>分享前核对</b>
                <p>共 {draftResolved.activeTerms.length} 个词 · {draftResolved.comparisons.length} 组对照 · {draftResolved.selectedQuestions.length} 个问题</p>
              </div>
              <div className="coread-preview-actions">
                <RouteLink href={draftShare.path} className="secondary-button" onNavigate={() => navigateToCoReadingPath(draftShare.path)}>
                  <Eye size={15} aria-hidden="true" />预览接收者页面
                </RouteLink>
              </div>
              <CoReadingShare key={draftShare.path} share={draftShare} />
            </div>
          ) : (
            <div className="coread-integrity-alert" role="alert">
              <div>
                <strong>部分已选内容已下线或需要重新核对</strong>
                <p>请移除不可用的词条，或重新核对问题和对照后再分享。</p>
                <button className="text-link" type="button" onClick={() => updateDraft({
                  termIds: draftResolved.activeTerms.map(t => t.id),
                  questionIds: draftResolved.selectedQuestions.map(q => q.id),
                  compareIds: draftResolved.comparisons.map(c => c.id),
                })}>仅保留当前可用的内容</button>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
