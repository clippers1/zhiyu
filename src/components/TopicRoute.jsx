import React, { useEffect } from "react";
import { ArrowRight, BookOpen, Compass } from "lucide-react";
import { useContent } from "../hooks";
import { LoadState } from "./ContentUI";
import { RouteLink } from "./RouteLink";
import { readingRoute } from "../services/topics";
import { contentTrust } from "../services/content-status";
import { selectDiscovery } from "../services/discovery";
import { PERSONA_CURATION_META, resolvePersonas } from "../services/personas";

export function TopicReturn({ id, title }) {
  return <RouteLink className="text-link" page="topics" id={id}>查看{title}阅读路线 <ArrowRight size={15} /></RouteLink>;
}

function TopicIndex() {
  const state = useContent("list", [{ kind: "indicator", limit: 48 }]);
  const storyState = useContent("list", [{ kind: "story", limit: 48 }]);
  const { questions } = selectDiscovery(state.data?.items);
  const personas = resolvePersonas([
    ...(state.data?.items || []),
    ...(storyState.data?.items || []),
  ]);

  useEffect(() => {
    if (state.data && window.location.hash.startsWith("#persona-")) {
      const target = document.getElementById(window.location.hash.slice(1));
      if (target) target.scrollIntoView();
    }
  }, [state.data]);

  return <div className="topic-reader">
    <RouteLink page="map" className="text-link">返回首页</RouteLink>
    <LoadState {...state} />
    {state.data && <>
        <header className="topic-heading">
        <span className="overline">AUDIENCE CHECKUP HUBS · 人群体检专场</span>
        <h1>按体检人群与真实场景，把整本单子串起来读。</h1>
        <p>不同年龄和身份拿到的体检报告重点完全不同。可以先选一个贴近的场景，按顺序了解相关指标与阅读注意事项；{PERSONA_CURATION_META.scope}</p>
      </header>

      {personas.length > 0 && (
        <>
          <nav className="persona-jump-nav" aria-label="快速跳转体检人群专场">
            {personas.map(persona => (
              <a key={persona.id} href={`#persona-${persona.id}`} className="persona-jump-pill">
                <Compass size={13} aria-hidden="true" />
                {persona.shortTitle}
              </a>
            ))}
          </nav>

          <section className="persona-hubs" id="topic-scenarios" aria-label="四大人群体检专场">
            {personas.map(persona => (
              <article className="persona-card" key={persona.id} id={`persona-${persona.id}`}>
                <RouteLink
                  page="article"
                  id={persona.leadStory.id}
                  className={`persona-editorial-hero${persona.leadStory.leadFigure?.src ? " has-thumb" : ""}`}
                >
                  <div className="persona-hero-copy">
                    <span className="bundle-kicker">{persona.badge}</span>
                    <h2>{persona.title}</h2>
                    <p className="persona-desc">{persona.leadStory.questionAnswer || persona.desc}</p>
                    <span className="persona-hero-cta">
                      <BookOpen size={14} aria-hidden="true" />
                      直接读完整指南（含互动图解与问答）
                      <ArrowRight size={15} aria-hidden="true" />
                    </span>
                  </div>
                  {persona.leadStory.leadFigure?.src && (
                    <div className="persona-hero-thumb">
                      <img
                        src={persona.leadStory.leadFigure.src}
                        alt={persona.leadStory.leadFigure.alt || persona.shortTitle}
                        width={320}
                        height={214}
                        loading="lazy"
                        decoding="async"
                      />
                    </div>
                  )}
                </RouteLink>

                <ol className="persona-highlights" aria-label={`${persona.shortTitle}阅读框架`}>
                  {persona.highlights.map((item, idx) => (
                    <li key={item.label}>
                      <span className="persona-highlight-num" aria-hidden="true">0{idx + 1}</span>
                      <div>
                        <b>{item.label}</b>
                        <p>{item.detail}</p>
                      </div>
                    </li>
                  ))}
                </ol>

                <div className="persona-reading-block">
                  <span className="persona-reading-label">
                    本专场高频配套指标（共 {persona.companions.length} 篇，点开看完整项目详解）
                  </span>
                  <div className="persona-companion-grid">
                    {persona.companions.map(item => (
                      <RouteLink
                        key={item.id}
                        page="article"
                        id={item.id}
                        className={`persona-companion-item${item.leadFigure?.src ? " has-thumb" : ""}`}
                      >
                        {item.leadFigure?.src && (
                          <span className="persona-companion-thumb">
                            <img
                              src={item.leadFigure.src}
                              alt=""
                              width={72}
                              height={48}
                              loading="lazy"
                              decoding="async"
                            />
                          </span>
                        )}
                        <span className="persona-companion-copy">
                          <span className="persona-companion-head">
                            <b>{item.title}</b>
                            <ArrowRight size={13} aria-hidden="true" />
                          </span>
                          <small>{item.angle}</small>
                        </span>
                      </RouteLink>
                    ))}
                  </div>
                </div>
              </article>
            ))}
          </section>
        </>
      )}

      <section className="topic-bundles" aria-labelledby="topic-single-routes-title">
        <h2 id="topic-single-routes-title">按单个项目沿器官与来源深读</h2>
        <p className="topic-note">如果想围绕某一个具体体检项目顺藤摸瓜认识关联器官和原始参考资料，也可以从下面进入单篇路线。</p>
        <div className="topic-cards">{questions.map(item => <RouteLink key={item.id} page="topics" id={item.id}>
          <span>{item.title}</span><h2>{item.question}</h2><p>{item.questionAnswer}</p>
          <span>{contentTrust(item).short}</span>
          <b>阅读解释与来源 <ArrowRight size={16} /></b>
        </RouteLink>)}</div>
      </section>

      {!questions.length && <p className="topic-note">目前没有可用的问题路线，可先浏览体检项目目录。</p>}
      <RouteLink page="indicators" className="text-link">查找全部已开放项目 <ArrowRight size={16} /></RouteLink>
    </>}
  </div>;
}

export default function TopicRoute({ id }) {
  if (!id) return <TopicIndex />;
  const state = useContent("get", ["indicator", id]);
  const detail = state.data;
  const related = useContent("list", [{ kind: "organ", ids: (detail?.relatedOrgans || []).map(item => item.id), limit: 48 }]);
  const relatedIndicators = useContent("list", [{ kind: "indicator", ids: detail?.related || [], limit: 48 }]);
  const steps = readingRoute(detail, related.data?.items || []);
  const siblingItems = (relatedIndicators.data?.items || []).filter(item => item.id !== detail?.id);
  return <div className="topic-reader">
    <RouteLink page="map" className="text-link">返回首页</RouteLink>
    <LoadState {...state} />
    {detail && <>
      <header className="topic-heading">
        <span className="overline">READING ROUTE · 专题阅读路线</span>
        <h1>认识{detail.title}的阅读路线</h1>
        <p>{detail.subtitle}</p>
        <p>这是一份阅读顺序建议，不是检查、诊断或治疗路径。无需按顺序完成，也不记录阅读进度。</p>
        {contentTrust(detail).kind !== "reviewed" && <p className="review-notice">{contentTrust(detail).label}</p>}
      </header>
      <LoadState {...related} />
      {related.error && <p>关联器官暂时加载失败，仍可阅读指标和核对来源。</p>}
      {related.data && steps.length === 2 && <p className="topic-note">目前没有可阅读的关联器官专题，先了解指标与来源；未展示不代表没有医学关联。</p>}
      <ol className="topic-steps" aria-label="专题阅读步骤">{steps.map((step, index) => <li key={step.key}>
        <span className="topic-number" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
        <div><h2><a href={step.href}>{step.title} <ArrowRight size={17} /></a></h2><p>{step.description}</p>
          <small>{contentTrust(step.trust).label}</small>
        </div>
      </li>)}</ol>
      {siblingItems.length > 0 && (
        <section className="topic-siblings" aria-label="同组对照项目">
          <h2>还可以对照读的体检项目</h2>
          <div className="bundle-links">
            {siblingItems.map(item => (
              <RouteLink key={item.id} page="article" id={item.id} className="bundle-pill">
                {item.title} <ArrowRight size={13} aria-hidden="true" />
              </RouteLink>
            ))}
          </div>
        </section>
      )}
      <p className="topic-note">各篇内容独立展示来源和版本状态。有关联不表示异常由该器官引起，也不代表内容已覆盖全部相关知识。</p>
      <RouteLink page="indicators" className="text-link">查找其他指标 <ArrowRight size={15} /></RouteLink>
    </>}
  </div>;
}
