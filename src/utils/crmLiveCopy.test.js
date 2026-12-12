import { describe, expect, it } from 'vitest'
import { emptyCrmListMessage, mapLiveError, normalizeMe } from './crmLiveCopy'

const t = {
  unauthorized: 'Unauthorized — check your token.',
  forbidden: 'Forbidden — role',
  auditForbidden: 'Forbidden — audit',
  networkError: 'Could not reach the API',
  serverError: 'API error',
}

describe('crmLiveCopy', () => {
  it('normalizeMe handles null, legacy, and full permissions', () => {
    expect(normalizeMe(null)).toBeNull()
    expect(normalizeMe('x')).toBeNull()
    expect(normalizeMe({ role: 'crm' })).toEqual({
      auth: 'bearer',
      role: 'crm',
      permissions: {
        list: true,
        write: true,
        backup: false,
        audit: false,
      },
    })
    expect(
      normalizeMe({
        auth: 'open',
        role: null,
        permissions: { list: true, write: false, backup: 0, audit: 1 },
      })
    ).toEqual({
      auth: 'open',
      role: null,
      permissions: {
        list: true,
        write: false,
        backup: false,
        audit: true,
      },
    })
  })

  it('mapLiveError maps auth, network, and 5xx messages', () => {
    expect(mapLiveError('Unauthorized', t)).toBe(t.unauthorized)
    expect(mapLiveError('HTTP 401', t)).toBe(t.unauthorized)
    expect(mapLiveError('Forbidden', t)).toBe(t.forbidden)
    expect(mapLiveError('Forbidden', t, { audit: true })).toBe(t.auditForbidden)
    expect(mapLiveError('Failed to fetch', t)).toBe(t.networkError)
    expect(mapLiveError('HTTP 502', t)).toBe(t.serverError)
    expect(mapLiveError('boom', t)).toBe('boom')
    expect(mapLiveError('', t)).toBe('')
  })

  it('emptyCrmListMessage picks need-token, filtered, failed, or default', () => {
    const base = {
      emptyDefault: 'empty',
      emptyNeedToken: 'need-token',
      emptyFiltered: 'filtered',
      emptyLoadFailed: 'failed',
    }
    expect(
      emptyCrmListMessage({
        ...base,
        useDemo: false,
        error: 'x',
        hasToken: true,
        filtered: false,
      })
    ).toBe('failed')
    expect(
      emptyCrmListMessage({
        ...base,
        useDemo: false,
        error: '',
        hasToken: false,
        filtered: false,
      })
    ).toBe('need-token')
    expect(
      emptyCrmListMessage({
        ...base,
        useDemo: true,
        error: '',
        hasToken: false,
        filtered: true,
      })
    ).toBe('filtered')
    expect(
      emptyCrmListMessage({
        ...base,
        useDemo: true,
        error: '',
        hasToken: true,
        filtered: false,
      })
    ).toBe('empty')
  })
})
