import { describe, expect, it } from 'vitest'
import {
  bucketCreatedAt,
  fillSeries,
  listBucketKeys,
  seriesFromDemoRows,
  utcDayKey,
} from './statsSeries'

describe('statsSeries', () => {
  it('buckets createdAt and fills zeros', () => {
    const day = utcDayKey(new Date('2026-12-01T12:00:00.000Z'))
    expect(bucketCreatedAt('day', '2026-12-01T12:00:00.000Z')).toBe(day)
    expect(bucketCreatedAt('day', null)).toBeNull()
    expect(fillSeries(['a', 'b'], [{ bucket: 'a', count: 2 }])).toEqual([
      { bucket: 'a', count: 2 },
      { bucket: 'b', count: 0 },
    ])
  })

  it('builds demo series for day and week', () => {
    const quotes = [{ createdAt: new Date().toISOString() }]
    const leads = [{ createdAt: new Date().toISOString() }]
    const day = seriesFromDemoRows(quotes, leads, 'day', 7)
    expect(day.grain).toBe('day')
    expect(day.quotes).toHaveLength(7)
    expect(day.quotes.some((b) => b.count === 1)).toBe(true)
    const week = seriesFromDemoRows(quotes, leads, 'week', 21)
    expect(week.grain).toBe('week')
    expect(week.leads.length).toBeGreaterThan(0)
    expect(listBucketKeys('day', 3)).toHaveLength(3)
    expect(listBucketKeys('week', 10).length).toBeGreaterThan(0)
    expect(
      seriesFromDemoRows(null, [{ createdAt: 'bad' }], 'day', 3).quotes.every(
        (b) => b.count === 0
      )
    ).toBe(true)
    expect(bucketCreatedAt('week', new Date())).toMatch(/^20\d{2}-W\d{2}$/)
    expect(bucketCreatedAt('day', '')).toBeNull()
    expect(fillSeries(['x'], null)).toEqual([{ bucket: 'x', count: 0 }])
    expect(
      fillSeries(['x'], [null, { bucket: null }, { bucket: 'x', count: 4 }])
    ).toEqual([{ bucket: 'x', count: 4 }])
  })
})
