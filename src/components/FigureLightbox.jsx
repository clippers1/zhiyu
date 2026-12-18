import React, { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import "./reading-enhancements.css";

// Accessible full-screen figure zoom overlay rendered outside `.article-figure`
// so inline figure DOM structure and counts stay unchanged.
export default function FigureLightbox({ figure, onClose }) {
  return figure ? <LightboxSheet source={figure} onClose={onClose} /> : null;
}

function LightboxSheet({ source, onClose }) {
  const [index, setIndex] = useState(source.index ?? 0);
  const gallery = source.gallery;
  const figure = gallery ? gallery[index] : source;
  const sheetRef = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    const previous = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const frame = requestAnimationFrame(() => {
      sheetRef.current?.querySelector("button,a,[tabindex='0']")?.focus();
    });
    const onKeyDown = (event) => {
      if (gallery && (event.key === "ArrowLeft" || event.key === "ArrowRight")) {
        event.preventDefault();
        const step = event.key === "ArrowRight" ? 1 : -1;
        setIndex(i => (i + step + gallery.length) % gallery.length);
      }
      if (event.key === "Escape") {
        closeRef.current();
        return;
      }
      if (event.key === "Tab") {
        const items = sheetRef.current?.querySelectorAll(
          'button:not([disabled]),a[href],input:not([disabled]),textarea:not([disabled]),select:not([disabled]),[tabindex="0"]',
        );
        if (!items?.length) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      cancelAnimationFrame(frame);
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKeyDown);
      if (previous?.isConnected && typeof previous.focus === "function") {
        previous.focus();
      }
    };
  }, [gallery]);

  return (
    <div
      className="figure-lightbox"
      role="dialog"
      aria-modal="true"
      aria-label={figure.caption || figure.alt || "查看大图"}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className={`figure-lightbox-sheet${gallery ? " has-gallery" : ""}`} ref={sheetRef}>
        <div className="figure-lightbox-bar">
          <span className="figure-lightbox-title" aria-live="polite">{figure.caption || "放大查看插图"}</span>
          <button
            type="button"
            className="figure-lightbox-close"
            aria-label="关闭大图预览"
            onClick={onClose}
          >
            <X size={18} aria-hidden="true" />
            <span>关闭</span>
          </button>
        </div>
        <div className="figure-lightbox-media">
          <img
            src={figure.src}
            alt={figure.alt || figure.caption || "科普插图大图预览"}
            decoding="async"
          />
        </div>
        {gallery && (
          <div className="figure-gallery" role="group" aria-label="切换同组图解">
            <button type="button" onClick={() => setIndex((index + gallery.length - 1) % gallery.length)}>
              <ChevronLeft size={16} aria-hidden="true" />上一张
            </button>
            <span>{index + 1} / {gallery.length}</span>
            <button type="button" onClick={() => setIndex((index + 1) % gallery.length)}>
              下一张<ChevronRight size={16} aria-hidden="true" />
            </button>
          </div>
        )}
        {figure.credit && (
          <p className="figure-lightbox-credit">{figure.credit}</p>
        )}
      </div>
    </div>
  );
}
