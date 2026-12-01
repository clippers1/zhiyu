// Audience-centered checkup reading hubs (人群体检专场).
// Each of the 4 hubs maps 1-to-1 to a full illustrated & interactive guide story,
// paired with annotated companion indicator topics so readers reach substantive content
// in 1 click without hollow wrapper layers.
// Strictly reading curation over currently published articles — no diagnostic cutoffs,
// urgency triage, or universal timing promises.

export const PERSONA_CURATION_META = {
  version: "2026-12-01",
  scope: "仅作阅读起点编排与常见问题串联，不构成个体检查处方、复查时间指令或紧迫度分级。",
};

export const AUDIENCE_PERSONAS = [
  {
    id: "workplace",
    badge: "25–40 岁 · 公司年检",
    shortTitle: "职场打工人",
    hook: "检前 72 小时避坑 · 脂肪肝、肝功、尿酸、幽门螺杆菌与心电图",
    title: "职场打工人：年度体检前避开 6 个常见干扰，拿单后串读高频箭头",
    desc: "作息不规律、久坐健身与检前饮酒熬夜，常让年度体检同时出现肝酶、血脂、尿酸、脂肪肝与心电图提示。点开直达完整避坑长文（含 72 小时互动时间轴），并对照核查职场最常见的 7 个指标专题。",
    highlights: [
      {
        label: "检前 72 小时干扰",
        detail: "提前避开大重量力量训练、熬夜与饮酒，减少 AST、ALT、GGT、肌酐和尿蛋白的一过性波动",
      },
      {
        label: "空腹与到场细节",
        detail: "区分规范空腹与过度禁水、久饿出酮体，到场静坐缓神后再测血压与心电图",
      },
      {
        label: "高频代谢与胃肠组合",
        detail: "结合肝功能、脂肪肝、血尿酸、幽门螺杆菌与铁蛋白/维 D 专题，整体读懂单子上的关联线索",
      },
    ],
    calmTips: [
      "读 ALT/GGT 或甘油三酯前，可先回顾检前 72 小时作息、饮酒、高脂饮食与剧烈运动情况",
      "区分规范空腹与过度禁水或空腹过久，到场测血压和心电图前先静坐片刻平复状态",
      "遇到脂肪肝、血尿酸、幽门螺杆菌或维生素 D 提示，可结合下方对应专题了解观察维度与复查注意事项",
    ],
    leadStoryId: "pre-employment-pitfalls",
    companionItems: [
      { id: "fatty-liver", angle: "轻度脂肪肝与腰围、肝酶、血脂怎么放在一起读" },
      { id: "liver-function", angle: "分清 ALT、AST、GGT、胆红素各自反映什么线索" },
      { id: "uric-acid", angle: "血尿酸为何容易受饮食、饮水与熬夜影响" },
      { id: "h-pylori", angle: "呼气试验阳性提示什么，是否需要分餐与咨询医生" },
      { id: "ecg", angle: "窦速、窦缓、早搏与不完全右束支阻滞各是什么含义" },
      { id: "thyroid-nodule", angle: "体检彩超报出甲状腺微小结节与 TI-RADS 怎么理解" },
      { id: "vitamin-d-ferritin", angle: "久坐少晒太阳、总觉得乏力时，为什么常加查这两项" },
    ],
  },
  {
    id: "women",
    badge: "25–45 岁 · 女性专场",
    shortTitle: "女性体检专场",
    hook: "结节/囊肿/积液背景 · 复查如何避开月经周期时间窗",
    title: "女性体检专场：为什么常同时遇到结节、囊肿与积液？复查怎么选时机？",
    desc: "高频彩超清晰度提升叠加激素周期起伏，让乳腺、妇科、宫颈、甲状腺与铁储备成为女性体检核心关注点。点开直达完整指南（含月经周期时间窗互动图解），并逐项对照 6 个关键专题。",
    highlights: [
      {
        label: "读懂高频良性描述",
        detail: "理清乳腺结节/增生、单纯性卵巢小囊肿与少量盆腔积液的常见生理与周期背景",
      },
      {
        label: "按周期避开干扰",
        detail: "预约乳腺超声、妇科 B 超、宫颈 TCT/HPV 与尿检前，向科室核对经期后的合适检查时机",
      },
      {
        label: "铁储备与甲状腺同看",
        detail: "排查乏力、掉发或贫血线索时，把血常规、铁蛋白与甲功/甲状腺结节串起来读",
      },
    ],
    calmTips: [
      "育龄期超声描述的单纯小囊肿或少量盆腔积液常与周期变化有关，具体性质需结合图文报告由医生评估",
      "安排乳腺超声、妇科超声、宫颈采样或尿常规前，建议提前向检查科室确认如何避开经期及相关准备要求",
      "关注乏力或贫血线索时，可同时阅读血常规与铁蛋白专题，了解血红蛋白与铁储备的区别",
    ],
    leadStoryId: "women-checkup-guide",
    companionItems: [
      { id: "breast-ultrasound", angle: "看懂 BI-RADS 分级含义，以及超声与钼靶如何互补" },
      { id: "gynecologic-ultrasound", angle: "区分生理性卵巢小囊肿、子宫肌瘤与少量盆腔积液" },
      { id: "cervical-screening", angle: "TCT 与 HPV 联合看什么，采样前要避开哪些干扰" },
      { id: "thyroid-nodule", angle: "甲状腺结节描述里的低回声、钙化与分级怎么读" },
      { id: "thyroid-function", angle: "TSH、FT3/FT4 与 TPOAb 抗体各自代表什么信号" },
      { id: "vitamin-d-ferritin", angle: "血红蛋白正常却总疲惫，为什么要看血清铁蛋白" },
    ],
  },
  {
    id: "parents",
    badge: "50+ 岁 · 帮父母看单",
    shortTitle: "帮父母看报告",
    hook: "20 页报告三叠分拣法 · 斑块、瓣膜反流、肺结节、骨密度与眼底",
    title: "帮父母看体检单：用「三叠分拣法」把 20 页中老年报告理清轻重缓急",
    desc: "面对家庭群里拍来的几十页长辈体检单，直接逐条照念既容易吓到老人，又容易漏掉重点。点开直达完整陪诊指南（含报告分拣互动工具），再按需核对 8 个中老年高频专题。",
    highlights: [
      {
        label: "第一叠：识别退行性词",
        detail: "先用白话解释单纯囊肿、陈旧钙化灶、瓣膜微量反流等常见年龄印记，帮长辈卸下恐慌",
      },
      {
        label: "第二叠：拼出慢病脉络",
        detail: "把居家血压记录、血糖/HbA1c、血脂 LDL-C、颈动脉斑块与眼底、骨密度放一起看长期趋势",
      },
      {
        label: "第三叠：带齐资料复核",
        detail: "遇到需进一步定性的结节占位或持续升高线索，带历年旧单、电子原片与用药清单陪诊",
      },
    ],
    calmTips: [
      "看到单纯囊肿、陈旧钙化灶或孤立轻度反流等描述，先查阅对应专题理解术语含义，再结合总检建议向医生核实",
      "把血压（配居家测量记录）、血糖、血脂、颈动脉超声与眼底检查放在一起读，更容易看懂慢病随访脉络",
      "陪长辈去门诊复核影像或慢病项目时，通常建议带上历年旧单、电子薄层影像/原图与正在服用的药物清单",
    ],
    leadStoryId: "parents-report",
    companionItems: [
      { id: "pressure", angle: "如何结合家庭静息测压记录看诊室血压读数" },
      { id: "carotid-ultrasound", angle: "颈动脉内中膜增厚与斑块描述重点看哪些特征" },
      { id: "echocardiography", angle: "心脏彩超的 LVEF、舒张功能与瓣膜轻度反流含义" },
      { id: "lung-nodule", angle: "肺结节密度、大小变化与薄层 CT 电子片复核要点" },
      { id: "bone-density", angle: "中老年骨量减少与双能 X 线（DXA）T 值怎么看" },
      { id: "eye-exam", angle: "眼压、C/D 杯盘比与眼底血管为什么值得一起关注" },
      { id: "urinary-ultrasound", angle: "单纯性肾囊肿、肾结晶与小结石怎么区分" },
      { id: "prostate-check", angle: "老年男性前列腺增生、钙化灶与 PSA 沟通要点" },
    ],
  },
  {
    id: "metabolic",
    badge: "35–55 岁 · 代谢与加项",
    shortTitle: "应酬代谢与加项",
    hook: "防癌加项三把尺子 · 三高四联、Hcy/hs-CRP、胃肠镜与肺功能",
    title: "应酬与升级体检套餐：抽血肿标不等于防癌，代谢组合与加项怎么看？",
    desc: "升级套餐里动辄十几项肿瘤标志物、Hcy、超敏 CRP、胃肠镜和肺功能，怎么把预算和注意力放在真正有循证依据的直接窗口上？点开直达完整指南（含加项对比互动 lab）与 7 个核心专题。",
    highlights: [
      {
        label: "看清抽血肿标局限",
        detail: "了解为什么血液肿瘤标志物既易因炎症产生假警报，又无法替代影像和内镜等直接观察窗口",
      },
      {
        label: "按年龄与风险选加项",
        detail: "结合个人年龄、吸烟史与家族史，理解胃肠镜、低剂量胸部 CT 与肺功能各自的分工",
      },
      {
        label: "代谢链条横向串读",
        detail: "把血糖/HbA1c、血脂 LDL-C、脂肪肝、同型半胱氨酸（Hcy）与超敏 CRP 放一起看整体轮廓",
      },
    ],
    calmTips: [
      "抽血肿瘤标志物与胃肠镜、低剂量胸部 CT 属于不同观察视角，是否需要加项应结合年龄、家族史与医生评估",
      "阅读超敏 CRP（hs-CRP）时需留意检前有无感冒、感染或外伤等干扰，并结合血压、血脂等背景综合看",
      "血糖、血脂、脂肪肝与血尿酸在代谢链条上相互关联，串读相关专题有助于理解医生关注的整体方向",
    ],
    leadStoryId: "checkup-addons-guide",
    companionItems: [
      { id: "glucose", angle: "空腹血糖看当下、HbA1c 看近两三个月平均水平" },
      { id: "lipids", angle: "血脂四项里为什么重点关注 LDL-C 与甘油三酯" },
      { id: "fatty-liver", angle: "超声脂肪肝分级与代谢管理的关系" },
      { id: "hcy-crp", angle: "同型半胱氨酸与超敏 CRP 分别提示什么代谢/炎症背景" },
      { id: "gi-endoscopy", angle: "胃肠镜与便潜血为什么是消化道直接观察的核心窗口" },
      { id: "gallbladder", angle: "胆囊结石、胆囊息肉与胆囊壁毛糙的随访看点" },
      { id: "spirometry", angle: "老烟民或久咳人群怎么读懂 FVC、FEV1 与一秒率" },
    ],
  },
].map((persona) => ({
  ...persona,
  // Preserve flat `items` list for consumers/tests expecting all linked IDs.
  items: [persona.leadStoryId, ...persona.companionItems.map((c) => c.id)],
}));

export function personaById(id) {
  return AUDIENCE_PERSONAS.find((p) => p.id === id) || null;
}

export function personaByStoryId(storyId) {
  if (!storyId) return null;
  return AUDIENCE_PERSONAS.find((p) => p.leadStoryId === storyId) || null;
}

export function resolvePersonas(publishedItems = []) {
  const byId = new Map((publishedItems || []).map((item) => [item.id, item]));
  return AUDIENCE_PERSONAS.map((persona) => {
    const leadStory = persona.leadStoryId ? byId.get(persona.leadStoryId) || null : null;
    const companions = persona.companionItems
      .map((entry) => {
        const item = byId.get(entry.id);
        return item ? { ...item, angle: entry.angle } : null;
      })
      .filter(Boolean);
    const resolved = [
      ...(leadStory ? [leadStory] : []),
      ...companions,
    ];
    return {
      ...persona,
      leadStory,
      companions,
      resolved,
    };
  }).filter((persona) => Boolean(persona.leadStory) && persona.companions.length >= 2);
}
