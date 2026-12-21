import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'
import {
  buildPortalFromApiQuote,
  loadPortalProject,
  resolvePortalQuoteId,
  shouldFetchLivePortal,
} from './portalLive'
const QUOTE_ID = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee'

describe('resolvePortalQuoteId', () => {
  it('reads ref or load UUID', () => {
    expect(resolvePortalQuoteId(`?portal=quote&ref=${QUOTE_ID}`)).toBe(QUOTE_ID)
    expect(resolvePortalQuoteId(`?portal=quote&load=${QUOTE_ID}`)).toBe(
      QUOTE_ID
    )
    expect(resolvePortalQuoteId('?portal=quote&ref=nope')).toBe('')
  })
})

describe('shouldFetchLivePortal', () => {
  it('requires quote kind, API base, and UUID', () => {
    expect(
      shouldFetchLivePortal('quote', `?ref=${QUOTE_ID}`, 'https://api.test')
    ).toBe(true)
    expect(
      shouldFetchLivePortal('demo', `?ref=${QUOTE_ID}`, 'https://api.test')
    ).toBe(false)
    expect(shouldFetchLivePortal('quote', `?ref=${QUOTE_ID}`, '')).toBe(false)
    expect(
      shouldFetchLivePortal('quote', '?portal=quote', 'https://api.test')
    ).toBe(false)
  })
})

describe('buildPortalFromApiQuote', () => {
  it('maps row fields and prefers stored min/max', () => {
    const project = buildPortalFromApiQuote({
      id: QUOTE_ID,
      projectType: 'website',
      addOnIds: ['i18n'],
      extraSections: '2',
      min: 1900,
      max: 3400,
      clientName: 'Acme',
      lang: 'en',
    })
    expect(project.liveApi).toBe(true)
    expect(project.source).toBe('quote')
    expect(project.quotePayload.min).toBe(1900)
    expect(project.quotePayload.max).toBe(3400)
    expect(project.budget).toContain('1,900')
    expect(project.client.en).toBe('Acme')
    expect(project.projectName.en).toMatch(/Website/i)
  })

  it('falls back to row.id when quoteRef missing', () => {
    const project = buildPortalFromApiQuote({
      id: QUOTE_ID,
      projectType: 'landing',
      addOnIds: [],
      extraSections: '0',
      min: 800,
      max: 1200,
    })
    expect(project.quotePayload.quoteRef).toBe(QUOTE_ID)
  })

  it('recalculates range when stored min/max are invalid', () => {
    const project = buildPortalFromApiQuote({
      id: QUOTE_ID,
      projectType: 'landing',
      addOnIds: [],
      extraSections: '0',
      min: -1,
      max: 10,
    })
    expect(project.liveApi).toBe(true)
    expect(project.quotePayload.min).toBeGreaterThan(0)
  })

  it('recalculates when stored max is below min', () => {
    const project = buildPortalFromApiQuote({
      id: QUOTE_ID,
      projectType: 'landing',
      addOnIds: [],
      extraSections: '0',
      min: 5000,
      max: 100,
    })
    expect(project.quotePayload.max).toBeGreaterThanOrEqual(
      project.quotePayload.min
    )
  })

  it('honors accepted flag without a stored accept', () => {
    const project = buildPortalFromApiQuote(
      {
        projectType: 'landing',
        addOnIds: [],
        extraSections: '0',
        quoteRef: QUOTE_ID,
      },
      { accepted: true }
    )
    expect(project.accepted).toBe(true)
    expect(project.status).toBe('in-progress')
  })

  it('drives milestones from API quote status', () => {
    const base = {
      projectType: 'landing',
      addOnIds: [],
      extraSections: '0',
      quoteRef: QUOTE_ID,
      min: 800,
      max: 1200,
    }
    const sent = buildPortalFromApiQuote({ ...base, status: 'sent' })
    expect(sent.quoteStatus).toBe('sent')
    expect(sent.milestones.find((m) => m.id === 'design')?.status).toBe(
      'current'
    )

    const accepted = buildPortalFromApiQuote({ ...base, status: 'accepted' })
    expect(accepted.accepted).toBe(true)
    expect(accepted.quoteStatus).toBe('accepted')
    expect(accepted.milestones.find((m) => m.id === 'build')?.status).toBe(
      'current'
    )

    const declined = buildPortalFromApiQuote(
      { ...base, status: 'declined' },
      { accepted: true }
    )
    expect(declined.accepted).toBe(false)
    expect(declined.quoteStatus).toBe('declined')
    expect(declined.status).toBe('declined')
  })
})

describe('loadPortalProject', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('returns demo for non-quote kind', async () => {
    const out = await loadPortalProject({ kind: 'demo' })
    expect(out.status).toBe('demo')
    expect(out.project.projectId).toBeTruthy()
  })

  it('returns local without API base', async () => {
    const out = await loadPortalProject({
      kind: 'quote',
      search: `?portal=quote&type=landing&ref=${QUOTE_ID}`,
      apiBase: '',
    })
    expect(out.status).toBe('local')
    expect(out.project.liveApi).toBeFalsy()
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
    const out = await loadPortalProject({
      kind: 'quote',
      search: `?portal=quote&ref=${QUOTE_ID}`,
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
    expect(out.project.liveApi).toBe(true)
    expect(out.project.quotePayload.min).toBe(5000)
    expect(out.project.quoteStatus).toBe('draft')
  })

  it('applies sent status from the live quote row', async () => {
    const fetchQuote = vi.fn().mockResolvedValue({
      id: QUOTE_ID,
      projectType: 'landing',
      addOnIds: [],
      extraSections: '0',
      min: 800,
      max: 1200,
      lang: 'en',
      quoteRef: QUOTE_ID,
      status: 'sent',
    })
    const out = await loadPortalProject({
      kind: 'quote',
      search: `?portal=quote&ref=${QUOTE_ID}`,
      apiBase: 'https://api.test',
      fetchQuote,
    })
    expect(out.status).toBe('live')
    expect(out.project.quoteStatus).toBe('sent')
    expect(out.project.milestones.find((m) => m.id === 'design')?.status).toBe(
      'current'
    )
  })

  it('falls back to URL params when fetch fails', async () => {
    const fetchQuote = vi.fn().mockRejectedValue(new Error('HTTP 404'))
    const out = await loadPortalProject({
      kind: 'quote',
      search: `?portal=quote&type=website&addons=i18n&extra=2&ref=${QUOTE_ID}`,
      apiBase: 'https://api.test',
      fetchQuote,
    })
    expect(out.status).toBe('fallback')
    expect(out.error).toMatch(/404/)
    expect(out.project.liveApi).toBeFalsy()
    expect(out.project.projectName.en).toMatch(/Website/i)
  })

  it('stringifies non-Error fetch failures', async () => {
    const fetchQuote = vi.fn().mockRejectedValue('boom')
    const out = await loadPortalProject({
      kind: 'quote',
      search: `?portal=quote&ref=${QUOTE_ID}`,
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
      loadPortalProject({
        kind: 'quote',
        search: `?portal=quote&ref=${QUOTE_ID}`,
        apiBase: 'https://api.test',
        fetchQuote,
        signal: ac.signal,
      })
    ).rejects.toThrow('aborted')
  })

  it('uses storage quoteRef UUID when URL has no ref/load', async () => {
    const { saveQuoteRef } = await import('./storage')
    saveQuoteRef(QUOTE_ID)
    const out = await loadPortalProject({
      kind: 'quote',
      search: '?portal=quote&type=landing',
      apiBase: '',
    })
    expect(out.status).toBe('local')
    expect(out.project.quotePayload.quoteRef).toBe(QUOTE_ID)
  })

  it('stays local when API is set but no UUID is available', async () => {
    const out = await loadPortalProject({
      kind: 'quote',
      search: '?portal=quote&type=landing',
      apiBase: 'https://api.test',
    })
    expect(out.status).toBe('local')
    expect(out.project.liveApi).toBeFalsy()
  })
})

describe('resolvePortalQuoteId catch', () => {
  it('returns empty string for invalid search input', () => {
    const spy = vi
      .spyOn(globalThis, 'URLSearchParams')
      .mockImplementation(() => {
        throw new Error('bad')
      })
    expect(resolvePortalQuoteId('???')).toBe('')
    spy.mockRestore()
  })
})
