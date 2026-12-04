// Co-reading ("体检词共读") domain model, exact-wording guards, governance
// binding, and URL/session state helpers.
// Strictly follows docs/family-brief-plan-2026-12.md:
// - 8 independent foundational terms (one choice = one distinct concept)
// - 3 explicit binary comparisons (auto only when both chosen; opt-in otherwise)
// - No diagnostic thresholds, no blanket reassurance, no clinical triage rules
// - Fail-closed publication & withdrawal binding against live topic snapshots

export const CO_READING_MAX_TERMS = 6;
export const CO_READING_MAX_QUESTIONS = 3;
export const CO_READING_STORAGE_KEY = "zhiyu_coread_draft_v1";

export const CO_READING_NOTICE =
  "这里解释本次所选词的意思，不是完整报告，也没有判断个人病情。请结合原报告建议和医生说明理解。";

export const CO_READING_INTEGRITY_WARNING =
  "链接可能不完整，或其中部分词条已下线修订，以下内容未覆盖原链接的全部项目，请结合原报告核对或请发送者重新确认。";

export const CO_READING_PRIVACY_PROMPT =
  "链接包含本次所选体检词，获得链接的人可阅读，也可能继续转发，建议先确认家人愿意分享。";

export const CO_READING_MATERIALS_REMINDER = [
  {
    id: "original-report",
    title: "完整原报告",
    detail: "带上本次完整体检报告或检查图文单，避免只转述单个结论词而缺少参考区间与附注。",
  },
  {
    id: "past-reports",
    title: "已有的相关既往报告",
    detail: "若手头有往年同项目报告或病理单，可一并带上方便医生对比变化趋势。",
  },
  {
    id: "medication-list",
    title: "可自行准备的常用药清单",
    detail: "记录目前长期服用的处方药、止痛药或补充剂名称，便于医生排除检查干扰或整体评估。",
  },
];

export const CO_READING_TERMS = [
  {
    id: "fasting-glucose-high",
    term: "空腹血糖偏高",
    topicId: "glucose",
    examType: "血液生化检验",
    organ: "血液 · 胰腺与肝脏代谢",
    observing: "观察至少 8 小时未摄入热量时，抽血那一刻血液里的葡萄糖水平。",
    aliases: ["空腹血糖", "FPG", "GLU", "空腹血糖升高", "空腹血糖偏高", "血糖偏高"],
    exactScopeNote: "仅对应报告明确写明「空腹血糖」高于本单参考区间上限的情况；不等同于餐后血糖、随机血糖，也不直接等同于糖尿病或空腹血糖受损诊断。",
    diagramKey: "glucose-window",
    paragraphs: [
      "空腹血糖（FPG）测的是至少 8 小时没有进食含热量食物后、抽血当下的瞬时血糖值，用来反映身体在安静无进食状态下的基础血糖水平。",
      "这一数字只代表采样那一刻的状态，容易受到前一天晚饭时间、是否真正空腹、睡眠不足、情绪紧张、急性生病或剧烈运动等因素的短期波动影响。",
    ],
    cannotConclude:
      "单凭一次报告字面的“空腹血糖偏高”，不能直接确诊糖尿病、空腹血糖受损（IFG）或判断需不需要用药，也不能替代近两三个月的平均血糖表现。",
    doctorContext:
      "医生作个体判断通常还需结合原报告的具体数值与参考区间、抽血前真实空腹与作息情况、糖化血红蛋白或复查结果及个人病史，请结合原报告建议向医生咨询。",
    comparisonId: "glucose-window",
    sourceIds: ["tests", "glucose-test", "lab-results"],
    questionIds: ["q-glucose-diff", "q-glucose-bg", "q-general-past"],
  },
  {
    id: "hba1c-high",
    term: "糖化血红蛋白（HbA1c）升高",
    topicId: "glucose",
    examType: "血液生化检验",
    organ: "血液 · 红细胞血红蛋白",
    observing: "观察红细胞上附着葡萄糖的血红蛋白所占比例，反映过去约 2–3 个月的平均血糖水平。",
    aliases: ["糖化血红蛋白", "HbA1c", "A1C", "糖化升高", "糖化血红蛋白升高", "糖化偏高", "平均血糖"],
    exactScopeNote: "对应报告中糖化血红蛋白（HbA1c / A1C）高于本单参考区间上限的表述；不反映抽血当天一顿饭或一夜的瞬时变化。",
    diagramKey: "glucose-window",
    paragraphs: [
      "血液里的葡萄糖会自然附着在红细胞的血红蛋白上。由于红细胞在血液中大约存活两到三个月，糖化血红蛋白（HbA1c）反映的是过去约 2–3 个月的平均血糖趋势，抽血前一般不受单次进食或空腹与否影响。",
      "因为它是平均值，它和空腹血糖回答的不是同一时间尺度的问题——现实中可能出现空腹血糖正常但 HbA1c 升高，或相反的情况；此外，近期失血、贫血、输血或某些血红蛋白变异也会影响 HbA1c 的读数准确性。",
    ],
    cannotConclude:
      "单凭一次糖化血红蛋白升高，不能自行确诊具体疾病或推断每天的血糖波动幅度，也不能排除红细胞寿命变化等检测干扰因素。",
    doctorContext:
      "医生作个体判断通常还需结合空腹或餐后血糖、血常规（了解红细胞与血红蛋白情况）、既往体检记录与个人背景综合评估，请结合原报告建议向医生咨询。",
    comparisonId: "glucose-window",
    sourceIds: ["a1c", "tests", "lab-results"],
    questionIds: ["q-glucose-diff", "q-glucose-bg", "q-general-past"],
  },
  {
    id: "carotid-imt-thickening",
    term: "颈动脉内中膜增厚",
    topicId: "carotid-ultrasound",
    examType: "血管多普勒超声",
    organ: "颈部大动脉管壁",
    observing: "超声测量颈动脉管壁最内层（内膜）与中间层（中膜）合并后的整体厚度（IMT）是否较常见薄壁状态增厚。",
    aliases: ["内中膜增厚", "IMT", "CIMT", "IMT增厚", "颈动脉内中膜增厚", "颈动脉内膜增厚"],
    exactScopeNote: "仅指管壁层厚整体的弥漫性增厚测量表述，不包含局限性向管腔凸起的颈动脉斑块，也不等同于血管狭窄。",
    diagramKey: "carotid-wall",
    paragraphs: [
      "颈动脉管壁分为内膜、中膜和外膜三层。在颈动脉超声中，内中膜厚度（IMT）测量的是无斑块平滑段上内膜与中膜合并后的层厚，报告写「内中膜增厚」表示这一段管壁整体变厚，尚不代表局部形成了突入管腔的斑块。",
      "管壁层厚随年龄增长可能出现生理性变化，也与长期血压、血脂、血糖、吸烟等血管负荷背景相关；它提供的是管壁早期结构的无创观察线索。",
    ],
    cannotConclude:
      "单凭「颈动脉内中膜增厚」不能判断已经发生血管堵塞、管腔狭窄或中风风险高低，也不直接说明是否需要服药。",
    doctorContext:
      "医生作个体判断通常还需结合超声报告中的血流速度、是否存在伴随斑块，以及血压、血脂（如 LDL-C）、血糖和既往病史整体评估，请结合原报告建议向医生咨询。",
    comparisonId: "carotid-wall",
    sourceIds: ["mannheim-imt", "doppler", "athero-diag"],
    questionIds: ["q-carotid-flow", "q-carotid-factors", "q-general-past"],
  },
  {
    id: "carotid-plaque",
    term: "颈动脉斑块",
    topicId: "carotid-ultrasound",
    examType: "血管多普勒超声",
    organ: "颈部大动脉管壁",
    observing: "观察颈动脉管壁局部是否有脂质、纤维组织或钙质沉积并向管腔局限性隆起。",
    aliases: ["颈动脉斑块", "颈动脉粥样硬化斑块", "动脉斑块", "低回声斑块", "强回声斑块"],
    exactScopeNote: "仅指管壁局部隆起结构，与整体层厚变化的「内中膜增厚」不同；有斑块本身不等于管腔已经明显变窄。",
    diagramKey: "carotid-wall",
    paragraphs: [
      "当脂质、纤维组织或钙质在颈动脉管壁局部聚积、形成局限性增厚或向管腔内隆起时，超声报告会记录为「颈动脉斑块」。它与管壁整体平滑变厚的「内中膜增厚」是不同的超声描述对象。",
      "超声报告通常还会写到斑块的位置、大小、回声特点（如强回声、等回声、低回声或混合回声）以及彩色多普勒测得的血流速度。不同斑块占管腔的比例和内部成分差异很大，单看「斑块」二字无法判断血流是否受阻。",
    ],
    cannotConclude:
      "单凭「颈动脉斑块」四个字，不能判断血管是否已经明显狭窄、斑块是否稳定，也不能据此自行推断个人卒中风险或决定用药。",
    doctorContext:
      "医生作个体判断通常还需结合报告中管腔狭窄与血流速度描述、斑块回声与表面形态，以及同一份报告里的血压、血脂、血糖和既往病史综合分析，请结合原报告建议向医生咨询。",
    comparisonId: "carotid-wall",
    sourceIds: ["mannheim-imt", "carotid", "carotid-ency", "athero"],
    questionIds: ["q-carotid-flow", "q-carotid-factors", "q-general-past"],
  },
  {
    id: "chronic-non-atrophic-gastritis",
    term: "慢性非萎缩性胃炎",
    topicId: "gi-endoscopy",
    examType: "胃镜 / 病理报告",
    organ: "胃黏膜表层",
    observing: "描述胃黏膜表层存在慢性炎症表现，但深层负责分泌胃液的固有腺体未见减少或萎缩。",
    aliases: ["非萎缩性胃炎", "慢性非萎缩性胃炎", "浅表性胃炎", "慢性浅表性胃炎"],
    exactScopeNote: "保留「非萎缩性」限定（旧称浅表性胃炎）；不自动包含糜烂、溃疡、伴胆汁反流或其他胃炎修饰词。",
    diagramKey: "gastritis-layer",
    paragraphs: [
      "慢性非萎缩性胃炎（旧称慢性浅表性胃炎）指炎症主要停留在胃黏膜浅表层，胃镜下常见黏膜充血、水肿或红白相间（以红为主），而深层的固有腺体数量和结构保持完整，没有发生腺体萎缩。",
      "内镜初步报告记录的是医生肉眼直视黏膜表面的形态印象；如果同时取了胃黏膜活检送病理检查，显微镜下对炎症程度与深层腺体状态的观察才是区分非萎缩性与萎缩性的最终核实依据。",
    ],
    cannotConclude:
      "单凭「慢性非萎缩性胃炎」不能确定是否存在幽门螺杆菌感染、是否合并其他胃部问题，也不能代替正式病理报告或决定是否需要长期服药。",
    doctorContext:
      "医生作个体判断通常还需结合是否伴有上腹不适等症状、幽门螺杆菌检测结果、报告中的伴随描述以及正式病理单综合说明，请结合原报告建议向医生咨询。",
    comparisonId: "gastritis-layer",
    sourceIds: ["msd-gastritis-home", "msd-gastritis-pro", "gastritis", "upper-gi"],
    questionIds: ["q-gastritis-biopsy", "q-gastritis-hp", "q-general-past"],
  },
  {
    id: "chronic-atrophic-gastritis",
    term: "慢性萎缩性胃炎",
    topicId: "gi-endoscopy",
    examType: "胃镜 / 病理报告",
    organ: "胃黏膜固有腺体",
    observing: "描述胃黏膜不仅有慢性炎症，还伴有深层固有腺体数量减少或变薄（并非指整个胃袋缩小）。",
    aliases: ["萎缩性胃炎", "慢性萎缩性胃炎", "胃黏膜萎缩"],
    exactScopeNote: "特指胃黏膜固有腺体减少/萎缩的病理或内镜描述，不能与「慢性非萎缩性胃炎」混用，具体范围与程度须核对病理报告。",
    diagramKey: "gastritis-layer",
    paragraphs: [
      "「慢性萎缩性胃炎」中的“萎缩”不是指整个胃的体积变小，而是指胃黏膜里原本负责分泌胃液的固有腺体数量减少、黏膜层变薄，部分情况下显微镜下还可能记录到肠上皮化生等伴随改变。",
      "胃镜下黏膜变薄、色泽偏淡或血管透见可提示萎缩可能，但由于肉眼判断与显微镜表现并不总是完全一致，医学上通常需要结合胃镜下活检的正式病理报告来核实是否存在萎缩、累及部位以及伴随特征。",
    ],
    cannotConclude:
      "单凭报告里的「慢性萎缩性胃炎」这一名称，既不能直接等同于胃癌，也不能在缺乏病理分级和病因信息的情况下自行确定随访周期或用药方案。",
    doctorContext:
      "医生作个体判断通常还需核对正式病理切片报告（是否伴肠化或异型增生）、萎缩分布部位、幽门螺杆菌状态以及个人与家族病史，请结合原报告建议向医生咨询。",
    comparisonId: "gastritis-layer",
    sourceIds: ["msd-gastritis-home", "msd-gastritis-pro", "gastritis", "upper-gi"],
    questionIds: ["q-gastritis-biopsy", "q-gastritis-hp", "q-general-past"],
  },
  {
    id: "simple-renal-cyst",
    term: "单纯性肾囊肿",
    topicId: "urinary-ultrasound",
    examType: "腹部 / 泌尿系超声",
    organ: "肾脏",
    observing: "观察肾脏表面或内部呈现壁薄、边界光滑、内含清亮液体的圆形无回声小囊泡结构。",
    aliases: ["单纯性肾囊肿", "左肾单纯性囊肿", "右肾单纯性囊肿", "双肾单纯性囊肿"],
    exactScopeNote: "「单纯性」是关键超声限定；如果报告只写「肾囊肿」或写明「复杂性囊肿」「伴分隔/钙化/实性成分」，不能直接归入本词。",
    diagramKey: "renal-cyst",
    paragraphs: [
      "在超声检查中，单纯性肾囊肿指的是肾脏上壁薄光滑、内部透声良好、装着清亮液体的圆球状液性小泡，而非实心肿块。它与具有家族遗传背景、双肾布满大量囊肿的「多囊肾病」是不同的概念。",
      "读这类超声描述时，限定词「单纯性」本身很关键——它说明超声下未见明显厚壁、分隔或实性结节等复杂结构线索；此外，报告里通常还会记录囊肿的大小、数量与所在位置。",
    ],
    cannotConclude:
      "单凭「单纯性肾囊肿」这一表述，不能自动覆盖未写明「单纯性」的其他肾囊性描述，也不能单靠名称判断其尺寸变化、是否压迫周围结构或复查间隔。",
    doctorContext:
      "医生作个体判断通常还需结合原超声报告的具体尺寸与形态细节、既往历年超声对比、尿常规及血肌酐等肾功能项目综合说明，请结合原报告建议向医生咨询。",
    comparisonId: null,
    sourceIds: ["kidney-cysts-niddk", "ultrasound-medline"],
    questionIds: ["q-cyst-detail", "q-general-past"],
  },
  {
    id: "fobt-positive",
    term: "便潜血阳性",
    topicId: "stool-fobt",
    examType: "粪便化验",
    organ: "消化道（采样线索）",
    observing: "在肉眼看不出红色的粪便样本里，检测到极微量的血液成分信号。",
    aliases: ["便潜血阳性", "大便潜血阳性", "粪便隐血阳性", "便隐血阳性", "FOBT阳性", "FIT阳性", "OB阳性"],
    exactScopeNote: "仅表示本次样本检出微量血液信号；不同检测方法（免疫法 FIT 与化学法 gFOBT）的干扰因素不同，需核对原报告方法说明。",
    diagramKey: "fobt-method",
    paragraphs: [
      "「潜血」（又称隐血）指混在粪便中、量少到肉眼看不见的血液成分。便潜血阳性说明这份样本触发了血液信号检测，但化验本身既不能指出血液来自消化道哪一段，也不能区分背后是什么原因。",
      "常见检测分为两类：免疫化学法（FIT）专门识别人类血红蛋白，一般不受饮食里的动物血或红肉干扰；传统化学法（gFOBT）通过血红素化学显色，可能受到红肉、动物血、部分蔬菜或药物影响。不同原因（如痔疮、消化道黏膜炎症、息肉或其他病变）都可能引起阳性。",
    ],
    cannotConclude:
      "单凭「便潜血阳性」既不能直接确诊某一种具体疾病（例如肿瘤），也绝不能因为“不能确诊”而自行当作无需处理或简单归咎于痔疮而忽略进一步核实。",
    doctorContext:
      "医生作个体判断通常还需核对本次采用的是免疫法还是化学法、采样前饮食/经期/用药情况、血常规以及个人年龄与病史，请务必结合原报告建议向医生咨询后续评估方式。",
    comparisonId: null,
    sourceIds: ["fobt", "guaiac", "crc-screen"],
    questionIds: ["q-fobt-method", "q-fobt-factors", "q-general-past"],
  },
];

export const CO_READING_COMPARISONS = [
  {
    id: "glucose-window",
    title: "概念对照：空腹血糖偏高 vs 糖化血红蛋白（HbA1c）升高",
    termIds: ["fasting-glucose-high", "hba1c-high"],
    diagramKey: "glucose-window",
    summary: "两者看的都是血糖，但覆盖的时间范围完全不同——一个是采样当下的瞬时快照，一个是过去约 2–3 个月的平均水平。",
    rows: [
      {
        dimension: "观察时间窗",
        left: "至少 8 小时未摄入热量后，抽血那一刻的瞬时血糖。",
        right: "随红细胞存留记录的过去约 2–3 个月平均血糖水平。",
      },
      {
        dimension: "常见短期干扰",
        left: "受前晚进食时间、是否真空腹、熬夜、应激或短期生病影响较大。",
        right: "一般不受抽血前单餐影响，但可能受贫血、近期失血、输血或血红蛋白变异干扰。",
      },
      {
        dimension: "为什么可能一高一正常",
        left: "可能反映清晨或抽血前短期波动，而近两三个月整体均值尚在区间内。",
        right: "可能反映餐后或其他时段血糖偏高拉高了均值，而空腹这一刻刚好落在区间内。",
      },
    ],
    boundaryNote: "本对照用于解释两项检查的时间尺度分工，不用于推断个人诊断名称或调整饮食与用药方案。",
    topicId: "glucose",
    sourceIds: ["tests", "a1c", "glucose-test"],
  },
  {
    id: "carotid-wall",
    title: "概念对照：颈动脉内中膜增厚 vs 颈动脉斑块",
    termIds: ["carotid-imt-thickening", "carotid-plaque"],
    diagramKey: "carotid-wall",
    summary: "两者都在描述颈动脉管壁的超声所见，但前者指管壁整体层厚变宽，后者指局部沉积向管腔隆起。",
    rows: [
      {
        dimension: "超声观察形态",
        left: "在无斑块的平滑管壁段测量内膜与中膜合并厚度（IMT），表现为整体层厚增宽。",
        right: "管壁局部形成局限性增厚或向管腔内隆起的结构，可伴不同回声特征。",
      },
      {
        dimension: "是否等同于血管狭窄",
        left: "不等同。仅描述管壁层厚，不直接表示血流通道变窄。",
        right: "不等同。是否存在管腔狭窄及狭窄程度，需另看管腔比例与多普勒血流速度。",
      },
      {
        dimension: "读报告时的关注重点",
        left: "关注是否为早期管壁变化，并结合血压、血脂、血糖等整体代谢背景。",
        right: "除代谢背景外，还需结合报告里斑块的位置、大小、回声特点与血流是否通畅。",
      },
    ],
    boundaryNote: "本对照仅解释超声术语的形态区别，不代表个人风险分层，也不作为是否需要服药的依据。",
    topicId: "carotid-ultrasound",
    sourceIds: ["mannheim-imt", "doppler", "carotid", "athero"],
  },
  {
    id: "gastritis-layer",
    title: "概念对照：慢性非萎缩性胃炎 vs 慢性萎缩性胃炎",
    termIds: ["chronic-non-atrophic-gastritis", "chronic-atrophic-gastritis"],
    diagramKey: "gastritis-layer",
    summary: "核心差别在于胃黏膜深层的固有腺体有没有减少，且最终区分通常依赖胃镜下的病理活检而非单凭肉眼名称。",
    rows: [
      {
        dimension: "黏膜深浅与腺体状态",
        left: "炎症停留在黏膜表层，深层固有腺体数量和结构完整（旧称浅表性胃炎）。",
        right: "除慢性炎症外，还伴有深层固有腺体数量减少或黏膜变薄（不是整个胃变小）。",
      },
      {
        dimension: "胃镜肉眼 vs 病理活检",
        left: "胃镜下多见充血水肿等表层改变；若取了活检，需看病理确认无深层萎缩。",
        right: "胃镜下可见黏膜变薄、色淡或血管透见，但确诊萎缩及是否伴肠化需以正式病理报告为准。",
      },
      {
        dimension: "不可混用的原因",
        left: "不能自动归并糜烂、溃疡或其他胃炎限定词。",
        right: "关注重点与随访沟通内容不同于单纯表层炎症，不能沿用非萎缩性胃炎的说法。",
      },
    ],
    boundaryNote: "本对照用于理清两类常见报告名称的定义边界与活检作用，不代替消化科医生结合病理单作出的个体评估。",
    topicId: "gi-endoscopy",
    sourceIds: ["msd-gastritis-home", "msd-gastritis-pro", "gastritis", "upper-gi"],
  },
];

export const CO_READING_SAMPLES = [
  {
    id: "glucose-window",
    comparisonId: "glucose-window",
    title: "血糖时间窗对照：空腹血糖偏高 vs 糖化血红蛋白升高",
    subtitle: "为什么空腹正常、糖化却高，或者空腹高、糖化正常？",
    termIds: ["fasting-glucose-high", "hba1c-high"],
    questionIds: ["q-glucose-diff", "q-glucose-bg"],
  },
  {
    id: "carotid-wall",
    comparisonId: "carotid-wall",
    title: "颈动脉管壁对照：内中膜增厚 vs 颈动脉斑块",
    subtitle: "同样写在颈动脉超声报告里，整体层厚变化和局部斑块有什么区别？",
    termIds: ["carotid-imt-thickening", "carotid-plaque"],
    questionIds: ["q-carotid-flow", "q-carotid-factors"],
  },
  {
    id: "gastritis-layer",
    comparisonId: "gastritis-layer",
    title: "胃镜常见词对照：慢性非萎缩性胃炎 vs 慢性萎缩性胃炎",
    subtitle: "“萎缩”不是胃变小，胃镜看到的印象和活检病理分别起什么作用？",
    termIds: ["chronic-non-atrophic-gastritis", "chronic-atrophic-gastritis"],
    questionIds: ["q-gastritis-biopsy", "q-gastritis-hp"],
  },
];

export const CO_READING_QUESTIONS = [
  {
    id: "q-glucose-diff",
    text: "空腹血糖和糖化血红蛋白出现不同步的结果，结合我的情况还需要看哪些背景？",
    termIds: ["fasting-glucose-high", "hba1c-high"],
  },
  {
    id: "q-glucose-bg",
    text: "这次采样前的空腹时长、作息或血常规情况，有没有可能影响这一项读数？",
    termIds: ["fasting-glucose-high", "hba1c-high"],
  },
  {
    id: "q-carotid-flow",
    text: "这份颈动脉超声里，管腔是否通畅、血流速度和形态描述具体提示什么？",
    termIds: ["carotid-imt-thickening", "carotid-plaque"],
  },
  {
    id: "q-carotid-factors",
    text: "结合我同一份报告里的血压、血脂和血糖记录，需要重点关注哪些风险背景？",
    termIds: ["carotid-imt-thickening", "carotid-plaque"],
  },
  {
    id: "q-gastritis-biopsy",
    text: "这份报告属于内镜初步印象还是已经结合了病理活检，还需不需要等病理单核实？",
    termIds: ["chronic-non-atrophic-gastritis", "chronic-atrophic-gastritis"],
  },
  {
    id: "q-gastritis-hp",
    text: "结合我的胃镜描述，是否需要对照幽门螺杆菌检测或明确下一次复查安排？",
    termIds: ["chronic-non-atrophic-gastritis", "chronic-atrophic-gastritis"],
  },
  {
    id: "q-cyst-detail",
    text: "报告里的肾囊肿形态描述和尺寸，对照我往年的超声记录有没有明显变化？",
    termIds: ["simple-renal-cyst"],
  },
  {
    id: "q-fobt-method",
    text: "这次便潜血阳性采用的是免疫法还是化学法，后续应怎样评估，原报告有没有明确安排？",
    termIds: ["fobt-positive"],
  },
  {
    id: "q-fobt-factors",
    text: "结合我采样前的饮食、用药和病史，医生建议下一步怎样核实出血来源？",
    termIds: ["fobt-positive"],
  },
  {
    id: "q-general-past",
    text: "报告中的这个表述，需要结合哪些既往检查资料才能解释得更清楚？",
    termIds: CO_READING_TERMS.map((item) => item.id),
  },
];

// Explicit exact-wording guards per §3.2: never auto-complete qualifiers
// that do not appear in the user's report.
export const CO_READING_AMBIGUOUS_HINTS = [
  {
    triggers: ["肾囊肿", "囊肿"],
    excludeExact: ["单纯性肾囊肿", "左肾单纯性囊肿", "右肾单纯性囊肿", "双肾单纯性囊肿"],
    title: "请核对报告原文是否写明「单纯性」",
    message:
      "如果报告只写「肾囊肿」或写有「复杂性囊肿 / 伴分隔 / 实性成分」，不能直接当作「单纯性肾囊肿」加入共读。请先回看原报告用词再决定是否勾选。",
    candidateIds: ["simple-renal-cyst"],
  },
  {
    triggers: ["血糖", "血糖高", "高血糖"],
    excludeExact: ["空腹血糖偏高", "糖化血红蛋白（hba1c）升高", "糖化血红蛋白升高"],
    title: "请核对报告写的是哪种血糖项目",
    message:
      "报告中的「血糖」可能是空腹血糖、餐后血糖、随机血糖或糖化血红蛋白，不同项目时间窗不同，不能自动替代。请核对原报告后精确选择对应项。",
    candidateIds: ["fasting-glucose-high", "hba1c-high"],
  },
  {
    triggers: ["胃炎", "慢性胃炎", "胃镜"],
    excludeExact: ["慢性非萎缩性胃炎", "慢性萎缩性胃炎"],
    title: "请核对报告写的是「非萎缩性」还是「萎缩性」",
    message:
      "两类胃炎的黏膜深浅和后续沟通重点不同，不能混用。若报告写「浅表性胃炎」，旧称对应「慢性非萎缩性胃炎」；若写有糜烂、溃疡或伴其他修饰，请结合原专题阅读。",
    candidateIds: ["chronic-non-atrophic-gastritis", "chronic-atrophic-gastritis"],
  },
  {
    triggers: ["颈动脉", "动脉硬化", "颈部超声"],
    excludeExact: ["颈动脉内中膜增厚", "颈动脉斑块"],
    title: "请核对报告写的是「内中膜增厚」还是「斑块」",
    message:
      "「内中膜增厚」指管壁整体层厚变宽，「颈动脉斑块」指局部向管腔隆起，不能默认合并为一个选项。请按原报告逐项勾选。",
    candidateIds: ["carotid-imt-thickening", "carotid-plaque"],
  },
];

export const CO_READING_TERM_MAP = new Map(CO_READING_TERMS.map((item) => [item.id, item]));
export const CO_READING_COMPARISON_MAP = new Map(CO_READING_COMPARISONS.map((item) => [item.id, item]));
export const CO_READING_QUESTION_MAP = new Map(CO_READING_QUESTIONS.map((item) => [item.id, item]));
export const CO_READING_SAMPLE_MAP = new Map(CO_READING_SAMPLES.map((item) => [item.id, item]));

function normalizeQuery(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[\u3000\s\-_/()（）]+/g, "");
}

export function coReadingTermsByTopic(topicId) {
  return CO_READING_TERMS.filter((item) => item.topicId === topicId);
}

export function candidateQuestionsForTerms(termIds = []) {
  const idSet = new Set(termIds);
  if (!idSet.size) return [];
  const seen = new Set();
  const list = [];
  for (const q of CO_READING_QUESTIONS) {
    if (seen.has(q.id)) continue;
    if (q.termIds.some((tid) => idSet.has(tid))) {
      seen.add(q.id);
      list.push(q);
    }
  }
  return list;
}

export function searchCoReadingTerms(rawQuery) {
  const trimmed = String(rawQuery || "").trim();
  const norm = normalizeQuery(trimmed);
  if (!norm) {
    return {
      query: "",
      matches: CO_READING_TERMS,
      ambiguousHints: [],
      unsupported: false,
    };
  }

  const ambiguousHints = CO_READING_AMBIGUOUS_HINTS.filter((hint) => {
    const exactExcluded = hint.excludeExact.some((ex) => normalizeQuery(ex) === norm);
    if (exactExcluded) return false;
    return hint.triggers.some((t) => {
      const nt = normalizeQuery(t);
      return norm === nt || (norm.length >= 2 && (norm.includes(nt) || nt.includes(norm)));
    });
  });

  const matches = CO_READING_TERMS.filter((item) => {
    const haystack = [item.term, item.examType, item.organ, ...item.aliases];
    return haystack.some((entry) => {
      const ne = normalizeQuery(entry);
      return ne.includes(norm) || (ne.length >= 2 && norm.includes(ne));
    });
  });

  return {
    query: trimmed,
    matches,
    ambiguousHints,
    unsupported: matches.length === 0,
  };
}

function splitCsv(raw) {
  if (typeof raw !== "string") return [];
  const trimmed = raw.trim();
  if (!trimmed) return [];
  return trimmed.split(",").map((part) => part.trim());
}

export function parseCoReadingParams(searchInput = "") {
  const params =
    searchInput instanceof URLSearchParams
      ? searchInput
      : new URLSearchParams(typeof searchInput === "string" ? searchInput.replace(/^\?/, "") : "");

  const rawSample = (params.get("sample") || "").trim();
  const hasSampleParam = params.has("sample");
  const sample = rawSample ? CO_READING_SAMPLE_MAP.get(rawSample) || null : null;
  const invalidSample = hasSampleParam && !sample;

  const hasTermsParam = params.has("terms");
  const rawTermTokens = splitCsv(params.get("terms") || "");
  const validTerms = [];
  const invalidTermTokens = [];
  const seenTerms = new Set();
  let overflowTruncated = false;

  if (sample) {
    for (const tid of sample.termIds) validTerms.push(tid);
  } else {
    for (const token of rawTermTokens) {
      if (!token) {
        invalidTermTokens.push("(空词项)");
        continue;
      }
      if (!CO_READING_TERM_MAP.has(token)) {
        invalidTermTokens.push(token);
        continue;
      }
      if (seenTerms.has(token)) continue;
      if (validTerms.length >= CO_READING_MAX_TERMS) {
        overflowTruncated = true;
        continue;
      }
      seenTerms.add(token);
      validTerms.push(token);
    }
  }

  const rawCompareTokens = splitCsv(params.get("compare") || "");
  const validCompareIds = [];
  const invalidCompareTokens = [];
  const seenCompare = new Set();
  if (sample) {
    validCompareIds.push(sample.comparisonId);
  } else {
    for (const token of rawCompareTokens) {
      if (!token) {
        invalidCompareTokens.push("(空对照)");
        continue;
      }
      if (!CO_READING_COMPARISON_MAP.has(token)) {
        invalidCompareTokens.push(token);
        continue;
      }
      if (seenCompare.has(token)) continue;
      seenCompare.add(token);
      validCompareIds.push(token);
    }
  }

  const rawQuestionTokens = splitCsv(params.get("q") || "");
  const validQuestionIds = [];
  const invalidQuestionTokens = [];
  const seenQuestions = new Set();
  if (sample) {
    for (const qid of sample.questionIds) validQuestionIds.push(qid);
  } else {
    for (const token of rawQuestionTokens) {
      if (!token) {
        invalidQuestionTokens.push("(空问题)");
        continue;
      }
      if (!CO_READING_QUESTION_MAP.has(token)) {
        invalidQuestionTokens.push(token);
        continue;
      }
      if (seenQuestions.has(token)) continue;
      if (validQuestionIds.length >= CO_READING_MAX_QUESTIONS) {
        overflowTruncated = true;
        continue;
      }
      seenQuestions.add(token);
      validQuestionIds.push(token);
    }
  }

  const hasInvalidTokens =
    invalidSample ||
    invalidTermTokens.length > 0 ||
    invalidCompareTokens.length > 0 ||
    invalidQuestionTokens.length > 0 ||
    overflowTruncated ||
    (hasTermsParam && rawTermTokens.length === 0);

  const isReaderView = Boolean(sample || hasTermsParam);
  const mode = sample ? "sample" : isReaderView ? "share" : "builder";

  return {
    mode,
    sample,
    termIds: validTerms,
    compareIds: validCompareIds,
    questionIds: validQuestionIds,
    invalidTermTokens,
    invalidCompareTokens,
    invalidQuestionTokens,
    overflowTruncated,
    hasInvalidTokens,
  };
}

export function buildCoReadingPath({ termIds = [], compareIds = [], questionIds = [], sampleId = "" } = {}) {
  const params = new URLSearchParams();
  if (sampleId && CO_READING_SAMPLE_MAP.has(sampleId)) {
    params.set("sample", sampleId);
    return `/coread?${params.toString()}`;
  }
  const cleanTerms = [];
  const seenT = new Set();
  for (const id of termIds) {
    if (CO_READING_TERM_MAP.has(id) && !seenT.has(id) && cleanTerms.length < CO_READING_MAX_TERMS) {
      seenT.add(id);
      cleanTerms.push(id);
    }
  }
  if (!cleanTerms.length) return "/coread";
  params.set("terms", cleanTerms.join(","));

  // Only persist optional single-sided comparisons in URL; both-selected comparisons trigger automatically.
  const termSet = new Set(cleanTerms);
  const cleanCompares = [];
  for (const cid of compareIds) {
    const comp = CO_READING_COMPARISON_MAP.get(cid);
    if (!comp) continue;
    const hitCount = comp.termIds.filter((tid) => termSet.has(tid)).length;
    if (hitCount === 1 && !cleanCompares.includes(cid)) {
      cleanCompares.push(cid);
    }
  }
  if (cleanCompares.length) params.set("compare", cleanCompares.join(","));

  const cleanQuestions = [];
  for (const qid of questionIds) {
    if (CO_READING_QUESTION_MAP.has(qid) && !cleanQuestions.includes(qid) && cleanQuestions.length < CO_READING_MAX_QUESTIONS) {
      cleanQuestions.push(qid);
    }
  }
  if (cleanQuestions.length) params.set("q", cleanQuestions.join(","));

  return `/coread?${params.toString()}`;
}

export function requiredTopicIdsForTerms(termIds = []) {
  const set = new Set();
  for (const tid of termIds) {
    const term = CO_READING_TERM_MAP.get(tid);
    if (term) set.add(term.topicId);
  }
  return [...set];
}

// Fail-closed resolver binding co-reading terms to live published topic records.
// - Never renders a term whose backing topic is withdrawn / 404
// - Never silently drops invalid or withdrawn tokens without surfacing an explicit alert
// - Blocks unverified rendering when the catalog cannot be reached
export function resolveCoReadingState({
  params,
  publishedTopicMap,
  catalogStatus = "ready",
}) {
  const parsed = params || parseCoReadingParams("");
  if (catalogStatus === "error") {
    return {
      mode: parsed.mode,
      sample: parsed.sample,
      catalogStatus: "error",
      blockedByCatalogError: true,
      activeTerms: [],
      withdrawnTerms: [],
      comparisons: [],
      optionalComparisons: [],
      selectedQuestions: [],
      hasIntegrityWarning: parsed.hasInvalidTokens,
      invalidTermTokens: parsed.invalidTermTokens,
      overflowTruncated: parsed.overflowTruncated,
    };
  }

  const activeTerms = [];
  const withdrawnTerms = [];

  for (const tid of parsed.termIds) {
    const term = CO_READING_TERM_MAP.get(tid);
    if (!term) continue;
    const topic = publishedTopicMap?.get(term.topicId) || null;
    if (!topic) {
      if (catalogStatus === "ready") {
        withdrawnTerms.push(term);
      }
      continue;
    }
    const refMap = new Map((topic.references || []).map((ref) => [ref.id, ref]));
    const resolvedReferences = term.sourceIds
      .map((sid) => refMap.get(sid))
      .filter(Boolean);
    activeTerms.push({
      ...term,
      topicTitle: topic.title,
      topicVersion: topic.version,
      topicUpdatedAt: topic.updatedAt,
      reviewStatus: topic.reviewStatus || "pending",
      review: topic.review || null,
      sourceCheck: topic.sourceCheck || null,
      demo: Boolean(topic.demo),
      releaseID: topic.releaseID || null,
      references: resolvedReferences,
    });
  }

  const activeTermSet = new Set(activeTerms.map((item) => item.id));
  const optedCompareSet = new Set(parsed.compareIds);
  const comparisons = [];
  const optionalComparisons = [];

  for (const comp of CO_READING_COMPARISONS) {
    const [leftId, rightId] = comp.termIds;
    const hasLeft = activeTermSet.has(leftId);
    const hasRight = activeTermSet.has(rightId);
    if (!hasLeft && !hasRight) continue;
    const topic = publishedTopicMap?.get(comp.topicId) || null;
    if (!topic) continue;

    const refMap = new Map((topic.references || []).map((ref) => [ref.id, ref]));
    const resolvedReferences = comp.sourceIds
      .map((sid) => refMap.get(sid))
      .filter(Boolean);

    const leftTerm = CO_READING_TERM_MAP.get(leftId);
    const rightTerm = CO_READING_TERM_MAP.get(rightId);

    const enriched = {
      ...comp,
      leftTerm,
      rightTerm,
      hasLeft,
      hasRight,
      bothSelected: hasLeft && hasRight,
      referenceOnlyTermId: hasLeft && !hasRight ? rightId : !hasLeft && hasRight ? leftId : null,
      references: resolvedReferences,
    };

    if (enriched.bothSelected || optedCompareSet.has(comp.id)) {
      comparisons.push(enriched);
    } else {
      optionalComparisons.push(enriched);
    }
  }

  const selectedQuestions = parsed.questionIds
    .map((qid) => CO_READING_QUESTION_MAP.get(qid))
    .filter((q) => q && q.termIds.some((tid) => activeTermSet.has(tid)));

  const hasIntegrityWarning =
    parsed.hasInvalidTokens || withdrawnTerms.length > 0;

  return {
    mode: parsed.mode,
    sample: parsed.sample,
    catalogStatus,
    blockedByCatalogError: false,
    activeTerms,
    withdrawnTerms,
    comparisons,
    optionalComparisons,
    selectedQuestions,
    hasIntegrityWarning,
    invalidTermTokens: parsed.invalidTermTokens,
    overflowTruncated: parsed.overflowTruncated,
  };
}

// Session-only staging (§3.1 item 7): NEVER persists to localStorage.
export function loadCoReadingDraft() {
  if (typeof window === "undefined") {
    return { termIds: [], compareIds: [], questionIds: [] };
  }
  try {
    const raw = window.sessionStorage.getItem(CO_READING_STORAGE_KEY);
    if (!raw) return { termIds: [], compareIds: [], questionIds: [] };
    const parsed = JSON.parse(raw);
    const termIds = Array.isArray(parsed?.termIds)
      ? parsed.termIds.filter((id) => CO_READING_TERM_MAP.has(id)).slice(0, CO_READING_MAX_TERMS)
      : [];
    const compareIds = Array.isArray(parsed?.compareIds)
      ? parsed.compareIds.filter((id) => CO_READING_COMPARISON_MAP.has(id))
      : [];
    const questionIds = Array.isArray(parsed?.questionIds)
      ? parsed.questionIds.filter((id) => CO_READING_QUESTION_MAP.has(id)).slice(0, CO_READING_MAX_QUESTIONS)
      : [];
    return { termIds, compareIds, questionIds };
  } catch {
    return { termIds: [], compareIds: [], questionIds: [] };
  }
}

export function saveCoReadingDraft(draft) {
  if (typeof window === "undefined") return;
  try {
    const clean = {
      termIds: (draft?.termIds || []).filter((id) => CO_READING_TERM_MAP.has(id)).slice(0, CO_READING_MAX_TERMS),
      compareIds: (draft?.compareIds || []).filter((id) => CO_READING_COMPARISON_MAP.has(id)),
      questionIds: (draft?.questionIds || []).filter((id) => CO_READING_QUESTION_MAP.has(id)).slice(0, CO_READING_MAX_QUESTIONS),
    };
    window.sessionStorage.setItem(CO_READING_STORAGE_KEY, JSON.stringify(clean));
  } catch {
    // Ignore storage quota or privacy-mode errors; keep in-memory state working.
  }
}

export function clearCoReadingDraft() {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(CO_READING_STORAGE_KEY);
  } catch {
    // Ignore storage errors.
  }
}
