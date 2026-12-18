// Shared publication/reader validation. Never falls back to bundled medical copy.
import { CO_READING_TERMS, CO_READING_COMPARISONS, CO_READING_QUESTIONS } from "./co-reading-registry.js";

const tags = new Set(["svg", "g", "title", "desc", "rect", "path", "text", "line", "circle", "ellipse", "polygon", "polyline"]);
const attributes = new Set(["viewBox", "role", "aria-label", "className", "x", "y", "x1", "x2", "y1", "y2", "cx", "cy", "r", "rx", "ry", "width", "height", "d", "points", "transform", "fill", "stroke", "strokeWidth", "strokeDasharray", "strokeLinecap", "strokeLinejoin", "fontSize", "fontWeight", "textAnchor", "opacity"]);
const assert = (ok, message) => { if (!ok) throw new Error(`共读内容：${message}`); };
const text = value => typeof value === "string" && value.trim().length > 0 && value.length <= 3000;
const list = (value, max) => Array.isArray(value) && value.length <= max;
const ids = values => new Set(values.map(item => item.id));

export function validateCoReadingContent(value, topicId, references = []) {
  if (value == null) return null; // Old snapshots intentionally have no co-reading capability.
  assert(value.schemaVersion === 1, "不支持的版本");
  for (const [key, max] of Object.entries({ terms: 8, comparisons: 3, questions: 12, samples: 3, diagrams: 12, hints: 8, materials: 8 })) {
    assert(list(value[key], max), `${key} 格式不正确`);
  }
  const sourceIds = new Set(references.map(ref => ref.id));
  const cited = entry => assert(list(entry.sourceIds, 30) && entry.sourceIds.length > 0 && entry.sourceIds.every(id => sourceIds.has(id)), "引用了不存在的来源");
  const fields = (entry, keys) => keys.forEach(key => assert(text(entry[key]), `${key} 缺失或过长`));
  for (const key of ["terms", "comparisons", "questions", "samples", "diagrams", "materials"]) {
    assert(value[key].every(item => item && /^[a-z0-9-]+$/.test(item.id)) && ids(value[key]).size === value[key].length, `${key} 标识重复或不正确`);
  }
  const termIds = ids(value.terms), comparisonIds = ids(value.comparisons), questionIds = ids(value.questions), diagramIds = ids(value.diagrams);
  for (const term of value.terms) {
    assert(CO_READING_TERMS.some(item => item.id === term.id && item.topicId === topicId) && term.topicId === topicId, "词条与专题不匹配");
    fields(term, ["term", "examType", "organ", "observing", "exactScopeNote", "cannotConclude", "doctorContext"]);
    assert(list(term.paragraphs, 8) && term.paragraphs.length > 0 && term.paragraphs.every(text), "释义不完整");
    assert(list(term.aliases, 30) && term.aliases.every(text), "别名格式不正确");
    assert(term.exactAliases == null || (list(term.exactAliases, 30) && term.exactAliases.every(text)), "原词同义表述格式不正确");
    assert(diagramIds.has(term.diagramKey), "词条图解缺失");
    assert(term.comparisonId == null || comparisonIds.has(term.comparisonId), "概念对照缺失");
    assert(list(term.questionIds, 12) && term.questionIds.every(id => questionIds.has(id)), "咨询问题缺失");
    cited(term);
  }
  for (const comp of value.comparisons) {
    const registered = CO_READING_COMPARISONS.find(item => item.id === comp.id && item.topicId === topicId);
    assert(registered && comp.topicId === topicId && JSON.stringify(comp.termIds) === JSON.stringify(registered.termIds) && comp.termIds.every(id => termIds.has(id)), "对照关系不完整");
    fields(comp, ["title", "summary", "boundaryNote"]);
    assert(diagramIds.has(comp.diagramKey), "对照图解缺失");
    assert(list(comp.rows, 10) && comp.rows.length > 0, "对照维度不完整");
    comp.rows.forEach(row => fields(row, ["dimension", "left", "right"]));
    cited(comp);
  }
  for (const q of value.questions) {
    const registered = CO_READING_QUESTIONS.find(item => item.id === q.id);
    fields(q, ["text"]);
    assert(registered && list(q.termIds, 8) && q.termIds.length > 0 && q.termIds.every(id => registered.termIds.includes(id) && termIds.has(id)), "问题与词条不匹配");
    assert(q.requiredTermIds == null || (list(q.requiredTermIds, 8) && q.requiredTermIds.every(id => q.termIds.includes(id))), "问题适用前提不完整");
    assert((registered.requiredTermIds || []).every(id => q.requiredTermIds?.includes(id)), "问题缺少必选词条");
    cited(q);
  }
  for (const sample of value.samples) {
    const comp = value.comparisons.find(item => item.id === sample.comparisonId);
    fields(sample, ["title", "subtitle"]);
    assert(comp && sample.id === comp.id && JSON.stringify(sample.termIds) === JSON.stringify(comp.termIds), "样例对照不完整");
    assert(list(sample.questionIds, 3) && sample.questionIds.every(id => questionIds.has(id)), "样例问题不完整");
  }
  for (const hint of value.hints) {
    fields(hint, ["title", "message"]);
    for (const key of ["triggers", "excludeExact"]) assert(list(hint[key], 30) && hint[key].every(text), "检索提示格式不正确");
    assert(list(hint.candidateIds, 8) && hint.candidateIds.every(id => termIds.has(id)), "检索提示词条缺失");
  }
  value.materials.forEach(item => fields(item, ["title", "detail"]));
  for (const diagram of value.diagrams) {
    fields(diagram, ["title", "caption", "simplification"]);
    assert(list(diagram.legend, 8), "图例格式不正确");
    diagram.legend.forEach(item => fields(item, ["label", "text"]));
    cited(diagram);
    let nodes = 0;
    function validateNode(node, depth = 0) {
      assert(++nodes <= 500 && depth < 12, "图示过于复杂");
      if (typeof node === "string") { assert(node.length <= 3000, "图示文字过长"); return; }
      assert(node && tags.has(node.tag) && node.attrs && list(node.children, 100), "图示结构不正确");
      for (const [key, attr] of Object.entries(node.attrs)) {
        assert(attributes.has(key) && ["string", "number"].includes(typeof attr) && String(attr).length <= 4000 && !/url\s*\(|javascript:|data:|https?:/i.test(String(attr)), "图示包含不允许的属性");
      }
      node.children.forEach(child => validateNode(child, depth + 1));
    }
    assert(diagram.svg?.tag === "svg", "图示必须以 svg 为根");
    validateNode(diagram.svg);
    if (diagram.panels != null) {
      assert(list(diagram.panels, 4) && diagram.panels.length > 0, "图示分栏格式不正确");
      for (const panel of diagram.panels) {
        fields(panel, ["title"]);
        assert(list(panel.notes, 8) && panel.notes.every(text), "图示分栏说明不完整");
        if (panel.svg != null) {
          assert(panel.svg.tag === "svg", "分栏图示必须以 svg 为根");
          validateNode(panel.svg);
        }
      }
    }
  }
  // Strip prototypes/undefined and detach the object from the mutable CMS draft.
  return JSON.parse(JSON.stringify(value));
}

export function coReadingSummary(content) {
  return content?.terms.map(({ id, term, topicId, aliases, exactAliases = [], exactScopeNote }) => ({ id, term, topicId, aliases, exactAliases, exactScopeNote })) || [];
}

// Carry only public discovery fields into both catalogs, never the draft illustrations.
export function coReadingDiscovery(content) {
  if (!content) return {};
  return {
    coReadingTerms: coReadingSummary(content),
    coReadingSamples: content.samples.map(({ id, title, subtitle, termIds }) => ({ id, title, subtitle, termIds })),
  };
}
