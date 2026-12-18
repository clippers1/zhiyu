# 知愈 · 让健康变得好懂

> 本文区分本地预览和已上线的 Beta 功能。参阅[产品蓝图](docs/product-blueprint-2026.md)、[体检词共读方案](docs/family-brief-plan-2026-12.md)、[文档导航](docs/README.md)和[媒体与模型署名](docs/reference/media-attribution.md)。

知愈是一个面向普通读者的中文健康科普与体检报告读懂工具站。通过体检指标图文解读、交互式原理图解、人体器官位置图与可追溯的权威参考资料，帮助读者认识身体、看懂体检单上的专业术语。

## 本地预览的查词与共读功能

运行 `npm run dev` 后，可从首页搜索“肺结节严重吗”“ALT 偏高怎么办”“空腹和糖化有什么区别”，分别体验专题优先、指标定位和公开对照图解。输入“OB 阳性”需先区分检查类型，输入“尿常规 OB 阳性”可直接定位到尿潜血。搜索“肾囊肿”会提示核对报告是否写明“单纯性”。

从 `/coread` 可查看 8 个报告词和 3 组对照图解。点“分享本页”只分享当前图解。需要合并时，将词追加到当前标签页的清单，最多整理 6 个词和 3 个咨询问题。点“去整理已选”可直达清单，预览接收者页面后再分享。获得链接的人可以继续转发。正式频道的共读内容随专题版本发布，迁移和核对流程见[内容平台说明](docs/reference/content-platform.md)。

## 本地预览的器官位置与报告对照

在「认识身体」中，器官插图下方直接说明位置。点击「查看人体位置」才加载 3D 模型，支持旋转、点选器官、切换专题和重置视角。设备不支持 WebGL 2 或模型加载失败时，仍可切换器官并阅读位置说明。导览和器官分步图解不加载模型。

首页主推、体检项目目录、站内搜索、词典和器官关联项目都可直达文章里的图解。搜索「磨玻璃结节」可查看三种密度对血管纹理的遮挡差异。搜索「T 值」可对照骨密度的参照人群，搜索「骨小梁」则定位到骨骼微观结构。原有的专题和子项目链接继续保留。

本地内容共 12 个专题、13 组图解。10 组「对照图解」位于报告原词速查下方，3 组「原理图解」随血糖、血脂和骨密度的相关章节展示。立体图采用预渲染 WebP，点开后可用按钮或左右方向键逐张查看，也可整组切换为平面图。立体图未加载完成或有一张加载失败时，整组保留平面图。T 值和 Z 值始终采用分支图。正文无需加载 WebGL。

大多数图解使用 `#article-comparison`，骨小梁图使用 `#article-bone-structure`。原有三篇的 `#article-concept-3d` 链接仍可使用。正式频道的新增图解与直达入口随专题修订发布，详见[内容平台说明](docs/reference/content-platform.md)。

## 已上线的 Beta 功能

当前版本：`0.0.1-beta.25`。全站已具备内容后台、版本发布、4 大人群体检专场、体检缩写与结论词速查词典、分享卡片、匿名内容纠错闭环（含凭码查询进度与主动删除）和公开页面服务端渲染；目前包含 **31 个高频体检项目专题、11 篇「身体与日常 / 人群指南」实用长文、6 个器官专题、110 条体检英文缩写与 26 条总检高频结论词**：

- **4 大人群体检专场（首页 2×2 卡片一步直达指南 & `/topics` 图文总览）**：面向真实体检人群——**职场打工人、女性体检专场、帮父母看报告（50+ 中老年）、应酬代谢与加项**——首页点击直接进入对应图文指南（每篇配备 3 张科研线描淡彩章节插图 + 互动原理图解 + 带解读角度的配套指标对照读 + 跨专场一键切换）。
- **31 项高频体检专题**：全部为图文分节长文（科研细线淡彩医学插图 + 前置可检索「报告单逐行速查」子项目面板 + HTML 结构化图例 + 5 条常见问题 + 横向关联指标互跳 + 每篇专属「复诊实用贴士」），其中血常规（12 项）、尿常规（10 项）、肝功能（8 项）、肿瘤标志物（8 项）、心电图（7 项）、血脂（6 项）、甲功（6 项）、肾功能（5 项）均已补齐真实报告逐行子项。
- **11 篇「身体与日常 / 人群实用指南」长文（100% 配备互动原理图解）**：除影像分工、参考区间、空腹喝水吃药、历年对比、白大衣血压等基础通识外，还覆盖**帮父母分拣 20 页中老年体检报告、女性体检与月经周期时间窗、体检套餐理性加项与防癌早筛分工、公司年检/入职体检前 72h 假异常避坑**。
- **长文阅读体验增强**：正文与子项目速查自动识别 110 条词典中的医学缩写并提供**行内悬浮白话释义**；全站科普插图支持**点击全屏放大（Lightbox）**；首页搜索栏支持一键唤起全站即时搜索；文章页内置**顶部阅读进度条与章节快速跳转抽屉**。
- **6 大器官专题**涵盖心、肺、肝、胰腺、肾脏与甲状腺，提供淡彩器官插图、分步讲解和按需加载的人体位置图。
- **读者界面**：采用清爽极简科技医疗风格（纯白与冷灰阶表面、医疗青绿主色、零字体包袱的系统无衬线排版）；首页以「读体检单」为轴，串联「单子怎么读」指南、高频缩写速查与 `/glossary` 缩写与结论词速查入口、指标主推、4 大人群专场直达入口、按项目索引、身体与日常故事与 6 大器官入口。

## 目前可以做什么

- **读体检单（首页 & `/guide`）**：首页主推一篇指标长文（`featured` 优先，否则编号最小者），配该篇同款主图；搜索框直接唤起即时搜索弹窗，下方串联「单子怎么读」、高频报告缩写/发现速查与「缩写与结论词速查」，随后是 4 大人群专场直达入口、按编号排列的项目索引、「身体与日常」长文（支持首页展开全部 11 篇）和器官入口。`/guide` 提供四列结构图、**交互式四步看单流程图**、六个阅读小节与全部 31 项常见报告行名映射。
- **体检缩写与结论词速查（`/glossary`）**：双模式词典，收录 **110 条**高频检验与影像英文缩写（如 `ALT`、`NEUT%`、`MCV`、`RDW`、`MPV`、`GGT`、`eGFR`、`TPOAb`、`LVEF`、`IOP`、`FEV1`、`FVC`、`Hcy`、`hs-CRP`、`TI-RADS`、`BI-RADS` 等）与 **26 条**体检总检高频中文结论词（如钙化灶、单纯性囊肿、二/三尖瓣轻度反流、左室舒张功能减退、眼压偏高、视网膜动脉硬化、玻璃体混浊、肺通气功能轻度减退等），一键直达对应深度专题，并纳入服务端渲染与 `sitemap.xml`。
- **看懂 31 项高频体检项目（`/indicators`）**：涵盖血糖、血压、血脂、血常规、肝功能、肾功能、尿酸、甲状腺功能、尿常规、脂肪肝、甲状腺结节、肺结节、心电图、肿瘤标志物、幽门螺杆菌、颈动脉超声、胆囊超声、乳腺超声（BI-RADS）、便常规与便潜血、骨密度检查、乙肝两对半、胃肠镜检查、宫颈筛查（TCT 与 HPV）、妇科超声、前列腺超声与 PSA、维生素 D 与铁蛋白、心脏彩超、泌尿系超声、同型半胱氨酸与超敏 CRP，以及新增的**眼科与眼底检查（眼压 / 视网膜血管 / 飞蚊症）、肺功能检查（FVC / FEV1 / 气道通气）**。
- **互动原理图解**覆盖 28 项指标和 11 篇长文。另有 3 篇报告对照图解，分别解释肺结节密度与血管纹理、骨密度 T 值和 Z 值的参照人群、颈动脉管壁增厚与局部斑块。
- **器官分步图解**支持点选结构、逐步播放和阅读完整过程，遵循系统的减少动态效果设置。
- **读 7 篇实用日常长文 & 4 组体检场景联读（`/topics`）**：覆盖爬楼心跳、参考区间差异、空腹喝水吃药、熬夜饮酒运动干扰、白大衣血压与家庭自测、B 超/CT/MRI/X 光分工、保留历年旧报告建档，以及 `/topics` 4 组真实体检场景联读。
- **跨类搜索与口语别名**：兼容大小写、全角、空格和连字符差异，内置常见口语词与体检单原话别名；`/indicators` 搜索词同时匹配指标与体检准备/日常长文。
- **追溯来源与匿名纠错闭环**：从正文引用定位到参考资料，查看发布机构、章节定位和来源链接；完整部署下文章与器官页提供无需登录的匿名纠错入口，后台保留纠错审核队列与来源复核待办。
- **分享卡片与每篇专属复诊贴士**：指标、长文与器官支持生成**「简洁入口卡（1080×1440）」与「发给家人 · 大字一图读懂长图（1080×1920，嵌入专题插图 + 三段白话重点 + 二维码）」双模式 PNG**；29 项指标详情页均配备针对该项目的轻量**「复诊实用贴士」**（常见对应科室参考、复查时机与避开干扰、建议携带影像/旧单清单）；支持文章目录直达、大字号本地偏好记忆与三项底部导航的移动端阅读。
- **公开页面服务端渲染、JSON-LD 结构化数据与内容平台**：完整部署直接返回正文 HTML、独立标题、OpenGraph 配图摘要、正式频道 `sitemap.xml` 与 Schema.org `JSON-LD` 结构化数据（`WebSite`、`MedicalWebPage`、`FAQPage`、`DefinedTermSet`、`BreadcrumbList`）；未知或撤回内容返回 404，待核对演示保持 `noindex` 且不输出 SEO 结构化数据。后台采用 Payload CMS 3 + PostgreSQL 16，支持来源管理、知识编辑、来源整理发布、批量知识包发布、版本记录、回滚和撤回；未提供读者账号、收藏同步、App 或小程序客户端。

正式内容 API（`/api/v1`）与待核对演示 API（`/api/demo`）相互独立。基础解剖、生理和术语在逐项核对具体来源、许可、中文表达与示意边界后即可发布，并明确显示“依据来源整理”，不要求独立专业审校。疾病诊疗、个人数值标准、特殊人群与用药方案不在当前产品范围。后台使用及部署见 [内容平台说明](docs/reference/content-platform.md)。

## 内容与素材说明

- **参考来源**：专题包含内容版本、更新时间、来源整理状态和参考资料，来源包括 WHO、NIDDK、NHLBI、NLM / MedlinePlus 等公开权威机构。“依据来源整理”不表示来源机构为知愈背书；各篇状态以页面当前发布版本为准。
- **3D 模型与插图署名**：3D 解剖器官与躯干网格源自 [NIH HuBMAP Human Reference Atlas](https://humanatlas.io/)（CC BY 4.0），经本地离线流水线减面与 Meshopt 压缩后嵌入静态资源；其余插图与图解署名详情见 [媒体与模型署名](docs/reference/media-attribution.md)。
- **医学边界**：内容用于健康科普，不替代医生诊断与个体化建议。当前不提供个人体检报告上传、OCR 或个体化治疗建议；「单子怎么读」与「专项交互图解」仅用于理解报告版面、缩写含义与生理/检查原理，不对任何人的具体数值作医学判断。

## 快速开始

建议使用 Node.js 22 LTS 与 npm。

```sh
npm ci
npm run dev
```

打开终端显示的本地地址，默认端口为 `5173`。

构建并预览生产版本：

```sh
npm run build
npm run preview
```

## 技术与目录

读者界面使用 React 19、Lucide 图标与 Three.js（3D 舞台与解码器通过动态分包按需懒加载，不阻塞首页与普通图文页）；完整站点由 Next.js 16 输出公开 HTML，后台采用 Payload CMS 3 + PostgreSQL 16。Vite 6 保留为离线演示和独立前端开发入口，两种入口复用同一套组件。项目内 JSON 用于离线演示与初始迁移，线上正文来自发布快照，搜索和分页通过 API 完成。

```text
src/
  components/                 页面与交互组件
    three/                    按需加载的 Three.js 人体器官位置图
    ReportComparison.jsx      文章对照图解、原理图解与平面图切换
    ArticleDiagramLink.jsx    直达已发布图解的跨页链接
    IndicatorFlowchart.jsx    26 项体检项目双模式可视化流程图
    IndicatorVisualLab.jsx    28 项指标 + 11 篇日常长文互动图解入口（含 Extra/Story/ExpandedLabs）
    InlineGlossaryText.jsx    正文行内医学缩写悬浮释义
    FigureLightbox.jsx        全站科普插图点击放大（Lightbox）
    VisualLearning.jsx        6 大器官分步图解和静态说明
    Glossary.jsx              体检英文缩写 A–Z 速查词典（/glossary）
    CoReading.jsx             体检词图解、选词清单与分享页（/coread）
    ReportGuide.jsx           「单子怎么读」页面、四步阅读流程图与文章内报告行小条
    FeedbackBox.jsx           匿名内容纠错反馈组件
  services/                   内容访问、路由、词典与筛选分页
    glossary.js               68 条体检英文缩写词库、行内匹配器与检索排序
    report-guide.js           「单子怎么读」的文字、来源与 26 项报告行映射
  hooks.js                    路由与本地阅读偏好
public/
  content/                    专题摘要、正文与参考资料
    indicator/                26 篇体检指标图文长文
    organ/                    6 个器官专题（全部含结构化分节与互动学习配置）
    story/                    7 篇身体与日常实用长文
  media/                      科研细线淡彩 WebP 配图、器官透明底插图与 3D 模型
    comparisons/              11 组自制立体图素材，共 26 张 WebP
    models/                   7 组 Meshopt 压缩 NIH HuBMAP 真实解剖 .glb（共 247.6 KB）
  favicon.svg                 站点图标
scripts/                      内容构建、3D 模型压缩（prepare-3d-models.mjs）、生图与测试脚本
image-service/                内部图片生成服务（gpt-image-2.6，只绑定 127.0.0.1）
backend/                      Next.js 16 + Payload CMS 3 内容后台、公开 SSR、API 与迁移
compose.yaml                  PostgreSQL、CMS 与内部生图服务编排
deploy/                       通用静态与 SSR Nginx 配置示例
docs/                         产品蓝图、体检词共读方案、竞品调研及 reference/ 运维与媒体规范
```

默认使用项目内的静态内容，无需配置环境变量或启动后端。启用内容平台后，可参考 `.env.example` 设置 `VITE_CONTENT_API_BASE_URL=/api/demo` 使用待核对演示集合，或设置为 `/api/v1` 使用正式发布集合。后端启动、账号和迁移说明见 [内容平台说明](docs/reference/content-platform.md)。

## 测试

内容、路由与数据单元测试：

```sh
npm run test:content
npm run test:routes
npm run test:discovery
npm run test:search
npm run test:coread
npm run test:topics
npm run test:share
npm run test:guide
npm run test:glossary
npm run test:seo
npm run test:report-data
npm run test:image-service
```

测试覆盖来源引用、关联内容、A–Z 缩写词典与专题映射、筛选分页、远程接口参数及失败重试，其中一万条合成摘要用于验证分页逻辑，不代表实际内容数量或线上性能保证。

浏览器交互与 3D 冒烟测试需要先启动开发服务（或指定线上/本地 SSR 地址），再在另一终端执行：

```sh
npx playwright install --with-deps chromium
export PLAYWRIGHT_BASE_URL=http://127.0.0.1:5173
npm run test:ui
npm run test:coread-ui
npm run test:3d
npm run test:diagrams
npm run test:learning
npm run test:expansion
npm run test:figure
npm run test:report
node scripts/discovery-smoke.mjs
node scripts/reading-smoke.mjs
node scripts/search-smoke.mjs
node scripts/share-smoke.mjs
node scripts/topics-smoke.mjs
```

覆盖首页与索引、搜索、A–Z 词典、看单流程图、专项交互图解、6 个器官的分步讲解、3D 人体位置图与无 WebGL 降级、12 个专题的 13 组图解、图片加载失败、放大切换、横屏与大字号、来源定位、文章链接与刷新、分页、错误重试及 320–1440px 响应式布局。截图保存到被 Git 忽略的 `artifacts/` 目录。

- `PLAYWRIGHT_BASE_URL` 指向待测试站点，按本地实际端口调整。完整的 `test:coread-ui` 依赖 Vite 静态目录来模拟撤回。针对已导入共读样例的本地 SSR 演示站点，可单独运行 `node scripts/co-reading-business-smoke.mjs`。
- `PLAYWRIGHT_CHROMIUM_EXECUTABLE`：指定本机现有 Chromium 浏览器路径。
- `CONTENT_API_BASE_URL`：API 模式的浏览器测试应设置为对应前缀，例如 `/api/demo`。
- `TEST_SSR=true`：配合 `PLAYWRIGHT_BASE_URL` 针对线上或本地 Next.js SSR 站点执行 `test:3d` 全量验证。

后台提供独立数据库中的权限、来源整理发布、版本切换、回滚与撤回测试，不会向正式数据库写入测试身份或数据。

## 部署

完整站点：从根目录使用 Compose 构建 Next.js + CMS 服务，按 [服务端渲染说明](docs/reference/public-rendering.md) 配置发布集合与反向代理。HTML 不缓存，保证发布、回滚和撤回在下次请求生效；只有正式集合进入 `sitemap.xml`，演示集合保持 `noindex`。

离线演示：将 `npm run build` 生成的 `dist/` 发布到静态托管即可，无需 Node.js 常驻服务，但不具备服务端正文和内容级 404。使用 [静态 Nginx 示例](deploy/nginx.conf.example) 的 History 页面回退；完整站点则使用 [SSR 代理示例](deploy/nginx-ssr.conf.example)，不能继续把公开页面回退到 `index.html`。两种方式均保留旧 Hash 链接兼容，目前按域名根路径部署。

内部图片生成：`compose.yaml` 里的 `imagegen` 服务只绑定 `127.0.0.1`，用 Bearer token 鉴权，生成结果写到 `artifacts/imagegen`；它不进入反向代理，页面上也没有任何调用入口。启用方式与注意事项见 [生成图片](docs/reference/image-generation.md)。

## 参与与后续方向

欢迎通过 Issue 提交问题、体验反馈和内容选题。反馈内容错误时，请提供具体专题、问题描述与可核验的来源；反馈界面问题时，请注明浏览器、设备和复现步骤。提交代码前请运行内容测试与生产构建，交互改动还应运行浏览器测试。

项目尚未选定开源许可证；当前版本不声明 MIT、Apache 等开源授权。

- [当前产品蓝图与文档索引](docs/README.md)
- [媒体与 3D 模型署名](docs/reference/media-attribution.md)
- [版本记录](CHANGELOG.md)
