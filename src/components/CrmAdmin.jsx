import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  getMe,
  getStats,
  getStatsSeries,
  listAuditRecent,
  listLeadsRecent,
  listQuotesRecent,
  normalizeQuoteApiBase,
  patchLead,
  patchLeadStatus,
  patchQuote,
  patchQuoteStatus,
  buildCalculatorLoadUrl,
  exportCrmResource,
} from '../utils/quoteApi'
import { CRM_DEMO_AUDIT_SEED, pageDemoAudit } from '../data/crmDemoSeed'
import { seriesFromDemoRows } from '../utils/statsSeries'
import CrmSparkBars from './CrmSparkBars'
import CrmQuoteDrawer from './CrmQuoteDrawer'
import { ESTIMATOR_URL } from '../config/site'
import {
  indexLeadsByQuoteRef,
  leadCountForQuote,
  linkedLeadsForQuote,
} from '../utils/crmJoin'
import { downloadBlob, downloadCsv, downloadJson } from '../utils/exportCrm'
import { buildPortalQuoteUrl, buildProposalUrl } from '../utils/portalFromQuote'
import {
  engagementStage,
  getQuoteAcceptance,
  listLocalEngagements,
} from '../utils/portalAcceptStore'
import { loadEstimatorForm, loadQuoteRef } from '../utils/storage'
import {
  buildEngagementRecord,
  downloadEngagementJson,
  downloadEngagementMarkdown,
} from '../utils/engagementRecord'
import {
  demoStatsFromState,
  loadCrmDemoState,
  patchDemoLeadNotes,
  patchDemoLeadStatus,
  patchDemoQuoteNotes,
  patchDemoQuoteStatus,
  resetCrmDemoState,
} from '../utils/crmDemoStore'
import {
  emptyCrmListMessage,
  mapLiveError,
  normalizeMe,
} from '../utils/crmLiveCopy'

const TOKEN_KEY = 'pixellayer-admin-token'
const QUOTE_STATUSES = ['draft', 'sent', 'accepted', 'declined']
const LEAD_STATUSES = ['new', 'contacted', 'qualified', 'closed']
const PROJECT_TYPES = ['landing', 'website', 'dashboard']
const TABS = ['stats', 'quotes', 'leads', 'audit']
const PAGE_SIZE = 20
const AUDIT_ACTIONS = ['quote.patch', 'lead.patch', 'backup.download']

function errorMessage(e) {
  return e instanceof Error ? e.message : String(e)
}

function matchesQuoteSearch(row, needle) {
  const id = String(row?.id || '').toLowerCase()
  const ref = String(row?.quoteRef || '').toLowerCase()
  return id.includes(needle) || ref.includes(needle)
}

function matchesLeadSearch(row, needle) {
  const name = String(row?.name || '').toLowerCase()
  const email = String(row?.email || '').toLowerCase()
  const ref = String(row?.quoteRef || '').toLowerCase()
  return name.includes(needle) || email.includes(needle) || ref.includes(needle)
}

function utcDayStart(isoDate) {
  return `${isoDate}T00:00:00.000Z`
}

function utcDayEndExclusive(isoDate) {
  const t = Date.parse(`${isoDate}T00:00:00.000Z`)
  return new Date(t + 86_400_000).toISOString()
}

function pageRows(
  rows,
  status,
  offset,
  limit,
  fallbackStatus,
  q,
  matchFn,
  extra = {}
) {
  let filtered = Array.isArray(rows) ? rows : []
  if (status) {
    filtered = filtered.filter((r) => (r.status || fallbackStatus) === status)
  }
  const needle = typeof q === 'string' ? q.trim().toLowerCase() : ''
  if (needle && matchFn) {
    filtered = filtered.filter((r) => matchFn(r, needle))
  }
  const projectType =
    typeof extra.projectType === 'string' && extra.projectType
      ? extra.projectType
      : ''
  if (projectType) {
    filtered = filtered.filter((r) => r.projectType === projectType)
  }
  const from =
    typeof extra.from === 'string' && extra.from.trim() ? extra.from.trim() : ''
  if (from) {
    const start = utcDayStart(from)
    filtered = filtered.filter((r) => String(r.createdAt || '') >= start)
  }
  const to =
    typeof extra.to === 'string' && extra.to.trim() ? extra.to.trim() : ''
  if (to) {
    const end = utcDayEndExclusive(to)
    filtered = filtered.filter((r) => String(r.createdAt || '') < end)
  }
  return {
    items: filtered.slice(offset, offset + limit),
    total: filtered.length,
  }
}

function detectForcedDemo() {
  try {
    return new URLSearchParams(window.location.search).get('demo') === '1'
  } catch {
    return false
  }
}

function detectForcedLive() {
  try {
    return new URLSearchParams(window.location.search).get('live') === '1'
  } catch {
    return false
  }
}

function readStoredAdminToken() {
  try {
    return sessionStorage.getItem(TOKEN_KEY) || ''
  } catch {
    return ''
  }
}

export default function CrmAdmin({ lang }) {
  const isEn = lang === 'en'
  const apiBase = normalizeQuoteApiBase(import.meta.env.VITE_QUOTE_API_URL)
  const forcedDemo = detectForcedDemo()
  const forcedLive = detectForcedLive()
  const storedToken = readStoredAdminToken()
  const [initialDemo] = useState(() =>
    !apiBase || forcedDemo || (!forcedLive && !storedToken.trim())
      ? loadCrmDemoState()
      : null
  )
  const [useDemo, setUseDemo] = useState(initialDemo !== null)

  const [token, setToken] = useState(() => storedToken)
  const [tab, setTab] = useState('stats')
  const [quoteStatus, setQuoteStatus] = useState('')
  const [leadStatus, setLeadStatus] = useState('')
  const [quoteQ, setQuoteQ] = useState('')
  const [leadQ, setLeadQ] = useState('')
  const [quoteProjectType, setQuoteProjectType] = useState('')
  const [leadProjectType, setLeadProjectType] = useState('')
  const [quoteFrom, setQuoteFrom] = useState('')
  const [quoteTo, setQuoteTo] = useState('')
  const [leadFrom, setLeadFrom] = useState('')
  const [leadTo, setLeadTo] = useState('')
  const [quoteOffset, setQuoteOffset] = useState(0)
  const [leadOffset, setLeadOffset] = useState(0)
  const [auditAction, setAuditAction] = useState('')
  const [auditOffset, setAuditOffset] = useState(0)
  const [quoteTotal, setQuoteTotal] = useState(
    () => initialDemo?.quotes?.length ?? 0
  )
  const [leadTotal, setLeadTotal] = useState(
    () => initialDemo?.leads?.length ?? 0
  )
  const [auditTotal, setAuditTotal] = useState(() =>
    initialDemo ? pageDemoAudit('', 0, PAGE_SIZE).total : 0
  )
  const [audits, setAudits] = useState(() =>
    initialDemo ? pageDemoAudit('', 0, PAGE_SIZE).items : []
  )
  const [auditError, setAuditError] = useState('')
  const [drawerQuote, setDrawerQuote] = useState(null)
  const [drawerAudits, setDrawerAudits] = useState([])
  const [drawerAuditError, setDrawerAuditError] = useState('')
  const [drawerAuditLoadedKey, setDrawerAuditLoadedKey] = useState(null)
  const [seriesGrain, setSeriesGrain] = useState('day')
  const [series, setSeries] = useState(() =>
    initialDemo
      ? seriesFromDemoRows(initialDemo.quotes, initialDemo.leads, 'day', 14)
      : null
  )
  const demoFullRef = useRef(initialDemo)

  const [quotes, setQuotes] = useState(() =>
    initialDemo
      ? pageRows(
          initialDemo.quotes,
          '',
          0,
          PAGE_SIZE,
          'draft',
          '',
          matchesQuoteSearch
        ).items
      : []
  )
  const [leads, setLeads] = useState(() =>
    initialDemo
      ? pageRows(
          initialDemo.leads,
          '',
          0,
          PAGE_SIZE,
          'new',
          '',
          matchesLeadSearch
        ).items
      : []
  )
  const [joinLeads, setJoinLeads] = useState(initialDemo?.leads ?? [])
  const [stats, setStats] = useState(() =>
    initialDemo ? demoStatsFromState(initialDemo) : null
  )
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [savedToken, setSavedToken] = useState(false)
  const [me, setMe] = useState(null)

  const t = isEn
    ? {
        title: 'CRM admin',
        hint: 'Requires estimator-api with LIST_QUOTES_TOKEN or API_TOKENS. Token stays in this browser session only.',
        demoHint:
          'Demo mode — sample pipeline data. Status changes save in this browser. Interview-safe walkthrough. Use live API when you have a token.',
        demoBadge: 'Demo data',
        useDemo: 'Use demo data',
        useLive: 'Use live API',
        resetDemo: 'Reset demo',
        openPortal: 'Open client portal demo',
        tokenLabel: 'Bearer token',
        save: 'Save token',
        refresh: 'Refresh all',
        retry: 'Retry',
        noApi:
          'No API URL at build time — running demo CRM so the public walkthrough still works.',
        unauthorized: 'Unauthorized — check your token.',
        forbidden:
          'Forbidden — this token cannot perform that action (check role / permissions).',
        networkError:
          'Could not reach the API — check the URL, CORS, and your connection.',
        serverError: 'API error — try again in a moment.',
        roleLabel: 'Role',
        readonlyHint:
          'Read-only token — status and notes are view-only. Export and filters still work.',
        tabStats: 'Stats',
        tabQuotes: 'Quotes',
        tabLeads: 'Leads',
        tabAudit: 'Audit',
        exportJson: 'Export JSON',
        exportCsv: 'Export CSV',
        emptyQuotes: 'No quotes yet.',
        emptyLeads: 'No leads yet.',
        emptyAudit: 'No audit events yet.',
        emptyNeedToken: 'Save a Bearer token to load the live pipeline.',
        emptyFiltered: 'No rows match this filter or search.',
        emptyLoadFailed: 'Could not load this list. Use Retry above.',
        auditHint:
          'Read-only log of successful PATCH and backup downloads. Live mode needs an admin token (audit permission).',
        auditForbidden:
          'Forbidden — audit requires an admin token (not crm/readonly).',
        action: 'Action',
        filterAllActions: 'All actions',
        resource: 'Resource',
        role: 'Role',
        detail: 'Detail',
        status: 'Status',
        filterAll: 'All statuses',
        filterAllTypes: 'All types',
        projectType: 'Project type',
        dateFrom: 'From',
        dateTo: 'To',
        search: 'Search',
        searchQuotes: 'Search quoteRef or id',
        searchLeads: 'Search name, email, or quoteRef',
        notes: 'Notes',
        notesPlaceholder: 'Add a note…',
        prevPage: 'Previous',
        nextPage: 'Next',
        pageOf: (from, to, total) =>
          total === 0 ? '0 of 0' : `${from}–${to} of ${total}`,
        range: 'Range',
        type: 'Type',
        created: 'Created',
        name: 'Name',
        email: 'Email',
        source: 'Source',
        linked: 'Leads',
        totalQuotes: 'Total quotes',
        totalLeads: 'Total leads',
        seriesTitle: 'Created over time',
        seriesDay: 'Day',
        seriesWeek: 'Week',
        seriesQuotes: 'Quotes created',
        seriesLeads: 'Leads created',
        seriesEmpty: 'No series data yet.',
        openCalc: 'Open',
        openPortalRow: 'Portal',
        openProposalRow: 'Proposal',
        openDetails: 'Details',
        localTitle: 'This browser',
        localHint:
          'Signed proposals from this device appear here — no API required. Download the engagement record for OPT / interview evidence.',
        localEmpty:
          'No signed quote in this browser yet. Open a proposal and type a name to accept.',
        localStage: 'Stage',
        localSigner: 'Signed as',
        downloadJson: 'JSON',
        downloadMd: 'Markdown',
      }
    : {
        title: 'CRM 管理',
        hint: '需部署 estimator-api 并设置 LIST_QUOTES_TOKEN 或 API_TOKENS。令牌仅保存在当前浏览器会话。',
        demoHint:
          '演示模式 — 示例商机数据。状态变更保存在本浏览器，适合面试走查。有令牌时可切换到线上 API。',
        demoBadge: '演示数据',
        useDemo: '使用演示数据',
        useLive: '使用线上 API',
        resetDemo: '重置演示',
        openPortal: '打开客户状态页演示',
        tokenLabel: 'Bearer 令牌',
        save: '保存令牌',
        refresh: '刷新全部',
        retry: '重试',
        noApi: '构建时未配置 API 地址 — 已自动启用演示 CRM，公开走查仍可用。',
        unauthorized: '未授权 — 请检查令牌。',
        forbidden: '无权限 — 当前令牌不能执行该操作（请检查角色/权限）。',
        networkError: '无法连接 API — 请检查地址、CORS 与网络。',
        serverError: 'API 出错 — 请稍后再试。',
        roleLabel: '角色',
        readonlyHint: '只读令牌 — 状态与备注仅可查看。导出与筛选仍可用。',
        tabStats: '统计',
        tabQuotes: '报价',
        tabLeads: '线索',
        tabAudit: '审计',
        exportJson: '导出 JSON',
        exportCsv: '导出 CSV',
        emptyQuotes: '暂无报价。',
        emptyLeads: '暂无线索。',
        emptyAudit: '暂无审计事件。',
        emptyNeedToken: '请先保存 Bearer 令牌以加载线上商机。',
        emptyFiltered: '没有符合当前筛选或搜索的行。',
        emptyLoadFailed: '列表加载失败。请使用上方「重试」。',
        auditHint:
          '只读日志：成功的 PATCH 与备份下载。线上模式需要管理员令牌（audit 权限）。',
        auditForbidden: '无权限 — 审计需要管理员令牌（crm/readonly 不可）。',
        action: '操作',
        filterAllActions: '全部操作',
        resource: '资源',
        role: '角色',
        detail: '详情',
        status: '状态',
        filterAll: '全部状态',
        filterAllTypes: '全部类型',
        projectType: '项目类型',
        dateFrom: '起',
        dateTo: '止',
        search: '搜索',
        searchQuotes: '搜索 quoteRef 或 id',
        searchLeads: '搜索姓名、邮箱或 quoteRef',
        notes: '备注',
        notesPlaceholder: '添加备注…',
        prevPage: '上一页',
        nextPage: '下一页',
        pageOf: (from, to, total) =>
          total === 0 ? '0 / 0' : `${from}–${to} / ${total}`,
        range: '区间',
        type: '类型',
        created: '创建时间',
        name: '姓名',
        email: '邮箱',
        source: '来源',
        linked: '线索',
        totalQuotes: '报价总数',
        totalLeads: '线索总数',
        seriesTitle: '创建时间趋势',
        seriesDay: '按日',
        seriesWeek: '按周',
        seriesQuotes: '新建报价',
        seriesLeads: '新建线索',
        seriesEmpty: '暂无趋势数据。',
        openCalc: '打开',
        openPortalRow: '状态页',
        openProposalRow: '提案',
        openDetails: '详情',
        localTitle: '本浏览器',
        localHint:
          '本机已签署的提案会出现在这里 — 无需 API。可下载合作记录，用于 OPT / 面试证据。',
        localEmpty: '本浏览器还没有已签署报价。请打开提案并键入姓名接受。',
        localStage: '阶段',
        localSigner: '签署姓名',
        downloadJson: 'JSON',
        downloadMd: 'Markdown',
      }

  const leadsByRef = useMemo(() => indexLeadsByQuoteRef(joinLeads), [joinLeads])

  const applyDemoState = useCallback(
    (state, overrides = {}) => {
      const nextQuoteStatus = overrides.quoteStatus ?? quoteStatus
      const nextQuoteOffset = overrides.quoteOffset ?? quoteOffset
      const nextQuoteQ = overrides.quoteQ ?? quoteQ
      const nextQuoteProjectType =
        overrides.quoteProjectType ?? quoteProjectType
      const nextQuoteFrom = overrides.quoteFrom ?? quoteFrom
      const nextQuoteTo = overrides.quoteTo ?? quoteTo
      const nextLeadStatus = overrides.leadStatus ?? leadStatus
      const nextLeadOffset = overrides.leadOffset ?? leadOffset
      const nextLeadQ = overrides.leadQ ?? leadQ
      const nextLeadProjectType = overrides.leadProjectType ?? leadProjectType
      const nextLeadFrom = overrides.leadFrom ?? leadFrom
      const nextLeadTo = overrides.leadTo ?? leadTo
      const nextAuditAction = overrides.auditAction ?? auditAction
      const nextAuditOffset = overrides.auditOffset ?? auditOffset
      demoFullRef.current = state
      setStats(demoStatsFromState(state))
      setJoinLeads(state.leads)
      const q = pageRows(
        state.quotes,
        nextQuoteStatus,
        nextQuoteOffset,
        PAGE_SIZE,
        'draft',
        nextQuoteQ,
        matchesQuoteSearch,
        {
          projectType: nextQuoteProjectType,
          from: nextQuoteFrom,
          to: nextQuoteTo,
        }
      )
      const l = pageRows(
        state.leads,
        nextLeadStatus,
        nextLeadOffset,
        PAGE_SIZE,
        'new',
        nextLeadQ,
        matchesLeadSearch,
        {
          projectType: nextLeadProjectType,
          from: nextLeadFrom,
          to: nextLeadTo,
        }
      )
      const a = pageDemoAudit(nextAuditAction || '', nextAuditOffset, PAGE_SIZE)
      setQuotes(q.items)
      setLeads(l.items)
      setAudits(a.items)
      setQuoteTotal(q.total)
      setLeadTotal(l.total)
      setAuditTotal(a.total)
      setSeries(
        seriesFromDemoRows(
          state.quotes,
          state.leads,
          overrides.seriesGrain ?? seriesGrain,
          (overrides.seriesGrain ?? seriesGrain) === 'week' ? 56 : 14
        )
      )
      setError('')
      setAuditError('')
    },
    [
      quoteStatus,
      quoteOffset,
      quoteQ,
      quoteProjectType,
      quoteFrom,
      quoteTo,
      leadStatus,
      leadOffset,
      leadQ,
      leadProjectType,
      leadFrom,
      leadTo,
      auditAction,
      auditOffset,
      seriesGrain,
    ]
  )

  const refreshDemo = useCallback(() => {
    applyDemoState(loadCrmDemoState())
  }, [applyDemoState])

  const fetchLive = useCallback(async () => {
    const tok = token.trim()
    const empty = { items: [], total: 0 }
    const days = seriesGrain === 'week' ? 56 : 14
    const [statsData, seriesData, quotesData, leadsData, joinData] =
      await Promise.all([
        getStats(apiBase),
        getStatsSeries(apiBase, seriesGrain, days),
        tok
          ? listQuotesRecent(apiBase, tok, PAGE_SIZE, {
              offset: quoteOffset,
              status: quoteStatus || undefined,
              q: quoteQ.trim() || undefined,
              projectType: quoteProjectType || undefined,
              from: quoteFrom || undefined,
              to: quoteTo || undefined,
            })
          : Promise.resolve(empty),
        tok
          ? listLeadsRecent(apiBase, tok, PAGE_SIZE, {
              offset: leadOffset,
              status: leadStatus || undefined,
              q: leadQ.trim() || undefined,
              projectType: leadProjectType || undefined,
              from: leadFrom || undefined,
              to: leadTo || undefined,
            })
          : Promise.resolve(empty),
        tok ? listLeadsRecent(apiBase, tok, 100) : Promise.resolve(empty),
      ])
    return {
      stats: statsData,
      series: seriesData,
      quotes: Array.isArray(quotesData.items) ? quotesData.items : [],
      leads: Array.isArray(leadsData.items) ? leadsData.items : [],
      joinLeads: Array.isArray(joinData.items) ? joinData.items : [],
      quoteTotal: Number(quotesData.total) || 0,
      leadTotal: Number(leadsData.total) || 0,
    }
  }, [
    apiBase,
    token,
    quoteOffset,
    quoteStatus,
    quoteQ,
    quoteProjectType,
    quoteFrom,
    quoteTo,
    leadOffset,
    leadStatus,
    leadQ,
    leadProjectType,
    leadFrom,
    leadTo,
    seriesGrain,
  ])

  const applyLive = useCallback((data) => {
    setStats(data.stats)
    setSeries(data.series || null)
    setQuotes(data.quotes)
    setLeads(data.leads)
    setJoinLeads(data.joinLeads)
    setQuoteTotal(data.quoteTotal)
    setLeadTotal(data.leadTotal)
    setError('')
  }, [])

  const refreshLive = useCallback(async () => {
    if (!apiBase) return
    setLoading(true)
    setError('')
    try {
      applyLive(await fetchLive())
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setLoading(false)
    }
  }, [apiBase, fetchLive, applyLive])

  const liveKey =
    !useDemo && apiBase && token
      ? `${apiBase}\n${token}\n${quoteStatus}\n${quoteOffset}\n${quoteQ}\n${quoteProjectType}\n${quoteFrom}\n${quoteTo}\n${leadStatus}\n${leadOffset}\n${leadQ}\n${leadProjectType}\n${leadFrom}\n${leadTo}\n${seriesGrain}`
      : null
  const publicStatsKey =
    !useDemo && apiBase && !token.trim()
      ? `${apiBase}\npublic-stats\n${seriesGrain}`
      : null
  const auditLiveKey =
    !useDemo && apiBase && token && tab === 'audit'
      ? `${apiBase}\n${token}\n${auditAction}\n${auditOffset}`
      : null
  const meKey =
    !useDemo && apiBase && token.trim()
      ? `${apiBase}\n${token.trim()}\nme`
      : null
  const [liveLoadedKey, setLiveLoadedKey] = useState(null)
  const [publicStatsLoadedKey, setPublicStatsLoadedKey] = useState(null)
  const [auditLoadedKey, setAuditLoadedKey] = useState(null)
  const [meLoadedKey, setMeLoadedKey] = useState(null)
  const busy =
    loading ||
    (liveKey !== null && liveLoadedKey !== liveKey) ||
    (publicStatsKey !== null && publicStatsLoadedKey !== publicStatsKey) ||
    (auditLiveKey !== null && auditLoadedKey !== auditLiveKey) ||
    (meKey !== null && meLoadedKey !== meKey)
  const resolvedMe = meKey && meLoadedKey === meKey ? me : null
  // While /me is in flight, keep editors enabled so admin flows are not blocked;
  // lock once permissions.resolve write=false.
  const canWrite =
    useDemo ||
    !meKey ||
    resolvedMe == null ||
    Boolean(resolvedMe?.permissions?.write)
  const canAudit =
    useDemo ||
    !meKey ||
    resolvedMe == null ||
    Boolean(resolvedMe?.permissions?.audit)
  const openDrawerQuote = drawerQuote
    ? quotes.find((row) => row.id === drawerQuote.id) || drawerQuote
    : null
  const drawerLeads = openDrawerQuote
    ? linkedLeadsForQuote(openDrawerQuote, joinLeads)
    : []
  const demoDrawerAudits = useMemo(() => {
    if (!drawerQuote || !useDemo) return []
    return CRM_DEMO_AUDIT_SEED.filter(
      (event) => event.resourceId === drawerQuote.id
    )
  }, [drawerQuote, useDemo])
  const drawerAuditKey =
    drawerQuote && !useDemo && apiBase && token.trim() && canAudit
      ? `${drawerQuote.id}|${token.trim()}|${lang}`
      : null
  const drawerBlockedError =
    drawerQuote && !useDemo
      ? !apiBase || !token.trim()
        ? t.emptyNeedToken
        : !canAudit
          ? t.auditForbidden
          : ''
      : ''
  const drawerAuditsReady =
    Boolean(drawerAuditKey) && drawerAuditLoadedKey === drawerAuditKey
  const shownDrawerAudits = useDemo
    ? demoDrawerAudits
    : drawerAuditsReady
      ? drawerAudits
      : []
  const shownDrawerAuditError =
    drawerBlockedError || (drawerAuditsReady ? drawerAuditError : '')
  const shownDrawerAuditLoading =
    Boolean(drawerAuditKey) && drawerAuditLoadedKey !== drawerAuditKey

  useEffect(() => {
    if (!liveKey) return
    let active = true
    fetchLive()
      .then(
        (data) => active && applyLive(data),
        (e) => active && setError(errorMessage(e))
      )
      .finally(() => active && setLiveLoadedKey(liveKey))
    return () => {
      active = false
    }
  }, [liveKey, fetchLive, applyLive])

  useEffect(() => {
    if (!publicStatsKey) return
    let active = true
    const days = seriesGrain === 'week' ? 56 : 14
    Promise.all([getStats(apiBase), getStatsSeries(apiBase, seriesGrain, days)])
      .then(([statsData, seriesData]) => {
        if (!active) return
        setStats(statsData)
        setSeries(seriesData || null)
        setError('')
      })
      .catch((e) => active && setError(errorMessage(e)))
      .finally(() => active && setPublicStatsLoadedKey(publicStatsKey))
    return () => {
      active = false
    }
  }, [publicStatsKey, apiBase, seriesGrain])

  useEffect(() => {
    if (!auditLiveKey) return
    let active = true
    listAuditRecent(apiBase, token.trim(), PAGE_SIZE, {
      offset: auditOffset,
      action: auditAction || undefined,
    })
      .then((page) => {
        if (!active) return
        setAudits(Array.isArray(page.items) ? page.items : [])
        setAuditTotal(Number(page.total) || 0)
        setAuditError('')
      })
      .catch((e) => {
        if (!active) return
        setAudits([])
        setAuditTotal(0)
        setAuditError(errorMessage(e))
      })
      .finally(() => active && setAuditLoadedKey(auditLiveKey))
    return () => {
      active = false
    }
  }, [auditLiveKey, apiBase, token, auditOffset, auditAction])

  useEffect(() => {
    if (!meKey) return
    let active = true
    getMe(apiBase, token.trim())
      .then((data) => {
        if (!active) return
        setMe(normalizeMe(data))
      })
      .catch((e) => {
        if (!active) return
        setMe({
          auth: 'bearer',
          role: null,
          permissions: {
            list: false,
            write: false,
            backup: false,
            audit: false,
          },
        })
        setError(errorMessage(e))
      })
      .finally(() => active && setMeLoadedKey(meKey))
    return () => {
      active = false
    }
  }, [meKey, apiBase, token])

  function handleToggleDemo() {
    if (!useDemo) {
      refreshDemo()
    } else {
      setQuotes([])
      setLeads([])
      setJoinLeads([])
      setQuoteTotal(0)
      setLeadTotal(0)
      setStats(null)
      setSeries(null)
      setAudits([])
      setAuditTotal(0)
      setAuditError('')
      setAuditOffset(0)
      setAuditAction('')
      setError('')
    }
    setUseDemo(!useDemo)
  }

  function handleSaveToken(e) {
    e.preventDefault()
    try {
      sessionStorage.setItem(TOKEN_KEY, token.trim())
      setSavedToken(true)
      setTimeout(() => setSavedToken(false), 1500)
    } catch {
      /* ignore */
    }
  }

  function handleQuoteStatus(id, status) {
    if (useDemo) {
      const full = demoFullRef.current || loadCrmDemoState()
      applyDemoState(patchDemoQuoteStatus(full, id, status))
      return
    }
    if (!apiBase || !token || !canWrite) return
    ;(async () => {
      try {
        await patchQuoteStatus(apiBase, token.trim(), id, status)
        await refreshLive()
      } catch (e) {
        setError(errorMessage(e))
      }
    })()
  }

  function handleLeadStatus(id, status) {
    if (useDemo) {
      const full = demoFullRef.current || loadCrmDemoState()
      applyDemoState(patchDemoLeadStatus(full, id, status))
      return
    }
    if (!apiBase || !token || !canWrite) return
    ;(async () => {
      try {
        await patchLeadStatus(apiBase, token.trim(), id, status)
        await refreshLive()
      } catch (e) {
        setError(errorMessage(e))
      }
    })()
  }

  function handleQuoteNotes(id, notes) {
    const next = String(notes ?? '').trim() || null
    if (useDemo) {
      const full = demoFullRef.current || loadCrmDemoState()
      applyDemoState(patchDemoQuoteNotes(full, id, next))
      return
    }
    if (!apiBase || !token || !canWrite) return
    ;(async () => {
      try {
        await patchQuote(apiBase, token.trim(), id, { notes: next })
        await refreshLive()
      } catch (e) {
        setError(errorMessage(e))
      }
    })()
  }

  function handleLeadNotes(id, notes) {
    const next = String(notes ?? '').trim() || null
    if (useDemo) {
      const full = demoFullRef.current || loadCrmDemoState()
      applyDemoState(patchDemoLeadNotes(full, id, next))
      return
    }
    if (!apiBase || !token || !canWrite) return
    ;(async () => {
      try {
        await patchLead(apiBase, token.trim(), id, { notes: next })
        await refreshLive()
      } catch (e) {
        setError(errorMessage(e))
      }
    })()
  }

  function handleQuoteFilterChange(next) {
    setQuoteStatus(next)
    setQuoteOffset(0)
    if (useDemo) {
      applyDemoState(loadCrmDemoState(), {
        quoteStatus: next,
        quoteOffset: 0,
      })
    }
  }

  function handleLeadFilterChange(next) {
    setLeadStatus(next)
    setLeadOffset(0)
    if (useDemo) {
      applyDemoState(loadCrmDemoState(), {
        leadStatus: next,
        leadOffset: 0,
      })
    }
  }

  function handleQuoteSearchChange(next) {
    setQuoteQ(next)
    setQuoteOffset(0)
    if (useDemo) {
      applyDemoState(loadCrmDemoState(), {
        quoteQ: next,
        quoteOffset: 0,
      })
    }
  }

  function handleLeadSearchChange(next) {
    setLeadQ(next)
    setLeadOffset(0)
    if (useDemo) {
      applyDemoState(loadCrmDemoState(), {
        leadQ: next,
        leadOffset: 0,
      })
    }
  }

  function handleQuoteProjectTypeChange(next) {
    setQuoteProjectType(next)
    setQuoteOffset(0)
    if (useDemo) {
      applyDemoState(loadCrmDemoState(), {
        quoteProjectType: next,
        quoteOffset: 0,
      })
    }
  }

  function handleLeadProjectTypeChange(next) {
    setLeadProjectType(next)
    setLeadOffset(0)
    if (useDemo) {
      applyDemoState(loadCrmDemoState(), {
        leadProjectType: next,
        leadOffset: 0,
      })
    }
  }

  function handleQuoteFromChange(next) {
    setQuoteFrom(next)
    setQuoteOffset(0)
    if (useDemo) {
      applyDemoState(loadCrmDemoState(), {
        quoteFrom: next,
        quoteOffset: 0,
      })
    }
  }

  function handleQuoteToChange(next) {
    setQuoteTo(next)
    setQuoteOffset(0)
    if (useDemo) {
      applyDemoState(loadCrmDemoState(), {
        quoteTo: next,
        quoteOffset: 0,
      })
    }
  }

  function handleLeadFromChange(next) {
    setLeadFrom(next)
    setLeadOffset(0)
    if (useDemo) {
      applyDemoState(loadCrmDemoState(), {
        leadFrom: next,
        leadOffset: 0,
      })
    }
  }

  function handleLeadToChange(next) {
    setLeadTo(next)
    setLeadOffset(0)
    if (useDemo) {
      applyDemoState(loadCrmDemoState(), {
        leadTo: next,
        leadOffset: 0,
      })
    }
  }

  function handleQuotePage(delta) {
    const next = Math.max(0, quoteOffset + delta)
    setQuoteOffset(next)
    if (useDemo) {
      applyDemoState(loadCrmDemoState(), { quoteOffset: next })
    }
  }

  function handleLeadPage(delta) {
    const next = Math.max(0, leadOffset + delta)
    setLeadOffset(next)
    if (useDemo) {
      applyDemoState(loadCrmDemoState(), { leadOffset: next })
    }
  }

  function handleAuditAction(next) {
    setAuditAction(next)
    setAuditOffset(0)
    setAuditError('')
    if (useDemo) {
      applyDemoState(loadCrmDemoState(), {
        auditAction: next,
        auditOffset: 0,
      })
    }
  }

  function handleAuditPage(delta) {
    const next = Math.max(0, auditOffset + delta)
    setAuditOffset(next)
    if (useDemo) {
      applyDemoState(loadCrmDemoState(), { auditOffset: next })
    }
  }

  function handleSeriesGrain(next) {
    setSeriesGrain(next)
    if (useDemo) {
      applyDemoState(loadCrmDemoState(), { seriesGrain: next })
    }
  }

  function handleExport(resource, format) {
    const localRows =
      resource === 'quotes'
        ? useDemo
          ? demoFullRef.current?.quotes || quotes
          : quotes
        : useDemo
          ? demoFullRef.current?.leads || leads
          : leads
    const saveLocal = () => {
      if (format === 'csv') {
        downloadCsv(`pixelayer-${resource}.csv`, localRows)
      } else {
        downloadJson(`pixelayer-${resource}.json`, localRows)
      }
    }
    if (useDemo || !apiBase || !token.trim()) {
      saveLocal()
      return
    }
    const status =
      resource === 'quotes' ? quoteStatus || undefined : leadStatus || undefined
    const q =
      resource === 'quotes'
        ? quoteQ.trim() || undefined
        : leadQ.trim() || undefined
    const projectType =
      resource === 'quotes'
        ? quoteProjectType || undefined
        : leadProjectType || undefined
    const from =
      resource === 'quotes' ? quoteFrom || undefined : leadFrom || undefined
    const to =
      resource === 'quotes' ? quoteTo || undefined : leadTo || undefined
    ;(async () => {
      setLoading(true)
      setError('')
      try {
        const { blob, filename } = await exportCrmResource(
          apiBase,
          token.trim(),
          resource,
          format,
          { status, q, projectType, from, to }
        )
        downloadBlob(filename, blob)
      } catch (e) {
        setError(errorMessage(e))
      } finally {
        setLoading(false)
      }
    })()
  }

  function handleResetDemo() {
    applyDemoState(resetCrmDemoState())
  }

  async function handleRetry() {
    if (useDemo || !apiBase) return
    setError('')
    setAuditError('')
    setLoading(true)
    try {
      applyLive(await fetchLive())
      if (token.trim()) {
        try {
          setMe(normalizeMe(await getMe(apiBase, token.trim())))
          setMeLoadedKey(`${apiBase}\n${token.trim()}\nme`)
        } catch (e) {
          setMe({
            auth: 'bearer',
            role: null,
            permissions: {
              list: false,
              write: false,
              backup: false,
              audit: false,
            },
          })
          setMeLoadedKey(`${apiBase}\n${token.trim()}\nme`)
          setError(errorMessage(e))
        }
      }
      if (tab === 'audit' && token.trim()) {
        try {
          const page = await listAuditRecent(apiBase, token.trim(), PAGE_SIZE, {
            offset: auditOffset,
            action: auditAction || undefined,
          })
          setAudits(Array.isArray(page.items) ? page.items : [])
          setAuditTotal(Number(page.total) || 0)
          setAuditError('')
          setAuditLoadedKey(
            `${apiBase}\n${token}\n${auditAction}\n${auditOffset}`
          )
        } catch (e) {
          setAudits([])
          setAuditTotal(0)
          setAuditError(errorMessage(e))
        }
      }
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setLoading(false)
    }
  }

  function emptyQuotesMessage() {
    return emptyCrmListMessage({
      useDemo,
      error,
      hasToken: Boolean(token.trim()),
      filtered: Boolean(
        quoteStatus || quoteQ.trim() || quoteProjectType || quoteFrom || quoteTo
      ),
      emptyDefault: t.emptyQuotes,
      emptyNeedToken: t.emptyNeedToken,
      emptyFiltered: t.emptyFiltered,
      emptyLoadFailed: t.emptyLoadFailed,
    })
  }

  function emptyLeadsMessage() {
    return emptyCrmListMessage({
      useDemo,
      error,
      hasToken: Boolean(token.trim()),
      filtered: Boolean(
        leadStatus || leadQ.trim() || leadProjectType || leadFrom || leadTo
      ),
      emptyDefault: t.emptyLeads,
      emptyNeedToken: t.emptyNeedToken,
      emptyFiltered: t.emptyFiltered,
      emptyLoadFailed: t.emptyLoadFailed,
    })
  }

  const errMsg = mapLiveError(error, t)
  const auditErrMsg = mapLiveError(auditError, t, { audit: true })

  function formatAuditDetail(detail) {
    if (detail == null) return '—'
    if (typeof detail === 'string') return detail
    try {
      return JSON.stringify(detail)
    } catch {
      return String(detail)
    }
  }

  function closeQuoteDrawer() {
    setDrawerQuote(null)
  }

  useEffect(() => {
    if (!drawerQuote) return undefined
    const onKey = (event) => {
      if (event.key === 'Escape') closeQuoteDrawer()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [drawerQuote])

  useEffect(() => {
    if (!drawerAuditKey || !drawerQuote) return undefined
    let active = true
    listAuditRecent(apiBase, token.trim(), 50, { resourceId: drawerQuote.id })
      .then((page) => {
        if (!active) return
        setDrawerAudits(Array.isArray(page.items) ? page.items : [])
        setDrawerAuditError('')
      })
      .catch((e) => {
        if (!active) return
        setDrawerAudits([])
        setDrawerAuditError(
          mapLiveError(
            errorMessage(e),
            lang === 'en'
              ? {
                  unauthorized: 'Unauthorized — check your token.',
                  forbidden:
                    'Forbidden — this token cannot perform that action (check role / permissions).',
                  auditForbidden:
                    'Forbidden — audit requires an admin token (not crm/readonly).',
                  networkError:
                    'Could not reach the API — check the URL, CORS, and your connection.',
                  serverError: 'API error — try again in a moment.',
                }
              : {
                  unauthorized: '未授权 — 请检查令牌。',
                  forbidden:
                    '无权限 — 当前令牌不能执行该操作（请检查角色/权限）。',
                  auditForbidden:
                    '无权限 — 审计需要管理员令牌（crm/readonly 不可）。',
                  networkError: '无法连接 API — 请检查地址、CORS 与网络。',
                  serverError: 'API 出错 — 请稍后再试。',
                },
            { audit: true }
          )
        )
      })
      .finally(() => {
        if (active) setDrawerAuditLoadedKey(drawerAuditKey)
      })
    return () => {
      active = false
    }
  }, [drawerAuditKey, drawerQuote, apiBase, token, lang])

  const calcSiteBase = ESTIMATOR_URL
  const localQuoteRef = loadQuoteRef()
  const localForm = loadEstimatorForm()
  const localAccept = localQuoteRef ? getQuoteAcceptance(localQuoteRef) : null
  const localList = listLocalEngagements()
  const localStage = engagementStage(localAccept)
  const STAGE_LABEL = isEn
    ? {
        draft: 'Draft',
        signed: 'Signed',
        deposit: 'Deposit marked',
        kickoff: 'Kickoff complete',
      }
    : {
        draft: '草案',
        signed: '已签署',
        deposit: '已标记定金',
        kickoff: '开工完成',
      }

  function currentEngagementRecord() {
    return buildEngagementRecord({
      quoteRef: localQuoteRef,
      projectType: localForm?.projectType || 'landing',
      addOnIds: localForm?.addOnIds || [],
      extraSections: localForm?.extraSections || '0',
      clientName: localForm?.clientName || localAccept?.clientName || '',
    })
  }

  return (
    <section className="crm-admin no-print" aria-labelledby="crm-title">
      <div className="container">
        <h2 id="crm-title" className="section-title">
          {t.title}
          {useDemo ? (
            <span className="crm-demo-badge">{t.demoBadge}</span>
          ) : null}
        </h2>
        <p className="section-subtitle">
          {useDemo ? t.demoHint : apiBase ? t.hint : t.noApi}
        </p>

        <div className="crm-admin-mode-row">
          {apiBase ? (
            <button
              type="button"
              className="btn btn-outline"
              onClick={handleToggleDemo}
            >
              {useDemo ? t.useLive : t.useDemo}
            </button>
          ) : null}
          {useDemo ? (
            <button
              type="button"
              className="btn btn-outline"
              onClick={handleResetDemo}
            >
              {t.resetDemo}
            </button>
          ) : null}
          <a
            className="btn btn-outline"
            href={`${ESTIMATOR_URL.replace(/\/?$/, '/')}?portal=demo`}
          >
            {t.openPortal}
          </a>
        </div>

        <section
          className="crm-local-engagement"
          aria-labelledby="crm-local-title"
        >
          <h3 id="crm-local-title">{t.localTitle}</h3>
          <p>{t.localHint}</p>
          {localQuoteRef ? (
            <>
              <dl className="crm-local-meta">
                <div>
                  <dt>Quote</dt>
                  <dd>
                    <code>{localQuoteRef}</code>
                  </dd>
                </div>
                <div>
                  <dt>{t.localStage}</dt>
                  <dd>{STAGE_LABEL[localStage] || localStage}</dd>
                </div>
                {localAccept?.signerName ? (
                  <div>
                    <dt>{t.localSigner}</dt>
                    <dd>{localAccept.signerName}</dd>
                  </div>
                ) : null}
              </dl>
              <div className="crm-local-actions">
                <a
                  className="btn btn-outline"
                  href={buildProposalUrl({
                    base: ESTIMATOR_URL,
                    tab: 'sow',
                    projectType: localForm?.projectType || 'landing',
                    addOnIds: localForm?.addOnIds || [],
                    extraSections: localForm?.extraSections || '0',
                    quoteRef: localQuoteRef,
                    clientName: localForm?.clientName,
                  })}
                >
                  {t.openProposalRow}
                </a>
                <a
                  className="btn btn-outline"
                  href={buildPortalQuoteUrl({
                    base: ESTIMATOR_URL,
                    projectType: localForm?.projectType || 'landing',
                    addOnIds: localForm?.addOnIds || [],
                    extraSections: localForm?.extraSections || '0',
                    quoteRef: localQuoteRef,
                    clientName: localForm?.clientName,
                  })}
                >
                  {t.openPortalRow}
                </a>
                {localAccept?.acceptedAt ? (
                  <>
                    <button
                      type="button"
                      className="btn btn-outline"
                      onClick={() =>
                        downloadEngagementJson(currentEngagementRecord())
                      }
                    >
                      {t.downloadJson}
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline"
                      onClick={() =>
                        downloadEngagementMarkdown(
                          currentEngagementRecord(),
                          isEn ? 'en' : 'zh'
                        )
                      }
                    >
                      {t.downloadMd}
                    </button>
                  </>
                ) : null}
              </div>
              {localList.length > 1 ? (
                <p className="crm-local-count">
                  {isEn
                    ? `${localList.length} signed quotes in this browser`
                    : `本浏览器共 ${localList.length} 条已签署报价`}
                </p>
              ) : null}
            </>
          ) : (
            <p>{t.localEmpty}</p>
          )}
        </section>

        {!useDemo && apiBase ? (
          <form className="crm-admin-token-form" onSubmit={handleSaveToken}>
            <label htmlFor="admin-token">{t.tokenLabel}</label>
            <div className="crm-admin-token-row">
              <input
                id="admin-token"
                type="password"
                autoComplete="off"
                value={token}
                onChange={(e) => setToken(e.target.value)}
              />
              <button type="submit" className="btn btn-outline">
                {savedToken ? '✓' : t.save}
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={refreshLive}
                disabled={busy || !token.trim()}
              >
                {busy ? '…' : t.refresh}
              </button>
            </div>
            {resolvedMe?.role ? (
              <p className="crm-admin-role" data-testid="crm-role">
                {t.roleLabel}: <strong>{resolvedMe.role}</strong>
              </p>
            ) : null}
            {!canWrite && resolvedMe && token.trim() ? (
              <p className="crm-admin-hint">{t.readonlyHint}</p>
            ) : null}
          </form>
        ) : null}

        <div className="crm-admin-tabs" role="tablist">
          {TABS.map((id) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              className={`crm-admin-tab${tab === id ? ' crm-admin-tab--active' : ''}`}
              onClick={() => setTab(id)}
            >
              {id === 'stats'
                ? t.tabStats
                : id === 'quotes'
                  ? t.tabQuotes
                  : id === 'leads'
                    ? t.tabLeads
                    : t.tabAudit}
            </button>
          ))}
        </div>

        {error && !useDemo ? (
          <div className="crm-admin-error-row" role="alert">
            <p className="crm-admin-error">{errMsg}</p>
            <button
              type="button"
              className="btn btn-outline"
              onClick={handleRetry}
              disabled={busy}
            >
              {t.retry}
            </button>
          </div>
        ) : null}

        {tab === 'stats' && stats ? (
          <>
            <div className="crm-stats-grid">
              <div className="crm-stat-card">
                <span className="crm-stat-label">{t.totalQuotes}</span>
                <span className="crm-stat-value">{stats.totalQuotes}</span>
                <ul className="crm-stat-breakdown">
                  {Object.entries(stats.quotesByStatus || {}).map(([k, v]) => (
                    <li key={k}>
                      {k}: {v}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="crm-stat-card">
                <span className="crm-stat-label">{t.totalLeads}</span>
                <span className="crm-stat-value">{stats.totalLeads}</span>
                <ul className="crm-stat-breakdown">
                  {Object.entries(stats.leadsByStatus || {}).map(([k, v]) => (
                    <li key={k}>
                      {k}: {v}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <div className="crm-series">
              <div className="crm-series-head">
                <h3 className="crm-series-title">{t.seriesTitle}</h3>
                <div
                  className="crm-series-toggle"
                  role="group"
                  aria-label={t.seriesTitle}
                >
                  <button
                    type="button"
                    className={`btn btn-outline${seriesGrain === 'day' ? ' crm-series-toggle--active' : ''}`}
                    aria-pressed={seriesGrain === 'day'}
                    onClick={() => handleSeriesGrain('day')}
                  >
                    {t.seriesDay}
                  </button>
                  <button
                    type="button"
                    className={`btn btn-outline${seriesGrain === 'week' ? ' crm-series-toggle--active' : ''}`}
                    aria-pressed={seriesGrain === 'week'}
                    onClick={() => handleSeriesGrain('week')}
                  >
                    {t.seriesWeek}
                  </button>
                </div>
              </div>
              <div className="crm-series-grid">
                <CrmSparkBars
                  label={t.seriesQuotes}
                  series={series?.quotes}
                  emptyLabel={t.seriesEmpty}
                />
                <CrmSparkBars
                  label={t.seriesLeads}
                  series={series?.leads}
                  emptyLabel={t.seriesEmpty}
                />
              </div>
            </div>
          </>
        ) : null}

        {tab === 'quotes' ? (
          <>
            <div className="crm-admin-toolbar">
              <label className="crm-admin-filter">
                <span>{t.status}</span>
                <select
                  value={quoteStatus}
                  onChange={(e) => handleQuoteFilterChange(e.target.value)}
                  aria-label={t.status}
                >
                  <option value="">{t.filterAll}</option>
                  {QUOTE_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </label>
              <label className="crm-admin-filter">
                <span>{t.projectType}</span>
                <select
                  value={quoteProjectType}
                  onChange={(e) => handleQuoteProjectTypeChange(e.target.value)}
                  aria-label={t.projectType}
                >
                  <option value="">{t.filterAllTypes}</option>
                  {PROJECT_TYPES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </label>
              <label className="crm-admin-filter">
                <span>{t.dateFrom}</span>
                <input
                  type="date"
                  value={quoteFrom}
                  onChange={(e) => handleQuoteFromChange(e.target.value)}
                  aria-label={t.dateFrom}
                />
              </label>
              <label className="crm-admin-filter">
                <span>{t.dateTo}</span>
                <input
                  type="date"
                  value={quoteTo}
                  onChange={(e) => handleQuoteToChange(e.target.value)}
                  aria-label={t.dateTo}
                />
              </label>
              <label className="crm-admin-filter crm-admin-search">
                <span>{t.search}</span>
                <input
                  type="search"
                  value={quoteQ}
                  onChange={(e) => handleQuoteSearchChange(e.target.value)}
                  placeholder={t.searchQuotes}
                  aria-label={t.searchQuotes}
                />
              </label>
              <div className="crm-admin-pager">
                <span>
                  {t.pageOf(
                    quoteTotal === 0 ? 0 : quoteOffset + 1,
                    Math.min(quoteOffset + quotes.length, quoteTotal),
                    quoteTotal
                  )}
                </span>
                <button
                  type="button"
                  className="btn btn-outline"
                  disabled={quoteOffset <= 0 || busy}
                  onClick={() => handleQuotePage(-PAGE_SIZE)}
                >
                  {t.prevPage}
                </button>
                <button
                  type="button"
                  className="btn btn-outline"
                  disabled={quoteOffset + PAGE_SIZE >= quoteTotal || busy}
                  onClick={() => handleQuotePage(PAGE_SIZE)}
                >
                  {t.nextPage}
                </button>
              </div>
              <div className="crm-admin-export">
                <button
                  type="button"
                  className="btn btn-outline"
                  disabled={!quotes.length || busy}
                  onClick={() => handleExport('quotes', 'json')}
                >
                  {t.exportJson}
                </button>
                <button
                  type="button"
                  className="btn btn-outline"
                  disabled={!quotes.length || busy}
                  onClick={() => handleExport('quotes', 'csv')}
                >
                  {t.exportCsv}
                </button>
              </div>
            </div>
            {quotes.length === 0 && !busy ? (
              <p>{emptyQuotesMessage()}</p>
            ) : (
              <div className="crm-admin-table-wrap">
                <table className="crm-admin-table">
                  <thead>
                    <tr>
                      <th>{t.created}</th>
                      <th>{t.type}</th>
                      <th>{t.range}</th>
                      <th>{t.linked}</th>
                      <th>{t.status}</th>
                      <th>{t.notes}</th>
                      <th>{t.openCalc}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {quotes.map((row) => (
                      <tr key={row.id}>
                        <td>
                          <time dateTime={row.createdAt}>
                            {new Date(row.createdAt).toLocaleString()}
                          </time>
                          <div className="crm-admin-id-cell">
                            <code className="crm-admin-id">
                              {row.id.slice(0, 8)}…
                            </code>
                            <button
                              type="button"
                              className="btn btn-outline crm-admin-details"
                              onClick={() => setDrawerQuote(row)}
                            >
                              {t.openDetails}
                            </button>
                          </div>
                        </td>
                        <td>{row.projectType}</td>
                        <td>
                          ${row.min?.toLocaleString()} – $
                          {row.max?.toLocaleString()}
                        </td>
                        <td>{leadCountForQuote(row, leadsByRef)}</td>
                        <td>
                          <select
                            value={row.status || 'draft'}
                            onChange={(e) =>
                              handleQuoteStatus(row.id, e.target.value)
                            }
                            aria-label={`${t.status} ${row.id}`}
                            disabled={!canWrite}
                          >
                            {QUOTE_STATUSES.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td>
                          <textarea
                            className="crm-admin-notes"
                            key={`${row.id}-notes-${row.notes || ''}`}
                            defaultValue={row.notes || ''}
                            placeholder={canWrite ? t.notesPlaceholder : ''}
                            rows={2}
                            aria-label={`${t.notes} ${row.id}`}
                            readOnly={!canWrite}
                            onBlur={(e) => {
                              if (!canWrite) return
                              const next = e.target.value.trim() || null
                              const prev = row.notes || null
                              if (next !== prev) {
                                handleQuoteNotes(row.id, next)
                              }
                            }}
                          />
                        </td>
                        <td>
                          <a
                            href={buildCalculatorLoadUrl(calcSiteBase, row.id)}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            {t.openCalc}
                          </a>
                          {' · '}
                          <a
                            href={buildPortalQuoteUrl({
                              base: ESTIMATOR_URL,
                              projectType: row.projectType,
                              addOnIds: row.addOnIds || [],
                              extraSections: row.extraSections ?? '0',
                              quoteRef: row.id || row.quoteRef,
                            })}
                          >
                            {t.openPortalRow}
                          </a>
                          {' · '}
                          <a
                            href={buildProposalUrl({
                              base: ESTIMATOR_URL,
                              tab: 'sow',
                              projectType: row.projectType,
                              addOnIds: row.addOnIds || [],
                              extraSections: row.extraSections ?? '0',
                              quoteRef: row.id || row.quoteRef,
                            })}
                          >
                            {t.openProposalRow}
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        ) : null}

        {tab === 'leads' ? (
          <>
            <div className="crm-admin-toolbar">
              <label className="crm-admin-filter">
                <span>{t.status}</span>
                <select
                  value={leadStatus}
                  onChange={(e) => handleLeadFilterChange(e.target.value)}
                  aria-label={t.status}
                >
                  <option value="">{t.filterAll}</option>
                  {LEAD_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </label>
              <label className="crm-admin-filter">
                <span>{t.projectType}</span>
                <select
                  value={leadProjectType}
                  onChange={(e) => handleLeadProjectTypeChange(e.target.value)}
                  aria-label={t.projectType}
                >
                  <option value="">{t.filterAllTypes}</option>
                  {PROJECT_TYPES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </label>
              <label className="crm-admin-filter">
                <span>{t.dateFrom}</span>
                <input
                  type="date"
                  value={leadFrom}
                  onChange={(e) => handleLeadFromChange(e.target.value)}
                  aria-label={t.dateFrom}
                />
              </label>
              <label className="crm-admin-filter">
                <span>{t.dateTo}</span>
                <input
                  type="date"
                  value={leadTo}
                  onChange={(e) => handleLeadToChange(e.target.value)}
                  aria-label={t.dateTo}
                />
              </label>
              <label className="crm-admin-filter crm-admin-search">
                <span>{t.search}</span>
                <input
                  type="search"
                  value={leadQ}
                  onChange={(e) => handleLeadSearchChange(e.target.value)}
                  placeholder={t.searchLeads}
                  aria-label={t.searchLeads}
                />
              </label>
              <div className="crm-admin-pager">
                <span>
                  {t.pageOf(
                    leadTotal === 0 ? 0 : leadOffset + 1,
                    Math.min(leadOffset + leads.length, leadTotal),
                    leadTotal
                  )}
                </span>
                <button
                  type="button"
                  className="btn btn-outline"
                  disabled={leadOffset <= 0 || busy}
                  onClick={() => handleLeadPage(-PAGE_SIZE)}
                >
                  {t.prevPage}
                </button>
                <button
                  type="button"
                  className="btn btn-outline"
                  disabled={leadOffset + PAGE_SIZE >= leadTotal || busy}
                  onClick={() => handleLeadPage(PAGE_SIZE)}
                >
                  {t.nextPage}
                </button>
              </div>
              <div className="crm-admin-export">
                <button
                  type="button"
                  className="btn btn-outline"
                  disabled={!leads.length || busy}
                  onClick={() => handleExport('leads', 'json')}
                >
                  {t.exportJson}
                </button>
                <button
                  type="button"
                  className="btn btn-outline"
                  disabled={!leads.length || busy}
                  onClick={() => handleExport('leads', 'csv')}
                >
                  {t.exportCsv}
                </button>
              </div>
            </div>
            {leads.length === 0 && !busy ? (
              <p>{emptyLeadsMessage()}</p>
            ) : (
              <div className="crm-admin-table-wrap">
                <table className="crm-admin-table">
                  <thead>
                    <tr>
                      <th>{t.created}</th>
                      <th>{t.name}</th>
                      <th>{t.email}</th>
                      <th>{t.source}</th>
                      <th>{t.status}</th>
                      <th>{t.notes}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {leads.map((row) => (
                      <tr key={row.id}>
                        <td>
                          <time dateTime={row.createdAt}>
                            {new Date(row.createdAt).toLocaleString()}
                          </time>
                          {row.quoteRef ? (
                            <code className="crm-admin-id">
                              ref {row.quoteRef.slice(0, 8)}…
                            </code>
                          ) : null}
                        </td>
                        <td>{row.name}</td>
                        <td>{row.email}</td>
                        <td>{row.source}</td>
                        <td>
                          <select
                            value={row.status || 'new'}
                            onChange={(e) =>
                              handleLeadStatus(row.id, e.target.value)
                            }
                            aria-label={`${t.status} ${row.id}`}
                            disabled={!canWrite}
                          >
                            {LEAD_STATUSES.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td>
                          <textarea
                            className="crm-admin-notes"
                            key={`${row.id}-notes-${row.notes || ''}`}
                            defaultValue={row.notes || ''}
                            placeholder={canWrite ? t.notesPlaceholder : ''}
                            rows={2}
                            aria-label={`${t.notes} ${row.id}`}
                            readOnly={!canWrite}
                            onBlur={(e) => {
                              if (!canWrite) return
                              const next = e.target.value.trim() || null
                              const prev = row.notes || null
                              if (next !== prev) {
                                handleLeadNotes(row.id, next)
                              }
                            }}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        ) : null}

        {tab === 'audit' ? (
          <>
            <p className="crm-admin-hint">{t.auditHint}</p>
            <div className="crm-admin-toolbar">
              <label className="crm-admin-filter">
                {t.action}
                <select
                  value={auditAction}
                  onChange={(e) => handleAuditAction(e.target.value)}
                  aria-label={t.action}
                >
                  <option value="">{t.filterAllActions}</option>
                  {AUDIT_ACTIONS.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </label>
              <div className="crm-admin-pager">
                <span>
                  {t.pageOf(
                    auditTotal === 0 ? 0 : auditOffset + 1,
                    Math.min(auditOffset + audits.length, auditTotal),
                    auditTotal
                  )}
                </span>
                <button
                  type="button"
                  className="btn btn-outline"
                  disabled={auditOffset <= 0 || busy}
                  onClick={() => handleAuditPage(-PAGE_SIZE)}
                >
                  {t.prevPage}
                </button>
                <button
                  type="button"
                  className="btn btn-outline"
                  disabled={auditOffset + PAGE_SIZE >= auditTotal || busy}
                  onClick={() => handleAuditPage(PAGE_SIZE)}
                >
                  {t.nextPage}
                </button>
              </div>
            </div>
            {auditErrMsg && !useDemo ? (
              <div className="crm-admin-error-row" role="alert">
                <p className="crm-admin-error">{auditErrMsg}</p>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={handleRetry}
                  disabled={busy || !token.trim()}
                >
                  {t.retry}
                </button>
              </div>
            ) : null}
            {audits.length === 0 && !busy && !auditErrMsg ? (
              <p>{t.emptyAudit}</p>
            ) : audits.length > 0 ? (
              <div className="crm-admin-table-wrap">
                <table className="crm-admin-table">
                  <thead>
                    <tr>
                      <th>{t.created}</th>
                      <th>{t.action}</th>
                      <th>{t.resource}</th>
                      <th>{t.role}</th>
                      <th>{t.detail}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {audits.map((row) => (
                      <tr key={row.id}>
                        <td>
                          <time dateTime={row.createdAt}>
                            {new Date(row.createdAt).toLocaleString()}
                          </time>
                        </td>
                        <td>
                          <code>{row.action}</code>
                        </td>
                        <td>
                          {row.resourceType || '—'}
                          {row.resourceId ? (
                            <code className="crm-admin-id">
                              {String(row.resourceId).slice(0, 8)}…
                            </code>
                          ) : null}
                        </td>
                        <td>{row.role || '—'}</td>
                        <td>
                          <code className="crm-admin-id">
                            {formatAuditDetail(row.detail)}
                          </code>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
          </>
        ) : null}
      </div>
      <CrmQuoteDrawer
        lang={lang}
        quote={openDrawerQuote}
        leads={drawerLeads}
        audits={shownDrawerAudits}
        auditError={shownDrawerAuditError}
        auditLoading={shownDrawerAuditLoading}
        onClose={closeQuoteDrawer}
      />
    </section>
  )
}
