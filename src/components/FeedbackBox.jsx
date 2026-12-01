import React, { useEffect, useRef, useState } from "react";
import { Check, Copy, MessageSquareWarning, Search, Send, Trash2 } from "lucide-react";
import { useReader } from "../reader-context";
import { feedbackStatusLabel } from "../services/feedback-status";

const CATEGORIES = [
  { id: "clarity", label: "表述不清 / 建议补充未收录词" },
  { id: "source", label: "来源链接或引用核对建议" },
  { id: "accuracy", label: "内容细节可能有误" },
  { id: "experience", label: "页面排版或使用问题" },
];

const RECEIPT_RE = /^[a-f0-9]{64}$/;

function generateReceipt() {
  const bytes = new Uint8Array(32);
  window.crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function maskReceipt(code) {
  if (!code || code.length < 12) return code || "";
  return `${code.slice(0, 6)}…${code.slice(-6)}`;
}

function formatDate(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toISOString().slice(0, 10);
}

export default function FeedbackBox({ content }) {
  const { runtime } = useReader();
  const [panel, setPanel] = useState(""); // "" | "submit" | "lookup"
  const [category, setCategory] = useState("clarity");
  const [message, setMessage] = useState("");
  const [consent, setConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [ambiguousError, setAmbiguousError] = useState(false);
  const [draftReceipt, setDraftReceipt] = useState("");
  const [submittedReceipt, setSubmittedReceipt] = useState("");
  const [copiedCode, setCopiedCode] = useState("");

  // Lookup & delete state
  const [lookupCode, setLookupCode] = useState("");
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState("");
  const [lookupResult, setLookupResult] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deletedNotice, setDeletedNotice] = useState("");
  const lookupSeqRef = useRef(0);
  const lookupAbortRef = useRef(null);

  useEffect(() => () => {
    lookupAbortRef.current?.abort();
  }, []);

  const channel = content?.demo ? "demo" : "official";
  const releaseID = content?.releaseID;
  if (!runtime?.feedbackBase || !content?.id || !releaseID || !["indicator", "organ", "story"].includes(content.kind)) {
    return null;
  }

  const base = runtime.feedbackBase.replace(/\/+$/, "");

  function updateCategory(next) {
    setCategory(next);
    setDraftReceipt("");
    setAmbiguousError(false);
  }

  function updateMessage(next) {
    setMessage(next);
    setDraftReceipt("");
    setAmbiguousError(false);
  }

  function invalidateLookup() {
    lookupSeqRef.current += 1;
    lookupAbortRef.current?.abort();
    lookupAbortRef.current = null;
    setLookupLoading(false);
    setLookupResult(null);
    setConfirmDelete(false);
    setLookupError("");
    setDeletedNotice("");
  }

  function updateLookupCode(next) {
    setLookupCode(next);
    // Clear any previous record & abort in-flight requests immediately so a stale delete target can never survive.
    invalidateLookup();
  }

  async function copyCode(code) {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      window.setTimeout(() => setCopiedCode((curr) => (curr === code ? "" : curr)), 2200);
    } catch {
      setCopiedCode("");
    }
  }

  function openLookupWith(code = "") {
    setPanel("lookup");
    invalidateLookup();
    if (code) {
      setLookupCode(code);
      queryStatus(code);
    }
  }

  async function submit(event) {
    event.preventDefault();
    setError("");
    setAmbiguousError(false);
    const trimmed = message.trim();
    if (trimmed.length < 10) {
      setError("请至少填写 10 个字的具体说明，方便编辑准确核对。");
      return;
    }
    if (!consent) {
      setError("请先勾选隐私确认，勿填写姓名、联系方式或个人检验数值。");
      return;
    }
    // Same unmodified draft reuses the same receipt token so retries hit backend idempotency.
    const code = draftReceipt || generateReceipt();
    if (!draftReceipt) setDraftReceipt(code);

    setSubmitting(true);
    try {
      const res = await fetch(`${base}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          receipt: code,
          kind: content.kind,
          channel,
          slug: content.id,
          releaseID,
          category,
          message: trimmed,
          consent: true,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        if (res.status === 429) throw new Error("提交过于频繁，请稍后再试。");
        if (res.status === 409 && data.error === "content_changed") {
          throw new Error("该内容刚刚更新，请刷新页面后再提交。");
        }
        if (res.status === 409 && data.error === "receipt_conflict") {
          setDraftReceipt("");
          throw new Error("检测到内容已修改，请重新点击提交以生成新查询码。");
        }
        if (res.status === 404) {
          throw new Error("该内容当前已下线或暂不可提交反馈。");
        }
        if (res.status >= 500) {
          setAmbiguousError(true);
          throw new Error("服务响应超时或暂时中断，反馈可能已经送达。可直接再次点击提交（自动去重），或先凭下方查询码核实状态。");
        }
        throw new Error(
          data.error === "invalid_feedback"
            ? "请检查字数（10–1500 字）与必填项。"
            : "提交暂时失败，请稍后重试。",
        );
      }
      setSubmittedReceipt(code);
      setDraftReceipt("");
      setMessage("");
      setConsent(false);
    } catch (err) {
      if (err instanceof TypeError) {
        setAmbiguousError(true);
        setError("网络连接中断，提交结果待确认。可直接再次点击提交（复用同一查询码防重复），或先凭查询码核实状态。");
      } else {
        setError(err.message || "提交暂时失败，请稍后重试。");
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function queryStatus(rawCode) {
    const normalized = String(rawCode ?? lookupCode).trim().toLowerCase();
    // Always invalidate any previously fetched record & abort older requests before starting a new lookup.
    invalidateLookup();
    if (!RECEIPT_RE.test(normalized)) {
      setLookupError("查询码格式应为 64 位小写十六进制字符，请核对是否完整复制。");
      return;
    }
    const seq = ++lookupSeqRef.current;
    const controller = new AbortController();
    lookupAbortRef.current = controller;
    setLookupLoading(true);
    try {
      const res = await fetch(`${base}/status`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ receipt: normalized }),
        signal: controller.signal,
      });
      if (lookupSeqRef.current !== seq) return;
      if (res.status === 404) {
        setLookupError("未找到该查询码对应的记录，可能输入有误或已被删除。");
        return;
      }
      if (res.status === 429) {
        setLookupError("查询过于频繁，请稍后再试。");
        return;
      }
      if (!res.ok) {
        setLookupError("查询暂时失败，请稍后重试。");
        return;
      }
      const data = await res.json();
      if (lookupSeqRef.current !== seq) return;
      setLookupResult({ ...data, receipt: normalized });
    } catch (err) {
      if (err?.name === "AbortError" || lookupSeqRef.current !== seq) return;
      setLookupError("网络异常，暂时无法查询状态，请稍后重试。");
    } finally {
      if (lookupSeqRef.current === seq) {
        lookupAbortRef.current = null;
        setLookupLoading(false);
      }
    }
  }

  async function deleteRecord() {
    const activeInput = lookupCode.trim().toLowerCase();
    if (!lookupResult?.receipt || lookupResult.receipt !== activeInput) {
      setLookupResult(null);
      setConfirmDelete(false);
      setLookupError("当前输入的查询码已变更，请先重新查询后再执行删除。");
      return;
    }
    const targetReceipt = lookupResult.receipt;
    setDeleting(true);
    setLookupError("");
    try {
      const res = await fetch(`${base}/delete`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ receipt: targetReceipt }),
      });
      if (res.status === 404) {
        setLookupResult(null);
        setConfirmDelete(false);
        setDeletedNotice("该条反馈此前已被删除或不存在。");
        return;
      }
      if (res.status === 429) {
        setLookupError("操作过于频繁，请稍后再试。");
        return;
      }
      if (!res.ok) {
        setLookupError("删除暂时失败，请稍后重试。");
        return;
      }
      setLookupResult(null);
      setConfirmDelete(false);
      setLookupCode("");
      setDeletedNotice(`已删除查询码 ${maskReceipt(targetReceipt)} 对应的匿名反馈，原查询码随即失效。`);
    } catch {
      setLookupError("网络异常，暂时无法删除，请稍后重试。");
    } finally {
      setDeleting(false);
    }
  }

  const normalizedLookupInput = lookupCode.trim().toLowerCase();
  const confirmedResult = lookupResult && lookupResult.receipt === normalizedLookupInput
    ? lookupResult
    : null;

  return (
    <section className="feedback-box" aria-label="内容纠错与改进建议">
      <div className="feedback-box-head">
        <div>
          <b>发现某处表述不清、链接失效，或希望补充某个体检词？</b>
          <p>匿名提交给编辑核对；提交后会生成一次性查询码，可用于后续查看处理状态或主动删除。本通道不回复个人病情或化验数值解读。</p>
        </div>
        <div className="feedback-head-actions">
          <button
            type="button"
            className={`feedback-toggle${panel === "submit" ? " active" : ""}`}
            aria-expanded={panel === "submit"}
            onClick={() => {
              setPanel((v) => (v === "submit" ? "" : "submit"));
              setError("");
            }}
          >
            <MessageSquareWarning size={15} aria-hidden="true" />
            {panel === "submit" ? "收起表单" : "纠错与建议"}
          </button>
          <button
            type="button"
            className={`feedback-toggle${panel === "lookup" ? " active" : ""}`}
            aria-expanded={panel === "lookup"}
            onClick={() => {
              setPanel((v) => (v === "lookup" ? "" : "lookup"));
              setLookupError("");
              setDeletedNotice("");
            }}
          >
            <Search size={15} aria-hidden="true" />
            凭码查进度
          </button>
        </div>
      </div>

      {panel === "submit" && (
        submittedReceipt ? (
          <div className="feedback-receipt" role="status">
            <strong>已收到你的反馈，感谢帮助改进内容。</strong>
            <p>请妥善保存下方匿名查询码（站点不会自动保存，仅在此显示）：</p>
            <div className="feedback-code-row">
              <code>{submittedReceipt}</code>
              <button
                type="button"
                className="feedback-code-btn"
                onClick={() => copyCode(submittedReceipt)}
              >
                {copiedCode === submittedReceipt ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                {copiedCode === submittedReceipt ? "已复制" : "复制查询码"}
              </button>
            </div>
            <div className="feedback-receipt-actions">
              <button
                type="button"
                className="feedback-code-btn primary"
                onClick={() => openLookupWith(submittedReceipt)}
              >
                <Search size={14} aria-hidden="true" />
                查看处理状态 / 删除
              </button>
              <button
                type="button"
                className="text-link"
                onClick={() => setSubmittedReceipt("")}
              >
                继续提交另一条
              </button>
            </div>
          </div>
        ) : (
          <form className="feedback-form" onSubmit={submit}>
            <div className="feedback-categories" role="radiogroup" aria-label="问题类型">
              {CATEGORIES.map((item) => (
                <label key={item.id} className={category === item.id ? "active" : ""}>
                  <input
                    type="radio"
                    name="feedback-category"
                    value={item.id}
                    checked={category === item.id}
                    onChange={() => updateCategory(item.id)}
                  />
                  <span>{item.label}</span>
                </label>
              ))}
            </div>
            <textarea
              rows={3}
              maxLength={1500}
              value={message}
              onChange={(e) => updateMessage(e.target.value)}
              placeholder="请描述具体段落、来源问题，或你在体检单上看到但站内还没解释的术语（至少 10 字）…"
              aria-label="反馈说明"
            />
            <label className="feedback-consent">
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
              <span>我确认不包含姓名、手机号、身份证号或个人化验数值/病历信息</span>
            </label>
            {error && <p className="feedback-error" role="alert">{error}</p>}
            {ambiguousError && draftReceipt && (
              <div className="feedback-pending-code" role="status">
                <span>本次草稿查询码（重试将自动复用防重复）：</span>
                <div className="feedback-code-row">
                  <code>{draftReceipt}</code>
                  <button type="button" className="feedback-code-btn" onClick={() => copyCode(draftReceipt)}>
                    {copiedCode === draftReceipt ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                    {copiedCode === draftReceipt ? "已复制" : "复制"}
                  </button>
                  <button type="button" className="feedback-code-btn primary" onClick={() => openLookupWith(draftReceipt)}>
                    先查状态
                  </button>
                </div>
              </div>
            )}
            <button type="submit" className="primary-button" disabled={submitting}>
              <Send size={15} aria-hidden="true" />
              {submitting ? "正在提交…" : ambiguousError ? "再次提交（自动去重）" : "匿名提交"}
            </button>
          </form>
        )
      )}

      {panel === "lookup" && (
        <div className="feedback-lookup">
          <form
            className="feedback-lookup-form"
            onSubmit={(event) => {
              event.preventDefault();
              queryStatus();
            }}
          >
            <label htmlFor="feedback-receipt-input" className="feedback-lookup-label">
              输入 64 位匿名查询码（通过加密请求体查询，不进入地址栏）
            </label>
            <div className="feedback-lookup-row">
              <input
                id="feedback-receipt-input"
                type="text"
                autoComplete="off"
                spellCheck="false"
                value={lookupCode}
                disabled={deleting}
                onChange={(e) => updateLookupCode(e.target.value)}
                placeholder="粘贴提交时保存的 64 位查询码"
              />
              <button type="submit" className="primary-button" disabled={lookupLoading || deleting}>
                <Search size={15} aria-hidden="true" />
                {lookupLoading ? "查询中…" : "查询进度"}
              </button>
            </div>
          </form>
          {lookupError && <p className="feedback-error" role="alert">{lookupError}</p>}
          {deletedNotice && <p className="feedback-deleted" role="status">{deletedNotice}</p>}
          {confirmedResult && (
            <div className="feedback-status-card" role="status">
              <div className="feedback-status-head">
                <span className={`feedback-status-pill status-${confirmedResult.status || "new"}`}>
                  {feedbackStatusLabel(confirmedResult.status)}
                </span>
                <small>
                  查询码：{maskReceipt(confirmedResult.receipt)}
                  {" · "}关联内容：{confirmedResult.contentTitle || content.title}
                  {confirmedResult.version ? ` · 版本 #${confirmedResult.version}` : ""}
                  {confirmedResult.updatedAt ? ` · 更新于 ${formatDate(confirmedResult.updatedAt)}` : ""}
                </small>
              </div>
              <p className="feedback-status-reply">
                {confirmedResult.publicReply
                  ? <><b>编辑公开说明：</b>{confirmedResult.publicReply}</>
                  : "编辑尚未填写公开说明，可保留查询码稍后再查。"}
              </p>
              <div className="feedback-delete-bar">
                {!confirmDelete ? (
                  <button
                    type="button"
                    className="feedback-delete-btn"
                    onClick={() => setConfirmDelete(true)}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                    删除这条反馈
                  </button>
                ) : (
                  <div className="feedback-delete-confirm">
                    <span>删除后不可恢复，确定删除查询码 {maskReceipt(confirmedResult.receipt)} 的记录？</span>
                    <button
                      type="button"
                      className="feedback-delete-btn danger"
                      disabled={deleting}
                      onClick={deleteRecord}
                    >
                      {deleting ? "删除中…" : "确认删除"}
                    </button>
                    <button
                      type="button"
                      className="feedback-code-btn"
                      disabled={deleting}
                      onClick={() => setConfirmDelete(false)}
                    >
                      取消
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
