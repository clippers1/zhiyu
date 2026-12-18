import React, { useState } from "react";
import { ArrowRight, Play, Search } from "lucide-react";
import { useContent } from "../hooks";
import {
  BodyRow,
  IndexRow,
  LoadState,
  SectionHead,
} from "./ContentUI";
import { RouteLink } from "./RouteLink";
import ArticleDiagramLink from "./ArticleDiagramLink";
import { contentTrust } from "../services/content-status";
import { listedCoReadingSamples } from "../services/co-reading";
import ComparisonLink from "./ComparisonLink";
import { selectDiscovery } from "../services/discovery";
import { resolvePersonas } from "../services/personas";

const QUICK_TOPICS = [
  { id: "glucose", label: "血糖" },
  { id: "liver-function", label: "肝功能" },
  { id: "lung-nodule", label: "肺结节" },
  { id: "thyroid-function", label: "TSH · 甲功" },
  { id: "fatty-liver", label: "脂肪肝" },
  { id: "thyroid-nodule", label: "甲状腺结节" },
  { id: "ecg", label: "心电图" },
  { id: "tumor-markers", label: "肿瘤标志物" },
  { id: "h-pylori", label: "幽门螺杆菌" },
  { id: "carotid-ultrasound", label: "颈动脉斑块" },
];

export default function Home({ go, onOpen, onOrgan, onSearch, onCoRead, setTour }) {
  const [showAllStories, setShowAllStories] = useState(false);
  const state = useContent("list", [{ kind: "indicator", limit: 48 }]);
  const organState = useContent("list", [{ kind: "organ", limit: 48 }]);
  const storyState = useContent("list", [{ kind: "story", limit: 48 }]);
  const {
    feature,
    indexRows,
    stories,
    organs,
    guideAvailable,
    totalIndicators,
    totalOrgans,
  } = selectDiscovery(state.data?.items, organState.data?.items, storyState.data?.items);
  const samples = listedCoReadingSamples(state.data?.items);
  const trust = feature ? contentTrust(feature) : null;
  const availableIds = new Set((state.data?.items || []).map((item) => item.id));
  const quickLinks = QUICK_TOPICS.filter((item) => availableIds.has(item.id));
  const personas = resolvePersonas([
    ...(state.data?.items || []),
    ...(storyState.data?.items || []),
  ]);

  return (
    <div className="home-content">
      <div className="home-layout">
        <div className="home-main">
          <div className="home-heading">
            <h1 className="statement home-statement">从一张体检单读起</h1>
            <RouteLink page="guide" className="home-report-guide" onNavigate={() => go("guide")}>
              单子怎么读 <ArrowRight size={15} aria-hidden="true" />
            </RouteLink>
          </div>
          <a
            href="/indicators#indicator-search"
            className="home-search-trigger"
            aria-haspopup="dialog"
            onClick={(event) => {
              if (!onSearch || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
              event.preventDefault();
              onSearch();
            }}
          >
            <Search size={19} aria-hidden="true" />
            <span>搜报告原词、缩写或问题</span>
            <b>搜索</b>
          </a>
          {totalIndicators > 0 && (
            <nav className="home-quick-links" aria-label="高频报告速查">
              <div className="home-quick-pills">
                {quickLinks.map((item) => (
                  <RouteLink
                    key={item.id}
                    page="article"
                    id={item.id}
                    className="home-quick-pill"
                    onNavigate={() => onOpen(item.id)}
                  >
                    {item.label}
                  </RouteLink>
                ))}
              </div>
              <RouteLink page="indicators" className="home-quick-pill home-all" onNavigate={() => go("indicators")}>
                全部项目 <ArrowRight size={15} aria-hidden="true" />
              </RouteLink>
            </nav>
          )}

          <LoadState {...state} />
          {feature && (
            <div className="feature-block">
              <RouteLink
                page="article"
                id={feature.id}
                className="home-feature"
                onNavigate={() => onOpen(feature.id)}
              >
                <span className="feature-kicker">{feature.leadFigure?.src ? "体检图解" : "体检专题"}</span>
                <span className="feature-title">
                  {feature.question || `认识${feature.title}`}
                </span>
                {feature.leadFigure?.src && (
                  <span className="feature-figure">
                    <img
                      src={feature.leadFigure.src}
                      alt={feature.leadFigure.alt || feature.leadFigure.caption || feature.title}
                      width={feature.leadFigure.width || undefined}
                      height={feature.leadFigure.height || undefined}
                      decoding="async"
                      fetchPriority="high"
                    />
                  </span>
                )}
                <span className="feature-sub">{feature.questionAnswer}</span>
                <span className="feature-actions">
                  <span className="feature-read">
                    阅读完整专题 <ArrowRight size={16} aria-hidden="true" />
                  </span>
                  {feature.leadFigure?.src && (
                    <span className="feature-credit">
                      {feature.leadFigure.attribution?.kind === "ai-generated"
                        ? `${feature.leadFigure.attribution.name}${feature.leadFigure.attribution.model ? ` · ${feature.leadFigure.attribution.model}` : ""}`
                        : "知愈自制示意图"}
                    </span>
                  )}
                </span>
              </RouteLink>
              <ArticleDiagramLink item={feature} onOpen={onOpen} />
            </div>
          )}
          {state.data && !feature && (
            <p className="home-empty">目前没有可阅读的问题，可到体检项目目录查看已开放的内容。</p>
          )}

          {samples.length > 0 && (
            <section className="home-comparisons" aria-labelledby="home-comparisons-title">
              <SectionHead
                id="home-comparisons-title"
                title="易混的词，对照看"
                action={<RouteLink page="coread" onNavigate={() => go("coread")}>
                  整理给家人 <ArrowRight size={15} aria-hidden="true" />
                </RouteLink>}
              />
              {samples.map(sample => <ComparisonLink key={sample.id} sample={sample} onNavigate={onCoRead} />)}
            </section>
          )}

          {personas.length > 0 && (
            <section className="home-personas" id="home-personas" aria-labelledby="home-personas-title">
              <SectionHead
                id="home-personas-title"
                title="按人群读体检单"
                action={(
                  <RouteLink page="topics" onNavigate={() => go("topics")}>
                    全部专场 <ArrowRight size={15} aria-hidden="true" />
                  </RouteLink>
                )}
              />
              <div className="home-personas-grid">
                {personas.map((persona) => (
                  <RouteLink
                    key={persona.id}
                    page="article"
                    id={persona.leadStory.id}
                    className="home-persona-card"
                    onNavigate={() => onOpen(persona.leadStory.id)}
                  >
                    {persona.leadStory.leadFigure?.src && (
                      <span className="home-persona-art">
                        <img
                          src={persona.leadStory.leadFigure.src}
                          alt=""
                          width={320}
                          height={214}
                          loading="lazy"
                          decoding="async"
                        />
                      </span>
                    )}
                    <span className="home-persona-body">
                      <span className="home-persona-badge">{persona.badge}</span>
                      <b>{persona.shortTitle}</b>
                      <span className="home-persona-hook">{persona.hook}</span>
                      <span className="home-persona-go">
                        专场指南 · {persona.companions.length} 个项目
                        <ArrowRight size={13} aria-hidden="true" />
                      </span>
                    </span>
                  </RouteLink>
                ))}
              </div>
            </section>
          )}

          <section className="home-index" aria-labelledby="home-index-title">
            <SectionHead
              id="home-index-title"
              title="按项目读"
              action={totalIndicators > 1 && (
                <RouteLink page="indicators" onNavigate={() => go("indicators")}>
                  全部 {totalIndicators} 个 <ArrowRight size={15} aria-hidden="true" />
                </RouteLink>
              )}
            />
            {indexRows.length > 0 && (
              <div className="index-list">
                {indexRows.map((item) => (
                  <IndexRow key={item.id} item={item} onOpen={onOpen} />
                ))}
              </div>
            )}
          </section>

          {stories.length > 0 && (
            <section className="home-index home-stories" aria-labelledby="home-stories-title">
              <SectionHead
                id="home-stories-title"
                title="身体与日常"
                action={stories.length > 4 && (
                  <button
                    type="button"
                    className="stories-toggle"
                    aria-expanded={showAllStories}
                    aria-controls="home-story-list"
                    onClick={() => setShowAllStories(v => !v)}
                  >
                    {showAllStories ? "收起部分" : `全部 ${stories.length} 篇`}
                  </button>
                )}
              />
              <div id="home-story-list" className="index-list">
                {(showAllStories ? stories : stories.slice(0, 4)).map((item) => (
                  <IndexRow key={item.id} item={item} onOpen={onOpen} />
                ))}
              </div>
            </section>
          )}

          {guideAvailable && (
            <div className="home-reading-path">
              <RouteLink page="topics" onNavigate={() => go("topics")}>
                <span className="path-label">人群体检专场</span>
                <span className="path-title">按职场、女性、父母长辈或代谢加项总览专题与指标路线</span>
                <ArrowRight size={16} aria-hidden="true" />
              </RouteLink>
            </div>
          )}
        </div>

        {(organs.length > 0 || organState.loading || organState.error) && (
          <aside className="home-rail" id="organ-topics" aria-labelledby="organ-topics-title">
            <SectionHead
              id="organ-topics-title"
              title="认识身体"
              action={totalOrgans > organs.length && (
                <RouteLink page="organs" onNavigate={() => go("organs")}>
                  全部 {totalOrgans} 个 <ArrowRight size={15} aria-hidden="true" />
                </RouteLink>
              )}
            />
            <LoadState {...organState} />
            {organs.length > 0 && (
              <div className="body-list">
                {organs.map((item) => (
                  <BodyRow key={item.id} item={item} onOpen={onOrgan} />
                ))}
              </div>
            )}
            {organs.length > 0 && (
              <button className="play-button" onClick={() => setTour(0)}>
                <Play size={16} aria-hidden="true" /> 1 分钟认识身体
              </button>
            )}
            <div className="home-note">
              <b>这里是什么</b>
              <p>
                从现有体检项目和身体条目出发，每一篇都标出依据的具体来源与整理日期，写明能说明什么、不能说明什么。
              </p>
              {trust && <span className="stamp">{trust.short}</span>}
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
