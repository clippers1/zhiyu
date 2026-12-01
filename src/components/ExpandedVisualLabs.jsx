import React, { useState } from "react";
import { Citation } from "./ContentUI";

/* -------------------------------------------------------------------------- */
/* 18. Hepatitis B 5-Marker Panel Decoder (hepatitis-b)                       */
/* -------------------------------------------------------------------------- */
const HBV_MARKERS = [
  { key: "HBsAg", short: "1. 表面抗原", role: "病毒外壳信号" },
  { key: "HBsAb", short: "2. 表面抗体", role: "保护性免疫盾" },
  { key: "HBeAg", short: "3. e 抗原", role: "复制活跃信号" },
  { key: "HBeAb", short: "4. e 抗体", role: "复制趋弱信号" },
  { key: "HBcAb", short: "5. 核心抗体", role: "曾经接触印记" },
];

const HBV_PATTERNS = [
  {
    id: "vaccine",
    label: "仅第 2 项阳性（疫苗保护）",
    signs: ["-", "+", "-", "-", "-"],
    tag: "理想保护状态",
    tone: "safe",
    summary: "只有表面抗体（HBsAb）阳性，说明通过接种乙肝疫苗已经建立起对乙肝病毒的保护性免疫力，体内并没有乙肝病毒。",
    sourceIds: ["hbv-panel", "hbv-cdc"],
  },
  {
    id: "all-neg",
    label: "五项全阴性",
    signs: ["-", "-", "-", "-", "-"],
    tag: "未感染 · 也缺乏保护抗体",
    tone: "neutral",
    summary: "五项全部阴性说明目前没有感染乙肝病毒，但体内也缺乏足够的保护性表面抗体；一般成年人可向医生或接种点咨询是否需要接种或补种乙肝疫苗。",
    sourceIds: ["hbv-panel", "hbv-cdc"],
  },
  {
    id: "big-three",
    label: "1 · 3 · 5 阳性（俗称大三阳）",
    signs: ["+", "-", "+", "-", "+"],
    tag: "表面抗原 + e 抗原阳性",
    tone: "warn",
    summary: "提示存在乙肝病毒感染且病毒复制通常较活跃，但「大三阳」只是血清学模式名称，不直接等同于肝脏受损程度；必须联合肝功能（ALT/AST）、HBV-DNA 与肝脏超声由专科医生综合评估。",
    sourceIds: ["hbv-panel", "hbv-niddk"],
  },
  {
    id: "small-three",
    label: "1 · 4 · 5 阳性（俗称小三阳）",
    signs: ["+", "-", "-", "+", "+"],
    tag: "表面抗原 + e 抗体阳性",
    tone: "caution",
    summary: "提示存在乙肝病毒感染且 e 抗原已转为 e 抗体；并不代表「一定没事、不用复查」，少数人仍可能存在病毒活跃或隐匿肝损伤，同样要定期核对肝功能、HBV-DNA 与肝脏 B 超。",
    sourceIds: ["hbv-panel", "hbv-niddk"],
  },
  {
    id: "recovered",
    label: "2 · 4 · 5 或 2 · 5 阳性（既往恢复）",
    signs: ["-", "+", "-", "+", "+"],
    tag: "曾经接触 · 已产生保护抗体",
    tone: "safe",
    summary: "表面抗原阴性而表面抗体与核心抗体阳性，多见于过去曾接触过乙肝病毒并已依靠自身免疫清除恢复，如今已获得保护性抗体。",
    sourceIds: ["hbv-panel", "hbv-info"],
  },
];

export function HepatitisBPanelLab({ detail }) {
  const [patternId, setPatternId] = useState("vaccine");
  const cur = HBV_PATTERNS.find((p) => p.id === patternId) || HBV_PATTERNS[0];

  return (
    <div className="vlab-body">
      <div className="vlab-pills" role="group" aria-label="切换常见乙肝五项组合">
        {HBV_PATTERNS.map((p) => (
          <button
            key={p.id}
            type="button"
            aria-pressed={patternId === p.id}
            className={patternId === p.id ? "active" : ""}
            onClick={() => setPatternId(p.id)}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="vlab-canvas-card">
        <div className="vlab-subhead">乙肝两对半五项示意：先记口诀「抗原（Ag）= 病毒信号，抗体（Ab）= 免疫反应」</div>
        <svg className="vlab-svg" viewBox="0 0 600 206" role="img" aria-label="乙肝五项两对半常见阴阳组合对照示意图">
          <rect x="0" y="0" width="600" height="206" rx="12" fill="#f7fbfb" />

          {HBV_MARKERS.map((m, idx) => {
            const x = 18 + idx * 114;
            const pos = cur.signs[idx] === "+";
            const isProtect = pos && m.key === "HBsAb";
            const stroke = !pos ? "#cfdce0" : isProtect ? "#0f766e" : m.key.endsWith("Ag") ? "#c1453e" : "#d97706";
            const bg = !pos ? "#ffffff" : isProtect ? "#e6f6f4" : m.key.endsWith("Ag") ? "#fff5f5" : "#fef9ec";
            return (
              <g key={m.key}>
                <rect x={x} y="20" width="106" height="126" rx="14" fill={bg} stroke={stroke} strokeWidth={pos ? 2.2 : 1.4} />
                <text x={x + 53} y="44" textAnchor="middle" className="vlab-box-title" style={{ fontSize: "13.5px" }}>
                  {m.key}
                </text>
                <text x={x + 53} y="62" textAnchor="middle" className="vlab-mini-tag">
                  {m.short}
                </text>
                <circle cx={x + 53} cy="94" r="18" fill={pos ? stroke : "#edf3f5"} />
                <text
                  x={x + 53}
                  y="100"
                  textAnchor="middle"
                  style={{ fontSize: "18px", fontWeight: 700, fill: pos ? "#ffffff" : "#64748b" }}
                >
                  {cur.signs[idx]}
                </text>
                <text x={x + 53} y="132" textAnchor="middle" className="vlab-mini-tag" style={{ fontSize: "10.5px" }}>
                  {m.role}
                </text>
              </g>
            );
          })}

          <rect x="18" y="160" width="564" height="32" rx="10" fill="#ffffff" stroke="#dce7ea" />
          <text x="300" y="180" textAnchor="middle" className="vlab-mini-tag active">
            读单关键：{cur.tag} · 五项只是「身份牌」，评估肝脏状态须结合肝功能、HBV-DNA 与超声
          </text>
        </svg>
      </div>

      <div className="vlab-explain" aria-live="polite">
        <div className="vlab-explain-head">
          <b>{cur.label}</b>
          <span>{cur.tag}</span>
        </div>
        <p>
          {cur.summary}
          <Citation ids={cur.sourceIds} references={detail.references} prefix="article-source" />
        </p>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 19. GI Endoscopy Report Terms & Polyp Comparison (gi-endoscopy)            */
/* -------------------------------------------------------------------------- */
const GI_TERMS = [
  {
    id: "superficial",
    label: "非萎缩性 / 浅表性胃炎",
    badge: "胃镜最常见描述",
    depth: "仅在黏膜最表层轻微充血或水肿",
    summary: "这是成年人胃镜报告里出现频率极高的描述，指胃黏膜最表层有轻度充血或散在红斑，但深层腺体并未明显变薄；很多人并无明显不适，常与饮食不规律、熬夜、刺激性食物或幽门螺杆菌有关。",
    sourceIds: ["gastritis", "upper-gi"],
  },
  {
    id: "atrophic",
    label: "萎缩性胃炎 / 肠化",
    badge: "需按医生建议规律随访",
    depth: "胃黏膜固有腺体变薄或出现结构替代",
    summary: "「萎缩」不是指整个胃变小，而是显微镜下胃黏膜表层腺体数量减少，常伴随肠上皮化生。它属于慢性黏膜改变，需要查清是否合并幽门螺杆菌并按消化科医生建议定期复查，不必直接等同于胃癌。",
    sourceIds: ["gastritis", "upper-gi"],
  },
  {
    id: "polyp",
    label: "增生性息肉 vs 腺瘤性息肉",
    badge: "外观难分 · 病理定性",
    depth: "向管腔凸起的小肉芽，不同病理类型风险不同",
    summary: "肠镜或胃镜里看到的小凸起统称「息肉」。增生性或炎性息肉通常恶变倾向极低；腺瘤性息肉则被视为需要规范切除并定期复查的癌前病变。仅靠肉眼很难百分百定性，切下或夹取后送病理切片才是金标准。",
    sourceIds: ["colon-polyps", "colonoscopy"],
  },
  {
    id: "biopsy",
    label: "为什么写「取活检待病理」？",
    badge: "常规核实步骤 · 不等于确诊",
    depth: "用微细活检钳轻夹米粒大黏膜在显微镜下看细胞",
    summary: "很多人看到「取活检」瞬间吓坏，其实内镜医生在发现红斑、糜烂、息肉或可疑幽门螺杆菌改变时，常规都会夹取一两毫米表层黏膜送显微镜核实，就像「把模糊照片放大看清像素」，本身并不代表已经查出恶性病变。",
    sourceIds: ["upper-gi", "colonoscopy"],
  },
];

export function GiEndoscopyLab({ detail }) {
  const [termId, setTermId] = useState("polyp");
  const cur = GI_TERMS.find((t) => t.id === termId) || GI_TERMS[2];

  return (
    <div className="vlab-body">
      <div className="vlab-pills" role="group" aria-label="选择胃肠镜常见报告词">
        {GI_TERMS.map((t) => (
          <button
            key={t.id}
            type="button"
            aria-pressed={termId === t.id}
            className={termId === t.id ? "active" : ""}
            onClick={() => setTermId(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="vlab-canvas-card">
        <div className="vlab-subhead">内镜观察与黏膜层次概念示意：先看表面形态，必要时靠病理显微镜定性</div>
        <svg className="vlab-svg" viewBox="0 0 600 208" role="img" aria-label="胃肠镜检查黏膜层次、息肉类型与活检病理流程示意图">
          <rect x="0" y="0" width="600" height="208" rx="12" fill="#f7fbfb" />

          {/* Left: Endoscope view schematic */}
          <rect x="18" y="18" width="268" height="172" rx="14" fill="#ffffff" stroke="#cddde0" strokeWidth="1.6" />
          <text x="152" y="40" textAnchor="middle" className="vlab-box-title">内镜视野与黏膜剖面</text>

          {/* Soft mucosa base layers */}
          <rect x="36" y="132" width="232" height="22" rx="6" fill="#e6f4f2" stroke="#9fd3cd" />
          <rect x="36" y="156" width="232" height="18" rx="5" fill="#dce7ea" />
          <text x="50" y="147" className="vlab-mini-tag">黏膜表层</text>
          <text x="50" y="169" className="vlab-mini-tag">深层肌壁</text>

          {/* Scope light cone */}
          <path d="M98 58 L62 126 L142 126 Z" fill="#0f766e" fillOpacity="0.1" />
          <rect x="86" y="48" width="24" height="14" rx="5" fill="#0f766e" />

          {/* Context visual cue */}
          {termId === "superficial" && (
            <ellipse cx="176" cy="132" rx="34" ry="7" fill="#fca5a5" fillOpacity="0.65" />
          )}
          {termId === "atrophic" && (
            <rect x="140" y="138" width="94" height="12" rx="4" fill="#fde68a" stroke="#d97706" strokeWidth="1.4" />
          )}
          {termId === "polyp" && (
            <g>
              <path d="M150 132 Q158 102 174 102 Q190 102 198 132" fill="#f97316" fillOpacity="0.28" stroke="#d97706" strokeWidth="2" />
              <text x="174" y="94" textAnchor="middle" className="vlab-mini-tag warn">息肉隆起</text>
            </g>
          )}
          {termId === "biopsy" && (
            <g>
              <line x1="176" y1="68" x2="176" y2="122" stroke="#0f766e" strokeWidth="2.2" strokeDasharray="4 3" />
              <circle cx="176" cy="128" r="7" fill="#eef8f7" stroke="#0f766e" strokeWidth="2" />
              <text x="176" y="88" textAnchor="middle" className="vlab-mini-tag active">微夹取样</text>
            </g>
          )}

          {/* Right: Structured breakdown */}
          <rect x="304" y="18" width="278" height="172" rx="14" fill="#eef8f7" stroke="#99d2cb" strokeWidth="1.6" />
          <rect x="320" y="34" width="156" height="24" rx="12" fill="#0f766e" />
          <text x="398" y="50" textAnchor="middle" style={{ fontSize: "11.5px", fontWeight: 700, fill: "#ffffff" }}>
            {cur.badge}
          </text>
          <text x="320" y="82" className="vlab-box-title" style={{ fontSize: "14.5px" }}>{cur.label}</text>
          <text x="320" y="106" className="vlab-mini-tag active">镜下看到的是什么：</text>
          <text x="320" y="126" className="vlab-mini-tag" style={{ fill: "#1b2d33" }}>{cur.depth}</text>
          <line x1="320" y1="142" x2="564" y2="142" stroke="#c3dfdc" />
          <text x="320" y="162" className="vlab-mini-tag">检查准备提示：胃镜需空腹，肠镜需规范清肠；</text>
          <text x="320" y="179" className="vlab-mini-tag">肠道准备越干净，越不易漏看微小息肉。</text>
        </svg>
      </div>

      <div className="vlab-explain" aria-live="polite">
        <div className="vlab-explain-head">
          <b>{cur.label}</b>
          <span>最终定性以病理报告为准</span>
        </div>
        <p>
          {cur.summary}
          <Citation ids={cur.sourceIds} references={detail.references} prefix="article-source" />
        </p>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 20. Cervical Screening Dual-Track: TCT vs HPV (cervical-screening)         */
/* -------------------------------------------------------------------------- */
const CERVICAL_SCENES = [
  {
    id: "transient",
    label: "HPV 阳性，但 TCT 细胞正常",
    tctStatus: "细胞形态规整",
    hpvStatus: "检出病毒线索",
    outcome: "多数人在免疫系统作用下可自行清除，需按医生要求定期复查观察是否「持续感染」",
    summary: "体检检出 HPV 阳性在育龄女性中非常常见，绝不等于得了宫颈癌。绝大多数感染是一过性的，人体自身免疫力常可在一段时间后将其清除；只有高危型病毒长期持续存在，才可能逐步引发细胞异常。",
    sourceIds: ["hpv-test", "hpv-info", "nci-cervical"],
  },
  {
    id: "dual-neg",
    label: "TCT 与 HPV 双阴性",
    tctStatus: "未见异常细胞",
    hpvStatus: "未检出高危病毒",
    outcome: "当前风险极低，按常规筛查周期保持规律检查即可",
    summary: "TCT 从显微镜下看宫颈脱落细胞形态有没有变形，HPV 从分子层面查有没有高危病毒隐患。两项同时阴性提供了较高的安全保障，无需短期内反复焦虑加测。",
    sourceIds: ["pap-smear", "nci-cervical"],
  },
  {
    id: "followup",
    label: "TCT 提示细胞异常或高危持续阳性",
    tctStatus: "细胞提示需核实",
    hpvStatus: "高危型持续线索",
    outcome: "按妇科医生建议进一步做阴道镜检查，必要时定点活检明确级别",
    summary: "TCT 报告上出现 ASC-US、LSIL 等缩写，表示显微镜下看到部分细胞有轻度或待定变化，并不等于确诊癌症；阴道镜放大观察与定点组织病理才是明确是否需要干预的下一步。",
    sourceIds: ["pap-smear", "nci-cervical"],
  },
];

export function CervicalScreeningLab({ detail }) {
  const [sceneId, setSceneId] = useState("transient");
  const cur = CERVICAL_SCENES.find((s) => s.id === sceneId) || CERVICAL_SCENES[0];
  const hpvPos = sceneId !== "dual-neg";
  const tctAbn = sceneId === "followup";

  return (
    <div className="vlab-body">
      <div className="vlab-pills" role="group" aria-label="切换 TCT 与 HPV 常见组合">
        {CERVICAL_SCENES.map((s) => (
          <button
            key={s.id}
            type="button"
            aria-pressed={sceneId === s.id}
            className={sceneId === s.id ? "active" : ""}
            onClick={() => setSceneId(s.id)}
          >
            {s.label}
          </button>
        ))}
      </div>

      <div className="vlab-canvas-card">
        <div className="vlab-subhead">双轨互补示意：HPV 查「有没有病毒原因」，TCT 查「细胞有没有发生变化」</div>
        <svg className="vlab-svg" viewBox="0 0 600 202" role="img" aria-label="TCT 液基细胞学与 HPV 病毒检测双轨分工示意图">
          <rect x="0" y="0" width="600" height="202" rx="12" fill="#f7fbfb" />

          {/* Left track: TCT */}
          <rect
            x="20"
            y="22"
            width="266"
            height="108"
            rx="14"
            fill={tctAbn ? "#fff5f5" : "#eef8f7"}
            stroke={tctAbn ? "#e07a73" : "#0f766e"}
            strokeWidth="2"
          />
          <text x="153" y="48" textAnchor="middle" className="vlab-box-title">TCT（液基细胞学）</text>
          <text x="153" y="70" textAnchor="middle" className="vlab-mini-tag">显微镜看脱落细胞「长相」</text>
          <rect x="68" y="86" width="170" height="28" rx="14" fill="#ffffff" stroke={tctAbn ? "#e07a73" : "#9fd3cd"} />
          <text x="153" y="104" textAnchor="middle" className={tctAbn ? "vlab-mini-tag warn" : "vlab-mini-tag active"}>
            {cur.tctStatus}
          </text>

          {/* Right track: HPV */}
          <rect
            x="314"
            y="22"
            width="266"
            height="108"
            rx="14"
            fill={hpvPos ? "#fff8f1" : "#eef8f7"}
            stroke={hpvPos ? "#d97706" : "#0f766e"}
            strokeWidth="2"
          />
          <text x="447" y="48" textAnchor="middle" className="vlab-box-title">HPV 检测（病毒分型）</text>
          <text x="447" y="70" textAnchor="middle" className="vlab-mini-tag">分子查是否存在高危型病毒</text>
          <rect x="362" y="86" width="170" height="28" rx="14" fill="#ffffff" stroke={hpvPos ? "#f0cca8" : "#9fd3cd"} />
          <text x="447" y="104" textAnchor="middle" style={{ fontSize: "11.5px", fontWeight: 700, fill: hpvPos ? "#b45309" : "#0f766e" }}>
            {cur.hpvStatus}
          </text>

          {/* Bottom combined takeaway */}
          <rect x="20" y="146" width="560" height="40" rx="10" fill="#ffffff" stroke="#dce7ea" />
          <text x="300" y="170" textAnchor="middle" className="vlab-mini-tag active">
            联合阅读方向：{cur.outcome}
          </text>
        </svg>
      </div>

      <div className="vlab-explain" aria-live="polite">
        <div className="vlab-explain-head">
          <b>{cur.label}</b>
          <span>接种 HPV 疫苗后仍需按规定定期筛查</span>
        </div>
        <p>
          {cur.summary}
          <Citation ids={cur.sourceIds} references={detail.references} prefix="article-source" />
        </p>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 21. Gynecologic Ultrasound Lab (gynecologic-ultrasound)                    */
/* -------------------------------------------------------------------------- */
const GYN_TOPICS = [
  {
    id: "route",
    label: "经腹（憋尿）vs 经阴超声",
    badge: "两种探头视角互补",
    leftTitle: "经腹超声（隔肚皮）",
    leftNote: "需适度憋尿借充盈膀胱作「声窗」，适合未有性生活者或观察较大范围",
    rightTitle: "经阴道超声（贴近观察）",
    rightNote: "无需憋尿、排空膀胱即可做，探头更靠近子宫卵巢，图像通常更清晰",
    summary: "两者都用无辐射声波成像。医生会根据是否已有性生活史、排查重点及个人舒适度选择合适方式，并不是「更痛才更高级」。",
    sourceIds: ["pelvic-us", "tv-us"],
  },
  {
    id: "cyst",
    label: "卵巢囊肿（生理性 vs 随访）",
    badge: "很多囊肿会自动消退",
    leftTitle: "常见生理性囊肿",
    leftNote: "如卵泡囊肿、黄体囊肿，随月经周期形成，常在 1–3 个周期后自然缩小消失",
    rightTitle: "持续存在或复杂囊肿",
    rightNote: "若多次在月经干净后复查仍存在或内部回声复杂，由妇科进一步评估",
    summary: "育龄期女性体检偶然查出单纯小囊肿非常常见，很多只是排卵周期的正常小水泡；医生常会建议在下次月经刚结束时复查，观察它是否已自行吸收。",
    sourceIds: ["ovarian-cysts", "tv-us"],
  },
  {
    id: "fibroid",
    label: "子宫肌瘤",
    badge: "最常见的良性实性结节",
    leftTitle: "绝大多数为良性",
    leftNote: "由子宫平滑肌细胞增生形成，很多体积不大、无症状者只需按期观察",
    rightTitle: "影响与「位置」密切相关",
    rightNote: "是否引起经量增多、压迫感或备孕考量，既看大小，更看长在肌壁间、浆膜下还是黏膜下",
    summary: "报告写着「子宫肌瘤」常常让人紧张，但它绝大多数属于良性结构改变；无需见瘤就动手术，结合有无经血过多、贫血或压迫症状再由专科决策。",
    sourceIds: ["fibroids", "pelvic-us"],
  },
  {
    id: "fluid",
    label: "少量盆腔积液",
    badge: "往往是正常生理润滑",
    leftTitle: "生理性少量积液",
    leftNote: "腹膜润滑液、排卵期卵泡液或经期少量倒流都可在超声下表现为少量液性暗区",
    rightTitle: "何时需要关注？",
    rightNote: "若积液量明显增多，或同时伴随下腹痛、发烧、异常分泌物，才需结合妇科查明原因",
    summary: "体检单上写着「盆腔少量积液」且平时没有任何肚子痛或发烧时，大多数属于完全正常的生理现象，千万不要被误导去做不必要的消炎灌注或理疗。",
    sourceIds: ["pelvic-us", "ovarian-cysts"],
  },
];

export function GynecologicUltrasoundLab({ detail }) {
  const [topicId, setTopicId] = useState("cyst");
  const cur = GYN_TOPICS.find((t) => t.id === topicId) || GYN_TOPICS[1];

  return (
    <div className="vlab-body">
      <div className="vlab-pills" role="group" aria-label="选择妇科超声常见疑问">
        {GYN_TOPICS.map((t) => (
          <button
            key={t.id}
            type="button"
            aria-pressed={topicId === t.id}
            className={topicId === t.id ? "active" : ""}
            onClick={() => setTopicId(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="vlab-canvas-card">
        <div className="vlab-subhead">妇科超声高频报告词拆解（看清生理波动与需要专科随访的边界）</div>
        <svg className="vlab-svg" viewBox="0 0 600 194" role="img" aria-label="妇科超声常见发现与生理病理区分示意图">
          <rect x="0" y="0" width="600" height="194" rx="12" fill="#f7fbfb" />

          <rect x="20" y="20" width="270" height="122" rx="14" fill="#eef8f7" stroke="#0f766e" strokeWidth="1.8" />
          <text x="36" y="46" className="vlab-box-title" style={{ fontSize: "14px", fill: "#0f766e" }}>{cur.leftTitle}</text>
          <foreignObject x="34" y="56" width="242" height="76">
            <div xmlns="http://www.w3.org/1999/xhtml" style={{ fontSize: "12.5px", lineHeight: 1.6, color: "#334e55" }}>
              {cur.leftNote}
            </div>
          </foreignObject>

          <rect x="310" y="20" width="270" height="122" rx="14" fill="#fff8f1" stroke="#e5b887" strokeWidth="1.8" />
          <text x="326" y="46" className="vlab-box-title" style={{ fontSize: "14px", fill: "#b45309" }}>{cur.rightTitle}</text>
          <foreignObject x="324" y="56" width="242" height="76">
            <div xmlns="http://www.w3.org/1999/xhtml" style={{ fontSize: "12.5px", lineHeight: 1.6, color: "#4b5563" }}>
              {cur.rightNote}
            </div>
          </foreignObject>

          <rect x="20" y="154" width="560" height="26" rx="8" fill="#ffffff" stroke="#dce7ea" />
          <text x="300" y="171" textAnchor="middle" className="vlab-mini-tag active">
            核心要点：{cur.badge} · 复查建议尽量选在月经刚干净后的同一时间窗
          </text>
        </svg>
      </div>

      <div className="vlab-explain" aria-live="polite">
        <div className="vlab-explain-head">
          <b>{cur.label}</b>
          <span>{cur.badge}</span>
        </div>
        <p>
          {cur.summary}
          <Citation ids={cur.sourceIds} references={detail.references} prefix="article-source" />
        </p>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 22. Prostate Ultrasound + PSA Non-Cancer Factors Lab (prostate-check)      */
/* -------------------------------------------------------------------------- */
const PROSTATE_VIEWS = [
  {
    id: "benign",
    label: "前列腺增生与钙化灶",
    highlight: "us",
    headline: "中老年男性超声极常见表现，不等于肿瘤",
    summary: "随着年龄增长，前列腺腺体常会生理性慢慢增大（良性前列腺增生，BPH）；而超声里的「前列腺钙化灶」往往就像过去轻微炎症愈合后留下的小疤痕点，没有症状时通常只需常规随访。",
    sourceIds: ["bph", "prostate-info"],
  },
  {
    id: "psa-noise",
    label: "为什么单次 PSA 升高不等于前列腺癌？",
    highlight: "psa",
    headline: "PSA 是「前列腺组织特有」，不是「癌症特有」",
    summary: "PSA 由正常和异常的前列腺细胞共同产生。良性前列腺增生、前列腺炎、尿路感染、近期剧烈骑行、排精、直肠指检或导尿操作，都可能把血 PSA 短暂推高。因此单次箭头需要排除干扰后复查。",
    sourceIds: ["psa-test", "nci-psa"],
  },
  {
    id: "combo",
    label: "医生怎么组合看超声、PSA 与趋势？",
    highlight: "both",
    headline: "结合游离/总 PSA 比例、纵向增速与专科评估",
    summary: "面对持续偏高的 PSA，泌尿外科医生通常会综合观察总 PSA（tPSA）与游离 PSA（fPSA）比值、历年变化速度、直肠指检与多参数核磁（mpMRI）结果，再审慎决定是否需要穿刺活检。",
    sourceIds: ["nci-psa", "psa-test"],
  },
];

export function ProstateCheckLab({ detail }) {
  const [viewId, setViewId] = useState("psa-noise");
  const cur = PROSTATE_VIEWS.find((v) => v.id === viewId) || PROSTATE_VIEWS[1];

  return (
    <div className="vlab-body">
      <div className="vlab-pills" role="group" aria-label="切换前列腺检查观察角度">
        {PROSTATE_VIEWS.map((v) => (
          <button
            key={v.id}
            type="button"
            aria-pressed={viewId === v.id}
            className={viewId === v.id ? "active" : ""}
            onClick={() => setViewId(v.id)}
          >
            {v.label}
          </button>
        ))}
      </div>

      <div className="vlab-canvas-card">
        <div className="vlab-subhead">超声看「大小与形态」+ 抽血看「PSA 蛋白线索」：为什么容易受良性因素影响</div>
        <svg className="vlab-svg" viewBox="0 0 600 202" role="img" aria-label="前列腺超声形态与血 PSA 非肿瘤干扰因素互补示意图">
          <rect x="0" y="0" width="600" height="202" rx="12" fill="#f7fbfb" />

          {/* Left: Ultrasound */}
          <rect
            x="20"
            y="20"
            width="256"
            height="122"
            rx="14"
            fill={cur.highlight !== "psa" ? "#eef8f7" : "#ffffff"}
            stroke={cur.highlight !== "psa" ? "#0f766e" : "#cfdce0"}
            strokeWidth={cur.highlight !== "psa" ? 2.2 : 1.4}
          />
          <text x="148" y="46" textAnchor="middle" className="vlab-box-title">前列腺超声（形态视角）</text>
          <text x="148" y="70" textAnchor="middle" className="vlab-mini-tag">看腺体大小、增生程度与残余尿</text>
          <rect x="44" y="86" width="96" height="26" rx="13" fill="#ffffff" stroke="#9fd3cd" />
          <text x="92" y="103" textAnchor="middle" className="vlab-mini-tag active">良性增生</text>
          <rect x="152" y="86" width="100" height="26" rx="13" fill="#ffffff" stroke="#9fd3cd" />
          <text x="202" y="103" textAnchor="middle" className="vlab-mini-tag active">常见钙化灶</text>

          {/* Right: PSA */}
          <rect
            x="300"
            y="20"
            width="280"
            height="122"
            rx="14"
            fill={cur.highlight !== "us" ? "#fff8f1" : "#ffffff"}
            stroke={cur.highlight !== "us" ? "#d97706" : "#cfdce0"}
            strokeWidth={cur.highlight !== "us" ? 2.2 : 1.4}
          />
          <text x="440" y="46" textAnchor="middle" className="vlab-box-title">血 PSA 检测（蛋白线索）</text>
          <text x="440" y="68" textAnchor="middle" className="vlab-mini-tag">多种良性情况都会短暂推高 PSA：</text>
          {[
            { x: 316, w: 76, t: "增生 / 炎症" },
            { x: 400, w: 80, t: "骑车 / 排精" },
            { x: 488, w: 76, t: "近期导尿" },
          ].map((chip) => (
            <g key={chip.t}>
              <rect x={chip.x} y="86" width={chip.w} height="26" rx="13" fill="#ffffff" stroke="#f0cca8" />
              <text x={chip.x + chip.w / 2} y="103" textAnchor="middle" className="vlab-mini-tag" style={{ fill: "#b45309" }}>
                {chip.t}
              </text>
            </g>
          ))}

          <rect x="20" y="156" width="560" height="30" rx="9" fill="#ffffff" stroke="#dce7ea" />
          <text x="300" y="175" textAnchor="middle" className="vlab-mini-tag active">
            核心判断原则：{cur.headline}
          </text>
        </svg>
      </div>

      <div className="vlab-explain" aria-live="polite">
        <div className="vlab-explain-head">
          <b>{cur.label}</b>
          <span>抽血查 PSA 前常需遵医嘱避开剧烈骑行与局部操作</span>
        </div>
        <p>
          {cur.summary}
          <Citation ids={cur.sourceIds} references={detail.references} prefix="article-source" />
        </p>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 23. Vitamin D & Ferritin Reserve Lab (vitamin-d-ferritin)                  */
/* -------------------------------------------------------------------------- */
const NUTRIENT_MODES = [
  {
    id: "latent-iron",
    label: "铁蛋白偏低，但血红蛋白还正常？",
    tag: "先动用「仓库库存」，再影响「流动现金」",
    summary: "铁蛋白好比身体存铁的「仓库」，血红蛋白好比正在街上送氧的「流动现金」。缺铁早期，身体会先掏空铁蛋白仓库来保住血红蛋白正常，因此血常规看起来没贫血，人却可能已觉疲惫或掉发——查铁蛋白能更早看见储备见底。",
    sourceIds: ["ferritin-test", "iron-anemia"],
  },
  {
    id: "ferritin-high",
    label: "为什么铁蛋白升高不一定是「铁太多」？",
    tag: "铁蛋白同时也是「炎症急性期反应蛋白」",
    summary: "感冒发烧、脂肪肝、慢性炎症、饮酒或肝细胞受损时，肝脏也会大量释放铁蛋白，导致单次血铁蛋白显著升高。此时不能自行断定铁过载，常需结合肝功能、炎症指标（CRP）与转铁蛋白饱和度一起评估。",
    sourceIds: ["ferritin-test"],
  },
  {
    id: "vit-d",
    label: "维生素 D 为什么查 25(OH)D？",
    tag: "日照合成 + 饮食摄入 → 帮肠道吸收钙",
    summary: "血液中最稳定反映维生素 D 储备的指标是 25-羟维生素 D（25(OH)D）。长期室内办公、过度防晒或日照不足都容易让储备偏低；它像帮肠道打开「钙吸收闸门」的钥匙，与骨骼矿化（骨密度）密切相关，补充剂量应遵医生建议，避免盲目大剂量自补。",
    sourceIds: ["vitd-test", "vitd-info"],
  },
];

export function VitaminDFerritinLab({ detail }) {
  const [modeId, setModeId] = useState("latent-iron");
  const cur = NUTRIENT_MODES.find((m) => m.id === modeId) || NUTRIENT_MODES[0];
  const isVitD = modeId === "vit-d";
  const isHigh = modeId === "ferritin-high";

  return (
    <div className="vlab-body">
      <div className="vlab-pills" role="group" aria-label="切换维生素 D 与铁蛋白视角">
        {NUTRIENT_MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            aria-pressed={modeId === m.id}
            className={modeId === m.id ? "active" : ""}
            onClick={() => setModeId(m.id)}
          >
            {m.label}
          </button>
        ))}
      </div>

      <div className="vlab-canvas-card">
        <div className="vlab-subhead">
          {isVitD ? "维生素 D 储备与钙吸收协同示意" : "铁蛋白「储备仓库」vs 血红蛋白「循环供氧」分工示意"}
        </div>
        <svg className="vlab-svg" viewBox="0 0 600 202" role="img" aria-label="铁蛋白储备与维生素 D 钙吸收原理示意图">
          <rect x="0" y="0" width="600" height="202" rx="12" fill="#f7fbfb" />

          {isVitD ? (
            <g>
              <rect x="20" y="26" width="164" height="110" rx="14" fill="#fff8eb" stroke="#f59e0b" strokeWidth="1.8" />
              <circle cx="102" cy="64" r="18" fill="#fbbf24" />
              <text x="102" y="104" textAnchor="middle" className="vlab-box-title" style={{ fontSize: "13.5px" }}>日照皮肤 + 饮食</text>
              <text x="102" y="124" textAnchor="middle" className="vlab-mini-tag">生成维生素 D 原料</text>

              <line x1="186" y1="81" x2="216" y2="81" stroke="#0f766e" strokeWidth="2.4" strokeDasharray="6 4" className="vlab-dash-right" />
              <path d="M210 75 L220 81 L210 87" fill="none" stroke="#0f766e" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />

              <rect x="222" y="26" width="160" height="110" rx="14" fill="#eef8f7" stroke="#0f766e" strokeWidth="2" />
              <text x="302" y="60" textAnchor="middle" className="vlab-box-title" style={{ fontSize: "14px" }}>25(OH)D 储备</text>
              <text x="302" y="84" textAnchor="middle" className="vlab-mini-tag active">体检抽血测这一项</text>
              <text x="302" y="114" textAnchor="middle" className="vlab-mini-tag">经肝肾活化起效</text>

              <line x1="384" y1="81" x2="414" y2="81" stroke="#0f766e" strokeWidth="2.4" strokeDasharray="6 4" className="vlab-dash-right" />
              <path d="M408 75 L418 81 L408 87" fill="none" stroke="#0f766e" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />

              <rect x="420" y="26" width="160" height="110" rx="14" fill="#ffffff" stroke="#9fd3cd" strokeWidth="1.8" />
              <text x="500" y="60" textAnchor="middle" className="vlab-box-title" style={{ fontSize: "14px" }}>肠道钙吸收 & 骨骼</text>
              <text x="500" y="84" textAnchor="middle" className="vlab-mini-tag">帮助维持血钙与骨矿化</text>
              <text x="500" y="114" textAnchor="middle" className="vlab-mini-tag active">常与骨密度协同关注</text>
            </g>
          ) : (
            <g>
              {/* Iron warehouse */}
              <rect
                x="24"
                y="24"
                width="244"
                height="116"
                rx="14"
                fill={isHigh ? "#fff5f5" : "#fff8eb"}
                stroke={isHigh ? "#e07a73" : "#d97706"}
                strokeWidth="2"
              />
              <text x="146" y="48" textAnchor="middle" className="vlab-box-title">铁蛋白（铁储备仓库）</text>
              <rect x="52" y="64" width="188" height="22" rx="11" fill="#edf3f5" />
              <rect
                x="52"
                y="64"
                width={isHigh ? 172 : 34}
                height="22"
                rx="11"
                fill={isHigh ? "#c1453e" : "#d97706"}
              />
              <text x="146" y="106" textAnchor="middle" className={isHigh ? "vlab-mini-tag warn" : "vlab-mini-tag"} style={{ fill: isHigh ? "#c1453e" : "#b45309", fontWeight: 700 }}>
                {isHigh ? "炎症/脂肪肝也会让读数虚高" : "库存告急：隐性缺铁最早信号"}
              </text>
              <text x="146" y="126" textAnchor="middle" className="vlab-mini-tag">
                {isHigh ? "需结合肝功与炎症指标同看" : "优先调出库存支援红细胞"}
              </text>

              <line x1="272" y1="82" x2="320" y2="82" stroke="#0f766e" strokeWidth="2.4" strokeDasharray="6 4" className="vlab-dash-right" />
              <path d="M314 76 L324 82 L314 88" fill="none" stroke="#0f766e" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />

              {/* Circulating Hb */}
              <rect x="330" y="24" width="246" height="116" rx="14" fill="#eef8f7" stroke="#0f766e" strokeWidth="2" />
              <text x="453" y="48" textAnchor="middle" className="vlab-box-title">血红蛋白（循环现金流）</text>
              <rect x="358" y="64" width="190" height="22" rx="11" fill="#d8eeec" />
              <rect x="358" y="64" width="142" height="22" rx="11" fill="#0f766e" />
              <text x="453" y="106" textAnchor="middle" className="vlab-mini-tag active">
                血常规里看到的 HGB 此时可能仍正常
              </text>
              <text x="453" y="126" textAnchor="middle" className="vlab-mini-tag">
                直到库存耗尽才会明显下降
              </text>
            </g>
          )}

          <rect x="20" y="156" width="560" height="30" rx="9" fill="#ffffff" stroke="#dce7ea" />
          <text x="300" y="175" textAnchor="middle" className="vlab-mini-tag active">
            核心要点：{cur.tag}
          </text>
        </svg>
      </div>

      <div className="vlab-explain" aria-live="polite">
        <div className="vlab-explain-head">
          <b>{cur.label}</b>
          <span>营养素补充须结合检验与医嘱，不建议盲目大剂量自补</span>
        </div>
        <p>
          {cur.summary}
          <Citation ids={cur.sourceIds} references={detail.references} prefix="article-source" />
        </p>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 24. Echocardiography Lab (echocardiography)                                */
/* -------------------------------------------------------------------------- */
const ECHO_MODES = [
  {
    id: "regurg",
    label: "瓣膜轻度反流",
    tag: "健康成人体检中极其常见",
    leftTitle: "正常单向阀门",
    leftNote: "血液向前泵出后瓣叶迅速闭合，彩超偶见极细微渗漏属常见生理现象",
    rightTitle: "孤立轻度反流怎么看？",
    rightNote: "若瓣膜柔软、心腔不大、无胸闷气短，通常按常规体检随访即可",
    summary: "高灵敏度彩色多普勒超声能拍到瓣膜关闭瞬间极其微弱的回流。体检偶然发现的孤立微量或轻度三尖瓣/二尖瓣反流，大多属于生理性关闭渗漏，不能直接等同于严重瓣膜病。",
    sourceIds: ["valve-nhlbi", "echo-medline"],
  },
  {
    id: "lvef",
    label: "射血分数（LVEF）",
    tag: "衡量泵血效率而非 100% 满分",
    leftTitle: "舒张期充盈装血",
    leftNote: "左心室放松接纳来自肺静脉的含氧血，为下一次泵血蓄力",
    rightTitle: "收缩期泵出比例",
    rightNote: "每次收缩只泵出其中一部分比例，腔内本就会留有余血，正常远非 100%",
    summary: "左室射血分数（LVEF）表示每次心跳左心室向外泵出血液占腔内总血量的比例，主要反映收缩挤血力气；即使收缩力正常，也仍要配合舒张功能与心腔大小一起阅读。",
    sourceIds: ["echo-medline", "heart-failure-nhlbi"],
  },
  {
    id: "diastolic",
    label: "左室舒张功能减退",
    tag: "常见于年龄增长与血压背景",
    leftTitle: "年轻柔软心肌",
    leftNote: "收缩结束后快速放松回弹，血液顺畅回流进心室",
    rightTitle: "弹性轻度下降",
    rightNote: "随年龄增长或长期血压偏高，心肌略变僵硬，放松速度稍减慢",
    summary: "单纯超声提示「左室舒张功能减退」在四十岁以上或血压偏高人群中很常见，若日常爬楼活动自如、无浮肿气喘，不应直接等同于心衰，重在管好血压与规律运动。",
    sourceIds: ["heart-failure-nhlbi", "echo-medline"],
  },
];

export function EchoVisualLab({ detail }) {
  const [modeId, setModeId] = useState("regurg");
  const cur = ECHO_MODES.find((m) => m.id === modeId) || ECHO_MODES[0];

  return (
    <div className="vlab-body">
      <div className="vlab-pills" role="group" aria-label="切换心脏彩超核心概念">
        {ECHO_MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            aria-pressed={modeId === m.id}
            className={modeId === m.id ? "active" : ""}
            onClick={() => setModeId(m.id)}
          >
            {m.label}
          </button>
        ))}
      </div>

      <div className="vlab-stage-card">
        <svg viewBox="0 0 600 184" className="vlab-svg" role="img" aria-label={`心脏彩超概念对比：${cur.label}`}>
          <rect x="0" y="0" width="600" height="184" rx="14" fill="#f7fafa" />
          <rect x="20" y="20" width="268" height="114" rx="14" fill="#eef8f7" stroke="#0f766e" strokeWidth="1.8" />
          <text x="154" y="48" textAnchor="middle" className="vlab-box-title">{cur.leftTitle}</text>
          <text x="154" y="76" textAnchor="middle" className="vlab-mini-tag">{cur.leftNote.slice(0, 17)}</text>
          <text x="154" y="96" textAnchor="middle" className="vlab-mini-tag">{cur.leftNote.slice(17)}</text>

          <rect x="312" y="20" width="268" height="114" rx="14" fill="#ffffff" stroke="#d5e4e2" strokeWidth="1.8" />
          <text x="446" y="48" textAnchor="middle" className="vlab-box-title">{cur.rightTitle}</text>
          <text x="446" y="76" textAnchor="middle" className="vlab-mini-tag">{cur.rightNote.slice(0, 17)}</text>
          <text x="446" y="96" textAnchor="middle" className="vlab-mini-tag">{cur.rightNote.slice(17)}</text>

          <rect x="20" y="144" width="560" height="28" rx="8" fill="#ffffff" stroke="#dce7ea" />
          <text x="300" y="162" textAnchor="middle" className="vlab-mini-tag active">
            读报告提示：{cur.tag}
          </text>
        </svg>
      </div>

      <div className="vlab-explain" aria-live="polite">
        <div className="vlab-explain-head">
          <b>{cur.label}</b>
          <span>心脏彩超看结构与血流，与心电图互为补充</span>
        </div>
        <p>
          {cur.summary}
          <Citation ids={cur.sourceIds} references={detail.references} prefix="article-source" />
        </p>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 25. Urinary Ultrasound Lab (urinary-ultrasound)                            */
/* -------------------------------------------------------------------------- */
const URINARY_MODES = [
  {
    id: "cyst",
    label: "单纯性肾囊肿",
    tag: "薄壁清亮小水泡，随年龄常见且多属良性",
    tone: "#0f766e",
    fill: "#eef8f7",
    echoFeature: "无回声圆球 · 边界光滑清晰",
    action: "形态单纯且无症状时多按常规年度超声随访对比",
    summary: "单纯性肾囊肿就像肾脏上长出的小水泡，并不是实性肿瘤，也不同于家族遗传性的多囊肾病。绝大多数体积不大、无分隔无症状者不影响肾功能。",
    sourceIds: ["kidney-cysts-niddk"],
  },
  {
    id: "stone",
    label: "肾结石 / 强回声",
    tag: "矿物质沉积形成固态颗粒，典型伴声影",
    tone: "#b45309",
    fill: "#fff8f0",
    echoFeature: "强回声光团 · 后方常伴声影",
    action: "多饮水并结合尿常规潜血、尿酸与医生评估位置变化",
    summary: "饮水偏少、尿液浓缩易促使矿物质析出形成结晶或结石。静息在肾盏的小结石常无痛感，但若掉入输尿管堵塞通路，则可能引起腰腹绞痛或肾积水。",
    sourceIds: ["kidney-stones-niddk", "ultrasound-medline"],
  },
  {
    id: "hydro",
    label: "肾盂分离与憋尿",
    tag: "轻度分离先排除「检查前憋尿太满」",
    tone: "#3b6e96",
    fill: "#eff5fa",
    echoFeature: "集合系统轻度分离 · 排尿后可复测",
    action: "先核实检查时是否过度憋尿，排空膀胱复查仍存在再排查梗阻",
    summary: "做腹部或盆腔 B 超前大量喝水强忍憋尿，会让膀胱压力一过性回传至肾盂造成轻度分离；排完尿复扫常可消失。持续存在的肾积水则需排查结石或排尿不畅。",
    sourceIds: ["hydronephrosis-medline", "ultrasound-medline"],
  },
];

export function UrinaryUltrasoundLab({ detail }) {
  const [modeId, setModeId] = useState("cyst");
  const cur = URINARY_MODES.find((m) => m.id === modeId) || URINARY_MODES[0];

  return (
    <div className="vlab-body">
      <div className="vlab-pills" role="group" aria-label="切换泌尿系超声常见发现">
        {URINARY_MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            aria-pressed={modeId === m.id}
            className={modeId === m.id ? "active" : ""}
            onClick={() => setModeId(m.id)}
          >
            {m.label}
          </button>
        ))}
      </div>

      <div className="vlab-stage-card">
        <svg viewBox="0 0 600 180" className="vlab-svg" role="img" aria-label={`泌尿系超声常见发现示意：${cur.label}`}>
          <rect x="0" y="0" width="600" height="180" rx="14" fill="#f7fafa" />
          <rect x="20" y="22" width="256" height="106" rx="14" fill={cur.fill} stroke={cur.tone} strokeWidth="2" />
          <text x="148" y="54" textAnchor="middle" className="vlab-box-title">超声影像典型写法</text>
          <text x="148" y="88" textAnchor="middle" style={{ fontSize: "13px", fontWeight: 700, fill: cur.tone }}>
            {cur.echoFeature}
          </text>

          <line x1="282" y1="75" x2="316" y2="75" stroke={cur.tone} strokeWidth="2.2" strokeDasharray="5 4" className="vlab-dash-right" />

          <rect x="324" y="22" width="256" height="106" rx="14" fill="#ffffff" stroke="#d5e4e2" strokeWidth="1.8" />
          <text x="452" y="54" textAnchor="middle" className="vlab-box-title">临床常见思路</text>
          <text x="452" y="84" textAnchor="middle" className="vlab-mini-tag">{cur.action.slice(0, 16)}</text>
          <text x="452" y="104" textAnchor="middle" className="vlab-mini-tag">{cur.action.slice(16)}</text>

          <rect x="20" y="140" width="560" height="28" rx="8" fill="#ffffff" stroke="#dce7ea" />
          <text x="300" y="158" textAnchor="middle" className="vlab-mini-tag active">
            核心要点：{cur.tag}
          </text>
        </svg>
      </div>

      <div className="vlab-explain" aria-live="polite">
        <div className="vlab-explain-head">
          <b>{cur.label}</b>
          <span>建议与肾功能抽血及尿常规结果互相印证</span>
        </div>
        <p>
          {cur.summary}
          <Citation ids={cur.sourceIds} references={detail.references} prefix="article-source" />
        </p>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 26. Homocysteine & hs-CRP Lab (hcy-crp)                                    */
/* -------------------------------------------------------------------------- */
const HCY_MODES = [
  {
    id: "hcy",
    label: "同型半胱氨酸（Hcy）通路",
    tag: "依赖叶酸、维生素 B12 与 B6 协同转化",
    leftTitle: "代谢转化变慢原因",
    leftNote: "深绿蔬菜偏少、吸收不足、吸烟饮酒或肾功减退",
    rightTitle: "正确应对方向",
    rightNote: "核对叶酸与 B12 储备，并与血压血脂综合评估",
    summary: "同型半胱氨酸是蛋白质代谢的中间产物，需要叶酸、维生素 B12 和 B6 帮忙回收转化。单次偏高不直接等于血管病变，常先从营养储备、生活习惯与血压背景综合排查。",
    sourceIds: ["hcy-medline", "b12-medline"],
  },
  {
    id: "crp-acute",
    label: "hs-CRP 遇到感冒 / 牙炎",
    tag: "急性炎症会让读数骤升，此时不能拿来推算心血管风险",
    leftTitle: "常见急性「假警报」",
    leftNote: "感冒嗓子痛、牙周发炎、外伤或超负荷运动",
    rightTitle: "应该怎么核对？",
    rightNote: "等感冒发炎完全恢复平稳后再复查，取平静基线",
    summary: "C 反应蛋白没有「定位能力」，只要身体任何部位有急性炎症，hs-CRP 都会迅速拉高。体检当天若正处于感冒、口腔发炎或肌肉拉伤期，单次偏高大多反映这次急性小毛病。",
    sourceIds: ["hscrp-medline", "crp-medline"],
  },
  {
    id: "crp-base",
    label: "平稳期 hs-CRP 与整体拼图",
    tag: "必须和血压、LDL-C、血糖与吸烟史一起看",
    leftTitle: "平稳期低度炎症信号",
    leftNote: "在无感染状态下可辅助提示血管慢性炎症背景",
    rightTitle: "配角线索不替代三高",
    rightNote: "管好血压、LDL-C、腰围与戒烟始终比单盯指标重要",
    summary: "在身体健康平稳状态下测得的 hs-CRP，可与血压、低密度脂蛋白胆固醇、血糖及颈动脉超声拼成完整心血管风险拼图；两项指标均不能脱离整体单独下诊断。",
    sourceIds: ["hscrp-medline", "heart-tests-nhlbi"],
  },
];

export function HcyCrpLab({ detail }) {
  const [modeId, setModeId] = useState("hcy");
  const cur = HCY_MODES.find((m) => m.id === modeId) || HCY_MODES[0];

  return (
    <div className="vlab-body">
      <div className="vlab-pills" role="group" aria-label="切换同型半胱氨酸与超敏 CRP 场景">
        {HCY_MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            aria-pressed={modeId === m.id}
            className={modeId === m.id ? "active" : ""}
            onClick={() => setModeId(m.id)}
          >
            {m.label}
          </button>
        ))}
      </div>

      <div className="vlab-stage-card">
        <svg viewBox="0 0 600 184" className="vlab-svg" role="img" aria-label={`同型半胱氨酸与超敏 CRP 示意：${cur.label}`}>
          <rect x="0" y="0" width="600" height="184" rx="14" fill="#f7fafa" />
          <rect x="20" y="20" width="268" height="114" rx="14" fill={modeId === "crp-acute" ? "#fff8f0" : "#eef8f7"} stroke={modeId === "crp-acute" ? "#b45309" : "#0f766e"} strokeWidth="1.8" />
          <text x="154" y="48" textAnchor="middle" className="vlab-box-title">{cur.leftTitle}</text>
          <text x="154" y="80" textAnchor="middle" className="vlab-mini-tag">{cur.leftNote.slice(0, 16)}</text>
          <text x="154" y="100" textAnchor="middle" className="vlab-mini-tag">{cur.leftNote.slice(16)}</text>

          <rect x="312" y="20" width="268" height="114" rx="14" fill="#ffffff" stroke="#d5e4e2" strokeWidth="1.8" />
          <text x="446" y="48" textAnchor="middle" className="vlab-box-title">{cur.rightTitle}</text>
          <text x="446" y="80" textAnchor="middle" className="vlab-mini-tag">{cur.rightNote.slice(0, 16)}</text>
          <text x="446" y="100" textAnchor="middle" className="vlab-mini-tag">{cur.rightNote.slice(16)}</text>

          <rect x="20" y="144" width="560" height="28" rx="8" fill="#ffffff" stroke="#dce7ea" />
          <text x="300" y="162" textAnchor="middle" className="vlab-mini-tag active">
            核心判断：{cur.tag}
          </text>
        </svg>
      </div>

      <div className="vlab-explain" aria-live="polite">
        <div className="vlab-explain-head">
          <b>{cur.label}</b>
          <span>心血管补充线索，不替代基础三高管理与临床评估</span>
        </div>
        <p>
          {cur.summary}
          <Citation ids={cur.sourceIds} references={detail.references} prefix="article-source" />
        </p>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 27. Eye & Retinal Fundus Exam Lab (eye-exam)                               */
/* -------------------------------------------------------------------------- */
const EYE_ZONES = [
  {
    id: "iop",
    label: "眼压（IOP）偏高",
    tag: "单次吹气偏高 ≠ 青光眼",
    tone: "#b45309",
    fill: "#fff8f0",
    leftTitle: "常见初筛假性推高",
    leftNote: "喷气瞬间眨眼屏气紧张、角膜天生偏厚",
    rightTitle: "眼科门诊怎么核实？",
    rightNote: "复测眼压 + 视神经杯盘比 + OCT + 视野",
    summary: "非接触气冲眼压计易受紧张挤眼和角膜厚度干扰。单次体检眼压偏高不必直接恐慌青光眼，去医院眼科做整套视神经与视野评估才能定论。",
    sourceIds: ["tonometry-medline", "glaucoma-nei"],
  },
  {
    id: "retina",
    label: "眼底动脉硬化",
    tag: "全身微血管的直观镜子",
    tone: "#0f766e",
    fill: "#eef8f7",
    leftTitle: "眼底照相看什么？",
    leftNote: "活体视网膜微小动静脉管径与交叉走形",
    rightTitle: "拿到提示怎么应对？",
    rightNote: "对照血压、HbA1c 血糖与血脂并定期随访",
    summary: "眼底视网膜动脉轻度硬化在中老年人及血压偏高者中很常见，本身通常不会立刻失明，核心是提醒把血压、血糖和血脂长期控稳。",
    sourceIds: ["bp-eye-medline", "dilated-nei"],
  },
  {
    id: "floaters",
    label: "玻璃体混浊（飞蚊）",
    tag: "稳定多属老化，突发暴增须急诊",
    tone: "#3b6e96",
    fill: "#eff5fa",
    leftTitle: "常见生理性飞蚊",
    leftNote: "长期稳定、数量稀少，看白墙偶有淡丝飘过",
    rightTitle: "必须立刻查眼底信号",
    rightNote: "短期黑影突然暴增 + 闪光感 + 视野黑幕遮挡",
    summary: "随着年龄或高度近视，玻璃体凝胶自然液化产生少量稳定飞蚊大多无需焦虑；但若突发大量黑影伴持续闪光感或视野缺损，须立刻眼科排查视网膜。",
    sourceIds: ["floaters-nei"],
  },
];

export function EyeExamLab({ detail }) {
  const [zoneId, setZoneId] = useState("iop");
  const cur = EYE_ZONES.find((z) => z.id === zoneId) || EYE_ZONES[0];

  return (
    <div className="vlab-body">
      <div className="vlab-pills" role="group" aria-label="切换眼科体检高频发现">
        {EYE_ZONES.map((z) => (
          <button
            key={z.id}
            type="button"
            aria-pressed={zoneId === z.id}
            className={zoneId === z.id ? "active" : ""}
            onClick={() => setZoneId(z.id)}
          >
            {z.label}
          </button>
        ))}
      </div>

      <div className="vlab-stage-card">
        <svg viewBox="0 0 600 184" className="vlab-svg" role="img" aria-label={`眼科与眼底体检概念示意：${cur.label}`}>
          <rect x="0" y="0" width="600" height="184" rx="14" fill="#f7fafa" />
          <rect x="20" y="20" width="268" height="114" rx="14" fill={cur.fill} stroke={cur.tone} strokeWidth="1.8" />
          <text x="154" y="48" textAnchor="middle" className="vlab-box-title">{cur.leftTitle}</text>
          <text x="154" y="84" textAnchor="middle" className="vlab-mini-tag">{cur.leftNote}</text>

          <rect x="312" y="20" width="268" height="114" rx="14" fill="#ffffff" stroke="#d5e4e2" strokeWidth="1.8" />
          <text x="446" y="48" textAnchor="middle" className="vlab-box-title">{cur.rightTitle}</text>
          <text x="446" y="84" textAnchor="middle" className="vlab-mini-tag">{cur.rightNote}</text>

          <rect x="20" y="144" width="560" height="28" rx="8" fill="#ffffff" stroke="#dce7ea" />
          <text x="300" y="162" textAnchor="middle" className="vlab-mini-tag active">
            读报告提示：{cur.tag}
          </text>
        </svg>
      </div>

      <div className="vlab-explain" aria-live="polite">
        <div className="vlab-explain-head">
          <b>{cur.label}</b>
          <span>体检免散瞳照相与气冲眼压属于初筛，复核需以医院眼科为准</span>
        </div>
        <p>
          {cur.summary}
          <Citation ids={cur.sourceIds} references={detail.references} prefix="article-source" />
        </p>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 28. Spirometry & Lung Function Lab (spirometry)                            */
/* -------------------------------------------------------------------------- */
const SPIRO_MODES = [
  {
    id: "effort",
    label: "没吹满 / 漏气（假减退）",
    tag: "最常见体检误差：发力不足易误报「轻度限制性减退」",
    curve: "M76 126 Q142 62 248 92 T388 126",
    stroke: "#b45309",
    badge: "曲线峰值偏矮 · 需核实配合度",
    summary: "肺功能高度依赖受检者深吸气吸满再瞬间爆发吹到底。体检大厅节奏快、没吸满或嘴角漏气，都会把 FVC 和 FEV1 拉低；平时活动不喘者可到呼吸科规范复测。",
    sourceIds: ["lung-func-medline"],
  },
  {
    id: "normal",
    label: "规范配合（气道通畅）",
    tag: "第一秒迅速冲高（FEV1），总容积饱满（FVC）",
    curve: "M76 126 Q128 24 218 68 T460 126",
    stroke: "#0f766e",
    badge: "瞬间达峰 · 呼气平稳顺畅",
    summary: "规范配合下，呼气一开始气流立刻冲到高峰（PEF），第 1 秒就能吹出大部分气体（FEV1/FVC 比例协调），反映支气管通道宽敞且肺弹性良好。",
    sourceIds: ["lung-func-medline", "lung-tests-nhlbi"],
  },
  {
    id: "obstructive",
    label: "气道变窄（呼气变慢）",
    tag: "通道变窄致第一秒吹不快，呼气下降段向内凹陷",
    curve: "M76 126 Q118 68 188 104 Q296 120 448 126",
    stroke: "#c1453e",
    badge: "呼气段凹陷 · 需呼吸科舒张试验评估",
    summary: "长期吸烟或哮喘引起支气管变窄时，总气量未必马上缩小，但第一秒呼出气量（FEV1）与一秒率明显下降，曲线下降段呈向内凹弧；需配合支气管舒张试验由呼吸科评估。",
    sourceIds: ["copd-nhlbi", "asthma-nhlbi"],
  },
];

export function SpirometryLab({ detail }) {
  const [modeId, setModeId] = useState("normal");
  const cur = SPIRO_MODES.find((m) => m.id === modeId) || SPIRO_MODES[1];

  return (
    <div className="vlab-body">
      <div className="vlab-pills" role="group" aria-label="切换肺功能吹气曲线情景">
        {SPIRO_MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            aria-pressed={modeId === m.id}
            className={modeId === m.id ? "active" : ""}
            onClick={() => setModeId(m.id)}
          >
            {m.label}
          </button>
        ))}
      </div>

      <div className="vlab-stage-card">
        <svg viewBox="0 0 560 176" className="vlab-svg" role="img" aria-label={`肺功能流量-容积呼气曲线概念示意：${cur.label}`}>
          <rect x="0" y="0" width="560" height="176" rx="14" fill="#f7fafa" />
          {/* Axes */}
          <line x1="76" y1="22" x2="76" y2="128" stroke="#94a3b8" strokeWidth="1.5" />
          <line x1="76" y1="126" x2="500" y2="126" stroke="#94a3b8" strokeWidth="1.5" />
          <text x="68" y="34" textAnchor="end" className="vlab-mini-tag">流速</text>
          <text x="500" y="142" textAnchor="end" className="vlab-mini-tag">吹出总气量（FVC）→</text>

          {/* Reference dashed normal curve */}
          <path d="M76 126 Q128 24 218 68 T460 126" fill="none" stroke="#cbd5e1" strokeWidth="1.6" strokeDasharray="5 4" />
          {/* Active curve */}
          <path d={cur.curve} fill="none" stroke={cur.stroke} strokeWidth="3" strokeLinecap="round" />

          <rect x="296" y="24" width="236" height="32" rx="9" fill="#ffffff" stroke="#dce7ea" />
          <text x="414" y="44" textAnchor="middle" style={{ fontSize: "12px", fontWeight: 700, fill: cur.stroke }}>
            {cur.badge}
          </text>

          <rect x="20" y="148" width="520" height="22" rx="7" fill="#ffffff" stroke="#dce7ea" />
          <text x="280" y="163" textAnchor="middle" className="vlab-mini-tag active">
            核心判断：{cur.tag}
          </text>
        </svg>
      </div>

      <div className="vlab-explain" aria-live="polite">
        <div className="vlab-explain-head">
          <b>{cur.label}</b>
          <span>肺功能看气道通畅度，与看肺部形态的胸部 CT 互为补充</span>
        </div>
        <p>
          {cur.summary}
          <Citation ids={cur.sourceIds} references={detail.references} prefix="article-source" />
        </p>
      </div>
    </div>
  );
}
