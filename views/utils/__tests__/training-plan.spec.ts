import { describe, expect, it } from 'vitest'

import { remainingRemodels, remodelCost, totalExpForLevel } from '../training-plan'
import apiStart2 from './fixtures/api_start2.json'

const $ships = Object.fromEntries(apiStart2.api_mst_ship.map((ship) => [ship.api_id, ship]))
const upgrades = apiStart2.api_mst_shipupgrade

const stagesOf = (mstId: number) =>
  remainingRemodels($ships, mstId).map(({ level, to }) => [level, to.api_name])

const costOf = (mstId: number) =>
  remainingRemodels($ships, mstId).map((stage) => remodelCost(upgrades, stage))

describe('totalExpForLevel', () => {
  it('should match the experience the game reports at each level', () => {
    expect(totalExpForLevel(1)).toBe(0)
    expect(totalExpForLevel(2)).toBe(100)
    expect(totalExpForLevel(51)).toBe(127500)
    expect(totalExpForLevel(52)).toBe(132700)
    expect(totalExpForLevel(95)).toBe(661500)
    expect(totalExpForLevel(99)).toBe(1000000)
  })
})

describe('remainingRemodels', () => {
  it('should list every stage still ahead', () => {
    expect(stagesOf(106)).toEqual([
      [15, '千歳航'],
      [35, '千歳航改'],
      [50, '千歳航改二'],
    ])
  })

  it('should return nothing at the end of a line', () => {
    expect(stagesOf(296)).toEqual([])
  })

  it('should go on to the other half of a convertible pair', () => {
    expect(stagesOf(461)).toEqual([[88, '翔鶴改二甲']])
  })

  it('should not count turning a convertible ship back as a remodel', () => {
    expect(stagesOf(466)).toEqual([])
  })

  it('should return nothing for an unknown ship', () => {
    expect(stagesOf(-1)).toEqual([])
  })
})

describe('remodelCost', () => {
  it('should give ammo, steel and the items the remodel takes', () => {
    expect(costOf(426)[0]).toEqual({
      ammo: 980,
      steel: 480,
      items: [
        { useitemId: 58, count: 1 },
        { useitemId: 78, count: 1 },
        { useitemId: 94, count: 5 },
      ],
    })
  })

  it('should list no item for a remodel that only takes resources', () => {
    expect(costOf(106)[0]?.items).toEqual([])
  })
})
