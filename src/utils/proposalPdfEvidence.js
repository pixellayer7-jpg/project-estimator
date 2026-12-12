import { downloadBlob } from './exportCrm'
import { buildSowHtml } from './sowGenerator'
import { buildDepositInvoiceHtml } from './invoiceGenerator'

/** Safe fragment for download filenames. */
export function evidenceRefSlug(quoteRef) {
  const raw = String(quoteRef || 'draft')
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 36)
  return raw || 'draft'
}

/**
 * @param {'sow'|'invoice'} kind
 * @param {string|null|undefined} quoteRef
 */
export function proposalEvidenceFilename(kind, quoteRef) {
  const slug = evidenceRefSlug(quoteRef)
  const prefix = kind === 'invoice' ? 'pixelayer-invoice' : 'pixelayer-proposal'
  return `${prefix}-${slug}.html`
}

/**
 * Download print-ready SOW HTML (open → Print → Save as PDF).
 * Avoids popup blockers; keeps a durable OPT / interview artifact.
 */
export function downloadSowPdfReady(params) {
  const html = buildSowHtml(params)
  const filename = proposalEvidenceFilename('sow', params.quoteRef)
  downloadBlob(filename, new Blob([html], { type: 'text/html;charset=utf-8' }))
  return filename
}

/**
 * Download print-ready deposit invoice HTML (open → Print → Save as PDF).
 */
export function downloadInvoicePdfReady(params) {
  const html = buildDepositInvoiceHtml(params)
  const filename = proposalEvidenceFilename('invoice', params.quoteRef)
  downloadBlob(filename, new Blob([html], { type: 'text/html;charset=utf-8' }))
  return filename
}

/**
 * One-click evidence pack: proposal + deposit invoice HTML files.
 * @returns {{ sow: string, invoice: string }}
 */
export function downloadProposalEvidencePack({
  sowParams,
  invoiceParams,
} = {}) {
  const sow = downloadSowPdfReady(sowParams)
  const invoice = downloadInvoicePdfReady(invoiceParams)
  return { sow, invoice }
}
