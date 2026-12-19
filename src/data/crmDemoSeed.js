/** Deterministic demo CRM fixtures for zero-config `?admin=1` walkthroughs. */

const DAY = 24 * 60 * 60 * 1000

function daysAgo(n) {
  return new Date(Date.now() - n * DAY).toISOString()
}

function padUuid(prefix, i) {
  const hex = i.toString(16).padStart(12, '0')
  return `${prefix}-${hex.slice(0, 4)}-4${hex.slice(4, 7)}-8${hex.slice(7, 10)}-${hex.slice(0, 12)}`
}

/** Extra rows so demo pagination (20/page) can be exercised in tests. */
const EXTRA_QUOTES = Array.from({ length: 18 }, (_, i) => {
  const id = padUuid('e1111111', i + 1)
  return {
    id,
    projectType: 'landing',
    addOnIds: [],
    extraSections: 0,
    min: 500 + i,
    max: 700 + i,
    lang: 'en',
    status: 'draft',
    createdAt: daysAgo(50 + i),
    quoteRef: id,
  }
})

const EXTRA_LEADS = Array.from({ length: 18 }, (_, i) => {
  const id = padUuid('f2222222', i + 1)
  return {
    id,
    name: `Demo Lead ${i + 1}`,
    email: `demo${i + 1}@example.com`,
    source: 'landing',
    status: 'new',
    projectType: 'landing',
    quoteRef: EXTRA_QUOTES[i]?.id,
    createdAt: daysAgo(51 + i),
    message: 'Pagination fixture',
  }
})

/** @type {{ quotes: object[], leads: object[] }} */
export const CRM_DEMO_SEED = {
  quotes: [
    {
      id: 'a1111111-1111-4111-8111-111111111111',
      projectType: 'landing',
      addOnIds: ['i18n', 'analytics'],
      extraSections: 1,
      min: 920,
      max: 1380,
      lang: 'en',
      status: 'sent',
      notes: 'Waiting on logo assets',
      createdAt: daysAgo(12),
      quoteRef: 'a1111111-1111-4111-8111-111111111111',
    },
    {
      id: 'b2222222-2222-4222-8222-222222222222',
      projectType: 'website',
      addOnIds: ['i18n'],
      extraSections: 3,
      min: 2100,
      max: 3400,
      lang: 'en',
      status: 'accepted',
      createdAt: daysAgo(28),
      quoteRef: 'b2222222-2222-4222-8222-222222222222',
    },
    {
      id: 'c3333333-3333-4333-8333-333333333333',
      projectType: 'dashboard',
      addOnIds: ['auth', 'api'],
      extraSections: 0,
      min: 4200,
      max: 6800,
      lang: 'zh',
      status: 'draft',
      createdAt: daysAgo(3),
      quoteRef: 'c3333333-3333-4333-8333-333333333333',
    },
    {
      id: 'd4444444-4444-4444-8444-444444444444',
      projectType: 'landing',
      addOnIds: [],
      extraSections: 0,
      min: 680,
      max: 980,
      lang: 'en',
      status: 'declined',
      createdAt: daysAgo(45),
      quoteRef: 'd4444444-4444-4444-8444-444444444444',
    },
    ...EXTRA_QUOTES,
  ],
  leads: [
    {
      id: 'lead-aaaa-1111-4111-8111-aaaaaaaaaaaa',
      name: 'Alex Chen',
      email: 'alex@example-startup.com',
      source: 'landing',
      status: 'qualified',
      projectType: 'landing',
      notes: 'Prefers WeChat follow-up',
      quoteRef: 'a1111111-1111-4111-8111-111111111111',
      createdAt: daysAgo(11),
      message: 'Need bilingual landing before product launch.',
    },
    {
      id: 'lead-bbbb-2222-4222-8222-bbbbbbbbbbbb',
      name: 'Jordan Lee',
      email: 'jordan@example-agency.co',
      source: 'calculator',
      status: 'contacted',
      projectType: 'website',
      quoteRef: 'b2222222-2222-4222-8222-222222222222',
      createdAt: daysAgo(27),
      message: 'White-label site for client — deposit OK.',
    },
    {
      id: 'lead-cccc-3333-4333-8333-cccccccccccc',
      name: 'Sam Rivera',
      email: 'sam@example.io',
      source: 'landing',
      status: 'new',
      projectType: 'dashboard',
      quoteRef: 'c3333333-3333-4333-8333-333333333333',
      createdAt: daysAgo(2),
      message: 'Dashboard UI quote — comparing vendors.',
    },
    {
      id: 'lead-dddd-4444-4444-8444-dddddddddddd',
      name: 'Taylor Ng',
      email: 'taylor@example.com',
      source: 'calculator',
      status: 'closed',
      projectType: 'landing',
      quoteRef: 'd4444444-4444-4444-8444-444444444444',
      createdAt: daysAgo(40),
      message: 'Went with in-house team.',
    },
    ...EXTRA_LEADS,
  ],
}

/** Sample audit rows for the CRM Audit tab in demo mode (read-only). */
const CRM_DEMO_AUDIT_CORE = [
  {
    id: 'aud-1111-1111-4111-8111-111111111111',
    createdAt: daysAgo(1),
    action: 'quote.patch',
    resourceType: 'quote',
    resourceId: 'a1111111-1111-4111-8111-111111111111',
    role: 'admin',
    detail: { status: 'sent', notes: true },
  },
  {
    id: 'aud-2222-2222-4222-8222-222222222222',
    createdAt: daysAgo(2),
    action: 'lead.patch',
    resourceType: 'lead',
    resourceId: 'lead-aaaa-1111-4111-8111-aaaaaaaaaaaa',
    role: 'crm',
    detail: { status: 'qualified' },
  },
  {
    id: 'aud-3333-3333-4333-8333-333333333333',
    createdAt: daysAgo(5),
    action: 'backup.download',
    resourceType: 'backup',
    resourceId: null,
    role: 'admin',
    detail: { driver: 'sqlite' },
  },
  {
    id: 'aud-4444-4444-4444-8444-444444444444',
    createdAt: daysAgo(8),
    action: 'quote.patch',
    resourceType: 'quote',
    resourceId: 'b2222222-2222-4222-8222-222222222222',
    role: 'admin',
    detail: { status: 'accepted' },
  },
  {
    id: 'aud-5555-5555-4555-8555-555555555555',
    createdAt: daysAgo(9),
    action: 'lead.patch',
    resourceType: 'lead',
    resourceId: 'lead-bbbb-2222-4222-8222-bbbbbbbbbbbb',
    role: 'crm',
    detail: 'follow-up logged',
  },
]

const CRM_DEMO_AUDIT_EXTRA = Array.from({ length: 18 }, (_, i) => {
  const n = String(i + 6).padStart(4, '0')
  return {
    id: `aud-extra-${n}-4111-8111-aaaaaaaaaaaa`,
    createdAt: daysAgo(10 + i),
    action: i % 2 === 0 ? 'quote.patch' : 'lead.patch',
    resourceType: i % 2 === 0 ? 'quote' : 'lead',
    resourceId: `extra-${n}-4111-8111-bbbbbbbbbbbb`,
    role: 'admin',
    detail: null,
  }
})

export const CRM_DEMO_AUDIT_SEED = [
  ...CRM_DEMO_AUDIT_CORE,
  ...CRM_DEMO_AUDIT_EXTRA,
]

export function cloneDemoSeed() {
  return {
    quotes: CRM_DEMO_SEED.quotes.map((q) => ({ ...q })),
    leads: CRM_DEMO_SEED.leads.map((l) => ({ ...l })),
  }
}

/** Page demo audit events (newest first in seed order). */
export function pageDemoAudit(action, offset, limit) {
  let items = CRM_DEMO_AUDIT_SEED.map((e) => ({ ...e }))
  if (action) items = items.filter((e) => e.action === action)
  const total = items.length
  return {
    items: items.slice(offset, offset + limit),
    total,
  }
}

/** Build stats payload matching estimator-api shape. */
export function computeCrmStats(quotes, leads) {
  const quotesByStatus = {}
  for (const q of quotes) {
    const s = q.status || 'draft'
    quotesByStatus[s] = (quotesByStatus[s] || 0) + 1
  }
  const leadsByStatus = {}
  for (const l of leads) {
    const s = l.status || 'new'
    leadsByStatus[s] = (leadsByStatus[s] || 0) + 1
  }
  return {
    totalQuotes: quotes.length,
    totalLeads: leads.length,
    quotesByStatus,
    leadsByStatus,
  }
}
