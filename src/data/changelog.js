/**
 * Calculator-focused release notes (milestone-level).
 * Keep in sync with notable stack ships shown on the marketing changelog.
 */
export const changelogEntries = [
  {
    version: '2.13.1',
    date: '2026-12-31',
    titleEn: 'Readable CRM fields and a wider quotes layout',
    titleZh: 'CRM 字段可读，报价布局加宽',
    highlightsEn: [
      'Notes, search, and date filters use the dark theme so typed text stays readable',
      'CRM admin uses a wider layout; Quotes **Details** sits next to the quote ID',
      'Demo `?admin=1` still works without API secrets',
    ],
    highlightsZh: [
      '备注、搜索与日期筛选使用深色主题，输入内容保持可读',
      'CRM 管理页加宽布局；报价 **详情** 放在报价编号旁',
      '演示 `?admin=1` 仍无需 API 密钥即可使用',
    ],
  },
  {
    version: '2.13.0',
    date: '2026-12-23',
    titleEn: 'CRM quote detail drawer',
    titleZh: 'CRM 报价详情抽屉',
    highlightsEn: [
      'Quotes tab **Details** opens a drawer with the quote fields, notes, linked leads, and that quote’s audit events',
      'Demo `?admin=1` uses seeded audit rows; live mode loads `GET /api/v1/audit?resourceId=` when the token can audit',
      'Lists stay filterable; Escape, Close, or the backdrop dismisses the drawer',
    ],
    highlightsZh: [
      '报价页的 **详情** 打开抽屉，展示报价字段、备注、关联线索与该报价的审计事件',
      '演示 `?admin=1` 使用种子审计；线上模式在令牌具备审计权限时请求 `GET /api/v1/audit?resourceId=`',
      '列表仍可筛选；按 Esc、关闭或点击遮罩可收起抽屉',
    ],
  },
  {
    version: '2.12.2',
    date: '2026-12-20',
    titleEn: 'Portal progress follows API quote status',
    titleZh: '门户进度跟随 API 报价状态',
    highlightsEn: [
      'When a live quote hydrates, milestones and overall progress follow estimator-api status: draft, sent, accepted, or declined',
      'Accepted quotes open as already signed; declined quotes pause progress and hide Accept',
      'Zero-config `?portal=quote` pages keep the previous static/local progress when no API URL is set',
    ],
    highlightsZh: [
      '线上报价回填后，里程碑与整体进度跟随 estimator-api 状态：草稿、已发送、已接受或已拒绝',
      '已接受的报价打开即视为已签署；已拒绝的报价暂停进度并隐藏接受按钮',
      '未配置 API 地址时，零配置 `?portal=quote` 仍保持原先的静态/本地进度',
    ],
  },
  {
    version: '2.12.1',
    date: '2026-12-19',
    titleEn: 'Proposal hydrate coverage for CI',
    titleZh: '提案回填覆盖率补齐 CI',
    highlightsEn: [
      'Adds abort, share-link, and fallback tests so proposal hydrate stays above the coverage gates on Linux CI',
    ],
    highlightsZh: [
      '补上中止、分享链接与回退测试，使提案回填在 Linux CI 上仍高于覆盖率门槛',
    ],
  },
  {
    version: '2.12.0',
    date: '2026-12-19',
    titleEn: 'Proposal hydrate by quote UUID',
    titleZh: '提案页按报价 UUID 回填',
    highlightsEn: [
      'With `VITE_QUOTE_API_URL`, `?proposal=sow&ref=<uuid>` (or `load=`) GETs the saved quote from estimator-api',
      'Shows a Live quote (API) badge; share/portal links can carry only the saved API id; URL params remain the fallback',
      'After Save online copy, Open proposal / portal use `?ref=<api-id>` so the client link stays short',
    ],
    highlightsZh: [
      '配置 `VITE_QUOTE_API_URL` 后，`?proposal=sow&ref=<uuid>`（或 `load=`）从 estimator-api 拉取已保存报价',
      '显示线上报价徽章；分享/门户链接可以只带已保存的 API 编号；失败时回退到链接参数',
      '保存线上副本后，打开提案/门户使用 `?ref=<api-id>`，客户链接保持简短',
    ],
  },
  {
    version: '2.11.0',
    date: '2026-12-19',
    titleEn: 'CRM stays interview-safe when the live API is wired',
    titleZh: '接入线上 API 后 CRM 仍可面试演示',
    highlightsEn: [
      'When VITE_QUOTE_API_URL is set but no Bearer token is saved, ?admin=1 opens the demo pipeline; Use live API or ?live=1 for the live path',
      'Pages builds read VITE_QUOTE_API_URL / VITE_LEAD_API_URL from Actions variables or secrets (empty until a host is live)',
      'Calculator action aria-labels include the visible button text (WCAG label-content-name-mismatch)',
    ],
    highlightsZh: [
      '已设置 VITE_QUOTE_API_URL 但未保存 Bearer 令牌时，?admin=1 打开演示管道；有令牌后可切到线上 API，或用 ?live=1',
      'Pages 构建从 Actions 变量或密钥读取 VITE_QUOTE_API_URL / VITE_LEAD_API_URL（主机上线前保持为空）',
      '计算器操作按钮的 aria-label 包含可见文案（满足 WCAG 标签与名称一致）',
    ],
  },
  {
    version: '2.10.0',
    date: '2026-12-18',
    titleEn: 'CRM project type + date-range filters',
    titleZh: 'CRM 项目类型与日期区间筛选',
    highlightsEn: [
      'Quotes/leads filters: project type and inclusive UTC from/to dates (demo + live API)',
      'Export and list APIs pass the same filters; empty-state copy covers the new filters',
    ],
    highlightsZh: [
      '报价/线索筛选：项目类型与含首尾的 UTC 起止日期（演示 + 线上 API）',
      '导出与列表 API 共用同一套筛选；空态文案覆盖新筛选条件',
    ],
  },
  {
    version: '2.9.0',
    date: '2026-12-15',
    titleEn: 'Client portal live API quote hydrate',
    titleZh: '客户门户线上 API 报价回填',
    highlightsEn: [
      'With `VITE_QUOTE_API_URL`, `?portal=quote&ref=<uuid>` (or `load=`) GETs the saved quote from estimator-api',
      'Shows a Live quote (API) badge; falls back to URL/local params if the fetch fails',
    ],
    highlightsZh: [
      '配置 `VITE_QUOTE_API_URL` 后，`?portal=quote&ref=<uuid>`（或 `load=`）从 estimator-api 拉取已保存报价',
      '显示「线上报价（API）」标记；拉取失败时回退到链接/本地参数',
    ],
  },
  {
    version: '2.8.0',
    date: '2026-12-11',
    titleEn: 'One-click PDF-ready proposal evidence',
    titleZh: '一键下载 PDF 就绪提案证据',
    highlightsEn: [
      'Calculator: Download PDF evidence packs proposal + deposit invoice as print-ready HTML',
      'Proposal: Download PDF-ready file for the active SOW or invoice tab (open → Save as PDF)',
    ],
    highlightsZh: [
      '计算器：一键下载提案 + 定金发票可打印 HTML 证据包',
      '提案页：按当前 SOW/发票页下载 PDF 就绪文件（打开后另存为 PDF）',
    ],
  },
  {
    version: '2.7.27',
    date: '2026-12-11',
    titleEn: 'Stabilize CRM live-copy coverage for CI',
    titleZh: '稳定 CRM 线上文案覆盖率（修 CI）',
    highlightsEn: [
      'Extract `crmLiveCopy` helpers with unit tests so function coverage stays at 100% on CI',
    ],
    highlightsZh: [
      '抽出 `crmLiveCopy` 并加单测，避免 CI 上函数覆盖率偶发跌破 100%',
    ],
  },
  {
    version: '2.7.26',
    date: '2026-12-09',
    titleEn: 'CRM empty states, clearer errors, Retry',
    titleZh: 'CRM 空态、错误文案与重试',
    highlightsEn: [
      'Empty copy for missing token, filters, and failed loads',
      'Maps network / 403 / 5xx errors; Retry button next to the alert',
    ],
    highlightsZh: [
      '区分无令牌、筛选无结果、加载失败的空态文案',
      '网络 / 403 / 5xx 错误映射；错误旁提供「重试」',
    ],
  },
  {
    version: '2.7.25',
    date: '2026-12-07',
    titleEn: 'CRM readonly role UI',
    titleZh: 'CRM 只读角色界面',
    highlightsEn: [
      'Live CRM calls `GET /api/v1/me` and shows the token role',
      'Readonly tokens: status/notes view-only; export and filters stay available',
    ],
    highlightsZh: [
      '线上 CRM 调用 `GET /api/v1/me` 并显示令牌角色',
      '只读令牌：状态/备注仅可查看；导出与筛选仍可用',
    ],
  },
  {
    version: '2.7.24',
    date: '2026-12-05',
    titleEn: 'CRM stats created-over-time charts',
    titleZh: 'CRM 统计创建趋势图',
    highlightsEn: [
      'Stats tab: day/week bar charts for quotes and leads created',
      'Live mode uses estimator-api `GET /api/v1/stats/series`; demo builds series from seed timestamps',
    ],
    highlightsZh: [
      '统计页：报价/线索创建量按日或按周柱状图',
      '线上对接 estimator-api `GET /api/v1/stats/series`；演示模式用样本时间戳本地聚合',
    ],
  },
  {
    version: '2.7.23',
    date: '2026-12-03',
    titleEn: 'CRM audit log tab',
    titleZh: 'CRM 审计日志页',
    highlightsEn: [
      'New Audit tab: read-only events from `GET /api/v1/audit` (action filter + pagination)',
      'Demo mode ships sample PATCH/backup events; live mode needs admin (audit) token',
    ],
    highlightsZh: [
      '新增审计页：只读对接 `GET /api/v1/audit`（按操作筛选 + 分页）',
      '演示模式含样本 PATCH/备份事件；线上模式需管理员（audit）令牌',
    ],
  },
  {
    version: '2.7.22',
    date: '2026-11-28',
    titleEn: 'CRM live export via API',
    titleZh: 'CRM 线上导出走 API',
    highlightsEn: [
      'Live mode: Export JSON/CSV downloads from estimator-api `/api/v1/export/*` (filters applied)',
      'Demo mode still exports the in-browser sample rows',
    ],
    highlightsZh: [
      '线上模式：Export JSON/CSV 从 estimator-api `/api/v1/export/*` 下载（带当前筛选）',
      '演示模式仍导出浏览器内样本行',
    ],
  },
  {
    version: '2.7.21',
    date: '2026-11-26',
    titleEn: 'CRM inline notes on quotes and leads',
    titleZh: 'CRM 报价/线索行内备注',
    highlightsEn: [
      'Notes column: edit on blur; live API PATCHes `notes`, demo mode saves locally',
      'Pairs with estimator-api v2.6.0 notes field',
    ],
    highlightsZh: [
      '备注列：失焦保存；线上 API PATCH `notes`，演示模式本地持久化',
      '对接 estimator-api v2.6.0 的 notes 字段',
    ],
  },
  {
    version: '2.7.20',
    date: '2026-11-24',
    titleEn: 'CRM search box for quotes and leads',
    titleZh: 'CRM 报价/线索搜索框',
    highlightsEn: [
      'Quotes: search by quoteRef or id; leads: name, email, or quoteRef',
      'Live API uses estimator-api `q`; demo mode filters locally',
    ],
    highlightsZh: [
      '报价：按 quoteRef 或 id 搜索；线索：姓名、邮箱或 quoteRef',
      '线上 API 使用 estimator-api 的 `q`；演示模式本地筛选',
    ],
  },
  {
    version: '2.7.19',
    date: '2026-11-17',
    titleEn: 'CRM list status filter and pagination',
    titleZh: 'CRM 列表按状态筛选与分页',
    highlightsEn: [
      'Quotes/leads tabs: status filter, previous/next page (20 per page)',
      'Live API uses estimator-api offset/status query params; demo mode pages locally',
    ],
    highlightsZh: [
      '报价/线索页：状态筛选、上一页/下一页（每页 20 条）',
      '线上 API 使用 estimator-api 的 offset/status；演示模式本地分页',
    ],
  },
  {
    version: '2.7.18',
    date: '2026-11-03',
    titleEn: 'App routing, proposal, and calculator leftovers covered',
    titleZh: '应用路由、提案与计算器剩余路径补齐测试',
    highlightsEn: [
      'Admin / proposal / portal routing, language bootstrap, SOW tab switch, and calculator link copy',
      'Proposal and Calculator at 100% lines; functions 100%. Gates: branches 93%, functions 100%',
    ],
    highlightsZh: [
      '管理 / 提案 / 门户路由、语言启动、SOW 页签切换，以及计算器链接复制',
      '提案与计算器行覆盖率 100%；函数 100%。门槛：分支 93%、函数 100%',
    ],
  },
  {
    version: '2.7.17',
    date: '2026-11-03',
    titleEn: 'CRM admin remaining paths covered',
    titleZh: 'CRM 管理剩余路径补齐测试',
    highlightsEn: [
      'Lead CSV export, cleared-token guards, lead PATCH failures, and broken session storage',
      'CrmAdmin at 100% lines. Repo lines ~99.6%; statement gate raised to 98%',
    ],
    highlightsZh: [
      '线索 CSV 导出、清空 token 后的防护、线索 PATCH 失败，以及损坏的 sessionStorage',
      'CrmAdmin 行覆盖率 100%。全仓行约 99.6%；语句门槛提到 98%',
    ],
  },
  {
    version: '2.7.16',
    date: '2026-11-01',
    titleEn: 'CRM demo store and portal quote paths covered',
    titleZh: 'CRM 演示存储与门户报价路径补齐测试',
    highlightsEn: [
      'Demo CRM storage, corrupt local data, portal quote fallbacks, and accept-stage helpers',
      'CRM admin toggle back to live API. Lines held at ~99%; gates raised to 99 / 97 / 92 / 98',
    ],
    highlightsZh: [
      '演示 CRM 存储、损坏的本地数据、门户报价回退，以及接受阶段辅助函数',
      'CRM 管理切回线上 API。行覆盖率保持约 99%；门槛提到 99 / 97 / 92 / 98',
    ],
  },
  {
    version: '2.7.15',
    date: '2026-10-25',
    titleEn: 'Calculator form and contact handoff covered',
    titleZh: '计算器表单与联系交接补齐测试',
    highlightsEn: [
      'Save-link copy, a cancelled share, save-and-contact, and stale quote responses',
      'Contact handoff storage, including a full sessionStorage. Lines 97% → 99%',
    ],
    highlightsZh: [
      '复制保存链接、取消分享、保存并联系，以及过期的报价响应',
      '联系交接存储，含写满的 sessionStorage。行覆盖率 97% → 99%',
    ],
  },
  {
    version: '2.7.14',
    date: '2026-10-25',
    titleEn: 'Proposal, contact, and engagement record covered',
    titleZh: '提案、联系表单与合作记录补齐测试',
    highlightsEn: [
      'Proposal: Chinese invoice, share-link copy, print, and engagement downloads',
      'Contact form and engagement record, including lead-API failure. Lines 95% → 97%',
    ],
    highlightsZh: [
      '提案：中文发票、复制分享链接、打印，以及合作记录下载',
      '联系表单与合作记录，含询盘 API 失败。行覆盖率 95% → 97%',
    ],
  },
  {
    version: '2.7.13',
    date: '2026-10-19',
    titleEn: 'Invoice, SOW, and calculator exports covered',
    titleZh: '发票、SOW 与计算器导出补齐测试',
    highlightsEn: [
      'Invoice and SOW drafts, including Chinese copy, escaped client names, and a blocked print window',
      'Calculator downloads, print, keyboard wrap, and a failed clipboard copy. Lines 91% → 95%',
    ],
    highlightsZh: [
      '发票与 SOW 草案：中文文案、转义客户名，以及被拦截的打印窗口',
      '计算器下载、打印、键盘换档，以及剪贴板失败。行覆盖率 91% → 95%',
    ],
  },
  {
    version: '2.7.12',
    date: '2026-10-17',
    titleEn: 'CRM and portal interactions covered',
    titleZh: 'CRM 与客户门户交互补齐测试',
    highlightsEn: [
      'Demo and live CRM: status changes, exports, token save, unauthorized and failed updates',
      'Portal: share link, print, draft SOW and invoice, engagement downloads. Lines 86% → 91%',
    ],
    highlightsZh: [
      '演示与线上 CRM：改状态、导出、保存令牌、未授权和更新失败',
      '门户：分享链接、打印、草案 SOW 与发票、合作记录下载。行覆盖率 86% → 91%',
    ],
  },
  {
    version: '2.7.11',
    date: '2026-10-13',
    titleEn: 'Accessibility checks and higher coverage',
    titleZh: '无障碍检查与更高覆盖率',
    highlightsEn: [
      'axe-core (WCAG 2.1 AA) scans calculator, proposal, portal and CRM in e2e; fixed button/tab contrast and underlined in-text links',
      'Tests for the error boundary, CRM exports and every API helper: ~86% lines, 73% branches, gates raised to match',
    ],
    highlightsZh: [
      'e2e 中用 axe-core（WCAG 2.1 AA）扫描计算器、提案、门户与 CRM；修复按钮/标签对比度，正文链接加下划线',
      '新增错误边界、CRM 导出与全部 API 函数测试：行约 86%、分支 73%，门槛同步提高',
    ],
  },
  {
    version: '2.7.10',
    date: '2026-10-13',
    titleEn: 'Coverage gates in CI',
    titleZh: 'CI 覆盖率门槛',
    highlightsEn: [
      'v8 coverage over every src file (not only files tests touch): ~80% lines, 69% branches',
      'Thresholds at the current level fail the build on a drop; table posted to the CI job summary',
    ],
    highlightsZh: [
      'v8 覆盖率统计全部 src 文件（不只测试加载过的）：行约 80%，分支 69%',
      '阈值设在当前水平，下降即构建失败；覆盖率表写入 CI 任务摘要',
    ],
  },
  {
    version: '2.7.9',
    date: '2026-10-12',
    titleEn: 'Playwright e2e on the production build',
    titleZh: 'Playwright 端到端测试（生产构建）',
    highlightsEn: [
      'Real-browser specs: ?type= prefill, reload persistence, quote → proposal → typed acceptance → CRM signer, CRM demo, ?section= scroll',
      'Runs as a parallel CI job (Chromium) with traces uploaded on failure',
    ],
    highlightsZh: [
      '真实浏览器用例：?type= 预填、刷新后保留、报价 → 提案 → 键入签署 → CRM 显示签署人、CRM 演示、?section= 定位',
      '作为并行 CI 任务运行（Chromium），失败时上传 trace',
    ],
  },
  {
    version: '2.7.8',
    date: '2026-10-08',
    titleEn: 'React 19',
    titleZh: 'React 19',
    highlightsEn: [
      'React 19.3 + Vite 8.3.3; no removed APIs in use, all 122 tests pass unchanged',
      'Production build checked in a real browser: ?type= prefill, ?section= scroll, CRM demo',
    ],
    highlightsZh: [
      'React 19.3 + Vite 8.3.3；未使用已移除 API，122 项测试无需改动全部通过',
      '生产构建经真实浏览器验证：?type= 预填、?section= 定位、CRM 演示',
    ],
  },
  {
    version: '2.7.7',
    date: '2026-10-05',
    titleEn: 'Zero lint warnings: effects refactored',
    titleZh: 'Lint 零警告：重构 effect',
    highlightsEn: [
      'Removed setState-in-effect from calculator, contact form, and CRM (initial state, render-time reset, event handlers)',
      'CRM live auto-load ignores stale responses; rule is back to error; 5 new tests (122 total)',
    ],
    highlightsZh: [
      '计算器、留言表单、CRM 移除 effect 内同步 setState（初始化读取、渲染时重置、事件处理）',
      'CRM 线上自动加载忽略过期响应；规则恢复为 error；新增 5 项测试（共 122 项）',
    ],
  },
  {
    version: '2.7.6',
    date: '2026-10-01',
    titleEn: 'Toolchain upgrade: Vite 8, Vitest 5, ESLint 10',
    titleZh: '工具链升级：Vite 8、Vitest 5、ESLint 10',
    highlightsEn: [
      'Vite 8 + plugin-react 6, Vitest 5 + jsdom 29; all 117 tests pass unchanged',
      'ESLint 10 with eslint-plugin-react-hooks 7 and @eslint-react; npm audit clean',
      'CI and .nvmrc move to Node 22 (Node 20 is end-of-life)',
    ],
    highlightsZh: [
      'Vite 8 + plugin-react 6、Vitest 5 + jsdom 29；117 项测试无需改动全部通过',
      'ESLint 10 + eslint-plugin-react-hooks 7 + @eslint-react；npm audit 零漏洞',
      'CI 与 .nvmrc 升到 Node 22（Node 20 已停止维护）',
    ],
  },
  {
    version: '2.7.5',
    date: '2026-09-25',
    titleEn: 'Crawlable ?section= deep links',
    titleZh: '可收录的 ?section= 深链',
    highlightsEn: [
      '?section=changelog|contact|calc|pricing scrolls to that block (hash still works)',
      'sitemap.xml lists section URLs; footer and ecosystem prefer ?section=changelog',
    ],
    highlightsZh: [
      '?section=changelog|contact|calc|pricing 滚到对应区块（hash 仍可用）',
      'sitemap.xml 列出 section URL；页脚与产品链优先 ?section=changelog',
    ],
  },
  {
    version: '2.7.4',
    date: '2026-09-17',
    titleEn: 'Changelog sync — API OpenAPI + Rongen docs',
    titleZh: '更新日志同步 — API OpenAPI + 荣恩堂文档',
    highlightsEn: [
      'Notes stack releases API v1.1.2 (OpenAPI examples) and Rongen v1.2.4 (print + og:image)',
      'Tips still point to landing ?section=walkthrough and API demo:curl',
    ],
    highlightsZh: [
      '同步记录 API v1.1.2（OpenAPI 示例）与荣恩堂 v1.2.4（打印 + og:image）',
      '仍引导主站 ?section=walkthrough 与 API demo:curl',
    ],
  },
  {
    version: '1.1.2',
    date: '2026-09-16',
    titleEn: 'Related: API OpenAPI with request examples',
    titleZh: '相关：API OpenAPI 请求示例',
    highlightsEn: [
      'estimator-api /openapi.json adds schemas, examples, and Bearer security',
      'npm run demo:curl still covers the 5-minute CRM path',
    ],
    highlightsZh: [
      'estimator-api /openapi.json 含 schemas、示例与 Bearer',
      'npm run demo:curl 仍覆盖 5 分钟 CRM 路径',
    ],
  },
  {
    version: '1.2.4',
    date: '2026-09-16',
    titleEn: 'Related: Rongen print + og:image docs',
    titleZh: '相关：荣恩堂打印与 og:image 文档',
    highlightsEn: [
      'English README documents print-for-pastor-review and social og-image',
      'Live preview: pixellayer7-jpg.github.io/rongen-church/',
    ],
    highlightsZh: [
      '英文 README 写明打印审阅与社交 og:image',
      '在线预览：pixellayer7-jpg.github.io/rongen-church/',
    ],
  },
  {
    version: '2.7.3',
    date: '2026-09-15',
    titleEn: 'In-app changelog for the quote calculator',
    titleZh: '报价计算器站内更新日志',
    highlightsEn: [
      'New #changelog section with bilingual release timeline',
      'Ecosystem strip and footer link to recent calculator versions',
      'Points interviewers to the landing #walkthrough and API demo:curl',
    ],
    highlightsZh: [
      '新增 #changelog 中英双语版本时间线',
      '产品链条带与页脚链到计算器近期版本',
      '引导面试官去主站 #walkthrough 与 API demo:curl',
    ],
  },
  {
    version: '2.7.2',
    date: '2026-09-11',
    titleEn: 'Social og:image for link previews',
    titleZh: '社交分享预览图',
    highlightsEn: [
      '1200×630 og-image.svg for LinkedIn / X',
      'Build injects og:image + twitter:summary_large_image',
    ],
    highlightsZh: [
      '1200×630 og-image.svg，方便 LinkedIn / X 预览',
      '构建注入 og:image 与 twitter:summary_large_image',
    ],
  },
  {
    version: '2.7.1',
    date: '2026-09-04',
    titleEn: 'Ecosystem links to Rongen + walkthrough',
    titleZh: '产品链链到荣恩堂与走查',
    highlightsEn: [
      'Strip links Rongen (zh/EN) and landing #walkthrough',
      'Footer cross-link to the live client church preview',
    ],
    highlightsZh: [
      '链条带链到荣恩堂（中/EN）与主站 #walkthrough',
      '页脚增加客户堂会预览链接',
    ],
  },
  {
    version: '2.7.0',
    date: '2026-08-18',
    titleEn: 'Engagement record + CRM this-browser status',
    titleZh: '合作记录 + CRM 本机状态',
    highlightsEn: [
      'Download JSON/Markdown engagement evidence after signing',
      'CRM admin shows this-browser quote stage separately from demo seed',
    ],
    highlightsZh: [
      '签署后可下载 JSON/Markdown 合作证据',
      'CRM 管理显示本浏览器报价阶段，与演示数据分开',
    ],
  },
  {
    version: '2.6.0',
    date: '2026-08-17',
    titleEn: 'Typed proposal acceptance + kickoff checklist',
    titleZh: '键入接受提案 + 开工清单',
    highlightsEn: [
      'Proposal requires a typed name; SOW dates fill from the quote',
      'Portal tracks deposit sent + kickoff assets / copy / access',
    ],
    highlightsZh: [
      '提案需键入姓名；SOW 日期由报价自动填入',
      '门户可标记定金与开工素材 / 文案 / 权限',
    ],
  },
  {
    version: '2.5.0',
    date: '2026-08-17',
    titleEn: 'Shareable in-app proposal',
    titleZh: '可分享站内提案',
    highlightsEn: [
      'Open ?proposal=sow with the same price, scope, and quote ID',
      'Optional client name flows through proposal, invoice, and portal',
    ],
    highlightsZh: [
      '打开 ?proposal=sow，价格、范围与报价编号一致',
      '可选客户名称贯通提案、发票与门户',
    ],
  },
  {
    version: '2.4.0',
    date: '2026-08-17',
    titleEn: 'Quote-hydrated client portal',
    titleZh: '报价灌水的客户门户',
    highlightsEn: [
      '?portal=quote opens with the same price and scope',
      'Accept scope in-browser; CRM rows link to matching portals',
    ],
    highlightsZh: [
      '?portal=quote 打开后价格与范围一致',
      '浏览器内接受范围；CRM 行链到对应门户',
    ],
  },
  {
    version: '2.3.0',
    date: '2026-07-16',
    titleEn: 'Client project status portal demo',
    titleZh: '客户项目状态页演示',
    highlightsEn: [
      'Zero-config ?portal=demo with progress and milestones',
      'Linked from CRM admin and ecosystem strip',
    ],
    highlightsZh: [
      '零配置 ?portal=demo：进度与里程碑',
      '从 CRM 管理与产品链条带可访问',
    ],
  },
  {
    version: '2.2.0',
    date: '2026-07-13',
    titleEn: 'CRM demo mode + printable SOW / invoice',
    titleZh: 'CRM 演示模式 + 可打印提案 / 发票',
    highlightsEn: [
      '?admin=1 works offline with seed data — no API secrets',
      'Print-ready SOW HTML and deposit invoice from one quote',
    ],
    highlightsZh: [
      '?admin=1 零 API 演示数据，面试可用',
      '同一报价可打印 SOW 与定金发票',
    ],
  },
]
