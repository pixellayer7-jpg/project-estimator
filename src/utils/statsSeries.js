/** Client helpers for CRM stats time-series charts. */

const MS_DAY = 24 * 60 * 60 * 1000

export function utcDayKey(date) {
  return date.toISOString().slice(0, 10)
}

export function utcWeekKey(date) {
  const d = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())
  )
  const day = d.getUTCDay() || 7
  d.setUTCDate(d.getUTCDate() + 4 - day)
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1))
  const week = Math.ceil(((d - yearStart) / MS_DAY + 1) / 7)
  return `${d.getUTCFullYear()}-W${String(week).padStart(2, '0')}`
}

export function bucketCreatedAt(grain, createdAt) {
  if (createdAt == null || createdAt === '') return null
  const d = createdAt instanceof Date ? createdAt : new Date(createdAt)
  if (Number.isNaN(d.getTime())) return null
  return grain === 'week' ? utcWeekKey(d) : utcDayKey(d)
}

export function listBucketKeys(grain, days) {
  const keys = []
  const end = new Date()
  end.setUTCHours(0, 0, 0, 0)
  if (grain === 'day') {
    for (let i = days - 1; i >= 0; i--) {
      keys.push(utcDayKey(new Date(end.getTime() - i * MS_DAY)))
    }
    return keys
  }
  const seen = new Set()
  for (let i = days - 1; i >= 0; i--) {
    const key = utcWeekKey(new Date(end.getTime() - i * MS_DAY))
    if (!seen.has(key)) {
      seen.add(key)
      keys.push(key)
    }
  }
  return keys
}

export function fillSeries(keys, rows) {
  const map = new Map()
  for (const row of rows || []) {
    if (!row || row.bucket == null) continue
    map.set(String(row.bucket), Number(row.count) || 0)
  }
  return keys.map((bucket) => ({
    bucket,
    count: map.get(bucket) || 0,
  }))
}

/** Build series from local demo quote/lead rows. */
export function seriesFromDemoRows(quotes, leads, grain = 'day', days = 14) {
  const keys = listBucketKeys(grain, days)
  const count = (rows) => {
    const map = new Map()
    for (const row of rows || []) {
      const key = bucketCreatedAt(grain, row?.createdAt)
      if (!key) continue
      map.set(key, (map.get(key) || 0) + 1)
    }
    return fillSeries(
      keys,
      [...map.entries()].map(([bucket, n]) => ({ bucket, count: n }))
    )
  }
  return {
    grain,
    days,
    quotes: count(quotes),
    leads: count(leads),
  }
}
