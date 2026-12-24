import { describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import CrmQuoteDrawer from './CrmQuoteDrawer'

const quote = {
  id: 'a1111111-1111-4111-8111-111111111111',
  createdAt: '2026-12-01T00:00:00.000Z',
  projectType: 'landing',
  min: 920,
  max: 1380,
  status: 'sent',
  notes: 'Waiting on logo assets',
}

describe('CrmQuoteDrawer', () => {
  it('renders nothing without a quote', () => {
    const { container } = render(
      <CrmQuoteDrawer lang="en" quote={null} onClose={() => {}} />
    )
    expect(container).toBeEmptyDOMElement()
  })

  it('shows notes, linked leads, and audit events', async () => {
    const onClose = vi.fn()
    const user = userEvent.setup()
    render(
      <CrmQuoteDrawer
        lang="en"
        quote={quote}
        leads={[
          {
            id: 'lead-1',
            name: 'Alex Chen',
            email: 'alex@example.com',
            status: 'qualified',
            message: 'Need bilingual landing',
          },
        ]}
        audits={[
          {
            id: 'aud-1',
            action: 'quote.patch',
            createdAt: '2026-12-02T00:00:00.000Z',
            detail: { status: 'sent' },
          },
          {
            id: 'aud-2',
            action: 'quote.patch',
            createdAt: '2026-12-03T00:00:00.000Z',
            detail: 'plain',
          },
          {
            id: 'aud-3',
            action: 'quote.patch',
            detail: null,
          },
        ]}
        onClose={onClose}
      />
    )
    expect(
      screen.getByRole('dialog', { name: 'Quote details' })
    ).toBeInTheDocument()
    expect(screen.getByText('Waiting on logo assets')).toBeInTheDocument()
    expect(screen.getByText('Alex Chen')).toBeInTheDocument()
    expect(screen.getByText('{"status":"sent"}')).toBeInTheDocument()
    expect(screen.getByText('plain')).toBeInTheDocument()
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Close' })
    )
    expect(onClose).toHaveBeenCalled()
  })

  it('shows Chinese empty states, loading, and audit errors', () => {
    render(
      <CrmQuoteDrawer
        lang="zh"
        quote={{ ...quote, notes: '', createdAt: '' }}
        leads={[{ id: 'lead-2' }]}
        audits={[]}
        auditLoading
        auditError="无权限"
        onClose={() => {}}
      />
    )
    expect(screen.getByRole('dialog', { name: '报价详情' })).toBeInTheDocument()
    expect(screen.getByText('暂无备注。')).toBeInTheDocument()
    expect(screen.getByText('正在加载审计…')).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent('无权限')
  })

  it('falls back when audit detail cannot stringify', () => {
    const cyclic = {}
    cyclic.self = cyclic
    render(
      <CrmQuoteDrawer
        lang="en"
        quote={quote}
        leads={[]}
        audits={[{ id: 'aud-x', action: 'quote.patch', detail: cyclic }]}
        onClose={() => {}}
      />
    )
    expect(screen.getByText('No linked leads.')).toBeInTheDocument()
    expect(screen.getByText('[object Object]')).toBeInTheDocument()
  })

  it('shows English empty notes, draft status, and no audit', () => {
    render(
      <CrmQuoteDrawer
        lang="en"
        quote={{
          ...quote,
          notes: '',
          status: '',
          min: undefined,
          max: undefined,
        }}
        audits={[]}
        onClose={() => {}}
      />
    )
    expect(screen.getByText('No notes yet.')).toBeInTheDocument()
    expect(
      screen.getByText('No audit events for this quote.')
    ).toBeInTheDocument()
    expect(screen.getByText('draft')).toBeInTheDocument()
    expect(screen.getByText('No linked leads.')).toBeInTheDocument()
  })

  it('closes from the backdrop', async () => {
    const onClose = vi.fn()
    const user = userEvent.setup()
    render(<CrmQuoteDrawer lang="en" quote={quote} onClose={onClose} />)
    await user.click(screen.getAllByRole('button', { name: 'Close' })[0])
    expect(onClose).toHaveBeenCalled()
  })
})
