// Audience-centered checkup reading hubs (人群体检专场).
// Strictly reading curation and navigation over currently published articles:
// tells readers what to read first and which questions to pair together,
// without urgency triage, universal timing promises, or diagnostic cutoffs.

export const PERSONA_CURATION_META = {
  version: "2026-12-01",
  scope: "仅作阅读起点编排与常见问题串联，不构成个体检查处方、复查时间指令或紧迫度分级。",
};

export const AUDIENCE_PERSONAS = [
  {
    id: "workplace",
    badge: "25–40 岁 · 公司年检",
    shortTitle: "职场打工人",
    hook: "脂肪肝、ALT/GGT、尿酸、幽门螺杆菌与早搏",
    title: "职场打工人：公司体检报告出现多项提示，可以从哪几篇读起？",
    desc: "作息不规律、久坐与检前状态波动，让职场年度体检常集中出现肝功、代谢与心电图等条目。可以按下面顺序，先分清检前常见干扰因素，再结合相关基础专题慢慢核对。",
    calmTips: [
      "读 ALT/GGT 或甘油三酯前，可先回顾检前作息、饮酒或高脂饮食等常见影响因素",
      "看血常规与心电图时，留意整体项目组合（如血小板总数与衍生物、症状与原图）而不只盯孤立提示",
      "遇到幽门螺杆菌、维生素 D 或轻度脂肪肝等常见条目，可结合对应专题了解观察维度与复查注意事项",
    ],
    leadStoryId: "pre-employment-pitfalls",
    items: [
      "pre-employment-pitfalls",
      "fatty-liver",
      "liver-function",
      "uric-acid",
      "h-pylori",
      "ecg",
      "thyroid-nodule",
      "vitamin-d-ferritin",
    ],
  },
  {
    id: "women",
    badge: "25–45 岁 · 女性专场",
    shortTitle: "女性体检专场",
    hook: "乳腺/甲状腺结节、囊肿积液、TCT/HPV 与缺铁",
    title: "女性体检专场：常遇到「结节 / 囊肿 / 积液」时，怎么串起相关专题？",
    desc: "超声清晰度提高与生理周期变化，让女性体检常同时涉及乳腺、妇科、宫颈、甲状腺与铁代谢。以下专题帮助你理解这些检查各自观察什么，以及预约复查时通常需要和医生确认哪些时机条件。",
    calmTips: [
      "育龄期超声描述的单纯小囊肿或少量盆腔积液常与周期变化有关，具体性质需结合图文报告由医生评估",
      "安排乳腺超声、妇科超声、宫颈采样或尿常规前，建议提前向检查科室确认如何避开经期及相关准备要求",
      "关注乏力或贫血线索时，可同时阅读血常规与铁蛋白专题，了解血红蛋白与铁储备的区别",
    ],
    leadStoryId: "women-checkup-guide",
    items: [
      "women-checkup-guide",
      "breast-ultrasound",
      "gynecologic-ultrasound",
      "cervical-screening",
      "thyroid-nodule",
      "thyroid-function",
      "vitamin-d-ferritin",
    ],
  },
  {
    id: "parents",
    badge: "50+ 岁 · 帮父母看单",
    shortTitle: "帮父母看报告",
    hook: "斑块、瓣膜轻度反流、肺结节、骨密度与眼底",
    title: "帮父母看体检单：面对几十页中老年报告，如何按主题梳理阅读顺序？",
    desc: "中老年体检报告项目多、术语杂，直接逐条照念容易引起紧张，也容易遗漏需要重点向医生咨询的线索。以下路线按常见影像描述、心血管代谢组合和门诊准备整理，方便和长辈一起对照阅读。",
    calmTips: [
      "看到单纯囊肿、陈旧钙化灶或孤立轻度反流等描述，先查阅对应专题理解术语含义，再结合总检建议向医生核实",
      "把血压（配居家测量记录）、血糖、血脂、颈动脉超声与眼底检查放在一起读，更容易看懂慢病随访脉络",
      "陪长辈去门诊复核影像或慢病项目时，通常建议带上历年旧单、电子薄层影像/原图与正在服用的药物清单",
    ],
    leadStoryId: "parents-report",
    items: [
      "parents-report",
      "pressure",
      "carotid-ultrasound",
      "echocardiography",
      "lung-nodule",
      "bone-density",
      "eye-exam",
      "urinary-ultrasound",
      "prostate-check",
    ],
  },
  {
    id: "metabolic",
    badge: "35–55 岁 · 代谢与加项",
    shortTitle: "应酬代谢与加项",
    hook: "三高四联、Hcy/hs-CRP、胃肠镜与理性选加项",
    title: "应酬与升级体检套餐：代谢组合怎么串读？加项项目怎么了解适用范围？",
    desc: "血糖、血脂、脂肪肝与血尿酸常在报告中同时出现，升级套餐中也常增加同型半胱氨酸（Hcy）、超敏 CRP、胃肠镜或肺功能。以下专题分别讲清各项目能看什么、不能替代什么。",
    calmTips: [
      "抽血肿瘤标志物与胃肠镜、低剂量胸部 CT 属于不同观察视角，是否需要加项应结合年龄、家族史与医生评估",
      "阅读超敏 CRP（hs-CRP）时需留意检前有无感冒、感染或外伤等干扰，并结合血压、血脂等背景综合看",
      "血糖、血脂、脂肪肝与血尿酸在代谢链条上相互关联，串读相关专题有助于理解医生关注的整体方向",
    ],
    leadStoryId: "checkup-addons-guide",
    items: [
      "checkup-addons-guide",
      "glucose",
      "lipids",
      "fatty-liver",
      "hcy-crp",
      "gi-endoscopy",
      "gallbladder",
      "spirometry",
    ],
  },
  {
    id: "first-time",
    badge: "入职 / 考公 · 首次体检",
    shortTitle: "入职与首次体检",
    hook: "检前干扰、空腹喝水、白大衣血压与血尿基础项",
    title: "入职 / 考公与首次体检：检前常见干扰因素与血尿基础项阅读指南",
    desc: "第一次做完整体检或准备入职体检时，运动、熬夜、空腹过久、紧张测血压或留尿方式都可能让个别结果出现一过性波动。以下专题先讲清常见检前注意事项，再带你认识血常规、尿常规和参考区间。",
    calmTips: [
      "检前剧烈运动、饮酒或熬夜可能引起部分肝酶、肌酐或尿蛋白短暂波动，具体检前准备以体检机构通知为准",
      "了解规范空腹要求与适量饮水的区别，避免过度饥饿或脱水对血糖与尿检带来干扰",
      "测血压和心电图前先静坐片刻平复情绪，留尿时留意采集说明，读单时结合参考区间的来源一起理解",
    ],
    leadStoryId: "pre-employment-pitfalls",
    items: [
      "pre-employment-pitfalls",
      "fasting-test",
      "pre-test-factors",
      "white-coat-bp",
      "cbc",
      "urinalysis",
      "hepatitis-b",
      "lab-range",
    ],
  },
];

export function personaById(id) {
  return AUDIENCE_PERSONAS.find((p) => p.id === id) || null;
}

export function resolvePersonas(publishedItems = []) {
  const byId = new Map((publishedItems || []).map((item) => [item.id, item]));
  return AUDIENCE_PERSONAS.map((persona) => ({
    ...persona,
    leadStory: persona.leadStoryId ? byId.get(persona.leadStoryId) || null : null,
    resolved: persona.items.map((id) => byId.get(id)).filter(Boolean),
  })).filter((persona) => persona.resolved.length >= 2);
}
