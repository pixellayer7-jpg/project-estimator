/** Normalize `GET /api/v1/me`; missing permissions → allow write (open / legacy). */
export function normalizeMe(json) {
  if (!json || typeof json !== 'object') return null
  const perms = json.permissions
  if (!perms || typeof perms !== 'object') {
    return {
      auth: json.auth ?? 'bearer',
      role: json.role ?? null,
      permissions: {
        list: true,
        write: true,
        backup: false,
        audit: false,
      },
    }
  }
  return {
    auth: json.auth ?? 'bearer',
    role: json.role ?? null,
    permissions: {
      list: Boolean(perms.list),
      write: Boolean(perms.write),
      backup: Boolean(perms.backup),
      audit: Boolean(perms.audit),
    },
  }
}

/**
 * Map raw API/network errors to bilingual CRM copy.
 * @param {string} raw
 * @param {Record<string, string>} t
 * @param {{ audit?: boolean }} [opts]
 */
export function mapLiveError(raw, t, { audit = false } = {}) {
  const msg = String(raw || '')
  const lower = msg.toLowerCase()
  if (msg.includes('401') || lower.includes('unauthorized')) {
    return t.unauthorized
  }
  if (msg.includes('403') || lower.includes('forbidden')) {
    return audit ? t.auditForbidden : t.forbidden
  }
  if (
    lower.includes('failed to fetch') ||
    lower.includes('networkerror') ||
    lower.includes('load failed') ||
    lower.includes('network request failed')
  ) {
    return t.networkError
  }
  if (/\bHTTP 5\d\d\b/.test(msg) || /\b50[0-9]\b/.test(msg)) {
    return t.serverError
  }
  return msg
}

/**
 * Empty-list copy for quotes/leads tabs.
 * @param {{ useDemo: boolean, error: string, hasToken: boolean, filtered: boolean, emptyDefault: string, emptyNeedToken: string, emptyFiltered: string, emptyLoadFailed: string }} opts
 */
export function emptyCrmListMessage({
  useDemo,
  error,
  hasToken,
  filtered,
  emptyDefault,
  emptyNeedToken,
  emptyFiltered,
  emptyLoadFailed,
}) {
  if (!useDemo && error) return emptyLoadFailed
  if (!useDemo && !hasToken) return emptyNeedToken
  if (filtered) return emptyFiltered
  return emptyDefault
}
