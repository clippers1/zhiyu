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
  Copy,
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
import CoReadingDiagram from "./CoReadingDiagrams";
import { contentTrust } from "../services/content-status";
import {
  buildCoReadingPath,
  candidateQuestionsForTerms,
  clearCoReadingDraft,
  CO_READING_COMPARISON_MAP,
  CO_READING_INTEGRITY_WARNING,
  CO_READING_MATERIALS_REMINDER,
  CO_READING_MAX_QUESTIONS,
  CO_READING_MAX_TERMS,
  CO_READING_NOTICE,
  CO_READING_PRIVACY_PROMPT,
  CO_READING_SAMPLES,
  CO_READING_TERM_MAP,
  CO_READING_TERMS,
  loadCoReadingDraft,
  parseCoReadingParams,
  requiredTopicIdsForTerms,
  resolveCoReadingState,
  saveCoReadingDraft,
  searchCoReadingTerms,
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
  const [loadedMap, setLoadedMap] = useState(initialMap);
  const [loading, setLoading] = useState(!allPreloaded && catalogStatus === "ready" && stableIds.length > 0);
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (catalogStatus !== "ready") return;
    if (allPreloaded) {
      setLoadedMap(initialMap);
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
          const detail = await repository.get("indicator", id, { signal: controller.signal });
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
        setLoadedMap(next);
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
    topicMap: allPreloaded ? initialMap : loadedMap,
    loading,
    error,
    retry: () => setAttempt((n) => n + 1),
  };
}

function CopyShareControl({ path, privacyNote, label = "复制分享链接" }) {
  const [copied, setCopied] = useState(false);
  const [showUrl, setShowUrl] = useState(false);
  const fullUrl =
    typeof window !== "undefined" ? `${window.location.origin}${path}` : path;

  async function handleCopy() {
    setShowUrl(true);
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(fullUrl);
        setCopied(true);
        setTimeout(() => setCopied(false), 2600);
      }
    } catch {
      // Fallback: keep readOnly URL box visible for manual copy.
    }
  }

  return (
    <div className="coread-share-box">
      {privacyNote && (
        <p className="coread-privacy-tip">
          <AlertTriangle size={15} aria-hidden="true" />
          <span>{privacyNote}</span>
        </p>
      )}
      <div className="coread-share-actions">
        <button type="button" className="primary-button coread-copy-btn" onClick={handleCopy}>
          {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
          <span>{copied ? "链接已复制" : label}</span>
        </button>
      </div>
      {showUrl && (
        <input
          className="coread-share-url"
          readOnly
          value={fullUrl}
          aria-label="共读分享链接"
          onFocus={(e) => e.target.select()}
        />
      )}
    </div>
  );
}

function ComparisonCard({ comparison }) {
  const leftLabel = comparison.leftTerm.term;
  const rightLabel = comparison.rightTerm.term;

  return (
    <section
      className="coread-comparison-card"
      aria-labelledby={`comp-title-${comparison.id}`}
      data-comparison-id={comparison.id}
    >
      <div className="coread-comparison-head">
        <span className="coread-pill coread-pill-compare">
          <Layers size={13} aria-hidden="true" />
          概念对照
        </span>
        <h2 id={`comp-title-${comparison.id}`}>{comparison.title}</h2>
        <p className="coread-comparison-summary">{comparison.summary}</p>
        <div className="coread-comparison-badges">
          <span className={`coread-role-tag ${comparison.hasLeft ? "selected" : "reference"}`}>
            {leftLabel} · {comparison.hasLeft ? "本次所选词" : "对照知识，不代表报告发现"}
          </span>
          <span className={`coread-role-tag ${comparison.hasRight ? "selected" : "reference"}`}>
            {rightLabel} · {comparison.hasRight ? "本次所选词" : "对照知识，不代表报告发现"}
          </span>
        </div>
      </div>

      <CoReadingDiagram diagramKey={comparison.diagramKey} />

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

      <p className="coread-comparison-boundary">
        <b>对照边界：</b>
        {comparison.boundaryNote}
      </p>
    </section>
  );
}

function TermDetailCard({ term, showDiagram, index, totalCount, onOpen }) {
  const trust = contentTrust(term);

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
        <p className="coread-observing">
          <b>在观察什么：</b>
          {term.observing}
        </p>
        <p className="coread-exact-scope">{term.exactScopeNote}</p>
      </header>

      {showDiagram && <CoReadingDiagram diagramKey={term.diagramKey} />}

      <div className="coread-term-body">
        {term.paragraphs.map((text, idx) => (
          <p key={idx}>{text}</p>
        ))}
      </div>

      <div className="coread-boundary-box" role="note" aria-label={`${term.term}的解释限制`}>
        <p>
          <b>单凭这一词不能得出的结论：</b>
          {term.cannotConclude}
        </p>
        <p>
          <b>医生进一步判断通常还需结合：</b>
          {term.doctorContext}
        </p>
      </div>

      <footer className="coread-term-footer">
        <div className="coread-trust-line">
          <span className={`coread-trust-badge tone-${trust.tone}`}>{trust.label}</span>
          <span>
            关联专题版本 v{term.topicVersion} · 更新 {term.topicUpdatedAt}
          </span>
        </div>

        {term.references.length > 0 && (
          <details className="coread-sources-details">
            <summary>查看本词核对来源（{term.references.length} 份）</summary>
            <ul className="coread-source-list">
              {term.references.map((ref) => (
                <li key={ref.id}>
                  <a href={ref.url} target="_blank" rel="noreferrer">
                    {ref.title}
                    <ArrowUpRight size={13} aria-hidden="true" />
                  </a>
                  <small>
                    {ref.publisher}
                    {ref.locator ? ` · ${ref.locator}` : ""}
                    {ref.accessedAt ? ` · 核验 ${ref.accessedAt}` : ""}
                  </small>
                </li>
              ))}
            </ul>
          </details>
        )}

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
  go,
  onOpen,
  onEditDraft,
  onToggleOptionalCompare,
}) {
  const isSample = resolved.mode === "sample";
  const count = resolved.activeTerms.length;
  const sharePath = buildCoReadingPath(
    isSample
      ? { sampleId: resolved.sample.id }
      : {
          termIds: resolved.activeTerms.map((t) => t.id),
          compareIds: resolved.comparisons
            .filter((c) => !c.bothSelected)
            .map((c) => c.id),
          questionIds: resolved.selectedQuestions.map((q) => q.id),
        }
  );

  // Track which diagram keys are already shown in an active comparison block
  // so paired terms don't repeat the exact same SVG twice in a row.
  const comparisonDiagramKeys = new Set(resolved.comparisons.map((c) => c.diagramKey));
  const renderedStandaloneDiagrams = new Set();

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

      <header className="coread-reader-head">
        {isSample ? (
          <>
            <span className="coread-sample-badge">科普示例 · 不对应任何人的报告</span>
            <h1>{resolved.sample.title}</h1>
            <p className="coread-reader-lede">{resolved.sample.subtitle}</p>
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
          {CO_READING_NOTICE}
        </p>
      </header>

      {count === 0 ? (
        <section className="coread-empty-box">
          <h2>当前没有可展示的有效词条</h2>
          <p>请确认分享链接是否完整，或重新从支持的报告原词中整理。</p>
          <RouteLink
            page="coread"
            className="primary-button"
            onNavigate={() => go("coread")}
          >
            前往体检词共读整理页
          </RouteLink>
        </section>
      ) : (
        <>
          {/* Overview table only when > 1 term (per §3.3: N=1 skips redundant overview) */}
          {count > 1 && (
            <section className="coread-overview" aria-labelledby="coread-overview-title">
              <h2 id="coread-overview-title">本次所选词概览</h2>
              <p className="coread-overview-note">
                按整理顺序排列，不按猜测的严重程度排序；仅解释以下 {count} 项，不代表覆盖整份报告。
              </p>
              <ol className="coread-overview-list">
                {resolved.activeTerms.map((term, idx) => (
                  <li key={term.id}>
                    <a href={`#coread-term-${term.id}`}>
                      <span className="coread-ov-num">0{idx + 1}</span>
                      <span className="coread-ov-copy">
                        <b>{term.term}</b>
                        <small>{term.observing}</small>
                      </span>
                    </a>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {/* Render active comparisons right above or adjacent to their related terms */}
          {resolved.comparisons.map((comp) => (
            <ComparisonCard key={comp.id} comparison={comp} />
          ))}

          {/* Term cards */}
          <div className="coread-terms-stack">
            {resolved.activeTerms.map((term, index) => {
              const coveredByComparison = comparisonDiagramKeys.has(term.diagramKey);
              const showDiagram =
                !coveredByComparison && !renderedStandaloneDiagrams.has(term.diagramKey);
              if (showDiagram) renderedStandaloneDiagrams.add(term.diagramKey);
              return (
                <TermDetailCard
                  key={term.id}
                  term={term}
                  showDiagram={showDiagram}
                  index={index}
                  totalCount={count}
                  onOpen={onOpen}
                />
              );
            })}
          </div>

          {/* Optional single-sided comparison opt-in (§4: never auto-insert unselected partner) */}
          {!isSample && resolved.optionalComparisons.length > 0 && (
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
                <p>以下问题由整理者从候选中挑选，不按系统判断的轻重排序；其他关切也可自行另记。</p>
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
                  {CO_READING_MATERIALS_REMINDER.map((item) => (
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
            <CopyShareControl
              path={sharePath}
              label={isSample ? "复制科普示例链接" : "复制本次共读链接"}
              privacyNote={
                isSample
                  ? "本页为公开科普示例，不对应任何人的体检报告，可直接转发。"
                  : CO_READING_PRIVACY_PROMPT
              }
            />
            <div className="coread-secondary-actions">
              {isSample ? (
                <RouteLink
                  page="coread"
                  className="secondary-button"
                  onNavigate={() => go("coread")}
                >
                  按我的报告原词自己整理
                </RouteLink>
              ) : (
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() =>
                    onEditDraft({
                      termIds: resolved.activeTerms.map((t) => t.id),
                      compareIds: resolved.comparisons
                        .filter((c) => !c.bothSelected)
                        .map((c) => c.id),
                      questionIds: resolved.selectedQuestions.map((q) => q.id),
                    })
                  }
                >
                  调整选词或补充问题
                </button>
              )}
              <RouteLink
                page="coread"
                className="text-link"
                onNavigate={() => go("coread")}
              >
                <ArrowLeft size={14} aria-hidden="true" />
                回到体检词共读首页
              </RouteLink>
            </div>
          </section>
        </>
      )}

      <BoundaryNote
        trust={
          resolved.activeTerms[0]
            ? contentTrust(resolved.activeTerms[0])
            : { label: "依据来源整理", tone: "neutral" }
        }
      >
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
  const [filterQuery, setFilterQuery] = useState("");
  const [limitNotice, setLimitNotice] = useState("");

  useEffect(() => {
    setDraft(loadCoReadingDraft());
    const onClear = () => {
      clearCoReadingDraft();
      setDraft({ termIds: [], compareIds: [], questionIds: [] });
    };
    window.addEventListener("zhiyu:storage-cleared", onClear);
    return () => window.removeEventListener("zhiyu:storage-cleared", onClear);
  }, []);

  function updateDraft(updater) {
    setDraft((prev) => {
      const next = typeof updater === "function" ? updater(prev) : updater;
      saveCoReadingDraft(next);
      return next;
    });
  }

  function toggleTerm(termId) {
    setLimitNotice("");
    updateDraft((prev) => {
      if (prev.termIds.includes(termId)) {
        const termIds = prev.termIds.filter((id) => id !== termId);
        const validQ = new Set(candidateQuestionsForTerms(termIds).map((q) => q.id));
        const questionIds = prev.questionIds.filter((qid) => validQ.has(qid));
        return { ...prev, termIds, questionIds };
      }
      if (prev.termIds.length >= CO_READING_MAX_TERMS) {
        setLimitNotice(
          `单份共读最多整理 ${CO_READING_MAX_TERMS} 项，以控制阅读负担；如报告项较多建议分开整理，系统不会暗中丢弃条目。`
        );
        return prev;
      }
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
    setLimitNotice("");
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
          resolved={resolved}
          parsed={parsed}
          go={go}
          onOpen={onOpen}
          onEditDraft={(nextDraft) => {
            updateDraft(nextDraft);
            go("coread");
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
  const searchResult = searchCoReadingTerms(filterQuery);
  const draftResolved = resolveCoReadingState({
    params: parseCoReadingParams(
      buildCoReadingPath({
        termIds: draft.termIds,
        compareIds: draft.compareIds,
        questionIds: draft.questionIds,
      }).split("?")[1] || ""
    ),
    publishedTopicMap: topicsState.topicMap,
    catalogStatus: "ready",
  });
  const candidateQuestions = candidateQuestionsForTerms(draft.termIds);
  const draftSharePath = buildCoReadingPath({
    termIds: draft.termIds,
    compareIds: draft.compareIds,
    questionIds: draft.questionIds,
  });

  // Eligible single-sided comparisons for current draft
  const draftTermSet = new Set(draft.termIds);
  const draftSingleComparisons = [...CO_READING_COMPARISON_MAP.values()].filter((comp) => {
    const hits = comp.termIds.filter((tid) => draftTermSet.has(tid)).length;
    return hits === 1;
  });

  return (
    <div className="coread-page">
      <header className="coread-hero">
        <RunHead>
          <b>体检词共读</b> / 单题图解与按需整理
        </RunHead>
        <h1 className="statement">报告里的词，查清意思，也方便讲给家人听。</h1>
        <p className="lede">
          首版支持 8 个经过来源逐条核对的常见报告原词与 3 组易混概念对照。你可以直接打开单个词或一组对照发给家人，也可以按需勾选 1–6 个词合在一页，不要求上传报告、不建家庭档案。
        </p>
      </header>

      {/* Public Educational Samples (§7: strictly separate from personal selections) */}
      <section className="coread-samples" aria-labelledby="coread-samples-title">
        <div className="coread-section-head">
          <h2 id="coread-samples-title">公开概念对照示例</h2>
          <span className="coread-sample-pill">科普示例 · 不对应任何人的报告</span>
        </div>
        <div className="coread-samples-grid">
          {CO_READING_SAMPLES.map((sample) => {
            const path = buildCoReadingPath({ sampleId: sample.id });
            return (
              <RouteLink
                key={sample.id}
                href={path}
                className="coread-sample-card"
                onNavigate={() => navigateToCoReadingPath(path)}
              >
                <span className="coread-sample-kicker">图文对照代表作</span>
                <b>{sample.title}</b>
                <small>{sample.subtitle}</small>
                <span className="coread-sample-go">
                  打开科普示例
                  <ArrowRight size={14} aria-hidden="true" />
                </span>
              </RouteLink>
            );
          })}
        </div>
      </section>

      {/* Exact-wording picker */}
      <section className="coread-picker" aria-labelledby="coread-picker-title">
        <div className="coread-section-head">
          <h2 id="coread-picker-title">按报告原词选择（首版支持 {CO_READING_TERMS.length} 项）</h2>
          <span className="coread-counter">
            已暂存 {draft.termIds.length} / {CO_READING_MAX_TERMS} 项
          </span>
        </div>
        <p className="coread-picker-note">
          一个选项只对应一个明确概念，不自动补全报告未写的限定词；单个词即可直接阅读和分享，不必凑数。
        </p>

        <div className="coread-search-wrap">
          <Search size={18} aria-hidden="true" />
          <input
            type="search"
            value={filterQuery}
            onChange={(e) => setFilterQuery(e.target.value)}
            placeholder="输入报告原词筛选，如“糖化”“内中膜”“萎缩性胃炎”“便潜血”"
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
        </div>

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

        {limitNotice && (
          <p className="coread-limit-notice" role="status">
            {limitNotice}
          </p>
        )}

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
              const isPublished = topicsState.topicMap.has(term.topicId);
              const selected = draft.termIds.includes(term.id);
              const singlePath = buildCoReadingPath({ termIds: [term.id] });
              return (
                <article
                  key={term.id}
                  className={`coread-pick-card${selected ? " is-selected" : ""}${!isPublished ? " is-disabled" : ""}`}
                >
                  <div className="coread-pick-top">
                    <span className="coread-pill">{term.examType}</span>
                    <span className="coread-meta-muted">{term.organ}</span>
                  </div>
                  <h3>{term.term}</h3>
                  <p className="coread-pick-obs">{term.observing}</p>
                  <small className="coread-pick-scope">{term.exactScopeNote}</small>

                  {isPublished ? (
                    <div className="coread-pick-actions">
                      <button
                        type="button"
                        className={selected ? "secondary-button is-active" : "primary-button"}
                        aria-pressed={selected}
                        onClick={() => toggleTerm(term.id)}
                      >
                        {selected ? <Check size={15} aria-hidden="true" /> : <Plus size={15} aria-hidden="true" />}
                        <span>{selected ? "已加入共读" : "加入共读"}</span>
                      </button>
                      <RouteLink
                        href={singlePath}
                        className="text-link coread-single-link"
                        onNavigate={() => navigateToCoReadingPath(singlePath)}
                      >
                        <BookOpen size={14} aria-hidden="true" />
                        单题阅读
                      </RouteLink>
                    </div>
                  ) : (
                    <p className="coread-unavailable-note">关联专题当前频道暂未开放，暂不可加入共读。</p>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Session-staged organizer workspace */}
      {draft.termIds.length > 0 && (
        <section className="coread-workspace" aria-labelledby="coread-workspace-title">
          <div className="coread-section-head">
            <h2 id="coread-workspace-title">已暂存的共读清单（{draft.termIds.length} 项）</h2>
            <button type="button" className="coread-clear-btn" onClick={clearDraft}>
              <Trash2 size={14} aria-hidden="true" />
              清空已选
            </button>
          </div>
          <p className="coread-session-note">
            选词仅暂存在当前标签页会话内，关闭标签页或点击偏好设置中的「清除本地数据」即清空，不留在共享设备的长期存储里。
          </p>

          <ol className="coread-staged-list">
            {draft.termIds.map((tid, idx) => {
              const term = CO_READING_TERM_MAP.get(tid);
              if (!term) return null;
              return (
                <li key={tid} className="coread-staged-item">
                  <div className="coread-staged-info">
                    <span className="coread-ov-num">0{idx + 1}</span>
                    <div>
                      <b>{term.term}</b>
                      <small>{term.examType} · {term.organ}</small>
                    </div>
                  </div>
                  <div className="coread-staged-controls">
                    <button
                      type="button"
                      aria-label={`上移 ${term.term}`}
                      disabled={idx === 0}
                      onClick={() => moveTerm(idx, -1)}
                    >
                      <ArrowUp size={15} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label={`下移 ${term.term}`}
                      disabled={idx === draft.termIds.length - 1}
                      onClick={() => moveTerm(idx, 1)}
                    >
                      <ArrowDown size={15} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label={`移除 ${term.term}`}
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
              <p>只选了对照中的一方时，默认不自动塞入另一项；你可以按需勾选加入比较：</p>
              {draftSingleComparisons.map((comp) => {
                const partner = draftTermSet.has(comp.termIds[0])
                  ? CO_READING_TERM_MAP.get(comp.termIds[1])
                  : CO_READING_TERM_MAP.get(comp.termIds[0]);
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
              参考就诊沟通准备原则，挑选最关心的 1–3 个问题即可；跳过不影响词义与解释限制的完整性。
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

          {/* Preview summary + Share */}
          <div className="coread-preview-bar">
            <div className="coread-preview-meta">
              <b>分享前核对</b>
              <p>
                接收页标题固定为「体检词共读 · 共 {draftResolved.activeTerms.length} 项」（聊天链接标题保持中性「体检词共读 · 知愈」，不列疾病词或家庭称谓）。
                {draftResolved.comparisons.length > 0
                  ? ` 本次包含 ${draftResolved.comparisons.length} 组概念对照。`
                  : " 本次不附带额外概念对照。"}
              </p>
            </div>
            <div className="coread-preview-actions">
              <RouteLink
                href={draftSharePath}
                className="secondary-button"
                onNavigate={() => navigateToCoReadingPath(draftSharePath)}
              >
                <Eye size={15} aria-hidden="true" />
                预览接收者页面
              </RouteLink>
            </div>
            <CopyShareControl
              path={draftSharePath}
              label="复制本次共读链接"
              privacyNote={CO_READING_PRIVACY_PROMPT}
            />
          </div>
        </section>
      )}
    </div>
  );
}
