// These rules route questions to educational topics. Only the unmodified
// wording can match an exact finding in a published co-reading snapshot.
export function hasNonPositiveResult(query) {
  const text = String(query ?? "").normalize("NFKC").replace(/\s/g, "");
  return /正常|阴性|未见|未发现|无明显|排除|否认|不伴|不高|不升高|偏低|降低|↓|[(][-−–—][)]|[-−–—](?:$|是什么意思|怎么回事|[?。])/.test(text);
}

export function searchIntent(rawQuery) {
  const input = String(rawQuery ?? "").normalize("NFKC").toLowerCase()
    .replace(/[\s,，。?!！？、：:“”「」]+/g, "");
  const wording = input
    .replace(/^(?:请问|想问一下)/, "")
    .replace(/^(?:为什么|什么是|什么叫)/, "")
    .replace(/^(?:(?:体检报告|体检单|报告|体检)?上?(?:发现了?|查出(?:来)?了?|显示|提示|写着|写的)|(?:体检报告|体检单|报告)上)/, "")
    .replace(/(?:是?什么意思|是什么(?:原因(?:引起的)?)?|的原因|是?怎么回事|怎么理解|怎么看懂?|代表什么|意味着什么|说明什么|为什么会这样|该?怎么办|要紧吗|严重吗|严不严重|有?危险吗|要不要紧|正常吗|有事吗|需要担心吗|要不要复查|需?要复查吗|是(?:不是)?癌(?:症)?吗?)$/, "")
    .replace(/^颈动脉(?:发现|有)斑块$/, "颈动脉斑块");
  // Require both concepts. In particular 非萎缩 contains 萎缩, and
  // 糖化血红蛋白 is one term even when the long form and HbA1c coexist.
  const compare = (sampleId, keyword) => ({ sampleId, keyword, wording });
  const glucose = /糖化|hba1c|a1c/.test(input);
  const asksAboutFasting = /需要?空腹|要空腹|空腹吗|空腹查|空腹测|空腹抽血|空腹做/.test(input);
  const otherGlucose = /餐后|饭后|随机|非空腹|平均血糖|动态血糖|糖耐量|ogtt/.test(input);
  if (glucose && !asksAboutFasting && !otherGlucose && /空腹|fpg|血糖/.test(input.replace(/糖化血糖/g, ""))) {
    return compare("glucose-window", "血糖");
  }
  if (/内中膜|内膜中层|imt/.test(input) && /斑块/.test(input)) {
    return compare("carotid-wall", "颈动脉超声");
  }
  if (/非萎缩|浅表性/.test(input) && /萎缩/.test(input.replace(/非萎缩/g, "")) && /胃/.test(input)) {
    return compare("gastritis-layer", "胃镜");
  }

  let keyword = wording.replace(/^(?:未见(?:明显)?|未发现|无明显)/, "");
  if (/体检|空腹|抽血|验血/.test(input) && /喝水|饮水|吃药|服药|喝白开水/.test(input)) {
    keyword = "空腹抽血";
  } else if (glucose && otherGlucose) {
    keyword = "血糖";
  } else if (glucose && asksAboutFasting) {
    keyword = "糖化血红蛋白";
  } else if (/^尿(?:常规|液检查|检)?(?:中|的)?(?:ob|bld)(?![a-z])/.test(wording)) {
    keyword = "bld";
  } else if (/^尿(?:常规|液检查|检)?(?:中|的)?glu(?![a-z])/.test(wording)) {
    keyword = "尿常规";
  } else if (/^(?:大便|粪便|便)(?:常规|检查)?(?:中|的)?ob(?![a-z])/.test(wording)) {
    keyword = "便潜血";
  } else if (/^颈动脉.*(?:斑块|增厚|狭窄)/.test(keyword)) {
    keyword = "颈动脉超声";
  } else if (/^(?:大便|粪便|便)(?:隐血|潜血)/.test(wording)) {
    keyword = "便潜血";
  } else if (/^(?:慢性)?(?:非?萎缩性|浅表性)?胃炎/.test(wording)) {
    keyword = "胃镜";
  } else if (/^糖化(?:升高|偏高|高|正常)$/.test(wording)) {
    keyword = "糖化血红蛋白";
  } else if (/^(?:空腹)?血糖.*糖尿病|^[高低]血糖/.test(wording)) {
    keyword = "血糖";
  } else if (/^尿酸.*痛风/.test(wording)) {
    keyword = "尿酸";
  } else if (/^肺(?:部)?结节.*(?:肺癌|恶性)/.test(wording)) {
    keyword = "肺结节";
  } else {
    // A direction is useful for finding the test, never for assessing it.
    const base = keyword.replace(/(?:有点|轻度|明显)?(?:偏高|偏低|升高|降低|正常|异常|[弱强]?阳性|阴性|增高|高|低)了?$/, "");
    if (base.length >= 2 && !/^(?:不|未见|没有|无)/.test(base)) keyword = base;
  }
  return { keyword, wording, sampleId: null };
}
