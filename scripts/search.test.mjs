import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { normalizeSearch, nearSearch, searchSuggestions, topicSearch } from '../src/services/search.js';
import { selectPage } from '../src/services/content.js';
const catalog = JSON.parse(await readFile('public/content/index.json', 'utf8'));

test('formatting normalization supports case, full width, spaces and dash variants', () => {
  for (const query of ['LDL-C', 'ldlc', 'ＬＤＬ－Ｃ', ' LDL — C ', 'l d l c']) {
    assert.equal(normalizeSearch(query), 'ldlc');
    assert.ok(selectPage(catalog, { query }).items.some(item => item.id === 'lipids'));
  }
  assert.equal(selectPage(catalog, { query: 'blood glucose' }).items[0].id, 'glucose');
  assert.equal(selectPage(catalog, { query: 'ＨｂＡ１ｃ' }).items[0].id, 'glucose');
  assert.equal(selectPage(catalog, { query: '高压' }).items[0].id, 'pressure');
  assert.equal(normalizeSearch(null), '');
});

test('ranking favors direct title and known fields, with stable pagination', () => {
  const data = { categories: [], items: [
    { id: 'body', title: '其他', searchText: '血糖' },
    { id: 'tag', title: '观察', tags: ['血糖'] },
    { id: 'exact', title: '血糖' },
    { id: 'partial', title: '认识血糖' },
  ] };
  assert.deepEqual(selectPage(data, { query: '血糖', limit: 2 }).items.map(x => x.id), ['exact', 'tag']);
  assert.deepEqual(selectPage(data, { query: '血糖', limit: 2, cursor: '2' }).items.map(x => x.id), ['partial', 'body']);
  assert.equal(selectPage(data, { query: '血糖' }).items[0].match, '标题');
});

test('suggestions are explicit, bounded and use available terms without correcting short medical words', () => {
  assert.ok(nearSearch('glcuose', 'glucose'));
  assert.ok(nearSearch('glucos', 'glucose'));
  assert.equal(nearSearch('hdl', 'ldl'), false);
  assert.equal(nearSearch('血糖', '血脂'), false);
  assert.equal(nearSearch('glucose', 'glucose'), false);
  const page = selectPage(catalog, { query: 'glcuose' });
  assert.equal(page.total, 0);
  assert.ok(page.suggestions.includes('BLOOD GLUCOSE'));
  assert.deepEqual(selectPage(catalog, { query: 'glcuose', ids: [] }).suggestions, []);
  assert.deepEqual(selectPage(catalog, { query: 'glcuose', category: 'circulation' }).suggestions, []);
  assert.deepEqual(searchSuggestions([], 'glcuose'), []);
});

test('punctuation and unsupported characters never turn into match-all searches', () => {
  for (const query of ['%', '_', '---', '😀', '<>']) assert.equal(selectPage(catalog, { query }).total, 0);
  assert.equal(selectPage(catalog, { query: '   ' }).total, catalog.items.length);
  assert.equal(selectPage(catalog, { query: "' OR 1=1 --" }).total, 0);
});

test('everyday questions surface the relevant topic without filling in a personal result', () => {
  const examples = {
    glucose: ['空腹血糖高', '糖化血红蛋白偏高', '血糖高就是糖尿病吗', '血糖正常为什么糖化高', '空腹血糖正常，糖化血红蛋白却高', '空腹和糖化有什么区别', '空腹血糖和 HbA1c 有什么区别？', '低血糖', '餐后血糖和糖化的区别', '随机血糖和糖化有什么区别'],
    'carotid-ultrasound': ['内中膜增厚和斑块一样吗', '颈动脉斑块严重吗', '颈动脉有斑块怎么办', '颈动脉斑块就是狭窄吗'],
    'gi-endoscopy': ['萎缩和非萎缩性胃炎有什么区别', '慢性非萎缩性胃炎严重吗'],
    'urinary-ultrasound': ['肾囊肿要紧吗', '体检查出肾囊肿怎么办'],
    urinalysis: ['尿常规 OB 阳性', '尿检 OB(-)', '尿常规GLU阴性'],
    'stool-fobt': ['大便隐血阳性', '便潜血阳性是癌吗', '粪便潜血阳性是什么意思', '粪便 OB 阳性', '大便常规OB阴性'],
    'lung-nodule': ['肺结节严重吗', '肺结节就是肺癌吗', '请问什么是肺结节', '肺结节要复查吗', '未见明显肺结节'],
    'thyroid-nodule': ['甲状腺结节怎么办'],
    'liver-function': ['ALT 偏高怎么办', '谷丙转氨酶偏高', 'ALT偏高是怎么回事', 'ALT升高的原因'],
    'uric-acid': ['尿酸高就是痛风吗', '尿酸高怎么办'],
    'lipids': ['血脂高了怎么办', '低密度脂蛋白偏高', 'ＬＤＬ－Ｃ偏高是什么意思'],
    'fasting-test': ['空腹能喝水吗', '体检前能不能喝水', '抽血前可以喝水吗'],
    cbc: ['白细胞偏高', '血红蛋白偏低', 'Hb 偏低怎么办'],
  };
  for (const [id, questions] of Object.entries(examples)) {
    for (const query of questions) assert.equal(selectPage(catalog, { query }).items[0]?.id, id, query);
  }
  for (const query of ['严重吗', '怎么办', '这个完全没收录是什么意思', 'XYZZ偏高怎么办']) {
    assert.equal(selectPage(catalog, { query }).total, 0, query);
  }
  assert.equal(selectPage(catalog, { query: '血糖正常为什么糖化高', ids: [] }).total, 0);
  assert.equal(selectPage(catalog, { query: '体检前能喝水吗', kind: 'indicator' }).total, 0);
});

test('named metrics outrank substring hits only inside eligible published indicators', () => {
  for (const query of ['血红蛋白', 'ＨＢ偏低', '血红蛋白偏高怎么办']) {
    const first = selectPage(catalog, { query, limit: 1 });
    assert.equal(first.items[0]?.id, 'cbc', query);
    assert.equal(selectPage(catalog, { query, ids: ['glucose'] }).items.some(i => i.id === 'cbc'), false);
    assert.equal(selectPage(catalog, { query, kind: 'story' }).items.some(i => i.id === 'cbc'), false);
    const next = selectPage(catalog, { query, cursor: first.nextCursor });
    assert.ok(!next.items.some(i => i.id === 'cbc'));
  }
  assert.equal(topicSearch('谷丙转氨酶偏高').test.code, 'ALT');
  assert.equal(topicSearch('FEV1').test.code, 'FEV1');
  assert.equal(topicSearch('FEV1/FVC').test.code, 'FEV1/FVC');
  for (const query of ['肺结节严重吗', '肝功能', '血脂异常', 'PCT 偏高', 'GLU 阳性', 'OB弱阳性', '白细胞偏高']) {
    assert.equal(topicSearch(query).test, null, query);
  }
});
