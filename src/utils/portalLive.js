import { portalDemo } from '../data/clientPortalDemo'
import { getQuoteById, normalizeQuoteApiBase, QUOTE_UUID_RE } from './quoteApi'
import { mapQuoteRowToForm } from './quoteHydrate'
import { isQuoteAccepted } from './portalAcceptStore'
import {
  applyApiQuoteStatus,
  buildPortalFromQuote,
  normalizeApiQuoteStatus,
  resolveQuoteInputFromLocation,
  sanitizeClientName,
} from './portalFromQuote'

/**
 * UUID from `ref` or `load` on a portal / calculator URL.
 * @param {string} [search]
 */
export function resolvePortalQuoteId(search = window.location.search) {
  try {
    const params = new URLSearchParams(search)
    for (const key of ['ref', 'load']) {
      const v = params.get(key)
      if (v && QUOTE_UUID_RE.test(v)) return v
    }
  } catch {
    /* ignore */
  }
  return ''
}

/**
 * Build a portal project from a GET /api/v1/quotes/:id row.
 * Prefers stored min/max when valid; marks `liveApi` for UI copy.
 * @param {object} row
 * @param {{ accepted?: boolean, now?: Date }} [options]
 */
export function buildPortalFromApiQuote(
  row,
  { accepted = false, now = new Date() } = {}
) {
  const { form, quoteRef } = mapQuoteRowToForm(row)
  const clientName = sanitizeClientName(row.clientName || '')
  const min = Number(row.min)
  const max = Number(row.max)
  const useStoredRange =
    Number.isFinite(min) && Number.isFinite(max) && min > 0 && max >= min
  const quoteStatus = normalizeApiQuoteStatus(row.status)
  const localAccepted = accepted || isQuoteAccepted(quoteRef)
  const treatAccepted =
    quoteStatus === 'accepted' || (quoteStatus !== 'declined' && localAccepted)

  return applyApiQuoteStatus(
    buildPortalFromQuote({
      ...form,
      quoteRef,
      clientName,
      accepted: treatAccepted,
      now,
      ...(useStoredRange ? { min, max } : {}),
      liveApi: true,
    }),
    quoteStatus,
    now
  )
}

/**
 * Resolve the client portal project — live API when URL has a UUID and
 * `VITE_QUOTE_API_URL` is set; otherwise URL/local quote or demo.
 *
 * @param {{
 *   kind: 'demo' | 'quote' | null,
 *   search?: string,
 *   apiBase?: string,
 *   fetchQuote?: typeof getQuoteById,
 *   signal?: AbortSignal,
 * }} [options]
 */
export async function loadPortalProject(options = {}) {
  const {
    kind,
    search = window.location.search,
    apiBase = normalizeQuoteApiBase(import.meta.env.VITE_QUOTE_API_URL),
    fetchQuote = getQuoteById,
    signal,
  } = options

  if (kind !== 'quote') {
    return { status: 'demo', project: portalDemo, error: '', lang: null }
  }

  const input = resolveQuoteInputFromLocation(search)
  const localProject = () =>
    buildPortalFromQuote({
      ...input,
      accepted: isQuoteAccepted(input.quoteRef),
    })

  const id =
    resolvePortalQuoteId(search) ||
    (QUOTE_UUID_RE.test(input.quoteRef || '') ? input.quoteRef : '')

  if (!apiBase || !id) {
    return { status: 'local', project: localProject(), error: '', lang: null }
  }

  try {
    const row = await fetchQuote(apiBase, id, { signal })
    const { lang } = mapQuoteRowToForm(row)
    const project = buildPortalFromApiQuote(row)
    return { status: 'live', project, error: '', lang }
  } catch (e) {
    if (signal?.aborted) throw e
    return {
      status: 'fallback',
      project: localProject(),
      error: e instanceof Error ? e.message : String(e),
      lang: null,
    }
  }
}

/**
 * True when portal=quote should attempt a live API fetch before first paint.
 */
export function shouldFetchLivePortal(
  kind,
  search = window.location.search,
  apiBase = normalizeQuoteApiBase(import.meta.env.VITE_QUOTE_API_URL)
) {
  return (
    kind === 'quote' &&
    Boolean(apiBase) &&
    Boolean(resolvePortalQuoteId(search))
  )
}
