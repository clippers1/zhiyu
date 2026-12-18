import React, { useEffect, useRef } from "react";
import { ArrowRight } from "lucide-react";
import OrganArtwork from "./OrganArtwork";
import { useContent } from "../hooks";
import { Citation, LoadState, SourceReferences } from "./ContentUI";
import { RouteLink } from "./RouteLink";
import ArticleDiagramLink from "./ArticleDiagramLink";
import { TopicReturn } from "./TopicRoute";
import ShareCardButton from "./ShareCard";
import VisualLearning from "./VisualLearning";
import FeedbackBox from "./FeedbackBox";
import BodyMap3D from "./three/BodyMap3D";

export default function OrganExplorer({ id, onSelect, onOpen }) {
  const state = useContent("get", ["organ", id]);
  const catalog = useContent("list", [{ kind: "organ", limit: 48 }]);
  const selected = state.data;
  const related = useContent("list", [{ kind: "indicator", ids: selected?.related || [], limit: 48 }]);
  const organs = catalog.data?.items || [];
  const relatedItems = related.data?.items || [];
  const pageRef = useRef(null);
  useEffect(() => {
    // Keep the selected organ visible on deep links and after rotation, without
    // scrolling the document away from the top of the page.
    const tabs = pageRef.current.querySelectorAll(".organ-tabs");
    const revealActive = () => {
      for (const bar of tabs) {
        const active = bar.querySelector('[aria-current="page"]');
        if (!active || bar.scrollWidth <= bar.clientWidth) continue;
        const offset = active.getBoundingClientRect().left - bar.getBoundingClientRect().left;
        bar.scrollLeft += offset - (bar.clientWidth - active.offsetWidth) / 2;
      }
    };
    revealActive();
    window.addEventListener("resize", revealActive);
    return () => window.removeEventListener("resize", revealActive);
  }, [id, catalog.data]);
  const tabs = (className) => (
    <div className={`organ-tabs ${className}`}>
      {organs.map(({ id: key, title: name }) => (
        <RouteLink page="organs" id={key}
          key={key}
          className={id === key ? "active" : ""}
          aria-current={id === key ? "page" : undefined}
          onNavigate={() => onSelect(key)}
        >
          {name}
        </RouteLink>
      ))}
    </div>
  );
  return (
    <div className="organ-page" ref={pageRef}>
      <header className="organ-page-heading">
        <h1 className="statement">认识身体</h1>
      </header>
      {tabs("mobile-organ-tabs")}
      <section className={`organ-explorer${selected ? "" : " no-visual"}`}>
        <div className="organ-information">
          {tabs("desktop-organ-tabs")}
          <LoadState {...state} />
          {selected?.related?.length > 0 && <LoadState {...related} />}
          {selected && (
            <>
              <span className="overline">{selected.en}</span>
              <h2>
                {selected.name}
                <span>/ {selected.headline}</span>
              </h2>
              <div className="explorer-visual" key={id}>
                <OrganArtwork id={id} />
                <BodyMap3D activeId={id} organs={organs} onSelect={onSelect} />
              </div>
              <p className="organ-description" id="organ-overview">
                {selected.text}
                <Citation
                  ids={selected.references.map((r) => r.id)}
                  references={selected.references}
                  prefix="organ-source"
                />
              </p>
              <div className="organ-related" id="organ-related">
                <span>可以一起了解的指标</span>
                <h3>{selected.connection}</h3>
                <p>关联项目仅提供观察线索，不能据此判断病因。解读时还需结合检查条件与个人情况。</p>
                {relatedItems.map((related) => (
                  <div className="organ-related-row" key={related.id}>
                    <RouteLink page="article" id={related.id} className="text-link" onNavigate={() => onOpen(related.id)}>
                      了解{related.title}
                      <ArrowRight size={16} />
                    </RouteLink>
                    <ArticleDiagramLink item={related} onOpen={onOpen} />
                  </div>
                ))}
                {related.data && relatedItems.length === 0 && (
                  <p className="coming-note">
                    目前没有已开放的关联项目，可继续阅读器官功能与来源。
                  </p>
                )}
              </div>
              <div className="organ-bookmark">
                <ShareCardButton content={selected} />
              </div>
            </>
          )}
        </div>
      </section>
      {selected?.sections?.length > 0 && (
        <section className="organ-sections" aria-label="器官功能与常见检查">
          {selected.sections.map((section, index) => (
            <div className="organ-section-card" key={section.title}>
              <h3>
                <i>0{index + 1}</i>
                {section.title}
              </h3>
              {section.paragraphs.map((paragraph, pIdx) => (
                <p key={pIdx}>
                  {paragraph.text}
                  <Citation ids={paragraph.sourceIds} references={selected.references} prefix="organ-source" />
                </p>
              ))}
            </div>
          ))}
        </section>
      )}
      {selected && <VisualLearning content={selected} />}
      {selected && (
        <SourceReferences content={selected} prefix="organ-source" />
      )}
      {selected && <FeedbackBox content={selected} />}
      {selected && relatedItems.length > 0 && <section className="topic-followup" aria-label="相关阅读路线">
        <h2>把相关知识串起来</h2>
        <p>选择一个指标路线，回看概念或核对对应来源。</p>
        {relatedItems.map(item => <TopicReturn key={item.id} id={item.id} title={item.title} />)}
      </section>}
    </div>
  );
}
