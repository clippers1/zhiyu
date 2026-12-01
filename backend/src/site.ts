import { cache } from 'react';
import type { Metadata } from 'next';
import { getPayload } from 'payload';
import config from './payload.config';
import { publicContent } from './public-api';
import { parseRoute, routePath } from '../reader/services/routes.js';
import { buildStructuredData, serializeJsonLd } from '../reader/services/structured-data.js';

export function siteChannel(): 'official' | 'demo' {
  const value = process.env.SITE_CONTENT_CHANNEL || 'official';
  if (value !== 'official' && value !== 'demo') throw new Error('SITE_CONTENT_CHANNEL must be official or demo');
  return value;
}
export const siteOrigin = () => new URL(process.env.SERVER_URL || 'http://localhost:3108').origin;

// No HTTP round trip or persistent cache: page HTML, metadata and hydration share
// this request's published snapshot. Drafts and private source fields never enter it.
export async function buildPage(pathname: string, options: { query?: string } = {}) {
  const parsed = parseRoute(pathname);
  if (parsed.page === 'not-found') return null;
  const initialQuery = parsed.page === 'indicators' && typeof options.query === 'string'
    ? options.query.trim().slice(0, 200)
    : '';
  const route = parsed.page === 'indicators' ? { ...parsed, query: initialQuery } : parsed;
  const channel = siteChannel();
  if (channel === 'demo' && process.env.ENABLE_DEMO_API !== 'true') return null;
  const preloaded: Record<string, any> = {};
  async function load(method: 'list' | 'get', args: any[]) {
    const params = new URLSearchParams();
    if (method === 'list') for (const [key, value] of Object.entries(args[0])) {
      if (value !== '' && value !== undefined) params.set(key, Array.isArray(value) ? value.join(',') : String(value));
    }
    const parts = method === 'get' ? ['content', ...args] : ['content'];
    const response = await publicContent(new Request(`${siteOrigin()}/api/${channel}/${parts.join('/')}?${params}`), channel, parts);
    if (response.status === 404) return null;
    if (!response.ok) throw new Error('Published content is temporarily unavailable');
    const value = await response.json();
    preloaded[`${method}:${JSON.stringify(args)}`] = value;
    return value;
  }
  let detail: any = null;
  if (route.page === 'article' || (route.page === 'topics' && route.id)) {
    // /article/:id serves indicators and stories; /topics/:id is indicator-only.
    detail = await load('get', [route.page === 'article' ? 'article' : 'indicator', route.id]);
    if (!detail) return null;
    await Promise.all([
      load('list', [{ kind: 'organ', ids: (detail.relatedOrgans || []).map((item: any) => item.id), limit: 48 }]),
      load('list', [{ kind: 'indicator', ids: detail.related || [], limit: 48 }]),
      // The next-entry link is part of the readable page, so its catalog order
      // must be present in the server-rendered HTML as well.
      route.page === 'article' ? load('list', [{ kind: detail.kind === 'story' ? 'story' : 'indicator', limit: 48 }]) : Promise.resolve(),
      route.page === 'article' && detail.kind === 'story' ? load('list', [{ kind: 'indicator', limit: 48 }]) : Promise.resolve(),
    ]);
  } else if (route.page === 'topics') {
    await Promise.all([
      load('list', [{ kind: 'indicator', limit: 48 }]),
      load('list', [{ kind: 'story', limit: 48 }]),
    ]);
  } else if (route.page === 'organs') {
    detail = await load('get', ['organ', route.id]);
    if (!detail) return null;
    await Promise.all([
      load('list', [{ kind: 'organ', limit: 48 }]),
      load('list', [{ kind: 'indicator', ids: detail.related || [], limit: 48 }]),
    ]);
  } else if (route.page === 'map') {
    await Promise.all([
      load('list', [{ kind: 'indicator', limit: 48 }]),
      load('list', [{ kind: 'organ', limit: 48 }]),
      load('list', [{ kind: 'story', limit: 48 }]),
    ]);
  } else if (route.page === 'indicators') {
    await Promise.all([
      load('list', [{ kind: 'indicator', query: initialQuery, category: '', cursor: '0', limit: 6 }]),
      load('list', [{ kind: 'indicator', limit: 48 }]),
      initialQuery ? load('list', [{ kind: 'story', query: initialQuery, limit: 6 }]) : Promise.resolve(),
    ]);
  } else if (route.page === 'glossary') {
    await load('list', [{ kind: 'indicator', limit: 48 }]);
  }
  // Saved IDs only exist in the browser. Never pre-render another reader's collection.
  return { route, detail, preloaded, channel, canonical: `${siteOrigin()}${routePath(route.page, route.id)}`,
    runtime: { apiBase: channel === 'demo' ? '/api/demo' : '/api/v1', feedbackBase: '/api/feedback', serverRendered: true },
  };
}
export const loadPage = cache(buildPage);

export function pageMetadata(page: Awaited<ReturnType<typeof buildPage>>): Metadata {
  if (!page) return { title: '内容不存在或已撤回 · 知愈', robots: { index: false, follow: false } };
  const titles: Record<string, string> = {
    map: '读体检单 · 知愈',
    indicators: '体检项目 · 知愈',
    topics: '人群体检专场与场景联读 · 知愈',
    saved: '读体检单 · 知愈',
    guide: '单子怎么读 · 知愈',
    glossary: '体检缩写与结论词速查 · 知愈',
  };
  const title = page.route.page === 'topics' && page.route.id ? `认识${page.detail.title}的阅读路线 · 知愈` : page.detail ? `${page.detail.title || page.detail.name}：${page.detail.subtitle || page.detail.headline} · 知愈` : titles[page.route.page];
  const description = page.route.page === 'guide'
    ? `${page.channel === 'demo' ? 'Beta 科普内容，来源与表达待完整核对。' : ''}检验报告单上的项目名、结果、单位与参考区间分别是什么意思；不解读个人数值。`
    : page.route.page === 'glossary'
      ? `${page.channel === 'demo' ? 'Beta 科普内容，来源与表达待完整核对。' : ''}体检报告常见 110 条英文缩写（ALT、NEUT%、MCV、eGFR、TSH、TPOAb、LVEF、IOP、FEV1、hs-CRP 等）与 26 条总检高频结论词（钙化灶、囊肿、轻度反流、眼压偏高、窦性心律不齐等）速查词典。`
      : `${page.channel === 'demo' ? 'Beta 科普内容，来源与表达待完整核对。' : ''}${page.detail?.subtitle || page.detail?.headline || '用有来源的图文和互动认识体检指标、器官与身体之间的联系。'}内容用于健康科普，不替代医生诊断。`;
  const index = page.channel === 'official' && page.route.page !== 'saved';
  const openingFigure = Array.isArray(page.detail?.figures) ? page.detail.figures.find((fig: any) => fig?.src) : page.detail?.figure;
  const ogImage = page.route.page === 'guide'
    ? `${siteOrigin()}/media/fig-report-guide.webp`
    : openingFigure?.src
      ? `${siteOrigin()}${openingFigure.src}`
      : page.route.page === 'organs' && page.detail?.id
        ? `${siteOrigin()}/media/organ-${page.detail.id}.webp`
        : undefined;
  return {
    title, description, alternates: { canonical: page.canonical }, robots: { index, follow: true },
    openGraph: { title, description, url: page.canonical, siteName: '知愈', locale: 'zh_CN', type: page.detail ? 'article' : 'website',
      ...(page.detail ? { modifiedTime: page.detail.updatedAt } : {}),
      ...(ogImage ? { images: [{ url: ogImage }] } : {}),
    },
    twitter: { card: ogImage ? 'summary_large_image' : 'summary', title, description, ...(ogImage ? { images: [ogImage] } : {}) },
  };
}

export function pageJsonLd(page: Awaited<ReturnType<typeof buildPage>>): string {
  return serializeJsonLd(buildStructuredData(page, siteOrigin()));
}

const escapeXML = (value: string) => value.replace(/[<>&"']/g, char => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' })[char]!);
export async function sitemapXML() {
  const entries: { url: string; modified?: string }[] = [];
  // Demonstration material must not be advertised as search-ready medical knowledge.
  if (siteChannel() === 'official') {
    const payload = await getPayload({ config });
    const publications = await payload.find({ collection: 'publications', overrideAccess: true, depth: 0, limit: 49998,
      where: { and: [{ channel: { equals: 'official' } }, { withdrawn: { equals: false } }] },
      select: { kind: true, slug: true, updatedAt: true }, sort: 'id',
    });
    entries.push({ url: `${siteOrigin()}/` }, { url: `${siteOrigin()}/indicators` }, { url: `${siteOrigin()}/guide` }, { url: `${siteOrigin()}/glossary` });
    for (const doc of publications.docs) {
      entries.push({ url: `${siteOrigin()}${doc.kind === 'organ' ? '/organs/' : '/article/'}${doc.slug}`, modified: typeof doc.updatedAt === 'string' ? doc.updatedAt : undefined });
      if (doc.kind === 'indicator') entries.push({ url: `${siteOrigin()}/topics/${doc.slug}`, modified: typeof doc.updatedAt === 'string' ? doc.updatedAt : undefined });
    }
  }
  return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${entries.map(entry => `<url><loc>${escapeXML(entry.url)}</loc>${entry.modified ? `<lastmod>${escapeXML(entry.modified)}</lastmod>` : ''}</url>`).join('')}</urlset>`;
}
