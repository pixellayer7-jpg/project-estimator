import { getQuoteById, normalizeQuoteApiBase } from './quoteApi'
import { mapQuoteRowToForm } from './quoteHydrate'
import {
  resolveQuoteInputFromLocation,
  sanitizeClientName,
} from './portalFromQuote'
import { resolvePortalQuoteId } from './portalLive'

function storedRange(row) {
  const min = Number(row?.min)
  const max = Number(row?.max)
  if (Number.isFinite(min) && Number.isFinite(max) && min > 0 && max >= min) {
    return { min, max }
  }
  return null
}

/**
 * Map a GET /api/v1/quotes/:id row into Proposal quoteInput.
 * Prefers stored min/max when valid; keeps client name from the URL/local form.
 *
 * @param {object} row
 * @param {{ clientName?: string }} [fallback]
 */
export function mapApiQuoteToProposalInput(row, fallback = {}) {
  const { form, quoteRef } = mapQuoteRowToForm(row)
  const range = storedRange(row)
  const apiId =
    typeof row?.id === 'string' && row.id.trim() ? row.id.trim() : quoteRef
  return {
    ...form,
    quoteRef,
    apiId,
    clientName: sanitizeClientName(fallback.clientName || ''),
    liveApi: true,
    ...(range || {}),
  }
}

/**
 * True when ?proposal=… should GET the quote before first paint.
 *
 * @param {boolean} showProposal
 * @param {string} [search]
 * @param {string} [apiBase]
 */
export function shouldFetchLiveProposal(
  showProposal,
  search = window.location.search,
  apiBase = normalizeQuoteApiBase(import.meta.env.VITE_QUOTE_API_URL)
) {
  return (
    Boolean(showProposal) &&
    Boolean(apiBase) &&
    Boolean(resolvePortalQuoteId(search))
  )
}

function localProposalInput(search) {
  return {
    ...resolveQuoteInputFromLocation(search),
    liveApi: false,
  }
}

/**
 * Resolve proposal quote fields — live API when the URL has a UUID and
 * `VITE_QUOTE_API_URL` is set; otherwise URL/local calculator state.
 *
 * @param {{
 *   showProposal?: boolean,
 *   search?: string,
 *   apiBase?: string,
 *   fetchQuote?: typeof getQuoteById,
 *   signal?: AbortSignal,
 * }} [options]
 */
export async function loadProposalQuote(options = {}) {
  const {
    showProposal = true,
    search = window.location.search,
    apiBase = normalizeQuoteApiBase(import.meta.env.VITE_QUOTE_API_URL),
    fetchQuote = getQuoteById,
    signal,
  } = options

  const localInput = localProposalInput(search)
  const local = {
    status: 'local',
    quoteInput: localInput,
    error: '',
    lang: null,
  }

  if (!showProposal) return local

  const id = resolvePortalQuoteId(search)
  if (!apiBase || !id) return local

  try {
    const row = await fetchQuote(apiBase, id, { signal })
    const { lang } = mapQuoteRowToForm(row)
    return {
      status: 'live',
      quoteInput: mapApiQuoteToProposalInput(row, localInput),
      error: '',
      lang,
    }
  } catch (e) {
    if (signal?.aborted) throw e
    return {
      status: 'fallback',
      quoteInput: localInput,
      error: e instanceof Error ? e.message : String(e),
      lang: null,
    }
  }
}
