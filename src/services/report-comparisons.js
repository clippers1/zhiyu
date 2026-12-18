// Each diagram explains one distinction. Keep the score reference groups
// separate from the illustration of bone architecture.
const composition = {
  plate: "inclusion",
  items: [
    ["fluid", "囊性", "蓝色区域代表液体，周围有一层薄壁。"],
    ["mixed", "囊实性", "液体中还能看到一部分实性组织。"],
    ["solid", "实性", "内部主要是组织，图中用粉色表示。"],
  ],
  note: "颜色用来区分成分。三幅图不代表超声明暗、风险等级或发展顺序。",
};

export const comparisons = {
  "lung-nodule": {
    title: "肺结节的三种密度",
    keywords: ["磨玻璃结节", "纯磨玻璃结节", "部分实性结节", "实性肺结节"],
    terms: ["GGO / GGN", "ggo-finding"],
    question: "不同肺结节怎样遮挡血管纹理？",
    plate: "nodule",
    items: [
      ["ground-glass", "纯磨玻璃结节", "透过淡淡的阴影，仍能看见血管。"],
      ["mixed", "部分实性结节", "磨玻璃影中的实性部分遮住了血管。"],
      ["solid", "实性结节", "结节范围内，血管纹理被完全遮住。"],
    ],
    takeaway: "再核对结节大小、边缘和历次 CT 的变化。单凭密度无法判断良恶性。",
    sourceIds: ["spn-ency", "ctscans", "lung-screening"],
    note: "示意图只比较遮挡程度，不代表真实 CT 影像或病变发展顺序。",
  },
  "bone-density": {
    title: "T 值与 Z 值",
    keywords: ["T 值", "Z 值"],
    terms: ["DXA / DEXA", "T-Score / Z-Score"],
    question: "T 值和 Z 值分别跟谁比？",
    shared: "同一部位的 DXA 骨密度结果",
    items: [
      ["T", "健康年轻人", "参照年轻成人的平均峰值骨量。"],
      ["Z", "同龄人", "参照同年龄、同性别人群的平均骨密度。"],
    ],
    takeaway: "先核对检查方法和测量部位。脚后跟的超声初筛结果不能直接和腰椎或髋部的 DXA 读数比较。",
    sourceIds: ["bmd-scan", "bmd-ency"],
    note: "图中只区分参照人群。骨折风险还要结合年龄、骨折史等信息评估。",
  },
  "carotid-ultrasound": {
    title: "内中膜增厚与斑块",
    terms: ["IMT", "plaque"],
    question: "内中膜增厚和斑块有什么区别？",
    plate: "artery",
    items: [
      ["smooth", "平滑管壁", "管壁内侧平整，厚度均匀。"],
      ["thick", "内中膜增厚", "一段管壁的内膜和中膜总厚度增加，表面仍可平滑。"],
      ["plaque", "颈动脉斑块", "管壁局部增厚，向管腔内隆起。"],
    ],
    takeaway: "仅凭“斑块”无法判断血管有多窄。还需看管腔狭窄程度和多普勒血流速度。",
    sourceIds: ["doppler", "carotid", "mannheim-imt"],
    note: "示意图未按实际比例绘制。箭头只表示血流方向，不表示流速。",
  },
  "thyroid-nodule": {
    title: "甲状腺结节的成分",
    terms: ["TI-RADS", "nodule"],
    ...composition,
    question: "甲状腺结节里的囊性、实性指什么？",
    takeaway: "这几个词只描述结节的成分。读 TI-RADS 分级时，还要结合回声、边缘、形状和钙化等特征。",
    sourceIds: ["sonogram", "nodule-ency"],
  },
  "breast-ultrasound": {
    title: "乳腺结节的成分",
    terms: ["BI-RADS"],
    ...composition,
    question: "乳腺超声怎样描述结节里的成分？",
    takeaway: "先看结节内有液体还是组织，再看形状和边缘。单凭成分无法判断良恶性，还要核对 BI-RADS 分类和报告建议。",
    sourceIds: ["breast-us", "breast-changes"],
  },
  gallbladder: {
    title: "胆囊息肉与结石",
    terms: ["polyp", "gb-rough"],
    question: "胆囊息肉和结石长在哪里？",
    plate: "bile",
    items: [
      ["polyp", "胆囊息肉", "从胆囊内壁向腔内凸起，换个姿势通常仍在原处。"],
      ["stone", "胆囊结石", "结石位于胆囊腔内，改变体位时常会移动。"],
    ],
    takeaway: "紧贴囊壁的小结石也可能看起来像息肉。医生还会观察它的回声和后方有没有声影。",
    sourceIds: ["gallstones-diag", "gallbladder-info", "abd-us"],
    note: "剖面图只示意附着位置，颜色、大小和数量不对应个人超声结果。",
  },
  "urinary-ultrasound": {
    title: "囊肿、结石与肾盂分离",
    terms: ["simple-cyst", "hydronephrosis", "renal-crystal"],
    question: "囊肿、结石和肾盂分离分别在哪里？",
    plate: "renal",
    items: [
      ["cyst", "单纯性肾囊肿", "肾脏表面或内部有一个薄壁囊，里面是液体。"],
      ["stone", "肾结石", "尿液中的矿物质形成固体，图中用黄色表示。"],
      ["dilated", "肾盂分离", "肾脏中央收集尿液的空间变宽了。"],
    ],
    takeaway: "先核对原文有没有写明“单纯性”。肾盂分离还要结合检查时的憋尿情况和其他发现来理解。",
    sourceIds: ["kidney-cysts-niddk", "kidney-stones-niddk", "hydronephrosis-medline"],
    note: "三图分别示意不同结构，不能用来确定结石大小、梗阻原因或肾功能。",
  },
  "fatty-liver": {
    title: "肝细胞里的脂滴",
    terms: ["MASLD / NAFLD", "liver-echo"],
    question: "脂肪肝里的脂肪堆在哪里？",
    plate: "liver",
    items: [
      ["few", "少量脂滴", "肝细胞里本来就可以有少量脂肪，图中画成黄色小滴。"],
      ["rich", "脂滴增多", "脂肪在肝细胞内堆积，脂滴占据了更多空间。"],
    ],
    takeaway: "超声报告里的“回声增强”可能与脂肪堆积有关。是否伴有炎症或纤维化，需要结合其他检查评估。",
    sourceIds: ["niddk-def", "niddk-diag", "sonogram"],
    note: "图中放大了细胞内的脂滴。不能按脂滴数量给脂肪肝分级。",
  },
  "gi-endoscopy": {
    title: "胃黏膜腺体的变化",
    terms: ["gastritis"],
    question: "胃炎报告里的“萎缩”指哪里？",
    plate: "mucosa",
    items: [
      ["intact", "非萎缩性胃炎", "胃黏膜可以有炎症，原有腺体仍保留。"],
      ["fewer", "萎缩性胃炎", "局部黏膜的原有腺体减少，图中浅色管状结构更稀疏。"],
    ],
    takeaway: "“萎缩”说的是胃黏膜腺体的变化，胃的整体大小可能没有变化。若取了活检，还要核对病理结果。",
    sourceIds: ["gastritis", "msd-gastritis-pro"],
    note: "图中只比较腺体的疏密，省略了炎症细胞等细节，无法据此判断病变范围。",
  },
  echocardiography: {
    title: "瓣膜与血流方向",
    terms: ["ECHO / UCG", "valve-regurg"],
    question: "心脏瓣膜反流时，血流方向怎么变？",
    plate: "valve",
    items: [
      ["open", "瓣膜开放", "瓣叶分开，血液沿箭头所示的方向向前流动。"],
      ["leak", "瓣膜反流", "瓣膜关闭时，部分血液从瓣叶之间的缝隙往回流。"],
    ],
    takeaway: "看报告时，先找是哪一处瓣膜，再看反流程度和心腔大小。单凭“反流”两个字无法判断严重程度。",
    sourceIds: ["valve-nhlbi", "echo-medline"],
    note: "图中省略了心腔的具体形状。箭头只表示方向，不代表反流量。",
  },
  glucose: {
    title: "胰岛素与葡萄糖摄取",
    terms: ["FPG"],
    section: "胰岛素和肝脏",
    question: "胰岛素怎样帮助细胞摄取葡萄糖？",
    plate: "glucose",
    items: [
      ["signal", "胰岛素发出信号", "胰岛素（青色小点）向肌肉、脂肪等组织的细胞传递信号。"],
      ["uptake", "细胞摄取葡萄糖", "细胞响应信号，更多葡萄糖（黄色小点）从血液进入细胞。"],
    ],
    takeaway: "空腹血糖反映采血时的血糖水平。单次血糖结果无法直接说明细胞对胰岛素的反应强弱。",
    sourceIds: ["insulin", "diabetes", "tests"],
    note: "图中省略了受体和转运过程。小点的大小和数量不代表实际浓度。",
  },
  lipids: {
    title: "胆固醇运输与沉积",
    terms: ["TC", "LDL-C"],
    section: "LDL 与 HDL",
    question: "血液里的胆固醇和管壁里的斑块有什么关系？",
    plate: "lipid",
    items: [
      ["transport", "血液中运输", "脂蛋白携带胆固醇在血液中流动，图中用黄色小点表示。"],
      ["deposit", "动脉壁内沉积", "胆固醇等物质可能在动脉壁内逐渐积聚，形成局部隆起。"],
    ],
    takeaway: "LDL-C 反映低密度脂蛋白携带的胆固醇水平。一次血脂化验无法确认血管里有没有斑块。",
    sourceIds: ["chol", "lipids"],
    note: "两幅图只区分运输和沉积的位置，不代表个人血管变化或必然的发展过程。",
  },
};

const boneStructure = {
  title: "骨小梁疏密",
  keywords: ["骨小梁"],
  terms: ["BMD"],
  section: "骨密度查的是什么",
  question: "骨小梁的疏密有什么不同？",
  plate: "bone",
  items: [
    ["close", "骨小梁较密", "支撑骨骼的细小骨梁交织成网，空隙较小。"],
    ["sparse", "骨小梁较疏", "骨梁更细，连接减少，网格间的空隙变大。"],
  ],
  takeaway: "DXA 测量骨密度，无法直接拍出图中这样的骨小梁网格。评估骨折风险还要考虑年龄和骨折史。",
  sourceIds: ["bmd-scan", "bmd-info", "osteo"],
  note: "两图只比较微观结构的疏密，与报告的 T 值和 Z 值没有一一对应关系。",
};

// These three comparisons predate the CMS diagram field. Keep their original
// article anchors on rollback without adding new medical text to old releases.
const legacyTopics = new Set(["lung-nodule", "bone-density", "carotid-ultrasound"]);

export function articleComparisons(detail) {
  if (detail?.kind !== "indicator") return [];
  const cited = spec => spec?.sourceIds?.every(id => detail.references?.some(ref => ref.id === id));
  if (Array.isArray(detail.reportDiagrams)) return detail.reportDiagrams.filter(cited);
  const legacy = detail.releaseID != null;
  if (legacy && !legacyTopics.has(detail.id)) return [];
  const specs = [comparisons[detail.id]];
  if (!legacy && detail.id === "bone-density") specs.push(boneStructure);
  return specs.filter(cited)
    .map(spec => ({
      ...spec,
      anchor: spec === boneStructure ? "article-bone-structure" : "article-comparison",
      label: spec.section ? "原理图解" : "对照图解",
      sectionIndex: spec.section ? detail.sections?.findIndex(section => section.title?.includes(spec.section)) ?? -1 : -1,
    }));
}

// Emit only navigation metadata. Older publication summaries without this
// field still link to their full articles without advertising a missing target.
export function diagramDiscovery(detail) {
  const diagramLinks = articleComparisons(detail).map(({ anchor, label, title, terms, keywords }) =>
    ({ anchor, label, title, terms, ...(keywords && { keywords }) }));
  return diagramLinks.length ? { diagramLinks } : {};
}

export function diagramSearchText(discovery) {
  return (discovery.diagramLinks || []).flatMap(link => [link.title, ...(link.keywords || [])]);
}
