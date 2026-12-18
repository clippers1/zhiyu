import assert from 'node:assert/strict';
import { createLocalReq, getPayload } from 'payload';
import config from '../src/payload.config';
import { buildPage, pageMetadata, sitemapXML } from '../src/site';

if (new URL(process.env.DATABASE_URI || '').pathname !== '/zhiyu_test') throw new Error('Rendering tests require the isolated zhiyu_test database, seeded with demo topics.');
const payload = await getPayload({ config });
const base = process.env.RENDER_TEST_BASE_URL;
if (base && !['localhost', '127.0.0.1', 'zhiyu-beta4-preview'].includes(new URL(base).hostname)) throw new Error('HTTP mutation tests may only target a local preview.');
process.env.SITE_CONTENT_CHANNEL = 'demo';
process.env.ENABLE_DEMO_API = 'true';
let checks = 0;
const passed = (label: string) => { checks++; console.log(`PASS ${label}`); };
const request = async (path: string) => {
  const response = await fetch(`${base}${path}`, { redirect: 'manual' });
  return { response, html: await response.text() };
};
try {
  const admin: any = (await payload.find({ collection: 'users', where: { roles: { contains: 'admin' } }, limit: 1 })).docs[0];
  const req = () => createLocalReq({ user: { ...admin, collection: 'users' } }, payload);
  const article: any = (await payload.find({ collection: 'articles', where: { key: { equals: 'indicator:glucose' } }, depth: 0, limit: 1 })).docs[0];
  const publication: any = (await payload.find({ collection: 'publications', where: { key: { equals: 'demo:indicator:glucose' } }, depth: 0, limit: 1 })).docs[0];
  assert.ok(admin && article && publication, 'Seed demo content before rendering tests');
  const previousRelease = publication.release;
  const previousAnswer = article.questionAnswer;
  const previousTitle = article.title;
  const previousSubtitle = article.subtitle;
  try {
    const initial = await buildPage('/article/glucose');
    assert.equal(initial?.detail.releaseID, previousRelease);
    assert.equal(initial?.detail.reviewStatus, 'pending');
    assert.ok(initial?.preloaded['get:["article","glucose"]']);
    assert.equal((pageMetadata(initial).robots as any).index, false);
    const topic = await buildPage('/topics/glucose');
    assert.equal(topic?.detail.releaseID, previousRelease);
    assert.match(String(pageMetadata(topic).title), /血糖的阅读路线/);
    const topicIndex = await buildPage('/topics');
    assert.ok(topicIndex);
    assert.match(String(pageMetadata(topicIndex).title), /人群体检专场/);
    assert.equal((pageMetadata(topic).robots as any).index, false);
    assert.equal(await buildPage('/topics/not-real'), null);
    const glossary = await buildPage('/glossary');
    assert.ok(glossary);
    assert.ok(glossary?.preloaded['list:[{"kind":"indicator","limit":48}]']);
    const sharePath = '/coread?terms=fasting-glucose-high';
    const samplePath = '/coread?sample=glucose-window';
    if (initial?.detail?.coReading) {
      const share = await buildPage('/coread', { search: '?terms=fasting-glucose-high' });
      assert.equal(pageMetadata(share).title, '体检词共读 · 知愈');
      assert.equal(share?.preloaded['get:["indicator","glucose"]'].releaseID, previousRelease);
      if (base) {
        const { html } = await request(sharePath);
        assert.match(html, /<title>体检词共读 · 知愈<\/title>/);
        assert.match(html, /data-term-id="fasting-glucose-high"/);
        assert.match(html, /class="coread-boundary-box"/);
        assert.match((await request(samplePath)).html, /data-comparison-id="glucose-window"/);
      }
    }
    const queryLibrary = await buildPage('/indicators', { query: 'LDL' });
    assert.ok(queryLibrary);
    assert.equal((queryLibrary?.route as any).query, 'LDL');
    assert.ok(queryLibrary?.preloaded['list:[{"kind":"indicator","query":"LDL","category":"","cursor":"0","limit":6}]']);
    if (base) {
      const { response, html } = await request('/topics/glucose');
      assert.equal(response.status, 200);
      assert.match(html, /专题阅读步骤/);
      assert.match(html, /href="\/article\/glucose#article-source-panel"/);
    }
    assert.equal((await buildPage('/saved'))?.detail, null);
    assert.deepEqual((await buildPage('/saved'))?.preloaded, {});
    // 「单子怎么读」 is a static editorial page: no database content, but it
    // still needs a title, a canonical and the demo noindex rule.
    const guide = await buildPage('/guide');
    assert.ok(guide);
    assert.equal(guide.detail, null);
    assert.deepEqual(guide.preloaded, {});
    assert.match(String(pageMetadata(guide).title), /单子怎么读/);
    assert.equal(guide.canonical.endsWith('/guide'), true);
    assert.equal((pageMetadata(guide).robots as any).index, false);
    assert.equal(await buildPage('/guide/anything'), null);
    assert.equal(await buildPage('/article/not-real'), null);
    assert.equal(await buildPage('/unknown-route'), null);
    assert.ok(!(await sitemapXML()).includes('<url>'));
    passed('published-only bootstrap, demo noindex, empty demo sitemap and private saved-page shell');

    // The long-form reader renders the published answer and sections. Its
    // catalog description is not a paragraph in the article.
    await payload.update({ collection: 'articles', id: article.id, req: await req(), data: { title: 'SSR_SYNTHETIC_TITLE', subtitle: 'SSR_SYNTHETIC_SUMMARY', questionAnswer: 'SSR_SYNTHETIC_BODY <script>not executable</script>' } });
    assert.equal((await buildPage('/article/glucose'))?.detail.title, previousTitle, 'Draft edits must not change public metadata');
    const release: any = await payload.create({ collection: 'releases', req: await req(), data: { article: article.id, channel: 'demo' } });
    await payload.update({ collection: 'publications', id: publication.id, req: await req(), data: { release: release.id, reason: 'Isolated SSR synthetic publication test' } });
    const updated = await buildPage('/article/glucose');
    assert.equal(updated?.detail.releaseID, release.id);
    assert.equal(updated?.detail.title, 'SSR_SYNTHETIC_TITLE');
    assert.match(String(pageMetadata(updated).title), /SSR_SYNTHETIC_TITLE/);
    assert.match(String(pageMetadata(updated).description), /SSR_SYNTHETIC_SUMMARY/);
    assert.ok(!JSON.stringify(updated).includes('licenseNotes'));
    assert.ok(!JSON.stringify(updated).includes('sourceRecordID'));
    if (base) {
      const { response, html } = await request('/article/glucose');
      assert.equal(response.status, 200); assert.match(response.headers.get('cache-control') || '', /no-store/);
      assert.match(html, /<title>SSR_SYNTHETIC_TITLE/);
      assert.match(html, /<meta property="og:title" content="SSR_SYNTHETIC_TITLE/);
      assert.match(html, /id="article-answer">SSR_SYNTHETIC_BODY &lt;script&gt;not executable&lt;\/script&gt;<\/p>/);
      assert.ok(!html.includes('<script>not executable</script>'));
    }
    passed('draft isolation and publication synchronize body, title, metadata and escaped HTML');

    await payload.update({ collection: 'publications', id: publication.id, req: await req(), data: { release: previousRelease, reason: 'Isolated SSR rollback test' } });
    assert.equal((await buildPage('/article/glucose'))?.detail.title, previousTitle);
    if (base) {
      const { response, html } = await request('/article/glucose');
      assert.equal(response.status, 200); assert.ok(!html.includes('SSR_SYNTHETIC_TITLE'));
    }
    await payload.update({ collection: 'publications', id: publication.id, req: await req(), data: { withdrawn: true, reason: 'Isolated SSR withdrawal test' } });
    assert.equal(await buildPage('/article/glucose'), null);
    if (base) {
      for (const path of ['/article/glucose', '/article/not-real', '/topics/glucose', '/topics/not-real', '/unknown-route']) {
        const { response, html } = await request(path);
        assert.equal(response.status, 404, `${path} must not be a soft 404`);
        assert.ok(!html.includes('SSR_SYNTHETIC_BODY'));
        assert.ok(!html.includes('认识血糖'));
      }
      assert.equal((await request('/api/demo/content/indicator/glucose')).response.status, 404);
      for (const path of [sharePath, samplePath]) {
        const { html } = await request(path);
        assert.match(html, /class="coread-integrity-alert"/);
        assert.doesNotMatch(html, /data-term-id="fasting-glucose-high"|data-comparison-id="glucose-window"/);
      }
      assert.ok(!(await request('/')).html.includes('href="/article/glucose"'));
      assert.ok(!(await request('/')).html.includes('href="/topics/glucose"'));
    }
    passed('rollback has no stale metadata; withdrawal removes HTML/API/list exposure and returns real 404');
    // Restore the indicator while testing removal of its related organ.
    await payload.update({ collection: 'publications', id: publication.id, req: await req(), data: { withdrawn: false, reason: 'Restore indicator for isolated topic test' } });
    const relatedPublication: any = (await payload.find({ collection: 'publications', where: { key: { equals: 'demo:organ:pancreas' } }, depth: 0, limit: 1 })).docs[0];
    assert.ok(relatedPublication);
    try {
      await payload.update({ collection: 'publications', id: relatedPublication.id, req: await req(), data: { withdrawn: true, reason: 'Isolated topic relationship withdrawal test' } });
      const currentTopic = await buildPage('/topics/glucose');
      const relatedList: any = Object.entries(currentTopic!.preloaded).find(([key]) => key.startsWith('list:'))?.[1];
      assert.ok(!relatedList.items.some((item: any) => item.id === 'pancreas'));
      if (base) {
        const { response, html } = await request('/topics/glucose');
        assert.equal(response.status, 200);
        assert.ok(!html.includes('href="/organs/pancreas"'));
        assert.match(html, /href="\/article\/glucose#article-source-panel"/);
      }
      passed('topic routes omit withdrawn organs and retain source navigation');
    } finally {
      await payload.update({ collection: 'publications', id: relatedPublication.id, req: await req(), data: { withdrawn: relatedPublication.withdrawn, reason: 'Restore isolated topic fixture' } });
    }

    const organPublication: any = (await payload.find({ collection: 'publications', where: { key: { equals: 'demo:organ:heart' } }, depth: 0, limit: 1 })).docs[0];
    assert.ok(organPublication, 'Seed the heart demo before entry tests');
    const organKey = 'list:[{"kind":"organ","limit":48}]';
    assert.ok((await buildPage('/'))?.preloaded[organKey].items.some((item: any) => item.id === 'heart'));
    try {
      await payload.update({ collection: 'publications', id: organPublication.id, req: await req(), data: { withdrawn: true, reason: 'Isolated discovery withdrawal test' } });
      assert.ok(!(await buildPage('/'))?.preloaded[organKey].items.some((item: any) => item.id === 'heart'));
      if (base) {
        const { response, html } = await request('/');
        assert.equal(response.status, 200);
        assert.ok(!html.includes('href="/organs/heart"'));
      }
      passed('homepage organ entry and diagram follow publication withdrawal');
    } finally {
      await payload.update({ collection: 'publications', id: organPublication.id, req: await req(), data: { withdrawn: organPublication.withdrawn, reason: 'Restore isolated discovery fixture' } });
    }

    process.env.SITE_CONTENT_CHANNEL = 'official';
    assert.equal(await buildPage('/article/glucose'), null);
    assert.equal(await buildPage('/topics/glucose'), null);
    assert.equal((pageMetadata(await buildPage('/saved')).robots as any).index, false);
    const sitemap = await sitemapXML();
    assert.ok(!sitemap.includes('/article/glucose'));
    assert.ok(!sitemap.includes('/saved'));
    assert.ok(!sitemap.includes('/admin'));
    assert.ok(sitemap.includes('/guide'), 'the official sitemap advertises the static guide');
    assert.equal((pageMetadata(await buildPage('/guide')).robots as any).index, true);
    passed('official channel does not render or index demo knowledge');
  } finally {
    await payload.update({ collection: 'articles', id: article.id, req: await req(), data: { title: previousTitle, subtitle: previousSubtitle, questionAnswer: previousAnswer } });
    await payload.update({ collection: 'publications', id: publication.id, req: await req(), data: { release: previousRelease, withdrawn: false, reason: 'Restore isolated SSR fixture' } });
  }
  console.log(`${checks} server-rendering groups passed${base ? ' including actual HTTP responses' : ''}.`);
} finally { await payload.destroy(); }
process.exit(0);
