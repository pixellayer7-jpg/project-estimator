import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'
import {
  loadProposalQuote,
  mapApiQuoteToProposalInput,
  shouldFetchLiveProposal,
} from './proposalLive'

const QUOTE_ID = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee'

describe('shouldFetchLiveProposal', () => {
  it('requires proposal mode, API base, and UUID', () => {
    expect(
      shouldFetchLiveProposal(
        true,
        `?proposal=sow&ref=${QUOTE_ID}`,
        'https://api.test'
      )
    ).toBe(true)
    expect(
      shouldFetchLiveProposal(
        false,
        `?proposal=sow&ref=${QUOTE_ID}`,
        'https://api.test'
      )
    ).toBe(false)
    expect(
      shouldFetchLiveProposal(true, `?proposal=sow&ref=${QUOTE_ID}`, '')
    ).toBe(false)
    expect(
      shouldFetchLiveProposal(true, '?proposal=sow', 'https://api.test')
    ).toBe(false)
  })

  it('reads search and API defaults from the current page', () => {
    vi.stubEnv('VITE_QUOTE_API_URL', 'https://api.test')
    window.history.replaceState({}, '', `/?proposal=sow&ref=${QUOTE_ID}`)
    expect(shouldFetchLiveProposal(true)).toBe(true)
    vi.unstubAllEnvs()
  })
})

describe('mapApiQuoteToProposalInput', () => {
  it('maps row fields and prefers stored min/max', () => {
    const input = mapApiQuoteToProposalInput(
      {
        id: QUOTE_ID,
        projectType: 'website',
        addOnIds: ['i18n'],
        extraSections: '2',
        min: 2100,
        max: 3600,
        quoteRef: QUOTE_ID,
      },
      { clientName: 'Acme Studio' }
    )
    expect(input.liveApi).toBe(true)
    expect(input.projectType).toBe('website')
    expect(input.addOnIds).toEqual(['i18n'])
    expect(input.extraSections).toBe('2')
    expect(input.min).toBe(2100)
    expect(input.max).toBe(3600)
    expect(input.clientName).toBe('Acme Studio')
    expect(input.quoteRef).toBe(QUOTE_ID)
    expect(input.apiId).toBe(QUOTE_ID)
  })

  it('keeps the API row id for share links when quoteRef differs', () => {
    const input = mapApiQuoteToProposalInput({
      id: 'bbbbbbbb-cccc-4ddd-8eee-ffffffffffff',
      projectType: 'landing',
      addOnIds: [],
      extraSections: '0',
      quoteRef: QUOTE_ID,
    })
    expect(input.apiId).toBe('bbbbbbbb-cccc-4ddd-8eee-ffffffffffff')
    expect(input.quoteRef).toBe(QUOTE_ID)
  })

  it('falls back to quoteRef when the API row id is missing', () => {
    const input = mapApiQuoteToProposalInput({
      projectType: 'landing',
      addOnIds: [],
      extraSections: '0',
      quoteRef: QUOTE_ID,
    })
    expect(input.apiId).toBe(QUOTE_ID)
  })

  it('omits invalid stored ranges', () => {
    const input = mapApiQuoteToProposalInput({
      id: QUOTE_ID,
      projectType: 'landing',
      addOnIds: [],
      extraSections: '0',
      min: -1,
      max: 10,
    })
    expect(input.min).toBeUndefined()
    expect(input.max).toBeUndefined()
    expect(input.liveApi).toBe(true)
  })
})

describe('loadProposalQuote', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('returns local without API base', async () => {
    const out = await loadProposalQuote({
      search: `?proposal=sow&type=landing&ref=${QUOTE_ID}`,
      apiBase: '',
    })
    expect(out.status).toBe('local')
    expect(out.quoteInput.liveApi).toBe(false)
  })

  it('hydrates live from fetchQuote', async () => {
    const fetchQuote = vi.fn().mockResolvedValue({
      id: QUOTE_ID,
      projectType: 'dashboard',
      addOnIds: [],
      extraSections: '0',
      min: 5000,
      max: 8000,
      lang: 'zh',
      quoteRef: QUOTE_ID,
    })
    const out = await loadProposalQuote({
      search: `?proposal=sow&ref=${QUOTE_ID}&client=Globex`,
      apiBase: 'https://api.test',
      fetchQuote,
    })
    expect(fetchQuote).toHaveBeenCalledWith(
      'https://api.test',
      QUOTE_ID,
      expect.any(Object)
    )
    expect(out.status).toBe('live')
    expect(out.lang).toBe('zh')
    expect(out.quoteInput.liveApi).toBe(true)
    expect(out.quoteInput.projectType).toBe('dashboard')
    expect(out.quoteInput.min).toBe(5000)
    expect(out.quoteInput.clientName).toBe('Globex')
  })

  it('falls back to URL params when fetch fails', async () => {
    const fetchQuote = vi.fn().mockRejectedValue(new Error('HTTP 404'))
    const out = await loadProposalQuote({
      search: `?proposal=sow&type=website&addons=i18n&extra=2&ref=${QUOTE_ID}`,
      apiBase: 'https://api.test',
      fetchQuote,
    })
    expect(out.status).toBe('fallback')
    expect(out.error).toMatch(/404/)
    expect(out.quoteInput.liveApi).toBe(false)
    expect(out.quoteInput.projectType).toBe('website')
  })

  it('stringifies non-Error fetch failures', async () => {
    const fetchQuote = vi.fn().mockRejectedValue('boom')
    const out = await loadProposalQuote({
      search: `?proposal=sow&ref=${QUOTE_ID}`,
      apiBase: 'https://api.test',
      fetchQuote,
    })
    expect(out.status).toBe('fallback')
    expect(out.error).toBe('boom')
  })

  it('rethrows when the request was aborted', async () => {
    const ac = new AbortController()
    ac.abort()
    const fetchQuote = vi.fn().mockRejectedValue(new Error('aborted'))
    await expect(
      loadProposalQuote({
        search: `?proposal=sow&ref=${QUOTE_ID}`,
        apiBase: 'https://api.test',
        fetchQuote,
        signal: ac.signal,
      })
    ).rejects.toThrow('aborted')
  })

  it('uses location and env defaults when options are omitted', async () => {
    vi.stubEnv('VITE_QUOTE_API_URL', '')
    window.history.replaceState(
      {},
      '',
      `/?proposal=sow&type=landing&ref=${QUOTE_ID}`
    )
    const out = await loadProposalQuote()
    expect(out.status).toBe('local')
    expect(shouldFetchLiveProposal(true)).toBe(false)
    vi.unstubAllEnvs()
  })

  it('stays local when showProposal is false or no UUID is available', async () => {
    const hidden = await loadProposalQuote({
      showProposal: false,
      search: `?proposal=sow&ref=${QUOTE_ID}`,
      apiBase: 'https://api.test',
    })
    expect(hidden.status).toBe('local')

    const noId = await loadProposalQuote({
      search: '?proposal=sow&type=landing',
      apiBase: 'https://api.test',
    })
    expect(noId.status).toBe('local')
    expect(noId.quoteInput.liveApi).toBe(false)
  })
})
