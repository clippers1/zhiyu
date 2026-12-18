import React, { useEffect, useState } from "react";
import { AlertTriangle, Copy, MessageCircle, Share2 } from "lucide-react";
import { CO_READING_PRIVACY_PROMPT } from "../services/co-reading";

export default function CoReadingShare({ share }) {
  const [canShare, setCanShare] = useState(false);
  const [status, setStatus] = useState("");
  const [copyType, setCopyType] = useState("");
  useEffect(() => setCanShare(typeof navigator.share === "function"), []);
  const { path, message, isSample } = share;
  const url = typeof window === "undefined" ? path : new URL(path, window.location.origin).href;
  const fullMessage = message + "\n" + url;

  async function copy(type) {
    setCopyType(type);
    try {
      await navigator.clipboard.writeText(type === "link" ? url : fullMessage);
      setStatus(type === "link" ? "链接已复制" : "说明和链接已复制，可以粘贴到聊天里。");
    } catch {
      setStatus("无法自动复制，请长按下方内容并复制。");
    }
  }

  async function shareViaSystem() {
    try {
      await navigator.share({ title: "体检词共读 · 知愈", text: message, url });
      setStatus("已调用系统分享。");
    } catch (error) {
      setStatus(error.name === "AbortError" ? "已取消分享。" : "暂时无法系统分享，可以复制说明或链接。");
    }
  }

  return (
    <div className="coread-share-box">
      <p className="coread-privacy-tip">
        <AlertTriangle size={15} aria-hidden="true" />
        <span>{isSample ? "这份公开科普示例不含你的选词。" : CO_READING_PRIVACY_PROMPT}</span>
      </p>
      <div className="coread-message">
        <b>可以这样发给家人</b>
        <p>{message}</p>
      </div>
      <div className="coread-share-actions">
        <button type="button" className="primary-button" onClick={() => copy("message")}>
          <MessageCircle size={16} aria-hidden="true" />复制说明和链接
        </button>
        {canShare && (
          <button type="button" className="secondary-button" onClick={shareViaSystem}>
            <Share2 size={16} aria-hidden="true" />系统分享
          </button>
        )}
        <button type="button" className="text-link" onClick={() => copy("link")}>
          <Copy size={15} aria-hidden="true" />{isSample ? "复制科普示例链接" : "复制本次共读链接"}
        </button>
      </div>
      {status && <p role="status">{status}</p>}
      {copyType === "link" && (
        <input className="coread-share-url" readOnly value={url} aria-label="共读分享链接" onFocus={e => e.target.select()} />
      )}
      {copyType === "message" && (
        <textarea className="coread-share-url" rows={5} readOnly value={fullMessage} aria-label="共读说明和链接" onFocus={e => e.target.select()} />
      )}
    </div>
  );
}
