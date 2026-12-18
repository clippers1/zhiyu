import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import type { PayloadRequest } from 'payload';
import { snapshotArticle } from '../src/domain';
import { articleComparisons } from '../reader/services/report-comparisons.js';

// Exercise the real publication builder with an in-memory CMS read; no database writes.
async function fixture() {
  const body = JSON.parse(await readFile(new URL('../../public/content/indicator/glucose.json', import.meta.url), 'utf8'));
  return {
    id: 1, kind: 'indicator', slug: body.id, title: body.title, subtitle: body.subtitle,
    description: body.desc, descriptionSourceKeys: body.descriptionSourceIds.join(','),
    category: body.category, contentRisk: body.contentRisk, scopeConfirmed: true,
    applicability: body.applicability, updatedAt: '2026-12-11T00:00:00Z',
    coReading: body.coReading,
    citations: body.references.map((ref: any, index: number) => ({
      key: ref.id, scope: ref.scope, locator: ref.locator,
      source: { ...ref, id: index + 1, checkedAt: ref.accessedAt, sourceType: ref.type },
    })),
  };
}

function snapshot(article: any) {
  const req = { payload: { findByID: async () => article } } as unknown as PayloadRequest;
  return snapshotArticle(req, article.id);
}

test('every co-reading publication field changes the approval fingerprint and preserves older snapshots', async () => {
  const article = await fixture();
  const original = await snapshot(article);
  assert.ok('coReading' in original.body);
  assert.deepEqual(original.body.coReading, article.coReading);
  assert.equal(original.summary.coReadingTerms?.length, 2);
  const edits = [
    (c: any) => { c.terms[0].paragraphs[0] = 'Synthetic revised definition'; },
    (c: any) => { c.diagrams[0].caption = 'Synthetic revised caption'; },
    (c: any) => { c.diagrams[0].svg.children.push('Synthetic revised diagram'); },
    (c: any) => { c.diagrams[0].panels[0].notes[0] = 'Synthetic responsive panel revision'; },
    (c: any) => { c.terms[0].exactAliases.push('Synthetic equivalent term'); },
    (c: any) => { c.questions[0].text = 'Synthetic revised question'; },
    (c: any) => { c.comparisons[0].summary = 'Synthetic revised comparison'; },
    (c: any) => { c.samples[0].subtitle = 'Synthetic revised sample'; },
  ];
  for (const edit of edits) {
    const revision = structuredClone(article);
    edit(revision.coReading);
    assert.notEqual((await snapshot(revision)).hash, original.hash);
  }
  article.coReading.terms[0].paragraphs[0] = 'Future mutable draft';
  assert.notEqual(original.body.coReading.terms[0].paragraphs[0], 'Future mutable draft');
  assert.equal((await snapshot(await fixture())).hash, original.hash, 'restoring content restores the fingerprint');
});

test('legacy snapshots omit co-reading and invalid sources cannot enter a release', async () => {
  const article = await fixture();
  const { coReading, ...legacy } = article;
  const old = await snapshot(legacy);
  assert.equal('coReading' in old.body, false);
  assert.equal(old.summary.coReadingTerms, undefined);
  assert.notEqual((await snapshot(article)).hash, old.hash, 'adding co-reading requires a new approval');
  await assert.rejects(snapshot({ ...article, citations: [] }), /来源/);
  await assert.rejects(snapshot({ ...article, kind: 'story' }), /指标专题/);
});

test('published diagram shortcuts and searchable titles follow the article citations', async () => {
  const { coReading, ...article } = await fixture();
  const { summary, body } = await snapshot(article);
  assert.equal(summary.diagramLinks?.[0].anchor, 'article-comparison');
  assert.match(summary.searchText, /胰岛素与葡萄糖摄取/);
  assert.ok('reportDiagrams' in body);
  const { reportDiagrams, ...legacy } = body;
  assert.equal(articleComparisons({ ...legacy, releaseID: 1 }).length, 0);
  assert.equal(reportDiagrams[0].plate, 'glucose');
  reportDiagrams[0].note = 'Earlier caption';
  assert.equal(articleComparisons({ ...body, releaseID: 2 })[0].note, 'Earlier caption');
  assert.notEqual(articleComparisons(legacy)[0].note, 'Earlier caption');
  const citations = article.citations.filter((c: any) => c.key !== 'insulin');
  const reduced = await snapshot({ ...article, citations });
  assert.equal(reduced.summary.diagramLinks, undefined);
  assert.equal('reportDiagrams' in reduced.body, false);
  assert.doesNotMatch(reduced.summary.searchText, /胰岛素与葡萄糖摄取/);
});
