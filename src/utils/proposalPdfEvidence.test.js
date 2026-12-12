import { afterEach, describe, expect, it, vi } from 'vitest'
import { downloadBlob } from './exportCrm'
import {
  downloadInvoicePdfReady,
  downloadProposalEvidencePack,
  downloadSowPdfReady,
  evidenceRefSlug,
  proposalEvidenceFilename,
} from './proposalPdfEvidence'

vi.mock('./exportCrm', () => ({
  downloadBlob: vi.fn(),
}))

describe('proposalPdfEvidence', () => {
  afterEach(() => {
    vi.clearAllMocks()
  })

  it('builds safe filenames from quote refs', () => {
    expect(evidenceRefSlug('aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee')).toBe(
      'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee'
    )
    expect(evidenceRefSlug('a/b c!')).toBe('a-b-c')
    expect(evidenceRefSlug('')).toBe('draft')
    expect(proposalEvidenceFilename('sow', 'Q-1')).toBe(
      'pixelayer-proposal-Q-1.html'
    )
    expect(proposalEvidenceFilename('invoice', null)).toBe(
      'pixelayer-invoice-draft.html'
    )
  })

  it('downloads SOW and invoice PDF-ready HTML blobs', () => {
    const sowParams = {
      lang: 'en',
      projectTypeId: 'landing',
      addOnIds: [],
      extraSections: '0',
      min: 800,
      max: 1200,
      quoteRef: 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee',
      clientName: 'Ada',
      dates: {},
    }
    const name = downloadSowPdfReady(sowParams)
    expect(name).toBe(
      'pixelayer-proposal-aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee.html'
    )
    expect(downloadBlob).toHaveBeenCalledTimes(1)
    const [filename, blob] = downloadBlob.mock.calls[0]
    expect(filename).toBe(name)
    expect(blob).toBeInstanceOf(Blob)
    expect(blob.type).toContain('text/html')

    downloadInvoicePdfReady({
      lang: 'zh',
      projectTypeLabel: '落地页',
      min: 800,
      max: 1200,
      quoteRef: 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee',
      clientName: 'Ada',
    })
    expect(downloadBlob).toHaveBeenCalledTimes(2)
    expect(downloadBlob.mock.calls[1][0]).toBe(
      'pixelayer-invoice-aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee.html'
    )
  })

  it('downloads a proposal + invoice evidence pack', () => {
    const pack = downloadProposalEvidencePack({
      sowParams: {
        lang: 'en',
        projectTypeId: 'landing',
        addOnIds: ['i18n'],
        extraSections: '1',
        min: 900,
        max: 1400,
        quoteRef: 'pack-ref',
        dates: {},
      },
      invoiceParams: {
        lang: 'en',
        projectTypeLabel: 'Landing Page',
        min: 900,
        max: 1400,
        quoteRef: 'pack-ref',
      },
    })
    expect(pack).toEqual({
      sow: 'pixelayer-proposal-pack-ref.html',
      invoice: 'pixelayer-invoice-pack-ref.html',
    })
    expect(downloadBlob).toHaveBeenCalledTimes(2)
  })
})
