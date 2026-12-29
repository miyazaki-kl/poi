import { describe, expect, it } from 'vitest'

import { gameDateKey, gained, mergeExpHistory, recordExp, shipsGained } from '../exp-history'

const at = (iso: string) => Date.parse(iso)
const now = (admiral: number, exp: number, locked = true) => ({
  admiral,
  ships: [{ id: 1, shipId: 187, exp, locked }],
})
const empty = { days: {} }

describe('experience history', () => {
  it('starts a game day at 05:00 JST', () => {
    expect(gameDateKey(at('2026-12-30T04:59:00+09:00'))).toBe('2026-12-29')
    expect(gameDateKey(at('2026-12-30T05:00:00+09:00'))).toBe('2026-12-30')
  })

  it("counts from the day's first totals when the day before has no record", () => {
    const old = recordExp(empty, now(10, 100), at('2026-12-27T12:00:00+09:00'))
    let history = recordExp(old, now(20, 500), at('2026-12-30T12:00:00+09:00'))
    history = recordExp(history, now(25, 800), at('2026-12-30T13:00:00+09:00'))

    expect(shipsGained(history.days['2026-12-30'])).toBe(300)
    expect(gained(history.days['2026-12-30'].admiral)).toBe(5)
  })

  it('counts from the last totals of the day before', () => {
    const yesterday = recordExp(empty, now(10, 100), at('2026-12-29T23:00:00+09:00'))
    const history = recordExp(yesterday, now(20, 500), at('2026-12-30T12:00:00+09:00'))

    expect(shipsGained(history.days['2026-12-30'])).toBe(400)
    expect(gained(history.days['2026-12-30'].admiral)).toBe(10)
  })

  it('leaves unlocked ships out, and counts the whole day once one is locked', () => {
    const time = at('2026-12-30T12:00:00+09:00')
    let history = recordExp(empty, now(10, 100, false), time)
    history = recordExp(history, now(10, 300, false), time + 1)
    expect(shipsGained(history.days['2026-12-30'])).toBe(0)

    history = recordExp(history, now(10, 450), time + 2)
    expect(shipsGained(history.days['2026-12-30'])).toBe(350)
  })

  it('takes the widest range of two PCs without counting twice', () => {
    const time = at('2026-12-30T12:00:00+09:00')
    const first = recordExp(recordExp(empty, now(10, 100), time), now(12, 300), time + 1)
    const second = recordExp(recordExp(empty, now(12, 300), time + 2), now(15, 450), time + 3)
    const merged = mergeExpHistory(first, second)

    expect(shipsGained(merged.days['2026-12-30'])).toBe(350)
    expect(merged.latest).toEqual(second.latest)
    expect(mergeExpHistory(merged, first)).toEqual(merged)
  })
})
