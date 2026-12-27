import { describe, expect, it } from 'vitest'

import {
  dateKey,
  mergeResourceHistory,
  recordResources,
  resourceBaseline,
} from '../resource-history'

describe('resource history', () => {
  it('names a day after the local date', () => {
    expect(dateKey(new Date(2026, 0, 5, 23, 59).getTime())).toBe('2026-01-05')
    expect(dateKey(new Date(2026, 0, 6, 0, 0).getTime())).toBe('2026-01-06')
  })

  it('keeps the first and the latest amounts of a day', () => {
    const opened = recordResources({}, '2026-01-05', [100])
    const updated = recordResources(recordResources(opened, '2026-01-05', [80]), '2026-01-05', [90])
    expect(updated).toEqual({ '2026-01-05': { first: [100], last: [90] } })
  })

  it('returns the same history when nothing has changed', () => {
    const history = recordResources({}, '2026-01-05', [100])
    expect(recordResources(history, '2026-01-05', [100])).toBe(history)
  })

  it('compares with the last amounts of the latest earlier day', () => {
    const history = {
      '2026-01-02': { first: [10], last: [20] },
      '2025-12-30': { first: [1], last: [2] },
      '2026-01-05': { first: [100], last: [90] },
    }
    expect(resourceBaseline(history, '2026-01-05')).toEqual({ date: '2026-01-02', values: [20] })
  })

  it('compares with the first amounts of today when there is no earlier day', () => {
    const history = { '2026-01-05': { first: [100], last: [90] } }
    expect(resourceBaseline(history, '2026-01-05')).toEqual({ date: '2026-01-05', values: [100] })
  })

  it('has nothing to compare with while the history is empty', () => {
    expect(resourceBaseline({}, '2026-01-05')).toBeUndefined()
  })
})

describe('mergeResourceHistory', () => {
  const local = {
    '2026-01-05': { first: [1], last: [2], at: 10 },
    '2026-01-06': { first: [5], last: [6], at: 30 },
  }
  const cloud = {
    '2026-01-04': { first: [0], last: [0], at: 1 },
    '2026-01-05': { first: [3], last: [4], at: 20 },
    '2026-01-06': { first: [7], last: [8], at: 25 },
  }

  it('keeps every day, the newer latest amounts and the first ones of the cloud', () => {
    expect(mergeResourceHistory(local, cloud)).toEqual({
      '2026-01-04': { first: [0], last: [0], at: 1 },
      '2026-01-05': { first: [3], last: [4], at: 20 },
      '2026-01-06': { first: [7], last: [6], at: 30 },
    })
  })

  it('changes nothing when joined again', () => {
    const merged = mergeResourceHistory(local, cloud)
    expect(mergeResourceHistory(merged, merged)).toEqual(merged)
  })
})
