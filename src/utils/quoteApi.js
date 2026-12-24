/** Trim and strip trailing slashes from `VITE_QUOTE_API_URL`. */
export function normalizeQuoteApiBase(raw) {
  if (raw == null) return ''
  return String(raw).trim().replace(/\/+$/, '')
}

/** Matches estimator-api `GET :id` UUID rule. */
export const QUOTE_UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

/** Build deployed calculator URL with `?load=` for a saved quote id. */
export function buildCalculatorLoadUrl(siteBase, quoteId) {
  const base = normalizeQuoteApiBase(siteBase)
  if (!base || !QUOTE_UUID_RE.test(quoteId)) return ''
  return `${base}/?load=${encodeURIComponent(quoteId)}`
}

/**
 * Extract a quote UUID from a raw UUID, a calculator `?load=` URL,
 * or an estimator-api `/api/v1/quotes/:id` URL.
 */
export function extractQuoteIdFromInput(raw) {
  const input = String(raw ?? '').trim()
  if (!input) return ''
  if (QUOTE_UUID_RE.test(input)) return input

  try {
    const url = new URL(input)
    const load = url.searchParams.get('load')
    if (load && QUOTE_UUID_RE.test(load)) return load
    const last = url.pathname.split('/').filter(Boolean).at(-1) ?? ''
    return QUOTE_UUID_RE.test(last) ? last : ''
  } catch {
    const match = input.match(QUOTE_UUID_RE)
    return match?.[0] ?? ''
  }
}

/**
 * GET one quote row (full snapshot).
 * @param {string} baseUrl
 * @param {string} id
 * @param {{ signal?: AbortSignal }} [options]
 */
export async function getQuoteById(baseUrl, id, options = {}) {
  const { signal } = options
  if (!QUOTE_UUID_RE.test(id)) {
    throw new Error('Invalid id')
  }
  const url = `${baseUrl}/api/v1/quotes/${encodeURIComponent(id)}`
  const res = await fetch(url, {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal,
  })
  const text = await res.text()
  let json = {}
  try {
    json = text ? JSON.parse(text) : {}
  } catch {
    /* ignore */
  }
  if (!res.ok) {
    const msg =
      typeof json.error === 'string' && json.error
        ? json.error
        : `HTTP ${res.status}`
    throw new Error(msg)
  }
  if (!json.projectType) {
    throw new Error('Invalid response')
  }
  return json
}

/**
 * POST a quote snapshot to estimator-api.
 * @param {string} baseUrl - e.g. https://your-api.example.com
 * @param {object} body - projectType, addOnIds, extraSections, min, max, lang, quoteRef, summary
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<{ id: string, createdAt: string, path: string }>}
 */
export async function postQuoteSnapshot(baseUrl, body, options = {}) {
  const { signal } = options
  const url = `${baseUrl}/api/v1/quotes`
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
    signal,
  })
  const text = await res.text()
  let json = {}
  try {
    json = text ? JSON.parse(text) : {}
  } catch {
    /* ignore */
  }
  if (!res.ok) {
    const msg =
      typeof json.error === 'string' && json.error
        ? json.error
        : `HTTP ${res.status}`
    throw new Error(msg)
  }
  if (!json.id || typeof json.id !== 'string') {
    throw new Error('Invalid response')
  }
  return json
}

function appendListFilters(params, { status, q, projectType, from, to } = {}) {
  if (status) params.set('status', String(status))
  if (q) params.set('q', String(q))
  if (projectType) params.set('projectType', String(projectType))
  if (from) params.set('from', String(from))
  if (to) params.set('to', String(to))
}

export async function listQuotesRecent(
  baseUrl,
  token,
  limit = 20,
  options = {}
) {
  const { signal, offset = 0, status, q, projectType, from, to } = options
  const params = new URLSearchParams()
  params.set('limit', String(limit))
  if (offset) params.set('offset', String(offset))
  appendListFilters(params, { status, q, projectType, from, to })
  const url = `${baseUrl}/api/v1/quotes?${params}`
  const headers = { Accept: 'application/json' }
  if (token) headers.Authorization = `Bearer ${token}`
  const res = await fetch(url, { method: 'GET', headers, signal })
  const text = await res.text()
  let json = {}
  try {
    json = text ? JSON.parse(text) : {}
  } catch {
    /* ignore */
  }
  if (!res.ok) {
    const msg =
      typeof json.error === 'string' && json.error
        ? json.error
        : `HTTP ${res.status}`
    throw new Error(msg)
  }
  return json
}

export async function patchQuote(baseUrl, token, id, body, options = {}) {
  const { signal } = options
  if (!QUOTE_UUID_RE.test(id)) throw new Error('Invalid id')
  const url = `${baseUrl}/api/v1/quotes/${encodeURIComponent(id)}`
  const headers = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  }
  if (token) headers.Authorization = `Bearer ${token}`
  const res = await fetch(url, {
    method: 'PATCH',
    headers,
    body: JSON.stringify(body),
    signal,
  })
  const text = await res.text()
  let json = {}
  try {
    json = text ? JSON.parse(text) : {}
  } catch {
    /* ignore */
  }
  if (!res.ok) {
    const msg =
      typeof json.error === 'string' && json.error
        ? json.error
        : `HTTP ${res.status}`
    throw new Error(msg)
  }
  return json
}

/** @deprecated Prefer `patchQuote` — kept for callers that only change status. */
export async function patchQuoteStatus(
  baseUrl,
  token,
  id,
  status,
  options = {}
) {
  return patchQuote(baseUrl, token, id, { status }, options)
}

export async function postLead(baseUrl, body, options = {}) {
  const { signal } = options
  const url = `${baseUrl}/api/v1/leads`
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
    signal,
  })
  const text = await res.text()
  let json = {}
  try {
    json = text ? JSON.parse(text) : {}
  } catch {
    /* ignore */
  }
  if (!res.ok) {
    const msg =
      typeof json.error === 'string' && json.error
        ? json.error
        : `HTTP ${res.status}`
    throw new Error(msg)
  }
  return json
}

export async function listLeadsRecent(
  baseUrl,
  token,
  limit = 50,
  options = {}
) {
  const { signal, offset = 0, status, q, projectType, from, to } = options
  const params = new URLSearchParams()
  params.set('limit', String(limit))
  if (offset) params.set('offset', String(offset))
  appendListFilters(params, { status, q, projectType, from, to })
  const url = `${baseUrl}/api/v1/leads?${params}`
  const headers = { Accept: 'application/json' }
  if (token) headers.Authorization = `Bearer ${token}`
  const res = await fetch(url, { method: 'GET', headers, signal })
  const text = await res.text()
  let json = {}
  try {
    json = text ? JSON.parse(text) : {}
  } catch {
    /* ignore */
  }
  if (!res.ok) {
    const msg =
      typeof json.error === 'string' && json.error
        ? json.error
        : `HTTP ${res.status}`
    throw new Error(msg)
  }
  return json
}

export async function patchLead(baseUrl, token, id, body, options = {}) {
  const { signal } = options
  if (!QUOTE_UUID_RE.test(id)) throw new Error('Invalid id')
  const url = `${baseUrl}/api/v1/leads/${encodeURIComponent(id)}`
  const headers = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  }
  if (token) headers.Authorization = `Bearer ${token}`
  const res = await fetch(url, {
    method: 'PATCH',
    headers,
    body: JSON.stringify(body),
    signal,
  })
  const text = await res.text()
  let json = {}
  try {
    json = text ? JSON.parse(text) : {}
  } catch {
    /* ignore */
  }
  if (!res.ok) {
    const msg =
      typeof json.error === 'string' && json.error
        ? json.error
        : `HTTP ${res.status}`
    throw new Error(msg)
  }
  return json
}

/** @deprecated Prefer `patchLead` — kept for callers that only change status. */
export async function patchLeadStatus(
  baseUrl,
  token,
  id,
  status,
  options = {}
) {
  return patchLead(baseUrl, token, id, { status }, options)
}

/**
 * Download server-side export (JSON or CSV blob).
 * @param {'quotes'|'leads'} resource
 * @param {'json'|'csv'} format
 */
export async function exportCrmResource(
  baseUrl,
  token,
  resource,
  format = 'json',
  options = {}
) {
  const { signal, status, q, projectType, from, to } = options
  if (resource !== 'quotes' && resource !== 'leads') {
    throw new Error('Invalid resource')
  }
  const params = new URLSearchParams()
  params.set('format', format === 'csv' ? 'csv' : 'json')
  appendListFilters(params, { status, q, projectType, from, to })
  const url = `${baseUrl}/api/v1/export/${resource}?${params}`
  const headers = { Accept: format === 'csv' ? 'text/csv' : 'application/json' }
  if (token) headers.Authorization = `Bearer ${token}`
  const res = await fetch(url, { method: 'GET', headers, signal })
  if (!res.ok) {
    let msg = `HTTP ${res.status}`
    try {
      const json = await res.json()
      if (typeof json.error === 'string' && json.error) msg = json.error
    } catch {
      /* ignore */
    }
    throw new Error(msg)
  }
  const blob = await res.blob()
  const disposition = res.headers.get('content-disposition') || ''
  const match = disposition.match(/filename="([^"]+)"/i)
  const filename =
    match?.[1] || `pixelayer-${resource}.${format === 'csv' ? 'csv' : 'json'}`
  return { blob, filename }
}

/**
 * List audit events (admin / audit permission when tokens are configured).
 * @param {string} baseUrl
 * @param {string} token
 * @param {number} [limit]
 * @param {{ signal?: AbortSignal, offset?: number, action?: string }} [options]
 */
export async function listAuditRecent(
  baseUrl,
  token,
  limit = 20,
  options = {}
) {
  const { signal, offset = 0, action, resourceId } = options
  const params = new URLSearchParams()
  params.set('limit', String(limit))
  if (offset) params.set('offset', String(offset))
  if (action) params.set('action', String(action))
  if (resourceId) params.set('resourceId', String(resourceId))
  const url = `${baseUrl}/api/v1/audit?${params}`
  const headers = { Accept: 'application/json' }
  if (token) headers.Authorization = `Bearer ${token}`
  const res = await fetch(url, { method: 'GET', headers, signal })
  const text = await res.text()
  let json = {}
  try {
    json = text ? JSON.parse(text) : {}
  } catch {
    /* ignore */
  }
  if (!res.ok) {
    const msg =
      typeof json.error === 'string' && json.error
        ? json.error
        : `HTTP ${res.status}`
    throw new Error(msg)
  }
  return json
}

/**
 * Current auth role + permissions (`GET /api/v1/me`).
 * @param {string} baseUrl
 * @param {string} [token]
 * @param {{ signal?: AbortSignal }} [options]
 */
export async function getMe(baseUrl, token = '', options = {}) {
  const { signal } = options
  const url = `${baseUrl}/api/v1/me`
  const headers = { Accept: 'application/json' }
  if (token) headers.Authorization = `Bearer ${token}`
  const res = await fetch(url, { method: 'GET', headers, signal })
  const text = await res.text()
  let json = {}
  try {
    json = text ? JSON.parse(text) : {}
  } catch {
    /* ignore */
  }
  if (!res.ok) {
    const msg =
      typeof json.error === 'string' && json.error
        ? json.error
        : `HTTP ${res.status}`
    throw new Error(msg)
  }
  return json
}

export async function getStats(baseUrl, options = {}) {
  const { signal } = options
  const url = `${baseUrl}/api/v1/stats`
  const res = await fetch(url, {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal,
  })
  const text = await res.text()
  let json = {}
  try {
    json = text ? JSON.parse(text) : {}
  } catch {
    /* ignore */
  }
  if (!res.ok) {
    const msg =
      typeof json.error === 'string' && json.error
        ? json.error
        : `HTTP ${res.status}`
    throw new Error(msg)
  }
  return json
}

/**
 * Created-at time series for CRM charts.
 * @param {'day'|'week'} [grain]
 * @param {number} [days]
 */
export async function getStatsSeries(
  baseUrl,
  grain = 'day',
  days = 14,
  options = {}
) {
  const { signal } = options
  const params = new URLSearchParams()
  params.set('grain', grain === 'week' ? 'week' : 'day')
  params.set('days', String(days))
  const url = `${baseUrl}/api/v1/stats/series?${params}`
  const res = await fetch(url, {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal,
  })
  const text = await res.text()
  let json = {}
  try {
    json = text ? JSON.parse(text) : {}
  } catch {
    /* ignore */
  }
  if (!res.ok) {
    const msg =
      typeof json.error === 'string' && json.error
        ? json.error
        : `HTTP ${res.status}`
    throw new Error(msg)
  }
  return json
}
