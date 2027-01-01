import { describe, expect, it, beforeEach, afterEach, vi } from 'vitest'
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import CrmAdmin from './CrmAdmin'
import {
  acceptQuote,
  markDepositSent,
  PORTAL_ACCEPT_KEY,
} from '../utils/portalAcceptStore'
import { saveQuoteRef } from '../utils/storage'
import { downloadBlob, downloadCsv, downloadJson } from '../utils/exportCrm'
import {
  downloadEngagementJson,
  downloadEngagementMarkdown,
} from '../utils/engagementRecord'

vi.mock('../utils/exportCrm', () => ({
  downloadJson: vi.fn(),
  downloadCsv: vi.fn(),
  downloadBlob: vi.fn(),
}))

vi.mock('../utils/engagementRecord', async () => {
  const actual = await vi.importActual('../utils/engagementRecord')
  return {
    ...actual,
    downloadEngagementJson: vi.fn(),
    downloadEngagementMarkdown: vi.fn(),
  }
})

const QUOTE_ID = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee'

describe('CrmAdmin', () => {
  beforeEach(() => {
    localStorage.clear()
    localStorage.removeItem(PORTAL_ACCEPT_KEY)
    sessionStorage.clear()
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
    window.history.replaceState({}, '', '/')
  })

  it('auto-loads live leads when a token is saved', async () => {
    vi.stubEnv('VITE_QUOTE_API_URL', 'https://api.example.com')
    sessionStorage.setItem('pixellayer-admin-token', 'dev-token')
    const leadRow = {
      id: '33333333-3333-4333-8333-333333333333',
      createdAt: '2026-10-01T00:00:00.000Z',
      name: 'Riley Live',
      email: 'riley@example.com',
      message: 'Hi',
      status: 'new',
    }
    globalThis.fetch = vi.fn(async (url) => {
      const body = String(url).includes('/leads')
        ? { items: [leadRow] }
        : String(url).includes('/quotes')
          ? { items: [] }
          : { quotes: 0, leads: 1 }
      return { ok: true, status: 200, text: async () => JSON.stringify(body) }
    })
    const user = userEvent.setup()
    render(<CrmAdmin lang="en" />)
    await user.click(screen.getByRole('tab', { name: /Leads/i }))
    expect(await screen.findByText('Riley Live')).toBeInTheDocument()
  })

  it('shows demo leads without an API', async () => {
    vi.stubEnv('VITE_QUOTE_API_URL', '')
    const user = userEvent.setup()
    render(<CrmAdmin lang="en" />)
    await user.click(screen.getByRole('tab', { name: /Leads/i }))
    expect(screen.getByText('Alex Chen')).toBeInTheDocument()
  })

  it('edits demo quote notes inline on blur', async () => {
    vi.stubEnv('VITE_QUOTE_API_URL', '')
    const user = userEvent.setup()
    render(<CrmAdmin lang="en" />)
    await user.click(screen.getByRole('tab', { name: /Quotes/i }))
    const notes = screen.getByRole('textbox', {
      name: /Notes a1111111-1111-4111-8111-111111111111/i,
    })
    await user.clear(notes)
    await user.type(notes, 'New follow-up note')
    await user.tab()
    expect(notes).toHaveValue('New follow-up note')
  })

  it('filters demo leads and quotes with the search box', async () => {
    vi.stubEnv('VITE_QUOTE_API_URL', '')
    const user = userEvent.setup()
    render(<CrmAdmin lang="en" />)
    await user.click(screen.getByRole('tab', { name: /Leads/i }))
    expect(screen.getByText('Alex Chen')).toBeInTheDocument()
    await user.type(
      screen.getByRole('searchbox', {
        name: /Search name, email, or quoteRef/i,
      }),
      'nobody-match-xyz'
    )
    expect(
      screen.getByText('No rows match this filter or search.')
    ).toBeInTheDocument()
    await user.clear(
      screen.getByRole('searchbox', {
        name: /Search name, email, or quoteRef/i,
      })
    )
    await user.type(
      screen.getByRole('searchbox', {
        name: /Search name, email, or quoteRef/i,
      }),
      'Alex'
    )
    expect(screen.getByText('Alex Chen')).toBeInTheDocument()

    await user.click(screen.getByRole('tab', { name: /Quotes/i }))
    const quoteSearch = screen.getByRole('searchbox', {
      name: /Search quoteRef or id/i,
    })
    await user.type(quoteSearch, 'zzzz-no-quote')
    expect(
      screen.getByText('No rows match this filter or search.')
    ).toBeInTheDocument()
  })

  it('filters demo quotes by project type and date range', async () => {
    vi.stubEnv('VITE_QUOTE_API_URL', '')
    const user = userEvent.setup()
    render(<CrmAdmin lang="en" />)
    await user.click(screen.getByRole('tab', { name: /Quotes/i }))
    await user.selectOptions(
      screen.getByRole('combobox', { name: /Project type/i }),
      'dashboard'
    )
    expect(screen.getByText(/c3333333/i)).toBeInTheDocument()
    expect(screen.queryByText(/a1111111/i)).not.toBeInTheDocument()
    await user.selectOptions(
      screen.getByRole('combobox', { name: /Project type/i }),
      ''
    )
    fireEvent.change(screen.getByLabelText(/^From$/i), {
      target: { value: '2000-01-01' },
    })
    fireEvent.change(screen.getByLabelText(/^To$/i), {
      target: { value: '2000-01-02' },
    })
    expect(
      screen.getByText('No rows match this filter or search.')
    ).toBeInTheDocument()

    await user.click(screen.getByRole('tab', { name: /Leads/i }))
    await user.selectOptions(
      screen.getByRole('combobox', { name: /Project type/i }),
      'website'
    )
    expect(screen.getByText('Jordan Lee')).toBeInTheDocument()
    expect(screen.queryByText('Alex Chen')).not.toBeInTheDocument()
    fireEvent.change(screen.getByLabelText(/^From$/i), {
      target: { value: '2000-01-01' },
    })
    fireEvent.change(screen.getByLabelText(/^To$/i), {
      target: { value: '2000-01-02' },
    })
    expect(
      screen.getByText('No rows match this filter or search.')
    ).toBeInTheDocument()
  })

  it('starts in demo mode when the API is wired but no token is saved', async () => {
    vi.stubEnv('VITE_QUOTE_API_URL', 'https://api.example.com')
    globalThis.fetch = vi.fn(async () => ({
      ok: true,
      status: 200,
      text: async () =>
        JSON.stringify({
          totalQuotes: 0,
          totalLeads: 0,
          quotes: [],
          leads: [],
        }),
    }))
    const user = userEvent.setup()
    render(<CrmAdmin lang="en" />)
    await user.click(screen.getByRole('tab', { name: /Leads/i }))
    expect(screen.getByText('Alex Chen')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Use live API/i }))
    expect(screen.queryByText('Alex Chen')).not.toBeInTheDocument()
    expect(screen.getByLabelText('Bearer token')).toBeInTheDocument()
    expect(
      screen.getByText('Save a Bearer token to load the live pipeline.')
    ).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Use demo data/i }))
    expect(screen.getByText('Alex Chen')).toBeInTheDocument()
  })

  it('shows this-browser engagement for the current quote', () => {
    saveQuoteRef(QUOTE_ID)
    acceptQuote(QUOTE_ID, { signerName: 'Jamie Chen' })
    render(<CrmAdmin lang="en" />)
    expect(
      screen.getByRole('heading', { name: /This browser/i })
    ).toBeInTheDocument()
    expect(screen.getByText('Jamie Chen')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^JSON$/i })).toBeInTheDocument()
  })

  it('renders Chinese demo copy', () => {
    vi.stubEnv('VITE_QUOTE_API_URL', '')
    render(<CrmAdmin lang="zh" />)
    expect(
      screen.getByRole('heading', { name: /CRM 管理/ })
    ).toBeInTheDocument()
    expect(screen.getByText('演示数据')).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: '线索' })).toBeInTheDocument()
  })

  it('shows demo created-over-time charts and toggles week grain', async () => {
    vi.stubEnv('VITE_QUOTE_API_URL', '')
    const user = userEvent.setup()
    render(<CrmAdmin lang="en" />)
    await user.click(screen.getByRole('tab', { name: 'Stats' }))
    expect(screen.getByText('Created over time')).toBeInTheDocument()
    expect(screen.getByText('Quotes created')).toBeInTheDocument()
    expect(screen.getByText('Leads created')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Week' }))
    expect(screen.getByRole('button', { name: 'Week' })).toHaveAttribute(
      'aria-pressed',
      'true'
    )
    await user.click(screen.getByRole('button', { name: 'Day' }))
    expect(screen.getByRole('button', { name: 'Day' })).toHaveAttribute(
      'aria-pressed',
      'true'
    )
  })

  it('surfaces public stats series fetch errors without a token', async () => {
    vi.stubEnv('VITE_QUOTE_API_URL', 'https://api.example.com')
    window.history.replaceState({}, '', '/?live=1')
    globalThis.fetch = vi.fn(async () => ({
      ok: false,
      status: 503,
      text: async () => JSON.stringify({ error: 'Stats down' }),
    }))
    render(<CrmAdmin lang="en" />)
    expect(await screen.findByRole('alert')).toHaveTextContent('Stats down')
  })

  it('loads live stats series without a token', async () => {
    vi.stubEnv('VITE_QUOTE_API_URL', 'https://api.example.com')
    window.history.replaceState({}, '', '/?live=1')
    globalThis.fetch = vi.fn(async (url) => {
      const path = String(url)
      if (path.includes('/stats/series')) {
        return {
          ok: true,
          status: 200,
          text: async () =>
            JSON.stringify({
              grain: 'day',
              days: 14,
              quotes: [{ bucket: '2026-12-01', count: 2 }],
              leads: [{ bucket: '2026-12-01', count: 1 }],
            }),
        }
      }
      if (path.includes('/stats')) {
        return {
          ok: true,
          status: 200,
          text: async () =>
            JSON.stringify({
              totalQuotes: 2,
              totalLeads: 1,
              quotesByStatus: { draft: 2 },
              leadsByStatus: { new: 1 },
            }),
        }
      }
      return {
        ok: true,
        status: 200,
        text: async () => JSON.stringify({ items: [], total: 0 }),
      }
    })
    const user = userEvent.setup()
    render(<CrmAdmin lang="en" />)
    expect(await screen.findByText('Total quotes')).toBeInTheDocument()
    expect(screen.getByText('2')).toBeInTheDocument()
    expect(
      globalThis.fetch.mock.calls.some((call) =>
        String(call[0]).includes('/api/v1/stats/series')
      )
    ).toBe(true)
    await user.click(screen.getByRole('button', { name: 'Week' }))
    expect(
      globalThis.fetch.mock.calls.some((call) =>
        String(call[0]).includes('grain=week')
      )
    ).toBe(true)
  })

  it('shows demo audit events with action filter', async () => {
    vi.stubEnv('VITE_QUOTE_API_URL', '')
    const user = userEvent.setup()
    render(<CrmAdmin lang="en" />)
    await user.click(screen.getByRole('tab', { name: 'Audit' }))
    expect(
      screen.getByText(/Read-only log of successful PATCH/)
    ).toBeInTheDocument()
    expect(
      screen.getAllByRole('cell', { name: 'quote.patch' }).length
    ).toBeGreaterThan(0)
    expect(
      screen.getAllByRole('cell', { name: 'lead.patch' }).length
    ).toBeGreaterThan(0)
    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Action' }),
      'backup.download'
    )
    expect(
      screen.getByRole('cell', { name: 'backup.download' })
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('cell', { name: 'quote.patch' })
    ).not.toBeInTheDocument()
  })

  it('pages demo quotes, leads, and audit then goes previous', async () => {
    vi.stubEnv('VITE_QUOTE_API_URL', '')
    const user = userEvent.setup()
    render(<CrmAdmin lang="en" />)
    await user.click(screen.getByRole('tab', { name: 'Quotes' }))
    await user.click(screen.getByRole('button', { name: 'Next' }))
    expect(screen.getByText(/21–/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Previous' }))
    expect(screen.getByText(/1–/)).toBeInTheDocument()

    await user.click(screen.getByRole('tab', { name: 'Leads' }))
    await user.click(screen.getByRole('button', { name: 'Next' }))
    expect(screen.getByText(/21–/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Previous' }))

    await user.click(screen.getByRole('tab', { name: 'Audit' }))
    await user.click(screen.getByRole('button', { name: 'Next' }))
    expect(screen.getByText(/21–/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Previous' }))
  })

  it('filters demo rows by status and edits lead notes', async () => {
    vi.stubEnv('VITE_QUOTE_API_URL', '')
    const user = userEvent.setup()
    render(<CrmAdmin lang="en" />)
    await user.click(screen.getByRole('tab', { name: 'Quotes' }))
    const quoteFilters = screen.getAllByRole('combobox', { name: /^Status$/i })
    await user.selectOptions(quoteFilters[0], 'accepted')
    expect(screen.getByText(/b2222222/i)).toBeInTheDocument()
    expect(screen.queryByText(/c3333333/i)).not.toBeInTheDocument()

    await user.click(screen.getByRole('tab', { name: 'Leads' }))
    const leadFilters = screen.getAllByRole('combobox', { name: /^Status$/i })
    await user.selectOptions(leadFilters[0], 'qualified')
    expect(screen.getByText('Alex Chen')).toBeInTheDocument()
    expect(screen.queryByText('Sam Rivera')).not.toBeInTheDocument()
    const leadNotes = screen.getByRole('textbox', {
      name: /Notes lead-aaaa-1111-4111-8111-aaaaaaaaaaaa/i,
    })
    await user.clear(leadNotes)
    await user.type(leadNotes, 'Called twice')
    await user.tab()
    expect(leadNotes).toHaveValue('Called twice')
  })

  it('ignores live status and notes updates when the token is cleared', async () => {
    vi.stubEnv('VITE_QUOTE_API_URL', 'https://api.example.com')
    sessionStorage.setItem('pixellayer-admin-token', 'secret')
    const quote = {
      id: 'a1111111-1111-4111-8111-111111111111',
      createdAt: '2026-10-01T00:00:00.000Z',
      projectType: 'landing',
      min: 1,
      max: 2,
      status: 'draft',
      notes: 'keep',
    }
    const lead = {
      id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
      createdAt: '2026-10-02T00:00:00.000Z',
      name: 'No Token',
      email: 'none@example.com',
      source: 'landing',
      status: 'new',
      notes: 'keep',
    }
    globalThis.fetch = vi.fn(async (url) => {
      const path = String(url)
      if (path.includes('/leads')) {
        return {
          ok: true,
          status: 200,
          text: async () => JSON.stringify({ items: [lead], total: 1 }),
        }
      }
      if (path.includes('/quotes')) {
        return {
          ok: true,
          status: 200,
          text: async () => JSON.stringify({ items: [quote], total: 1 }),
        }
      }
      return {
        ok: true,
        status: 200,
        text: async () =>
          JSON.stringify({
            totalQuotes: 1,
            totalLeads: 1,
            quotesByStatus: { draft: 1 },
          }),
      }
    })
    const user = userEvent.setup()
    render(<CrmAdmin lang="en" />)
    await user.click(await screen.findByRole('tab', { name: 'Quotes' }))
    await user.clear(screen.getByLabelText('Bearer token'))
    const before = globalThis.fetch.mock.calls.length
    await user.selectOptions(
      screen.getByRole('combobox', { name: new RegExp(`Status ${quote.id}`) }),
      'sent'
    )
    const qNotes = screen.getByRole('textbox', {
      name: new RegExp(`Notes ${quote.id}`),
    })
    await user.clear(qNotes)
    await user.type(qNotes, 'should not patch')
    await user.tab()
    await user.click(screen.getByRole('tab', { name: 'Leads' }))
    await user.selectOptions(
      screen.getByRole('combobox', { name: new RegExp(`Status ${lead.id}`) }),
      'closed'
    )
    const lNotes = screen.getByRole('textbox', {
      name: new RegExp(`Notes ${lead.id}`),
    })
    await user.clear(lNotes)
    await user.type(lNotes, 'should not patch')
    await user.tab()
    expect(
      globalThis.fetch.mock.calls
        .slice(before)
        .every((call) => call[1]?.method !== 'PATCH')
    ).toBe(true)
  })

  it('patches live quote notes on blur', async () => {
    vi.stubEnv('VITE_QUOTE_API_URL', 'https://api.example.com')
    sessionStorage.setItem('pixellayer-admin-token', 'secret')
    const quote = {
      id: 'a1111111-1111-4111-8111-111111111111',
      createdAt: '2026-10-01T00:00:00.000Z',
      projectType: 'landing',
      min: 1,
      max: 2,
      status: 'draft',
      notes: 'old',
    }
    globalThis.fetch = vi.fn(async (url, init) => {
      if (init?.method === 'PATCH') {
        return { ok: true, status: 200, text: async () => '{}' }
      }
      const path = String(url)
      const body = path.includes('/quotes')
        ? { items: [quote], total: 1 }
        : path.includes('/leads')
          ? { items: [], total: 0 }
          : { totalQuotes: 1, totalLeads: 0, quotesByStatus: { draft: 1 } }
      return { ok: true, status: 200, text: async () => JSON.stringify(body) }
    })
    const user = userEvent.setup()
    render(<CrmAdmin lang="en" />)
    await user.click(await screen.findByRole('tab', { name: 'Quotes' }))
    const notes = await screen.findByRole('textbox', {
      name: new RegExp(`Notes ${quote.id}`),
    })
    await user.clear(notes)
    await user.type(notes, 'Fresh note')
    await user.tab()
    expect(
      globalThis.fetch.mock.calls.some((call) => call[1]?.method === 'PATCH')
    ).toBe(true)
  })

  it('reports failed live quote and lead note patches', async () => {
    vi.stubEnv('VITE_QUOTE_API_URL', 'https://api.example.com')
    sessionStorage.setItem('pixellayer-admin-token', 'secret')
    const quote = {
      id: 'a1111111-1111-4111-8111-111111111111',
      createdAt: '2026-10-01T00:00:00.000Z',
      projectType: 'landing',
      min: 1,
      max: 2,
      status: 'draft',
      notes: 'old',
    }
    const lead = {
      id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
      createdAt: '2026-10-02T00:00:00.000Z',
      name: 'Note Fail',
      email: 'fail@example.com',
      source: 'landing',
      status: 'new',
      notes: 'old',
    }
    globalThis.fetch = vi.fn(async (url, init) => {
      if (init?.method === 'PATCH') {
        return {
          ok: false,
          status: 500,
          text: async () => JSON.stringify({ error: 'Notes locked' }),
        }
      }
      const path = String(url)
      if (path.includes('/leads')) {
        return {
          ok: true,
          status: 200,
          text: async () => JSON.stringify({ items: [lead], total: 1 }),
        }
      }
      if (path.includes('/quotes')) {
        return {
          ok: true,
          status: 200,
          text: async () => JSON.stringify({ items: [quote], total: 1 }),
        }
      }
      return {
        ok: true,
        status: 200,
        text: async () =>
          JSON.stringify({
            totalQuotes: 1,
            totalLeads: 1,
            quotesByStatus: { draft: 1 },
          }),
      }
    })
    const user = userEvent.setup()
    render(<CrmAdmin lang="en" />)
    await user.click(await screen.findByRole('tab', { name: 'Quotes' }))
    const qNotes = await screen.findByRole('textbox', {
      name: new RegExp(`Notes ${quote.id}`),
    })
    await user.clear(qNotes)
    await user.type(qNotes, 'Nope')
    await user.tab()
    expect(await screen.findByRole('alert')).toHaveTextContent('Notes locked')
    await user.click(screen.getByRole('tab', { name: 'Leads' }))
    const lNotes = await screen.findByRole('textbox', {
      name: new RegExp(`Notes ${lead.id}`),
    })
    await user.clear(lNotes)
    await user.type(lNotes, 'Nope')
    await user.tab()
    expect(await screen.findByRole('alert')).toHaveTextContent('Notes locked')
  })

  it('pages live quotes, leads, and audit lists', async () => {
    vi.stubEnv('VITE_QUOTE_API_URL', 'https://api.example.com')
    sessionStorage.setItem('pixellayer-admin-token', 'admin')
    const quote = {
      id: 'a1111111-1111-4111-8111-111111111111',
      createdAt: '2026-10-01T00:00:00.000Z',
      projectType: 'landing',
      min: 1,
      max: 2,
      status: 'draft',
    }
    const lead = {
      id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
      createdAt: '2026-10-02T00:00:00.000Z',
      name: 'Paged Lead',
      email: 'page@example.com',
      source: 'landing',
      status: 'new',
    }
    const audit = {
      id: 'aud-page-1',
      createdAt: '2026-12-01T00:00:00.000Z',
      action: 'lead.patch',
      resourceType: 'lead',
      resourceId: lead.id,
      role: 'admin',
      detail: 'manual note',
    }
    globalThis.fetch = vi.fn(async (url, init) => {
      const path = String(url)
      if (init?.method === 'PATCH') {
        return { ok: true, status: 200, text: async () => '{}' }
      }
      if (path.includes('/audit')) {
        return {
          ok: true,
          status: 200,
          text: async () =>
            JSON.stringify({
              items: [audit],
              total: 25,
              limit: 20,
              offset: 0,
            }),
        }
      }
      if (path.includes('/leads')) {
        return {
          ok: true,
          status: 200,
          text: async () =>
            JSON.stringify({ items: [lead], total: 25, limit: 20, offset: 0 }),
        }
      }
      if (path.includes('/quotes')) {
        return {
          ok: true,
          status: 200,
          text: async () =>
            JSON.stringify({ items: [quote], total: 25, limit: 20, offset: 0 }),
        }
      }
      return {
        ok: true,
        status: 200,
        text: async () =>
          JSON.stringify({
            totalQuotes: 25,
            totalLeads: 25,
            quotesByStatus: { draft: 25 },
          }),
      }
    })
    const user = userEvent.setup()
    render(<CrmAdmin lang="en" />)
    await user.click(await screen.findByRole('tab', { name: 'Quotes' }))
    await user.click(screen.getByRole('button', { name: 'Next' }))
    expect(
      globalThis.fetch.mock.calls.some((call) =>
        String(call[0]).includes('offset=20')
      )
    ).toBe(true)

    await user.click(screen.getByRole('tab', { name: 'Leads' }))
    const leadNotes = await screen.findByRole('textbox', {
      name: new RegExp(`Notes ${lead.id}`),
    })
    await user.clear(leadNotes)
    await user.type(leadNotes, 'Live note')
    await user.tab()
    expect(
      globalThis.fetch.mock.calls.some((call) => call[1]?.method === 'PATCH')
    ).toBe(true)
    await user.click(screen.getByRole('button', { name: 'Next' }))

    await user.click(screen.getByRole('tab', { name: 'Audit' }))
    expect(
      await screen.findByRole('cell', { name: 'lead.patch' })
    ).toBeInTheDocument()
    expect(screen.getByText('manual note')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Next' }))
    expect(
      globalThis.fetch.mock.calls.some(
        (call) =>
          String(call[0]).includes('/audit') &&
          String(call[0]).includes('offset=20')
      )
    ).toBe(true)
  })

  it('maps audit unauthorized to the token hint', async () => {
    vi.stubEnv('VITE_QUOTE_API_URL', 'https://api.example.com')
    sessionStorage.setItem('pixellayer-admin-token', 'bad')
    globalThis.fetch = vi.fn(async (url) => {
      const path = String(url)
      if (path.includes('/audit')) {
        return {
          ok: false,
          status: 401,
          text: async () => JSON.stringify({ error: 'Unauthorized' }),
        }
      }
      return {
        ok: true,
        status: 200,
        text: async () =>
          JSON.stringify({
            items: [],
            total: 0,
            totalQuotes: 0,
            totalLeads: 0,
            quotesByStatus: {},
          }),
      }
    })
    const user = userEvent.setup()
    render(<CrmAdmin lang="en" />)
    await user.click(await screen.findByRole('tab', { name: 'Audit' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Unauthorized — check your token.'
    )
  })

  it('applies live status and search filters without demo helpers', async () => {
    vi.stubEnv('VITE_QUOTE_API_URL', 'https://api.example.com')
    sessionStorage.setItem('pixellayer-admin-token', 'secret')
    globalThis.fetch = vi.fn(async (url) => {
      const path = String(url)
      if (path.includes('/quotes')) {
        return {
          ok: true,
          status: 200,
          text: async () =>
            JSON.stringify({ items: [], total: 0, limit: 20, offset: 0 }),
        }
      }
      if (path.includes('/leads')) {
        return {
          ok: true,
          status: 200,
          text: async () =>
            JSON.stringify({ items: [], total: 0, limit: 20, offset: 0 }),
        }
      }
      return {
        ok: true,
        status: 200,
        text: async () =>
          JSON.stringify({
            totalQuotes: 0,
            totalLeads: 0,
            quotesByStatus: {},
          }),
      }
    })
    const user = userEvent.setup()
    render(<CrmAdmin lang="en" />)
    await user.click(await screen.findByRole('tab', { name: 'Quotes' }))
    await user.selectOptions(
      screen.getAllByRole('combobox', { name: /^Status$/i })[0],
      'sent'
    )
    await user.selectOptions(
      screen.getByRole('combobox', { name: /Project type/i }),
      'website'
    )
    await user.type(screen.getByLabelText(/^From$/i), '2026-01-01')
    await user.type(screen.getByLabelText(/^To$/i), '2026-01-31')
    await user.type(
      screen.getByRole('searchbox', { name: /Search quoteRef or id/i }),
      'abc'
    )
    await user.click(screen.getByRole('tab', { name: 'Leads' }))
    await user.selectOptions(
      screen.getAllByRole('combobox', { name: /^Status$/i })[0],
      'new'
    )
    await user.selectOptions(
      screen.getByRole('combobox', { name: /Project type/i }),
      'landing'
    )
    fireEvent.change(screen.getByLabelText(/^From$/i), {
      target: { value: '2026-02-01' },
    })
    fireEvent.change(screen.getByLabelText(/^To$/i), {
      target: { value: '2026-02-28' },
    })
    await user.type(
      screen.getByRole('searchbox', {
        name: /Search name, email, or quoteRef/i,
      }),
      'Ada'
    )
    expect(
      globalThis.fetch.mock.calls.some((call) =>
        String(call[0]).includes('status=sent')
      )
    ).toBe(true)
    expect(
      globalThis.fetch.mock.calls.some((call) =>
        String(call[0]).includes('projectType=website')
      )
    ).toBe(true)
    expect(
      globalThis.fetch.mock.calls.some((call) =>
        String(call[0]).includes('projectType=landing')
      )
    ).toBe(true)
    expect(
      globalThis.fetch.mock.calls.some((call) =>
        String(call[0]).includes('from=2026-01-01')
      )
    ).toBe(true)
    expect(
      globalThis.fetch.mock.calls.some((call) =>
        String(call[0]).includes('to=2026-01-31')
      )
    ).toBe(true)
    expect(
      globalThis.fetch.mock.calls.some((call) =>
        String(call[0]).includes('from=2026-02-01')
      )
    ).toBe(true)
    expect(
      globalThis.fetch.mock.calls.some((call) =>
        String(call[0]).includes('to=2026-02-28')
      )
    ).toBe(true)
    expect(
      globalThis.fetch.mock.calls.some((call) =>
        String(call[0]).includes('q=Ada')
      )
    ).toBe(true)
  })

  it('surfaces live export failures', async () => {
    vi.stubEnv('VITE_QUOTE_API_URL', 'https://api.example.com')
    sessionStorage.setItem('pixellayer-admin-token', 'secret')
    const quote = {
      id: 'a1111111-1111-4111-8111-111111111111',
      createdAt: '2026-10-01T00:00:00.000Z',
      projectType: 'landing',
      min: 1,
      max: 2,
      status: 'draft',
    }
    globalThis.fetch = vi.fn(async (url) => {
      const path = String(url)
      if (path.includes('/export/')) {
        return {
          ok: false,
          status: 500,
          json: async () => ({ error: 'Export failed' }),
        }
      }
      const body = path.includes('/quotes')
        ? { items: [quote], total: 1 }
        : path.includes('/leads')
          ? { items: [], total: 0 }
          : { totalQuotes: 1, totalLeads: 0, quotesByStatus: { draft: 1 } }
      return { ok: true, status: 200, text: async () => JSON.stringify(body) }
    })
    const user = userEvent.setup()
    render(<CrmAdmin lang="en" />)
    await user.click(await screen.findByRole('tab', { name: 'Quotes' }))
    await user.click(screen.getByRole('button', { name: 'Export JSON' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Export failed')
  })

  it('updates demo statuses, exports rows, and resets the seed', async () => {
    vi.stubEnv('VITE_QUOTE_API_URL', '')
    const user = userEvent.setup()
    render(<CrmAdmin lang="en" />)
    await user.click(screen.getByRole('tab', { name: 'Quotes' }))
    const quoteStatus = screen.getByRole('combobox', {
      name: /Status a1111111-1111-4111-8111-111111111111/,
    })
    await user.selectOptions(quoteStatus, 'accepted')
    expect(quoteStatus).toHaveValue('accepted')
    await user.click(screen.getByRole('button', { name: 'Export JSON' }))
    await user.click(screen.getByRole('button', { name: 'Export CSV' }))
    expect(downloadJson).toHaveBeenCalledWith(
      'pixelayer-quotes.json',
      expect.any(Array)
    )
    expect(downloadCsv).toHaveBeenCalledWith(
      'pixelayer-quotes.csv',
      expect.any(Array)
    )

    await user.click(screen.getByRole('tab', { name: 'Leads' }))
    const leadStatus = screen.getByRole('combobox', {
      name: /Status lead-aaaa-1111-4111-8111-aaaaaaaaaaaa/,
    })
    await user.selectOptions(leadStatus, 'closed')
    expect(leadStatus).toHaveValue('closed')
    await user.click(screen.getByRole('button', { name: 'Export JSON' }))
    expect(downloadJson).toHaveBeenCalledWith(
      'pixelayer-leads.json',
      expect.any(Array)
    )

    await user.click(screen.getByRole('button', { name: 'Reset demo' }))
    expect(
      screen.getByRole('combobox', {
        name: /Status lead-aaaa-1111-4111-8111-aaaaaaaaaaaa/,
      })
    ).toHaveValue('qualified')
  })

  it('saves a token, refreshes, and patches live quote and lead status', async () => {
    vi.stubEnv('VITE_QUOTE_API_URL', 'https://api.example.com/')
    window.history.replaceState({}, '', '/?live=1')
    const quote = {
      id: 'a1111111-1111-4111-8111-111111111111',
      createdAt: '2026-10-01T00:00:00.000Z',
      projectType: 'landing',
      min: 100,
      max: 200,
      status: 'draft',
      addOnIds: [],
      extraSections: '0',
    }
    const lead = {
      id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
      createdAt: '2026-10-02T00:00:00.000Z',
      name: 'Riley Live',
      email: 'riley@example.com',
      source: 'landing',
      status: 'new',
      quoteRef: quote.id,
    }
    globalThis.fetch = vi.fn(async (url, init) => {
      const path = String(url)
      if (init?.method === 'PATCH') {
        return { ok: true, status: 200, text: async () => '{}' }
      }
      const body = path.includes('/leads')
        ? { items: [lead] }
        : path.includes('/quotes')
          ? { items: [quote] }
          : { totalQuotes: 1, totalLeads: 1, quotesByStatus: { draft: 1 } }
      return { ok: true, status: 200, text: async () => JSON.stringify(body) }
    })
    const user = userEvent.setup()
    render(<CrmAdmin lang="en" />)
    expect(
      screen.getByText(/No API URL|Requires estimator-api/)
    ).toBeInTheDocument()
    await user.type(screen.getByLabelText('Bearer token'), 'secret')
    await user.click(screen.getByRole('button', { name: 'Save token' }))
    expect(screen.getByRole('button', { name: '✓' })).toBeInTheDocument()
    expect(sessionStorage.getItem('pixellayer-admin-token')).toBe('secret')
    expect(
      (await screen.findByText('Total quotes')).nextElementSibling
    ).toHaveTextContent('1')

    await user.click(screen.getByRole('button', { name: 'Refresh all' }))
    await user.click(screen.getByRole('tab', { name: 'Quotes' }))
    await user.selectOptions(
      screen.getByRole('combobox', { name: new RegExp(`Status ${quote.id}`) }),
      'sent'
    )
    await user.click(screen.getByRole('tab', { name: 'Leads' }))
    await user.selectOptions(
      screen.getByRole('combobox', { name: new RegExp(`Status ${lead.id}`) }),
      'contacted'
    )
    const methods = globalThis.fetch.mock.calls.map((call) => call[1]?.method)
    expect(methods).toContain('PATCH')
  })

  it('loads live audit with admin token and maps forbidden', async () => {
    vi.stubEnv('VITE_QUOTE_API_URL', 'https://api.example.com')
    sessionStorage.setItem('pixellayer-admin-token', 'admin-token')
    const event = {
      id: 'aud-live-1',
      createdAt: '2026-12-01T00:00:00.000Z',
      action: 'quote.patch',
      resourceType: 'quote',
      resourceId: 'a1111111-1111-4111-8111-111111111111',
      role: 'admin',
      detail: { status: 'sent' },
    }
    globalThis.fetch = vi.fn(async (url) => {
      const path = String(url)
      if (path.includes('/audit')) {
        return {
          ok: true,
          status: 200,
          text: async () =>
            JSON.stringify({ items: [event], total: 1, limit: 20, offset: 0 }),
        }
      }
      const body = path.includes('/leads')
        ? { items: [], total: 0 }
        : path.includes('/quotes')
          ? { items: [], total: 0 }
          : { totalQuotes: 0, totalLeads: 0, quotesByStatus: {} }
      return { ok: true, status: 200, text: async () => JSON.stringify(body) }
    })
    const user = userEvent.setup()
    render(<CrmAdmin lang="en" />)
    await user.click(await screen.findByRole('tab', { name: 'Audit' }))
    expect(
      await screen.findByRole('cell', { name: 'quote.patch' })
    ).toBeInTheDocument()
    expect(
      globalThis.fetch.mock.calls.some((call) =>
        String(call[0]).includes('/api/v1/audit')
      )
    ).toBe(true)

    globalThis.fetch.mockImplementation(async (url) => {
      const path = String(url)
      if (path.includes('/audit')) {
        return {
          ok: false,
          status: 403,
          text: async () => JSON.stringify({ error: 'Forbidden' }),
        }
      }
      return {
        ok: true,
        status: 200,
        text: async () =>
          JSON.stringify({
            items: [],
            total: 0,
            totalQuotes: 0,
            totalLeads: 0,
            quotesByStatus: {},
          }),
      }
    })
    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Action' }),
      'lead.patch'
    )
    expect(await screen.findByRole('alert')).toHaveTextContent(
      /Forbidden — audit requires an admin token/
    )
  })

  it('live export downloads from the API export endpoint', async () => {
    vi.stubEnv('VITE_QUOTE_API_URL', 'https://api.example.com')
    sessionStorage.setItem('pixellayer-admin-token', 'secret')
    const quote = {
      id: 'a1111111-1111-4111-8111-111111111111',
      createdAt: '2026-10-01T00:00:00.000Z',
      projectType: 'landing',
      min: 100,
      max: 200,
      status: 'draft',
    }
    const blob = new Blob(['[]'], { type: 'application/json' })
    globalThis.fetch = vi.fn(async (url) => {
      const path = String(url)
      if (path.includes('/export/')) {
        return {
          ok: true,
          status: 200,
          headers: {
            get: () => 'attachment; filename="pixelayer-quotes-live.json"',
          },
          blob: async () => blob,
        }
      }
      const body = path.includes('/leads')
        ? { items: [], total: 0 }
        : path.includes('/quotes')
          ? { items: [quote], total: 1 }
          : { totalQuotes: 1, totalLeads: 0, quotesByStatus: { draft: 1 } }
      return { ok: true, status: 200, text: async () => JSON.stringify(body) }
    })
    const user = userEvent.setup()
    render(<CrmAdmin lang="en" />)
    await user.click(await screen.findByRole('tab', { name: 'Quotes' }))
    await user.click(screen.getByRole('button', { name: 'Export JSON' }))
    expect(downloadBlob).toHaveBeenCalledWith(
      'pixelayer-quotes-live.json',
      blob
    )
    expect(
      globalThis.fetch.mock.calls.some((call) =>
        String(call[0]).includes('/api/v1/export/quotes')
      )
    ).toBe(true)
  })

  it('maps an unauthorized live response to the token hint', async () => {
    vi.stubEnv('VITE_QUOTE_API_URL', 'https://api.example.com')
    sessionStorage.setItem('pixellayer-admin-token', 'nope')
    globalThis.fetch = vi.fn(async () => ({
      ok: false,
      status: 401,
      text: async () => JSON.stringify({ error: 'Unauthorized' }),
    }))
    render(<CrmAdmin lang="en" />)
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Unauthorized — check your token.'
    )
  })

  it('reports a failed status update', async () => {
    vi.stubEnv('VITE_QUOTE_API_URL', 'https://api.example.com')
    sessionStorage.setItem('pixellayer-admin-token', 'secret')
    const quote = {
      id: 'a1111111-1111-4111-8111-111111111111',
      createdAt: '2026-10-01T00:00:00.000Z',
      projectType: 'website',
      min: 10,
      max: 20,
      status: 'draft',
    }
    globalThis.fetch = vi.fn(async (_url, init) => {
      if (init?.method === 'PATCH') {
        return {
          ok: false,
          status: 500,
          text: async () => JSON.stringify({ error: 'Cannot update' }),
        }
      }
      const body = String(_url).includes('/quotes')
        ? { items: [quote] }
        : { items: [] }
      return { ok: true, status: 200, text: async () => JSON.stringify(body) }
    })
    const user = userEvent.setup()
    render(<CrmAdmin lang="zh" />)
    await user.click(screen.getByRole('tab', { name: '报价' }))
    await user.selectOptions(
      await screen.findByRole('combobox', { name: new RegExp(quote.id) }),
      'declined'
    )
    expect(await screen.findByRole('alert')).toHaveTextContent('Cannot update')
  })

  it('forces demo data when ?demo=1 is set and counts local signatures', () => {
    vi.stubEnv('VITE_QUOTE_API_URL', 'https://api.example.com')
    window.history.replaceState({}, '', '/?demo=1')
    const second = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
    saveQuoteRef(QUOTE_ID)
    acceptQuote(QUOTE_ID, { signerName: 'Jamie Chen' })
    acceptQuote(second, { signerName: 'Riley' })
    render(<CrmAdmin lang="en" />)
    expect(screen.getByText('Demo data')).toBeInTheDocument()
    expect(
      screen.getByText('2 signed quotes in this browser')
    ).toBeInTheDocument()
    expect(screen.queryByLabelText('Bearer token')).not.toBeInTheDocument()
    window.history.replaceState({}, '', '/')
  })

  it('downloads the local engagement record', async () => {
    saveQuoteRef(QUOTE_ID)
    acceptQuote(QUOTE_ID, { signerName: 'Jamie Chen' })
    const user = userEvent.setup()
    render(<CrmAdmin lang="zh" />)
    const local = screen.getByRole('region', { name: '本浏览器' })
    await user.click(within(local).getByRole('button', { name: 'JSON' }))
    await user.click(within(local).getByRole('button', { name: 'Markdown' }))
    expect(downloadEngagementJson).toHaveBeenCalled()
    expect(downloadEngagementMarkdown).toHaveBeenCalled()
  })

  it('shows an empty live pipeline before a token is saved', async () => {
    vi.stubEnv('VITE_QUOTE_API_URL', 'https://api.example.com')
    window.history.replaceState({}, '', '/?live=1')
    globalThis.fetch = vi.fn(async () => ({
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ totalQuotes: 0, totalLeads: 0 }),
    }))
    const user = userEvent.setup()
    render(<CrmAdmin lang="en" />)
    await user.click(screen.getByRole('tab', { name: 'Quotes' }))
    expect(
      screen.getByText('Save a Bearer token to load the live pipeline.')
    ).toBeInTheDocument()
    await user.click(screen.getByRole('tab', { name: 'Leads' }))
    expect(
      screen.getByText('Save a Bearer token to load the live pipeline.')
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Refresh all' })).toBeDisabled()
  })

  it('maps network errors with Retry and recovers on click', async () => {
    vi.stubEnv('VITE_QUOTE_API_URL', 'https://api.example.com')
    sessionStorage.setItem('pixellayer-admin-token', 'secret')
    let calls = 0
    globalThis.fetch = vi.fn(async (url) => {
      const path = String(url)
      calls += 1
      if (calls <= 3 && !path.includes('/api/v1/me')) {
        throw new TypeError('Failed to fetch')
      }
      if (path.includes('/api/v1/me')) {
        return {
          ok: true,
          status: 200,
          text: async () =>
            JSON.stringify({
              auth: 'bearer',
              role: 'crm',
              permissions: {
                list: true,
                write: true,
                backup: false,
                audit: false,
              },
            }),
        }
      }
      return {
        ok: true,
        status: 200,
        text: async () =>
          JSON.stringify({
            items: [],
            total: 0,
            totalQuotes: 0,
            totalLeads: 0,
            quotesByStatus: {},
            grain: 'day',
            days: 14,
            quotes: [],
            leads: [],
          }),
      }
    })
    const user = userEvent.setup()
    render(<CrmAdmin lang="en" />)
    expect(
      await screen.findByText(
        /Could not reach the API — check the URL, CORS, and your connection/
      )
    ).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Retry' }))
    expect(await screen.findByText('Total quotes')).toBeInTheDocument()
    expect(
      screen.queryByText(/Could not reach the API/)
    ).not.toBeInTheDocument()
  })

  it('shows filtered empty copy when live search matches nothing', async () => {
    vi.stubEnv('VITE_QUOTE_API_URL', 'https://api.example.com')
    sessionStorage.setItem('pixellayer-admin-token', 'secret')
    globalThis.fetch = vi.fn(async (url) => {
      const path = String(url)
      if (path.includes('/api/v1/me')) {
        return {
          ok: true,
          status: 200,
          text: async () =>
            JSON.stringify({
              auth: 'bearer',
              role: 'admin',
              permissions: {
                list: true,
                write: true,
                backup: true,
                audit: true,
              },
            }),
        }
      }
      if (path.includes('/quotes') || path.includes('/leads')) {
        return {
          ok: true,
          status: 200,
          text: async () => JSON.stringify({ items: [], total: 0 }),
        }
      }
      return {
        ok: true,
        status: 200,
        text: async () =>
          JSON.stringify({ totalQuotes: 0, totalLeads: 0, quotesByStatus: {} }),
      }
    })
    const user = userEvent.setup()
    render(<CrmAdmin lang="en" />)
    await user.click(await screen.findByRole('tab', { name: 'Quotes' }))
    await user.type(
      screen.getByRole('searchbox', { name: /Search quoteRef or id/i }),
      'zzz-no-match'
    )
    expect(
      await screen.findByText('No rows match this filter or search.')
    ).toBeInTheDocument()
  })

  it('toggles back to live API and reports a non-Error refresh failure', async () => {
    vi.stubEnv('VITE_QUOTE_API_URL', 'https://api.example.com')
    sessionStorage.setItem('pixellayer-admin-token', 'secret')
    const ok = {
      ok: true,
      status: 200,
      text: async () =>
        JSON.stringify({
          items: [],
          totalQuotes: 0,
          totalLeads: 0,
          quotesByStatus: {},
        }),
    }
    globalThis.fetch = vi.fn(async () => ok)
    const user = userEvent.setup()
    render(<CrmAdmin lang="en" />)
    expect(await screen.findByText('Total quotes')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Use demo data' }))
    expect(screen.getByText('Demo data')).toBeInTheDocument()
    globalThis.fetch = vi.fn(async () => {
      throw 'offline'
    })
    await user.click(screen.getByRole('button', { name: 'Use live API' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('offline')
  })

  it('shows the local deposit stage label in Chinese', () => {
    saveQuoteRef(QUOTE_ID)
    acceptQuote(QUOTE_ID, { signerName: 'Jamie Chen' })
    markDepositSent(QUOTE_ID)
    render(<CrmAdmin lang="zh" />)
    expect(screen.getByText('已标记定金')).toBeInTheDocument()
  })

  it('shows the empty local engagement hint and Chinese signed count', () => {
    vi.stubEnv('VITE_QUOTE_API_URL', '')
    render(<CrmAdmin lang="en" />)
    expect(
      screen.getByText(/No signed quote in this browser yet/i)
    ).toBeInTheDocument()
    cleanup()

    const second = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
    saveQuoteRef(QUOTE_ID)
    acceptQuote(QUOTE_ID, { signerName: 'Jamie Chen' })
    acceptQuote(second, { signerName: 'Riley' })
    render(<CrmAdmin lang="zh" />)
    expect(screen.getByText('本浏览器共 2 条已签署报价')).toBeInTheDocument()
  })

  it('exports leads CSV and ignores status changes when the token is cleared', async () => {
    vi.stubEnv('VITE_QUOTE_API_URL', 'https://api.example.com')
    sessionStorage.setItem('pixellayer-admin-token', 'secret')
    const quote = {
      id: 'a1111111-1111-4111-8111-111111111111',
      createdAt: '2026-10-01T00:00:00.000Z',
      projectType: 'landing',
      min: 10,
      max: 20,
      status: 'draft',
    }
    const lead = {
      id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
      createdAt: '2026-10-02T00:00:00.000Z',
      name: 'Casey',
      email: 'casey@example.com',
      source: 'landing',
      status: 'new',
      quoteRef: quote.id,
    }
    globalThis.fetch = vi.fn(async (url, init) => {
      if (init?.method === 'PATCH') {
        return { ok: true, status: 200, text: async () => '{}' }
      }
      const path = String(url)
      const body = path.includes('/leads')
        ? { items: [lead] }
        : path.includes('/quotes')
          ? { items: [quote] }
          : { totalQuotes: 1, totalLeads: 1, quotesByStatus: { draft: 1 } }
      return { ok: true, status: 200, text: async () => JSON.stringify(body) }
    })
    const user = userEvent.setup()
    render(<CrmAdmin lang="en" />)
    await user.click(await screen.findByRole('tab', { name: 'Leads' }))
    expect(await screen.findByText('Casey')).toBeInTheDocument()
    const exportBlob = new Blob(['name\nCasey'], { type: 'text/csv' })
    globalThis.fetch.mockImplementation(async (url, init) => {
      if (init?.method === 'PATCH') {
        return { ok: true, status: 200, text: async () => '{}' }
      }
      const path = String(url)
      if (path.includes('/export/')) {
        return {
          ok: true,
          status: 200,
          headers: {
            get: () => 'attachment; filename="pixelayer-leads-live.csv"',
          },
          blob: async () => exportBlob,
        }
      }
      const body = path.includes('/leads')
        ? { items: [lead] }
        : path.includes('/quotes')
          ? { items: [quote] }
          : { totalQuotes: 1, totalLeads: 1, quotesByStatus: { draft: 1 } }
      return { ok: true, status: 200, text: async () => JSON.stringify(body) }
    })
    await user.click(screen.getByRole('button', { name: 'Export CSV' }))
    expect(downloadBlob).toHaveBeenCalledWith(
      'pixelayer-leads-live.csv',
      exportBlob
    )

    await user.clear(screen.getByLabelText('Bearer token'))
    downloadCsv.mockClear()
    await user.click(screen.getByRole('button', { name: 'Export CSV' }))
    expect(downloadCsv).toHaveBeenCalledWith(
      'pixelayer-leads.csv',
      expect.any(Array)
    )
    const before = globalThis.fetch.mock.calls.length
    await user.click(screen.getByRole('tab', { name: 'Quotes' }))
    await user.selectOptions(
      screen.getByRole('combobox', { name: new RegExp(`Status ${quote.id}`) }),
      'sent'
    )
    await user.click(screen.getByRole('tab', { name: 'Leads' }))
    await user.selectOptions(
      screen.getByRole('combobox', { name: new RegExp(`Status ${lead.id}`) }),
      'closed'
    )
    const patchCalls = globalThis.fetch.mock.calls
      .slice(before)
      .filter((call) => call[1]?.method === 'PATCH')
    expect(patchCalls).toHaveLength(0)
  })

  it('reports a failed lead status update and a typed refresh error', async () => {
    vi.stubEnv('VITE_QUOTE_API_URL', 'https://api.example.com')
    sessionStorage.setItem('pixellayer-admin-token', 'secret')
    const lead = {
      id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
      createdAt: '2026-10-02T00:00:00.000Z',
      name: 'Casey',
      email: 'casey@example.com',
      source: 'calculator',
      status: 'new',
    }
    globalThis.fetch = vi.fn(async (url, init) => {
      if (init?.method === 'PATCH') {
        return {
          ok: false,
          status: 500,
          text: async () => JSON.stringify({ error: 'Lead locked' }),
        }
      }
      const path = String(url)
      const body = path.includes('/leads')
        ? { items: [lead] }
        : path.includes('/quotes')
          ? { items: [] }
          : { totalQuotes: 0, totalLeads: 1, leadsByStatus: { new: 1 } }
      return { ok: true, status: 200, text: async () => JSON.stringify(body) }
    })
    const user = userEvent.setup()
    render(<CrmAdmin lang="en" />)
    await user.click(await screen.findByRole('tab', { name: 'Leads' }))
    await user.selectOptions(
      await screen.findByRole('combobox', { name: new RegExp(lead.id) }),
      'qualified'
    )
    expect(await screen.findByRole('alert')).toHaveTextContent('Lead locked')

    globalThis.fetch = vi.fn(async () => {
      throw new Error('network down')
    })
    await user.click(screen.getByRole('button', { name: 'Refresh all' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('network down')
  })

  it('tolerates broken session storage and non-array live payloads', async () => {
    vi.stubEnv('VITE_QUOTE_API_URL', 'https://api.example.com')
    window.history.replaceState({}, '', '/?live=1')
    const getItem = vi
      .spyOn(Storage.prototype, 'getItem')
      .mockImplementation(function (key) {
        if (key === 'pixellayer-admin-token') throw new Error('blocked')
        return null
      })
    render(<CrmAdmin lang="en" />)
    expect(screen.getByLabelText('Bearer token')).toHaveValue('')
    getItem.mockRestore()
    cleanup()

    sessionStorage.setItem('pixellayer-admin-token', 'secret')
    globalThis.fetch = vi.fn(async (url) => {
      const path = String(url)
      const body = path.includes('/leads')
        ? { items: null }
        : path.includes('/quotes')
          ? { items: 'nope' }
          : { totalQuotes: 0, totalLeads: 0 }
      return { ok: true, status: 200, text: async () => JSON.stringify(body) }
    })
    render(<CrmAdmin lang="en" />)
    expect(await screen.findByText('Total quotes')).toBeInTheDocument()
    await userEvent.setup().click(screen.getByRole('tab', { name: 'Quotes' }))
    expect(screen.getByText('No quotes yet.')).toBeInTheDocument()
  })

  it('swallows a full sessionStorage when saving the token', async () => {
    vi.stubEnv('VITE_QUOTE_API_URL', 'https://api.example.com')
    window.history.replaceState({}, '', '/?live=1')
    const setItem = vi
      .spyOn(Storage.prototype, 'setItem')
      .mockImplementation(() => {
        throw new Error('quota')
      })
    const user = userEvent.setup()
    render(<CrmAdmin lang="en" />)
    await user.type(screen.getByLabelText('Bearer token'), 'secret')
    await user.click(screen.getByRole('button', { name: 'Save token' }))
    expect(
      screen.getByRole('button', { name: 'Save token' })
    ).toBeInTheDocument()
    setItem.mockRestore()
  })

  it('falls back when demo detection cannot read the URL', () => {
    vi.stubEnv('VITE_QUOTE_API_URL', 'https://api.example.com')
    const original = window.location
    Object.defineProperty(window, 'location', {
      configurable: true,
      get() {
        throw new Error('no location')
      },
    })
    try {
      render(<CrmAdmin lang="en" />)
      expect(screen.getByText('Demo data')).toBeInTheDocument()
      expect(screen.queryByLabelText('Bearer token')).not.toBeInTheDocument()
    } finally {
      Object.defineProperty(window, 'location', {
        configurable: true,
        value: original,
      })
    }
  })

  it('renders live rows that omit status and add-ons', async () => {
    vi.stubEnv('VITE_QUOTE_API_URL', 'https://api.example.com')
    sessionStorage.setItem('pixellayer-admin-token', 'secret')
    const quote = {
      id: 'a1111111-1111-4111-8111-111111111111',
      createdAt: '2026-10-01T00:00:00.000Z',
      projectType: 'website',
      min: 100,
      max: 200,
    }
    const lead = {
      id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
      createdAt: '2026-10-02T00:00:00.000Z',
      name: 'No Status',
      email: 'none@example.com',
      source: 'landing',
    }
    globalThis.fetch = vi.fn(async (url) => {
      const path = String(url)
      const body = path.includes('/leads')
        ? { items: [lead] }
        : path.includes('/quotes')
          ? { items: [quote] }
          : { totalQuotes: 1, totalLeads: 1 }
      return { ok: true, status: 200, text: async () => JSON.stringify(body) }
    })
    const user = userEvent.setup()
    render(<CrmAdmin lang="en" />)
    await user.click(await screen.findByRole('tab', { name: 'Quotes' }))
    expect(
      screen.getByRole('combobox', { name: new RegExp(`Status ${quote.id}`) })
    ).toHaveValue('draft')
    const proposal = screen
      .getAllByRole('link', { name: /^Proposal$/i })
      .find((a) => a.getAttribute('href')?.includes('type=website'))
    expect(proposal).toHaveAttribute(
      'href',
      expect.stringContaining('proposal=sow')
    )
    await user.click(screen.getByRole('tab', { name: 'Leads' }))
    expect(
      screen.getByRole('combobox', { name: new RegExp(`Status ${lead.id}`) })
    ).toHaveValue('new')
  })

  it('locks status and notes for a readonly /me role and skips PATCH', async () => {
    vi.stubEnv('VITE_QUOTE_API_URL', 'https://api.example.com')
    sessionStorage.setItem('pixellayer-admin-token', 'ro-secret')
    const quote = {
      id: 'a1111111-1111-4111-8111-111111111111',
      createdAt: '2026-10-01T00:00:00.000Z',
      projectType: 'landing',
      min: 100,
      max: 200,
      status: 'draft',
      notes: 'Keep',
    }
    const lead = {
      id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
      createdAt: '2026-10-02T00:00:00.000Z',
      name: 'Read Only',
      email: 'ro@example.com',
      source: 'landing',
      status: 'new',
      notes: 'View',
    }
    globalThis.fetch = vi.fn(async (url, init) => {
      const path = String(url)
      if (path.includes('/api/v1/me')) {
        return {
          ok: true,
          status: 200,
          text: async () =>
            JSON.stringify({
              auth: 'bearer',
              role: 'readonly',
              permissions: {
                list: true,
                write: false,
                backup: false,
                audit: false,
              },
            }),
        }
      }
      if (init?.method === 'PATCH') {
        return {
          ok: false,
          status: 403,
          text: async () => JSON.stringify({ error: 'Forbidden' }),
        }
      }
      if (path.includes('/leads')) {
        return {
          ok: true,
          status: 200,
          text: async () => JSON.stringify({ items: [lead], total: 1 }),
        }
      }
      if (path.includes('/quotes')) {
        return {
          ok: true,
          status: 200,
          text: async () => JSON.stringify({ items: [quote], total: 1 }),
        }
      }
      return {
        ok: true,
        status: 200,
        text: async () =>
          JSON.stringify({ totalQuotes: 1, totalLeads: 1, quotesByStatus: {} }),
      }
    })
    const user = userEvent.setup()
    render(<CrmAdmin lang="en" />)
    expect(await screen.findByTestId('crm-role')).toHaveTextContent(
      /Role:\s*readonly/i
    )
    expect(
      screen.getByText(/Read-only token — status and notes are view-only/i)
    ).toBeInTheDocument()

    await user.click(screen.getByRole('tab', { name: 'Quotes' }))
    const qStatus = await screen.findByRole('combobox', {
      name: new RegExp(`Status ${quote.id}`),
    })
    expect(qStatus).toBeDisabled()
    const qNotes = screen.getByRole('textbox', {
      name: new RegExp(`Notes ${quote.id}`),
    })
    expect(qNotes).toHaveAttribute('readOnly')
    fireEvent.change(qStatus, { target: { value: 'sent' } })
    fireEvent.blur(qNotes, { target: { value: 'Hacked' } })
    expect(
      globalThis.fetch.mock.calls.some((call) => call[1]?.method === 'PATCH')
    ).toBe(false)

    await user.click(screen.getByRole('tab', { name: 'Leads' }))
    const lStatus = await screen.findByRole('combobox', {
      name: new RegExp(`Status ${lead.id}`),
    })
    const lNotes = screen.getByRole('textbox', {
      name: new RegExp(`Notes ${lead.id}`),
    })
    expect(lStatus).toBeDisabled()
    expect(lNotes).toHaveAttribute('readOnly')
    fireEvent.change(lStatus, { target: { value: 'contacted' } })
    fireEvent.blur(lNotes, { target: { value: 'Nope' } })
    expect(
      globalThis.fetch.mock.calls.some((call) => call[1]?.method === 'PATCH')
    ).toBe(false)
  })

  it('locks writes when /me is unauthorized', async () => {
    vi.stubEnv('VITE_QUOTE_API_URL', 'https://api.example.com')
    sessionStorage.setItem('pixellayer-admin-token', 'bad')
    const quote = {
      id: 'a1111111-1111-4111-8111-111111111111',
      createdAt: '2026-10-01T00:00:00.000Z',
      projectType: 'landing',
      min: 1,
      max: 2,
      status: 'draft',
    }
    globalThis.fetch = vi.fn(async (url) => {
      const path = String(url)
      if (path.includes('/api/v1/me')) {
        return {
          ok: false,
          status: 401,
          text: async () => JSON.stringify({ error: 'Unauthorized' }),
        }
      }
      if (path.includes('/quotes')) {
        return {
          ok: true,
          status: 200,
          text: async () => JSON.stringify({ items: [quote], total: 1 }),
        }
      }
      return {
        ok: true,
        status: 200,
        text: async () =>
          JSON.stringify({
            items: [],
            total: 0,
            totalQuotes: 1,
            totalLeads: 0,
          }),
      }
    })
    const user = userEvent.setup()
    render(<CrmAdmin lang="en" />)
    await user.click(await screen.findByRole('tab', { name: 'Quotes' }))
    await waitFor(() => {
      expect(
        screen.getByRole('combobox', {
          name: new RegExp(`Status ${quote.id}`),
        })
      ).toBeDisabled()
    })
    expect(screen.queryByTestId('crm-role')).not.toBeInTheDocument()
    expect(
      screen.getByText(/Read-only token — status and notes are view-only/i)
    ).toBeInTheDocument()
  })

  it('maps forbidden and 5xx live errors', async () => {
    vi.stubEnv('VITE_QUOTE_API_URL', 'https://api.example.com')
    sessionStorage.setItem('pixellayer-admin-token', 'secret')
    globalThis.fetch = vi.fn(async (url) => {
      const path = String(url)
      if (path.includes('/api/v1/me')) {
        return {
          ok: true,
          status: 200,
          text: async () =>
            JSON.stringify({
              auth: 'bearer',
              role: 'crm',
              permissions: {
                list: true,
                write: true,
                backup: false,
                audit: false,
              },
            }),
        }
      }
      return {
        ok: false,
        status: 403,
        text: async () => JSON.stringify({ error: 'Forbidden' }),
      }
    })
    const user = userEvent.setup()
    render(<CrmAdmin lang="en" />)
    expect(
      await screen.findByText(
        /Forbidden — this token cannot perform that action/
      )
    ).toBeInTheDocument()
    await user.click(screen.getByRole('tab', { name: 'Quotes' }))
    expect(
      screen.getByText('Could not load this list. Use Retry above.')
    ).toBeInTheDocument()

    cleanup()
    sessionStorage.setItem('pixellayer-admin-token', 'secret')
    globalThis.fetch = vi.fn(async () => ({
      ok: false,
      status: 502,
      text: async () => '<html>',
    }))
    render(<CrmAdmin lang="en" />)
    expect(
      await screen.findByText('API error — try again in a moment.')
    ).toBeInTheDocument()
  })

  it('retries audit after a forbidden audit response', async () => {
    vi.stubEnv('VITE_QUOTE_API_URL', 'https://api.example.com')
    sessionStorage.setItem('pixellayer-admin-token', 'crm-token')
    let auditCalls = 0
    globalThis.fetch = vi.fn(async (url) => {
      const path = String(url)
      if (path.includes('/api/v1/me')) {
        return {
          ok: true,
          status: 200,
          text: async () =>
            JSON.stringify({
              auth: 'bearer',
              role: 'crm',
              permissions: {
                list: true,
                write: true,
                backup: false,
                audit: false,
              },
            }),
        }
      }
      if (path.includes('/audit')) {
        auditCalls += 1
        if (auditCalls === 1) {
          return {
            ok: false,
            status: 403,
            text: async () => JSON.stringify({ error: 'Forbidden' }),
          }
        }
        return {
          ok: true,
          status: 200,
          text: async () =>
            JSON.stringify({
              items: [
                {
                  id: 'aud-1',
                  createdAt: '2026-12-01T00:00:00.000Z',
                  action: 'quote.patch',
                  resourceType: 'quote',
                  resourceId: 'a1111111-1111-4111-8111-111111111111',
                  role: 'admin',
                  detail: 'ok',
                },
              ],
              total: 1,
            }),
        }
      }
      return {
        ok: true,
        status: 200,
        text: async () =>
          JSON.stringify({
            items: [],
            total: 0,
            totalQuotes: 0,
            totalLeads: 0,
          }),
      }
    })
    const user = userEvent.setup()
    render(<CrmAdmin lang="en" />)
    await user.click(await screen.findByRole('tab', { name: 'Audit' }))
    expect(
      await screen.findByText(
        /Forbidden — audit requires an admin token \(not crm\/readonly\)/
      )
    ).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Retry' }))
    expect(
      await screen.findByRole('cell', { name: 'quote.patch' })
    ).toBeInTheDocument()
  })

  it('shows the live role from /me for admin tokens', async () => {
    vi.stubEnv('VITE_QUOTE_API_URL', 'https://api.example.com')
    sessionStorage.setItem('pixellayer-admin-token', 'admin-secret')
    globalThis.fetch = vi.fn(async (url) => {
      const path = String(url)
      if (path.includes('/api/v1/me')) {
        return {
          ok: true,
          status: 200,
          text: async () =>
            JSON.stringify({
              auth: 'bearer',
              role: 'admin',
              permissions: {
                list: true,
                write: true,
                backup: true,
                audit: true,
              },
            }),
        }
      }
      return {
        ok: true,
        status: 200,
        text: async () =>
          JSON.stringify({
            items: [],
            total: 0,
            totalQuotes: 0,
            totalLeads: 0,
          }),
      }
    })
    render(<CrmAdmin lang="zh" />)
    expect(await screen.findByTestId('crm-role')).toHaveTextContent(
      /角色:\s*admin/
    )
    expect(
      screen.queryByText(/只读令牌 — 状态与备注仅可查看/)
    ).not.toBeInTheDocument()
  })

  it('places quote Details next to the quote id', async () => {
    vi.stubEnv('VITE_QUOTE_API_URL', '')
    const user = userEvent.setup()
    render(<CrmAdmin lang="en" />)
    await user.click(screen.getByRole('tab', { name: 'Quotes' }))
    const table = screen.getByRole('table')
    expect(
      within(table).queryByRole('columnheader', { name: 'Details' })
    ).not.toBeInTheDocument()
    const notes = screen.getByDisplayValue('Waiting on logo assets')
    const row = notes.closest('tr')
    const idCell = row.querySelector('td')
    expect(
      within(idCell).getByRole('button', { name: 'Details' })
    ).toBeInTheDocument()
    expect(within(idCell).getByText(/a1111111/i)).toBeInTheDocument()
  })

  it('opens a demo quote drawer with linked lead and audit', async () => {
    vi.stubEnv('VITE_QUOTE_API_URL', '')
    const user = userEvent.setup()
    render(<CrmAdmin lang="en" />)
    await user.click(screen.getByRole('tab', { name: 'Quotes' }))
    const notes = screen.getByDisplayValue('Waiting on logo assets')
    const row = notes.closest('tr')
    await user.click(within(row).getByRole('button', { name: 'Details' }))
    const dialog = await screen.findByRole('dialog', { name: 'Quote details' })
    expect(
      within(dialog).getByText('Waiting on logo assets')
    ).toBeInTheDocument()
    expect(within(dialog).getByText('Alex Chen')).toBeInTheDocument()
    expect(within(dialog).getByText('quote.patch')).toBeInTheDocument()
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('loads live quote audit into the drawer by resourceId', async () => {
    vi.stubEnv('VITE_QUOTE_API_URL', 'https://api.example.com')
    sessionStorage.setItem('pixellayer-admin-token', 'dev-token')
    window.history.replaceState({}, '', '/?admin=1&live=1')
    const quote = {
      id: QUOTE_ID,
      createdAt: '2026-10-01T00:00:00.000Z',
      projectType: 'website',
      min: 2100,
      max: 3400,
      status: 'sent',
      notes: 'Call Friday',
      quoteRef: QUOTE_ID,
    }
    globalThis.fetch = vi.fn(async (url) => {
      const path = String(url)
      let body = { items: [], total: 0, totalQuotes: 1, totalLeads: 1 }
      if (path.includes('/me')) {
        body = {
          auth: 'bearer',
          role: 'admin',
          permissions: { list: true, write: true, backup: true, audit: true },
        }
      } else if (path.includes('/quotes')) {
        body = { items: [quote], total: 1 }
      } else if (path.includes('/leads')) {
        body = {
          items: [
            {
              id: '33333333-3333-4333-8333-333333333333',
              name: 'Riley Live',
              email: 'riley@example.com',
              status: 'new',
              quoteRef: QUOTE_ID,
              message: 'Need a site',
            },
          ],
          total: 1,
        }
      } else if (path.includes('/audit')) {
        body = {
          items: [
            {
              id: 'aud-live-1',
              action: 'quote.patch',
              resourceId: QUOTE_ID,
              createdAt: '2026-10-02T00:00:00.000Z',
              detail: { status: 'sent' },
            },
          ],
          total: 1,
        }
      }
      return { ok: true, status: 200, text: async () => JSON.stringify(body) }
    })
    const user = userEvent.setup()
    render(<CrmAdmin lang="en" />)
    await user.click(await screen.findByRole('tab', { name: 'Quotes' }))
    await user.click(await screen.findByRole('button', { name: 'Details' }))
    const dialog = await screen.findByRole('dialog', { name: 'Quote details' })
    expect(within(dialog).getByText('Call Friday')).toBeInTheDocument()
    expect(within(dialog).getByText('Riley Live')).toBeInTheDocument()
    expect(
      globalThis.fetch.mock.calls.some((call) =>
        String(call[0]).includes(`resourceId=${QUOTE_ID}`)
      )
    ).toBe(true)
    await user.click(within(dialog).getByRole('button', { name: 'Close' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('shows audit forbidden copy in the live drawer', async () => {
    vi.stubEnv('VITE_QUOTE_API_URL', 'https://api.example.com')
    sessionStorage.setItem('pixellayer-admin-token', 'crm-token')
    window.history.replaceState({}, '', '/?admin=1&live=1')
    globalThis.fetch = vi.fn(async (url) => {
      const path = String(url)
      if (path.includes('/me')) {
        return {
          ok: true,
          status: 200,
          text: async () =>
            JSON.stringify({
              auth: 'bearer',
              role: 'crm',
              permissions: {
                list: true,
                write: true,
                backup: false,
                audit: false,
              },
            }),
        }
      }
      return {
        ok: true,
        status: 200,
        text: async () =>
          JSON.stringify({
            items: path.includes('/quotes')
              ? [
                  {
                    id: QUOTE_ID,
                    createdAt: '2026-10-01T00:00:00.000Z',
                    projectType: 'landing',
                    min: 800,
                    max: 1200,
                    status: 'draft',
                  },
                ]
              : [],
            total: 1,
            totalQuotes: 1,
            totalLeads: 0,
          }),
      }
    })
    const user = userEvent.setup()
    render(<CrmAdmin lang="zh" />)
    await user.click(await screen.findByRole('tab', { name: '报价' }))
    await user.click(await screen.findByRole('button', { name: '详情' }))
    expect(await screen.findByText(/审计需要管理员令牌/)).toBeInTheDocument()
  })

  it('shows a live drawer audit fetch error', async () => {
    vi.stubEnv('VITE_QUOTE_API_URL', 'https://api.example.com')
    sessionStorage.setItem('pixellayer-admin-token', 'dev-token')
    window.history.replaceState({}, '', '/?admin=1&live=1')
    globalThis.fetch = vi.fn(async (url) => {
      const path = String(url)
      if (path.includes('/audit')) {
        return {
          ok: false,
          status: 500,
          text: async () => JSON.stringify({ error: 'HTTP 500' }),
        }
      }
      if (path.includes('/me')) {
        return {
          ok: true,
          status: 200,
          text: async () =>
            JSON.stringify({
              auth: 'bearer',
              role: 'admin',
              permissions: {
                list: true,
                write: true,
                backup: true,
                audit: true,
              },
            }),
        }
      }
      return {
        ok: true,
        status: 200,
        text: async () =>
          JSON.stringify({
            items: path.includes('/quotes')
              ? [
                  {
                    id: QUOTE_ID,
                    createdAt: '2026-10-01T00:00:00.000Z',
                    projectType: 'landing',
                    min: 800,
                    max: 1200,
                    status: 'draft',
                    notes: 'Need follow-up',
                  },
                ]
              : [],
            total: 1,
            totalQuotes: 1,
            totalLeads: 0,
          }),
      }
    })
    const user = userEvent.setup()
    render(<CrmAdmin lang="en" />)
    await user.click(await screen.findByRole('tab', { name: 'Quotes' }))
    await user.click(await screen.findByRole('button', { name: 'Details' }))
    expect(
      await screen.findByText(/API error — try again in a moment/)
    ).toBeInTheDocument()
  })

  it('asks for a token before loading live drawer audit', async () => {
    vi.stubEnv('VITE_QUOTE_API_URL', 'https://api.example.com')
    sessionStorage.setItem('pixellayer-admin-token', 'dev-token')
    window.history.replaceState({}, '', '/?admin=1&live=1')
    globalThis.fetch = vi.fn(async (url) => {
      const path = String(url)
      if (path.includes('/me')) {
        return {
          ok: true,
          status: 200,
          text: async () =>
            JSON.stringify({
              auth: 'bearer',
              role: 'admin',
              permissions: {
                list: true,
                write: true,
                backup: true,
                audit: true,
              },
            }),
        }
      }
      if (path.includes('/audit')) {
        return {
          ok: true,
          status: 200,
          text: async () => JSON.stringify({ items: null, total: 0 }),
        }
      }
      return {
        ok: true,
        status: 200,
        text: async () =>
          JSON.stringify({
            items: path.includes('/quotes')
              ? [
                  {
                    id: QUOTE_ID,
                    createdAt: '2026-10-01T00:00:00.000Z',
                    projectType: 'landing',
                    min: 800,
                    max: 1200,
                    status: 'draft',
                  },
                ]
              : [],
            total: 1,
            totalQuotes: 1,
            totalLeads: 0,
          }),
      }
    })
    const user = userEvent.setup()
    render(<CrmAdmin lang="en" />)
    await user.click(await screen.findByRole('tab', { name: 'Quotes' }))
    await user.click(await screen.findByRole('button', { name: 'Details' }))
    expect(
      await screen.findByText('No audit events for this quote.')
    ).toBeInTheDocument()
    const tokenInput = screen.getByLabelText('Bearer token')
    await user.clear(tokenInput)
    expect(
      await screen.findByText(/Save a Bearer token to load the live pipeline/)
    ).toBeInTheDocument()
  })
})
