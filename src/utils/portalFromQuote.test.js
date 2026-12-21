import { describe, expect, it, beforeEach } from 'vitest'
import {
  applyApiQuoteStatus,
  buildPortalFromQuote,
  buildPortalQuoteUrl,
  buildProposalUrl,
  buildQuoteSchedule,
  normalizeApiQuoteStatus,
  resolveQuoteInputFromLocation,
  sanitizeClientName,
  withDepositMarked,
  withKickoffComplete,
  withQuoteAcceptance,
} from './portalFromQuote'
import { calculateQuote } from '../data/pricing'
import { suggestedFee } from './invoiceGenerator'
import { saveEstimatorForm, saveQuoteRef } from './storage'

describe('buildPortalQuoteUrl', () => {
  it('encodes quote fields as shareable query params', () => {
    const url = buildPortalQuoteUrl({
      base: 'https://pixellayer7-jpg.github.io/project-estimator/',
      projectType: 'website',
      addOnIds: ['i18n', 'rush'],
      extraSections: '2',
      quoteRef: 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee',
      lang: 'zh',
      clientName: 'Acme Studio',
    })
    const parsed = new URL(url)
    expect(parsed.searchParams.get('portal')).toBe('quote')
    expect(parsed.searchParams.get('type')).toBe('website')
    expect(parsed.searchParams.get('addons')).toBe('i18n,rush')
    expect(parsed.searchParams.get('extra')).toBe('2')
    expect(parsed.searchParams.get('ref')).toBe(
      'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee'
    )
    expect(parsed.searchParams.get('lang')).toBe('zh')
    expect(parsed.searchParams.get('client')).toBe('Acme Studio')
  })
})

describe('buildProposalUrl', () => {
  it('encodes the SOW tab and quote fields', () => {
    const url = buildProposalUrl({
      base: 'https://pixellayer7-jpg.github.io/project-estimator/',
      tab: 'invoice',
      projectType: 'landing',
      extraSections: '1',
      quoteRef: 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee',
      clientName: 'Northwind',
    })
    const parsed = new URL(url)
    expect(parsed.searchParams.get('proposal')).toBe('invoice')
    expect(parsed.searchParams.get('type')).toBe('landing')
    expect(parsed.searchParams.get('extra')).toBe('1')
    expect(parsed.searchParams.get('client')).toBe('Northwind')
  })
})

describe('resolveQuoteInputFromLocation', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('reads type, extras, ref, and client from the query string', () => {
    const input = resolveQuoteInputFromLocation(
      '?proposal=sow&type=dashboard&extra=4&ref=aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee&client=Globex'
    )
    expect(input.projectType).toBe('dashboard')
    expect(input.extraSections).toBe('4')
    expect(input.quoteRef).toBe('aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee')
    expect(input.clientName).toBe('Globex')
  })

  it('accepts load= as a quote UUID when ref is absent', () => {
    const id = 'cccccccc-bbbb-4ccc-8ddd-eeeeeeeeeeee'
    const input = resolveQuoteInputFromLocation(`?portal=quote&load=${id}`)
    expect(input.quoteRef).toBe(id)
  })

  it('falls back to the saved calculator form and quote ref', () => {
    const ref = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
    saveQuoteRef(ref)
    saveEstimatorForm({
      projectType: 'website',
      addOnIds: ['design'],
      extraSections: '3',
      clientName: 'Stored Co',
    })
    const input = resolveQuoteInputFromLocation('')
    expect(input.projectType).toBe('website')
    expect(input.addOnIds).toEqual(['design'])
    expect(input.extraSections).toBe('3')
    expect(input.quoteRef).toBe(ref)
    expect(input.clientName).toBe('Stored Co')
  })
})

describe('buildPortalFromQuote', () => {
  it('uses the same price range as the calculator', () => {
    const now = new Date('2026-08-17T12:00:00Z')
    const input = {
      projectType: 'website',
      addOnIds: ['i18n'],
      extraSections: '2',
      quoteRef: 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee',
      now,
    }
    const { min, max } = calculateQuote('website', ['i18n'], '2')
    const project = buildPortalFromQuote(input)
    expect(project.source).toBe('quote')
    expect(project.projectId).toBe('PL-AAAAAAAA')
    expect(project.projectName.en).toBe('Company / Agency Website')
    expect(project.budget).toBe(
      `$${min.toLocaleString()} – $${max.toLocaleString()} USD`
    )
    expect(project.deposit).toBe(Math.round(suggestedFee(min, max) * 0.5))
    expect(project.milestones[0].status).toBe('complete')
    expect(project.milestones[1].status).toBe('upcoming')
    expect(project.dateRange.start).toBe('2026-08-17')
    expect(project.deliverables[0].href).toContain('proposal=sow')
    expect(project.deliverables[1].href).toContain('proposal=invoice')
  })

  it('prefers stored min/max overrides for live API snapshots', () => {
    const project = buildPortalFromQuote({
      projectType: 'landing',
      addOnIds: [],
      extraSections: '0',
      min: 1111,
      max: 2222,
      liveApi: true,
    })
    expect(project.liveApi).toBe(true)
    expect(project.quotePayload.min).toBe(1111)
    expect(project.quotePayload.max).toBe(2222)
    expect(project.budget).toBe('$1,111 – $2,222 USD')
  })

  it('ignores invalid min/max overrides', () => {
    const { min, max } = calculateQuote('landing', [], '0')
    const project = buildPortalFromQuote({
      projectType: 'landing',
      addOnIds: [],
      extraSections: '0',
      min: -5,
      max: 'nope',
    })
    expect(project.quotePayload.min).toBe(min)
    expect(project.quotePayload.max).toBe(max)
    expect(project.liveApi).toBe(false)
  })

  it('shortens timeline when rush is selected', () => {
    const now = new Date('2026-08-17T12:00:00Z')
    const normal = buildPortalFromQuote({
      projectType: 'dashboard',
      addOnIds: [],
      now,
    })
    const rush = buildPortalFromQuote({
      projectType: 'dashboard',
      addOnIds: ['rush'],
      now,
    })
    expect(rush.dateRange.target < normal.dateRange.target).toBe(true)
  })

  it('falls back for unknown types, marks acceptance, and names the client', () => {
    const now = new Date('2026-08-17T12:00:00Z')
    const draft = buildPortalFromQuote({
      projectType: 'native-app',
      addOnIds: null,
      extraSections: 'nope',
      quoteRef: null,
      now,
    })
    expect(draft.projectName.en).toBe('Landing Page')
    expect(draft.projectId).toBe('PL-DRAFT')
    expect(draft.scope.en).toMatch(/base scope/)
    expect(draft.client.en).toMatch(/Prospective client/)

    const accepted = buildPortalFromQuote({
      projectType: 'landing',
      addOnIds: [],
      extraSections: '2',
      quoteRef: 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee',
      clientName: '  Acme  ',
      accepted: true,
      depositSent: true,
      signerName: 'Jamie Chen',
      now,
    })
    expect(accepted.depositSent).toBe(true)
    expect(accepted.signerName).toBe('Jamie Chen')
    expect(accepted.client.en).toBe('Acme')
    expect(accepted.scope.zh).toContain('2 个额外区块')
  })
})

describe('sanitizeClientName and siteBase fallbacks', () => {
  it('trims client names and recovers from a bad base URL', () => {
    expect(sanitizeClientName('  Hi  ')).toBe('Hi')
    expect(sanitizeClientName(null)).toBe('')
    const url = buildPortalQuoteUrl({
      base: '::::',
      projectType: 'landing',
    })
    expect(url).toContain('pixellayer7-jpg.github.io/project-estimator')
    expect(url).toContain('portal=quote')
    expect(
      buildPortalQuoteUrl({
        base: 'https://calc.example.com/estimator',
        projectType: 'landing',
      })
    ).toContain('https://calc.example.com/estimator/?')
    expect(
      buildProposalUrl({ base: '::::', tab: 'sow', projectType: 'landing' })
    ).toContain('proposal=sow')
  })
})

describe('withQuoteAcceptance', () => {
  it('advances design to complete and build to current', () => {
    const project = buildPortalFromQuote({
      projectType: 'landing',
      quoteRef: 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee',
      now: new Date('2026-08-17T12:00:00Z'),
    })
    const accepted = withQuoteAcceptance(
      project,
      new Date('2026-08-17T12:00:00Z')
    )
    expect(accepted.accepted).toBe(true)
    expect(accepted.milestones.find((m) => m.id === 'design')?.status).toBe(
      'complete'
    )
    expect(accepted.milestones.find((m) => m.id === 'build')?.status).toBe(
      'current'
    )
    expect(accepted.updates[0].author).toBe('Client')
  })

  it('keeps non-quote projects and records a signer name', () => {
    expect(withQuoteAcceptance({ source: 'demo' })).toEqual({ source: 'demo' })
    const project = buildPortalFromQuote({
      projectType: 'landing',
      quoteRef: 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee',
      now: new Date('2026-08-17T12:00:00Z'),
    })
    const signed = withQuoteAcceptance(
      project,
      new Date('2026-08-17T12:00:00Z'),
      { signerName: '  Riley  ' }
    )
    expect(signed.signerName).toBe('Riley')
    expect(signed.updates[0].body.en).toContain('Riley')
  })
})

describe('buildQuoteSchedule', () => {
  it('shortens delivery when rush is selected', () => {
    const now = new Date('2026-08-17T12:00:00Z')
    const normal = buildQuoteSchedule({
      projectType: 'dashboard',
      addOnIds: [],
      now,
    })
    const rush = buildQuoteSchedule({
      projectType: 'dashboard',
      addOnIds: ['rush'],
      now,
    })
    expect(rush.delivery < normal.delivery).toBe(true)
    expect(normal.kickoff).toBe('2026-08-17')
  })
})

describe('withDepositMarked', () => {
  it('keeps build current and records deposit sent', () => {
    const project = buildPortalFromQuote({
      projectType: 'landing',
      quoteRef: 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee',
      now: new Date('2026-08-17T12:00:00Z'),
    })
    const next = withDepositMarked(project, new Date('2026-08-17T12:00:00Z'), {
      signerName: 'Jamie Chen',
    })
    expect(next.depositSent).toBe(true)
    expect(next.signerName).toBe('Jamie Chen')
    expect(next.updates[0].body.en).toMatch(/deposit/i)
  })
})

describe('withKickoffComplete', () => {
  it('hands next action to PixelLayer', () => {
    const project = buildPortalFromQuote({
      projectType: 'landing',
      quoteRef: 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee',
      now: new Date('2026-08-17T12:00:00Z'),
    })
    const next = withKickoffComplete(project, new Date('2026-08-17T12:00:00Z'))
    expect(next.kickoffComplete).toBe(true)
    expect(next.nextAction.owner.en).toBe('PixelLayer')
    expect(next.nextAction.text.en).toMatch(/Kickoff checklist complete/i)
  })
})

describe('normalizeApiQuoteStatus', () => {
  it('keeps known statuses and falls back to draft', () => {
    expect(normalizeApiQuoteStatus('SENT')).toBe('sent')
    expect(normalizeApiQuoteStatus('accepted')).toBe('accepted')
    expect(normalizeApiQuoteStatus('declined')).toBe('declined')
    expect(normalizeApiQuoteStatus('draft')).toBe('draft')
    expect(normalizeApiQuoteStatus('won')).toBe('draft')
    expect(normalizeApiQuoteStatus(null)).toBe('draft')
  })
})

describe('applyApiQuoteStatus', () => {
  const now = new Date('2026-08-17T12:00:00Z')
  const live = () =>
    buildPortalFromQuote({
      projectType: 'landing',
      quoteRef: 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee',
      liveApi: true,
      now,
    })

  it('leaves local and demo projects unchanged', () => {
    const local = buildPortalFromQuote({
      projectType: 'landing',
      quoteRef: 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee',
      now,
    })
    expect(applyApiQuoteStatus(local, 'sent', now)).toBe(local)
    expect(applyApiQuoteStatus({ source: 'demo' }, 'accepted', now)).toEqual({
      source: 'demo',
    })
    expect(applyApiQuoteStatus(null, 'sent', now)).toBe(null)
  })

  it('marks sent quotes with design current', () => {
    const next = applyApiQuoteStatus(live(), 'sent', now)
    expect(next.quoteStatus).toBe('sent')
    expect(next.status).toBe('sent')
    expect(next.milestones.find((m) => m.id === 'design')?.status).toBe(
      'current'
    )
    expect(next.nextAction.text.en).toMatch(/Quote sent/i)
  })

  it('accepts live quotes and skips a second acceptance overlay', () => {
    const accepted = applyApiQuoteStatus(live(), 'accepted', now)
    expect(accepted.accepted).toBe(true)
    expect(accepted.quoteStatus).toBe('accepted')
    expect(accepted.milestones.find((m) => m.id === 'build')?.status).toBe(
      'current'
    )
    const again = applyApiQuoteStatus(accepted, 'accepted', now)
    expect(again.accepted).toBe(true)
    expect(again.quoteStatus).toBe('accepted')
  })

  it('keeps local acceptance when the API status is sent', () => {
    const accepted = buildPortalFromQuote({
      projectType: 'landing',
      quoteRef: 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee',
      liveApi: true,
      accepted: true,
      now,
    })
    const next = applyApiQuoteStatus(accepted, 'sent', now)
    expect(next.accepted).toBe(true)
    expect(next.milestones.find((m) => m.id === 'build')?.status).toBe(
      'current'
    )
  })

  it('pauses declined quotes and resets later milestones', () => {
    const accepted = buildPortalFromQuote({
      projectType: 'landing',
      quoteRef: 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee',
      liveApi: true,
      accepted: true,
      now,
    })
    const next = applyApiQuoteStatus(accepted, 'declined', now)
    expect(next.accepted).toBe(false)
    expect(next.status).toBe('declined')
    expect(next.milestones.find((m) => m.id === 'design')?.status).toBe(
      'upcoming'
    )
    expect(next.nextAction.text.zh).toMatch(/已被拒绝/)
  })

  it('stamps draft status on live quotes', () => {
    const next = applyApiQuoteStatus(live(), 'draft', now)
    expect(next.quoteStatus).toBe('draft')
    expect(next.milestones[1].status).toBe('upcoming')
  })
})
