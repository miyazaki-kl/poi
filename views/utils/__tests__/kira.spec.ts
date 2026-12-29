import { describe, expect, it } from 'vitest'

import {
  filterExpeditionShips,
  filterKiraShips,
  KIRA_TYPE_GROUPS,
  selectKiraTypes,
  type KiraFilter,
} from '../kira'

const filter: KiraFilter = {
  types: ['de', 'dd', 'cl', 'ss'],
  excludeExpedition: true,
  lock: 'all',
  marriage: 'unmarried',
  sort: 'lvAsc',
}

const entry = (api_id: number, stype: number, ship: object = {}) => ({
  stype,
  ship: { api_id, api_lv: 10, api_cond: 60, api_locked: 1, ...ship },
})

const entries = [
  entry(1, 2, { api_lv: 50 }),
  entry(2, 3, { api_lv: 20, api_cond: 80 }),
  entry(3, 2, { api_cond: 49 }),
  entry(4, 8),
  entry(5, 1, { api_lv: 100 }),
  entry(6, 14, { api_lv: 30, api_locked: 0 }),
  entry(7, 2),
]

const idsOf = (changes: Partial<KiraFilter> = {}, onExpedition: number[] = []) =>
  filterKiraShips(entries, { ...filter, ...changes }, new Set(onExpedition)).map(
    ({ ship }) => ship.api_id,
  )

describe('selectKiraTypes', () => {
  const all = KIRA_TYPE_GROUPS.map(({ key }) => key)

  it('should keep a single type or every type', () => {
    expect(selectKiraTypes(['cl'], ['de'])).toEqual(['cl'])
    expect(selectKiraTypes(all, ['de'])).toEqual(all)
  })

  it('should narrow any other saved set to its first type', () => {
    expect(selectKiraTypes(['ss', 'dd'], ['de'])).toEqual(['dd'])
  })

  it('should fall back when nothing usable is saved', () => {
    expect(selectKiraTypes(undefined, ['de'])).toEqual(['de'])
    expect(selectKiraTypes([], ['de'])).toEqual(['de'])
  })
})

describe('filterKiraShips', () => {
  it('should list sparkling unmarried ships of the chosen types, the lowest level first', () => {
    expect(idsOf()).toEqual([7, 2, 6, 1])
  })

  it('should hide the ships on an expedition only when asked to', () => {
    expect(idsOf({}, [7])).toEqual([2, 6, 1])
    expect(idsOf({ excludeExpedition: false }, [7])).toEqual([7, 2, 6, 1])
  })

  it('should filter by lock and marriage', () => {
    expect(idsOf({ lock: 'unlocked' })).toEqual([6])
    expect(idsOf({ lock: 'locked' })).toEqual([7, 2, 1])
    expect(idsOf({ marriage: 'married' })).toEqual([5])
  })

  it('should sort by the chosen order', () => {
    expect(idsOf({ sort: 'lvDesc' })).toEqual([1, 6, 2, 7])
    expect(idsOf({ sort: 'condDesc' })).toEqual([2, 7, 6, 1])
    expect(idsOf({ sort: 'type' })).toEqual([7, 1, 2, 6])
  })
})

describe('filterExpeditionShips', () => {
  const expeditionEntries = [
    entry(1, 16, { api_cond: 50 }),
    entry(2, 2),
    entry(3, 2, { api_cond: 49 }),
    entry(4, 16),
  ].map(({ ship, stype }) => ({ stype, ship: { ...ship, api_ship_id: ship.api_id + 100 } }))

  const idsOf = (
    changes: Partial<KiraFilter & { kiraOnly: boolean }> = {},
    onExpedition: number[] = [],
  ) =>
    filterExpeditionShips(
      expeditionEntries,
      { ...filter, types: ['daihatsu', 'dd'], kiraOnly: false, ...changes },
      new Set(onExpedition),
      (shipMstId) => shipMstId === 101 || shipMstId === 103,
    ).map(({ ship }) => ship.api_id)

  it('should include ships that match a selected type or can equip Daihatsu when selected', () => {
    expect(idsOf({ types: ['daihatsu'] })).toEqual([1, 3])
    expect(idsOf({ types: ['dd'] })).toEqual([2, 3])
    expect(idsOf()).toEqual([1, 2, 3])
  })

  it('should list only sparkling ships when kiraOnly is enabled', () => {
    expect(idsOf({ kiraOnly: true })).toEqual([1, 2])
    expect(idsOf({ kiraOnly: false })).toEqual([1, 2, 3])
  })

  it('should hide ships on an expedition only when asked to', () => {
    expect(idsOf({}, [1])).toEqual([2, 3])
    expect(idsOf({ excludeExpedition: false }, [1])).toEqual([1, 2, 3])
  })
})
