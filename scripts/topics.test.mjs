import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { readingRoute } from '../src/services/topics.js';
import { AUDIENCE_PERSONAS, personaById, resolvePersonas } from '../src/services/personas.js';
import { VISIT_PREP } from '../src/services/visit-prep.js';

const detail = { kind: 'indicator', id: 'glucose', title: '血糖', reviewStatus: 'pending', relatedOrgans: [{ id: 'pancreas' }, { id: 'liver' }] };
const pancreas = { kind: 'organ', id: 'pancreas', title: '胰腺', reviewStatus: 'pending' };
test('routes use only published, explicitly related organs and do not duplicate steps', () => {
  const steps = readingRoute(detail, [pancreas, pancreas, { kind: 'organ', id: 'heart' }, { kind: 'indicator', id: 'liver' }]);
  assert.deepEqual(steps.map(step => step.href), ['/article/glucose', '/organs/pancreas', '/article/glucose#article-source-panel']);
  assert.ok(steps.every(step => step.trust.reviewStatus === 'pending'));
  assert.equal(steps[1].title, '一起了解胰腺');
});
test('missing relationships leave a useful concept/source route, not a fabricated organ', () => {
  assert.equal(readingRoute(detail, []).length, 2);
  assert.equal(readingRoute({ ...detail, relatedOrgans: [] }, [pancreas]).length, 2);
  assert.deepEqual(readingRoute(null), []);
  assert.deepEqual(readingRoute(pancreas), []);
});
test('review labels remain independent for each publication', () => {
  const steps = readingRoute({ ...detail, reviewStatus: 'reviewed' }, [pancreas]);
  assert.deepEqual(steps.map(step => step.trust.reviewStatus), ['reviewed', 'pending', 'reviewed']);
});

test('audience persona hubs are unique, threshold-free, non-promissory and respect withdrawal', async () => {
  const catalog = JSON.parse(await fs.readFile('public/content/index.json', 'utf8'));
  const validIds = new Set(catalog.items.filter(i => i.kind === 'indicator' || i.kind === 'story').map(i => i.id));
  const ids = new Set();
  const forbiddenPromise = /(黄金复查窗|绝大多数|挡掉|先宽心|快陪诊)/;
  assert.equal(AUDIENCE_PERSONAS.length, 5);
  for (const p of AUDIENCE_PERSONAS) {
    assert.ok(p.id && !ids.has(p.id), `Duplicate persona id: ${p.id}`);
    ids.add(p.id);
    assert.equal(personaById(p.id)?.id, p.id);
    assert.ok(p.leadStoryId && validIds.has(p.leadStoryId), `${p.id}: invalid leadStoryId ${p.leadStoryId}`);
    assert.ok(p.calmTips.length === 3, `${p.id}: expected 3 calm tips`);
    for (const itemId of p.items) {
      assert.ok(validIds.has(itemId), `${p.id}: unknown item ${itemId}`);
    }
    const text = `${p.title} ${p.desc} ${p.calmTips.join(' ')}`;
    assert.doesNotMatch(text, /\d+(\.\d+)?\s*(mmol\/L|mmHg|U\/L|ng\/mL)/i, `${p.id}: numeric diagnostic threshold`);
    assert.doesNotMatch(text, forbiddenPromise, `${p.id}: over-promising copy`);
  }
  for (const [id, prep] of Object.entries(VISIT_PREP)) {
    const prepText = `${prep.dept} ${prep.timing} ${prep.bring}`;
    assert.doesNotMatch(prepText, forbiddenPromise, `visit-prep ${id}: over-promising copy`);
  }
  const onlyOne = catalog.items.filter(i => i.id === 'glucose');
  assert.equal(resolvePersonas(onlyOne).length, 0);
});
