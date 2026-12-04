import React from "react";

// Accessible inline concept diagrams for Co-reading ("体检词共读").
// Every visual distinction is ALSO fully stated in adjacent HTML legend & prose
// so no-image, screen-reader, large-text, and 320px layouts preserve 100% meaning.

const DIAGRAM_META = {
  "glucose-window": {
    title: "时间窗对照示意：空腹血糖（瞬时快照）与糖化血红蛋白（约 2–3 个月平均）",
    caption: "空腹血糖看抽血那一刻的瞬时状态，糖化血红蛋白看过去约 2–3 个月的整体均值。",
    simplification: "图为时间尺度概念示意，横轴不按等比例绘制，也不代表任何具体血糖数值或诊断阈值。",
    legend: [
      { label: "空腹血糖（FPG）", text: "至少 8 小时未进热量后的单点瞬时值，易受近期作息与饮食时间波动影响。" },
      { label: "糖化血红蛋白（HbA1c）", text: "随红细胞存活记录约 2–3 个月的平均血糖，不反映某一次进食的瞬时数字。" },
    ],
  },
  "carotid-wall": {
    title: "颈动脉管壁概念示意：正常三层管壁、内中膜整体增厚与局部斑块隆起",
    caption: "内中膜增厚描述管壁层厚整体变宽，斑块描述局部沉积向管腔隆起，两者均不等同于管腔明显狭窄。",
    simplification: "图为超声管壁结构概念剖面，未按真实毫米比例绘制，不含狭窄百分比分级标准。",
    legend: [
      { label: "内中膜增厚（IMT）", text: "在无斑块的平滑段测量内膜 + 中膜整体厚度，属于层厚变化，未形成局限凸起。" },
      { label: "颈动脉斑块", text: "管壁局部脂质/钙质等沉积并向管腔隆起；血流是否受阻需另看狭窄与流速描述。" },
    ],
  },
  "gastritis-layer": {
    title: "胃黏膜分层与核实示意：慢性非萎缩性胃炎与慢性萎缩性胃炎的区别",
    caption: "关键差别在深层固有腺体是否减少；“萎缩”不是整个胃变小，确诊通常依赖病理活检。",
    simplification: "图为胃黏膜表层与固有腺体分层概念示意，不替代内镜图像或病理分级报告。",
    legend: [
      { label: "慢性非萎缩性胃炎", text: "炎症主要在黏膜浅表层，深层固有腺体数量与形态保持完整（旧称浅表性胃炎）。" },
      { label: "慢性萎缩性胃炎", text: "深层固有腺体数量减少、黏膜层变薄，常需病理活检核实范围及是否伴肠化。" },
    ],
  },
  "renal-cyst": {
    title: "肾脏超声概念示意：单纯性肾囊肿的薄壁液性结构与限定边界",
    caption: "“单纯性”强调壁薄光滑、内含清亮液体的无回声小泡，不能自动等同于未限定或复杂囊肿。",
    simplification: "图为超声回声形态的概念示意，未按真实器官与毫米尺寸比例绘制，不含尺寸处理阈值。",
    legend: [
      { label: "单纯性肾囊肿", text: "边界规整光滑、壁薄、内部为均匀清亮液体的圆泡结构，与遗传性多囊肾病不同。" },
      { label: "须核对限定词", text: "若报告未写“单纯性”，或写有厚壁、分隔、实性成分，不能自动套用本词解释。" },
    ],
  },
  "fobt-method": {
    title: "便潜血检测方法对比示意：免疫化学法（FIT）与传统化学法（gFOBT）",
    caption: "两种方法都在捕捉肉眼不可见的微量血液信号，但抗饮食干扰能力不同，且均不能直接定位病因。",
    simplification: "图为检验原理概念对比，省略具体试剂条带与化学反应细节，不用于判断个人出血来源。",
    legend: [
      { label: "免疫化学法（FIT）", text: "专一识别人血红蛋白结构，一般不受红肉或动物血饮食干扰。" },
      { label: "传统化学法（gFOBT）", text: "对血红素显色，可能受红肉、动物血、部分蔬菜或药物干扰，需看机构采前说明。" },
    ],
  },
};

function GlucoseWindowSvg({ title }) {
  return (
    <svg viewBox="0 0 640 236" role="img" aria-label={title} className="coread-svg">
      <title>{title}</title>
      <desc>上部时间轴展示过去两到三个月由糖化血红蛋白覆盖的连续平均区间，下部展示空腹血糖仅截取抽血前至少8小时空腹的单个瞬间。</desc>
      <rect x="0" y="0" width="640" height="236" rx="12" fill="#F8FAFC" />
      {/* Top track: HbA1c 2-3 months */}
      <text x="28" y="34" fill="#0F172A" fontSize="14" fontWeight="700">糖化血红蛋白（HbA1c）· 约 2–3 个月平均</text>
      <rect x="28" y="46" width="520" height="26" rx="13" fill="#CCFBF1" stroke="#0F766E" strokeWidth="1.6" />
      <path d="M48 59 Q112 49 176 61 T304 56 T432 62 T528 57" fill="none" stroke="#0F766E" strokeWidth="2.4" strokeLinecap="round" />
      <text x="28" y="92" fill="#115E59" fontSize="12" fontWeight="600">覆盖过去约 2–3 个月整体均值（短期高低波动可能被拉平）</text>
      <text x="548" y="92" textAnchor="end" fill="#64748B" fontSize="11.5">抽血当天</text>

      {/* Divider */}
      <line x1="28" y1="112" x2="612" y2="112" stroke="#E2E8F0" strokeDasharray="4 4" />

      {/* Bottom track: Fasting glucose single point */}
      <text x="28" y="140" fill="#0F172A" fontSize="14" fontWeight="700">空腹血糖（FPG）· 抽血当下的瞬时快照</text>
      <line x1="28" y1="172" x2="548" y2="172" stroke="#CBD5E1" strokeWidth="2" />
      <rect x="462" y="158" width="84" height="28" rx="8" fill="#FEF3C7" stroke="#B45309" strokeWidth="1.6" />
      <circle cx="548" cy="172" r="7" fill="#B45309" />
      <text x="504" y="176" textAnchor="middle" fill="#92400E" fontSize="11.5" fontWeight="700">空腹 ≥8h</text>
      <text x="562" y="176" fill="#B45309" fontSize="12.5" fontWeight="700">采样点</text>
      <text x="28" y="208" fill="#64748B" fontSize="12">仅反映安静空腹抽血那一刻，未覆盖前几周变化</text>
    </svg>
  );
}

function CarotidWallSvg({ title }) {
  return (
    <svg viewBox="0 0 640 230" role="img" aria-label={title} className="coread-svg">
      <title>{title}</title>
      <desc>三幅并列纵切面概念图：左为正常光滑三层管壁，中为内中膜均匀变厚但无局部凸起，右为局部斑块向管腔隆起且血流通道仍需另看狭窄与流速。</desc>
      <rect x="0" y="0" width="640" height="230" rx="12" fill="#F8FAFC" />

      {/* Panel 1: Normal */}
      <g transform="translate(20, 20)">
        <rect x="0" y="0" width="186" height="190" rx="10" fill="#FFFFFF" stroke="#E2E8F0" />
        <text x="93" y="26" textAnchor="middle" fill="#475569" fontSize="13" fontWeight="700">1. 平滑管壁参照</text>
        <rect x="18" y="48" width="150" height="14" fill="#CBD5E1" rx="2" />
        <rect x="18" y="62" width="150" height="72" fill="#F0FDFA" />
        <rect x="18" y="134" width="150" height="14" fill="#CBD5E1" rx="2" />
        <line x1="34" y1="98" x2="152" y2="98" stroke="#0F766E" strokeWidth="2.2" />
        <polygon points="152,93 162,98 152,103" fill="#0F766E" />
        <text x="93" y="88" textAnchor="middle" fill="#0F766E" fontSize="11.5">管腔血流通道</text>
        <text x="93" y="172" textAnchor="middle" fill="#64748B" fontSize="11.5">内膜+中膜平整较薄</text>
      </g>

      {/* Panel 2: IMT Thickening */}
      <g transform="translate(227, 20)">
        <rect x="0" y="0" width="186" height="190" rx="10" fill="#FFFFFF" stroke="#0F766E" strokeWidth="1.5" />
        <text x="93" y="26" textAnchor="middle" fill="#0F766E" fontSize="13" fontWeight="700">2. 内中膜增厚（IMT）</text>
        <rect x="18" y="48" width="150" height="24" fill="#99F6E4" rx="2" />
        <rect x="18" y="72" width="150" height="52" fill="#F0FDFA" />
        <rect x="18" y="124" width="150" height="24" fill="#99F6E4" rx="2" />
        <line x1="34" y1="98" x2="152" y2="98" stroke="#0F766E" strokeWidth="2.2" />
        <polygon points="152,93 162,98 152,103" fill="#0F766E" />
        <text x="93" y="64" textAnchor="middle" fill="#115E59" fontSize="11">管壁整体层厚增宽</text>
        <text x="93" y="172" textAnchor="middle" fill="#0F172A" fontSize="11.5">弥漫均匀变厚，无局部凸起</text>
      </g>

      {/* Panel 3: Carotid Plaque */}
      <g transform="translate(434, 20)">
        <rect x="0" y="0" width="186" height="190" rx="10" fill="#FFFFFF" stroke="#B45309" strokeWidth="1.5" />
        <text x="93" y="26" textAnchor="middle" fill="#B45309" fontSize="13" fontWeight="700">3. 颈动脉斑块</text>
        <rect x="18" y="48" width="150" height="16" fill="#CBD5E1" rx="2" />
        <rect x="18" y="64" width="150" height="68" fill="#F0FDFA" />
        <rect x="18" y="132" width="150" height="16" fill="#CBD5E1" rx="2" />
        <path d="M50 132 Q93 92 136 132 Z" fill="#FDE68A" stroke="#B45309" strokeWidth="1.8" />
        <path d="M30 88 Q93 80 152 88" fill="none" stroke="#0F766E" strokeWidth="2.2" />
        <polygon points="152,83 162,88 152,93" fill="#0F766E" />
        <text x="93" y="124" textAnchor="middle" fill="#92400E" fontSize="11" fontWeight="700">局部隆起</text>
        <text x="93" y="172" textAnchor="middle" fill="#0F172A" fontSize="11.5">局限凸入，需另看狭窄与流速</text>
      </g>
    </svg>
  );
}

function GastritisLayerSvg({ title }) {
  return (
    <svg viewBox="0 0 640 240" role="img" aria-label={title} className="coread-svg">
      <title>{title}</title>
      <desc>左右对比图：左为慢性非萎缩性胃炎，浅表层充血但深层固有腺体整齐完整；右为慢性萎缩性胃炎，黏膜变薄且深层固有腺体数量减少；底部注明肉眼胃镜与病理活检分工。</desc>
      <rect x="0" y="0" width="640" height="240" rx="12" fill="#F8FAFC" />

      {/* Left: Non-atrophic */}
      <g transform="translate(22, 16)">
        <rect x="0" y="0" width="286" height="160" rx="10" fill="#FFFFFF" stroke="#0F766E" strokeWidth="1.5" />
        <text x="143" y="24" textAnchor="middle" fill="#0F766E" fontSize="13.5" fontWeight="700">慢性非萎缩性胃炎（旧称浅表性）</text>
        {/* Surface inflammation */}
        <rect x="20" y="38" width="246" height="24" rx="4" fill="#FEF3C7" stroke="#D97706" strokeWidth="1.2" />
        <text x="143" y="54" textAnchor="middle" fill="#92400E" fontSize="11.5" fontWeight="600">表层黏膜：轻度充血 / 炎症</text>
        {/* Intact deep glands */}
        <rect x="20" y="68" width="246" height="58" rx="4" fill="#F0FDFA" stroke="#0F766E" strokeWidth="1.2" />
        {[38, 68, 98, 128, 158, 188, 218, 244].map((x) => (
          <rect key={x} x={x} y="76" width="14" height="42" rx="6" fill="#5EEAD4" stroke="#0F766E" strokeWidth="1" />
        ))}
        <text x="143" y="146" textAnchor="middle" fill="#0F172A" fontSize="11.5">深层固有腺体数量完整，未见萎缩</text>
      </g>

      {/* Right: Atrophic */}
      <g transform="translate(332, 16)">
        <rect x="0" y="0" width="286" height="160" rx="10" fill="#FFFFFF" stroke="#B45309" strokeWidth="1.5" />
        <text x="143" y="24" textAnchor="middle" fill="#B45309" fontSize="13.5" fontWeight="700">慢性萎缩性胃炎（腺体减少）</text>
        {/* Thinned surface */}
        <rect x="20" y="42" width="246" height="20" rx="4" fill="#FDE68A" stroke="#B45309" strokeWidth="1.2" />
        <text x="143" y="56" textAnchor="middle" fill="#92400E" fontSize="11.5" fontWeight="600">黏膜层变薄，表面色泽偏淡</text>
        {/* Sparse glands */}
        <rect x="20" y="68" width="246" height="58" rx="4" fill="#FFFBEB" stroke="#B45309" strokeWidth="1.2" />
        {[46, 118, 206].map((x) => (
          <rect key={x} x={x} y="84" width="14" height="32" rx="6" fill="#FCD34D" stroke="#B45309" strokeWidth="1" />
        ))}
        <text x="143" y="146" textAnchor="middle" fill="#0F172A" fontSize="11.5">深层固有腺体减少（不是整个胃变小）</text>
      </g>

      {/* Bottom verification strip */}
      <rect x="22" y="186" width="596" height="38" rx="8" fill="#FFFFFF" stroke="#CBD5E1" />
      <text x="320" y="209" textAnchor="middle" fill="#0F172A" fontSize="12.5" fontWeight="600">
        核实分工：胃镜肉眼看表面印象 → 取活检送病理在显微镜下确认腺体状态
      </text>
    </svg>
  );
}

function RenalCystSvg({ title }) {
  return (
    <svg viewBox="0 0 640 210" role="img" aria-label={title} className="coread-svg">
      <title>{title}</title>
      <desc>左图展示单纯性肾囊肿的薄壁光滑液性圆泡特征；右图提示若报告未写单纯性或有分隔、厚壁、实性成分时须单独核对，不自动套用。</desc>
      <rect x="0" y="0" width="640" height="210" rx="12" fill="#F8FAFC" />

      <g transform="translate(24, 20)">
        <rect x="0" y="0" width="284" height="170" rx="10" fill="#FFFFFF" stroke="#0F766E" strokeWidth="1.5" />
        <text x="142" y="26" textAnchor="middle" fill="#0F766E" fontSize="13.5" fontWeight="700">单纯性肾囊肿（本词适用）</text>
        <path d="M84 54 C46 54 44 134 86 134 C106 134 114 118 114 106 C114 96 106 94 106 86 C106 76 116 54 84 54 Z" fill="#E2E8F0" stroke="#64748B" strokeWidth="1.5" />
        <circle cx="116" cy="78" r="24" fill="#CCFBF1" stroke="#0F766E" strokeWidth="2" />
        <text x="188" y="72" fill="#0F172A" fontSize="12" fontWeight="600">壁薄、边界光滑</text>
        <text x="188" y="92" fill="#475569" fontSize="11.5">内含清亮液体</text>
        <text x="188" y="112" fill="#475569" fontSize="11.5">超声呈无回声圆泡</text>
        <text x="142" y="154" textAnchor="middle" fill="#64748B" fontSize="11.5">非实心占位，不同于遗传性多囊肾病</text>
      </g>

      <g transform="translate(332, 20)">
        <rect x="0" y="0" width="284" height="170" rx="10" fill="#FFFFFF" stroke="#CBD5E1" strokeDasharray="5 4" />
        <text x="142" y="26" textAnchor="middle" fill="#B45309" fontSize="13.5" fontWeight="700">以下表述不自动归入本词</text>
        <rect x="24" y="48" width="236" height="32" rx="6" fill="#FFFBEB" stroke="#FDE68A" />
        <text x="142" y="68" textAnchor="middle" fill="#92400E" fontSize="12">仅写「肾囊肿」（未注明单纯性）</text>
        <rect x="24" y="90" width="236" height="32" rx="6" fill="#FFFBEB" stroke="#FDE68A" />
        <text x="142" y="110" textAnchor="middle" fill="#92400E" fontSize="12">写明「复杂性 / 伴分隔 / 钙化 / 实性」</text>
        <text x="142" y="152" textAnchor="middle" fill="#475569" fontSize="11.5">请按原报告完整用词请医生核实</text>
      </g>
    </svg>
  );
}

function FobtMethodSvg({ title }) {
  return (
    <svg viewBox="0 0 640 220" role="img" aria-label={title} className="coread-svg">
      <title>{title}</title>
      <desc>对比免疫化学法FIT专一识别人类血红蛋白与传统化学法gFOBT受食物血红素干扰的区别，并注明两者都只捕捉微量出血信号、无法直接定性病因。</desc>
      <rect x="0" y="0" width="640" height="220" rx="12" fill="#F8FAFC" />

      <g transform="translate(24, 18)">
        <rect x="0" y="0" width="284" height="132" rx="10" fill="#FFFFFF" stroke="#0F766E" strokeWidth="1.5" />
        <text x="142" y="26" textAnchor="middle" fill="#0F766E" fontSize="13.5" fontWeight="700">免疫化学法（FIT）</text>
        <rect x="22" y="42" width="240" height="30" rx="6" fill="#F0FDFA" />
        <text x="142" y="61" textAnchor="middle" fill="#115E59" fontSize="12" fontWeight="600">专一识别：人类血红蛋白</text>
        <text x="142" y="96" textAnchor="middle" fill="#0F172A" fontSize="11.5">一般不受红肉、动物血饮食干扰</text>
        <text x="142" y="116" textAnchor="middle" fill="#64748B" fontSize="11.5">更侧重捕捉下消化道微量出血信号</text>
      </g>

      <g transform="translate(332, 18)">
        <rect x="0" y="0" width="284" height="132" rx="10" fill="#FFFFFF" stroke="#B45309" strokeWidth="1.5" />
        <text x="142" y="26" textAnchor="middle" fill="#B45309" fontSize="13.5" fontWeight="700">传统化学法（gFOBT）</text>
        <rect x="22" y="42" width="240" height="30" rx="6" fill="#FFFBEB" />
        <text x="142" y="61" textAnchor="middle" fill="#92400E" fontSize="12" fontWeight="600">显色对象：血红素过氧化物活性</text>
        <text x="142" y="96" textAnchor="middle" fill="#0F172A" fontSize="11.5">易受红肉、动物血、部分药物影响</text>
        <text x="142" y="116" textAnchor="middle" fill="#64748B" fontSize="11.5">需核对本机构采前饮食与忌口提示</text>
      </g>

      <rect x="24" y="164" width="592" height="40" rx="8" fill="#FFFFFF" stroke="#CBD5E1" />
      <text x="320" y="188" textAnchor="middle" fill="#0F172A" fontSize="12.5" fontWeight="600">
        共同边界：阳性 = 检出微量血液信号 ≠ 定位出血部位或确诊某病，也不应自行忽略
      </text>
    </svg>
  );
}

const SVG_RENDERERS = {
  "glucose-window": GlucoseWindowSvg,
  "carotid-wall": CarotidWallSvg,
  "gastritis-layer": GastritisLayerSvg,
  "renal-cyst": RenalCystSvg,
  "fobt-method": FobtMethodSvg,
};

export default function CoReadingDiagram({ diagramKey }) {
  const meta = DIAGRAM_META[diagramKey];
  const Renderer = SVG_RENDERERS[diagramKey];
  if (!meta || !Renderer) return null;

  return (
    <figure className="coread-diagram">
      <div className="coread-diagram-stage">
        <Renderer title={meta.title} />
      </div>
      <figcaption className="coread-diagram-caption">{meta.caption}</figcaption>
      <ul className="coread-diagram-legend">
        {meta.legend.map((item) => (
          <li key={item.label}>
            <b>{item.label}：</b>
            <span>{item.text}</span>
          </li>
        ))}
      </ul>
      <p className="coread-diagram-note">
        <b>图示边界：</b>
        {meta.simplification}
      </p>
    </figure>
  );
}
