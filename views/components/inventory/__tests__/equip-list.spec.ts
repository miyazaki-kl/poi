import { describe, expect, it } from 'vitest'

import { equipCategory, groupEquips } from '../equip-list'

const equips = {
  1: { api_id: 1, api_slotitem_id: 10, api_level: 0, api_locked: 1 },
  2: { api_id: 2, api_slotitem_id: 10, api_level: 4, api_locked: 0 },
  3: { api_id: 3, api_slotitem_id: 10, api_level: 10, api_locked: 1 },
  4: { api_id: 4, api_slotitem_id: 20, api_level: 0, api_locked: 1 },
}
const ships = { 1: { api_id: 1, api_slot: [1, -1], api_slot_ex: 0 } }
const airbase = [{ api_plane_info: [{ api_slotid: 4 }] }]
const $equips = { 10: { api_type: [0, 0, 1, 1] }, 20: { api_type: [0, 0, 47, 1] } }

const group = (lockedOnly: boolean) =>
  // @ts-expect-error minimal fixture: only the fields the grouping reads
  groupEquips(equips, ships, airbase, $equips, lockedOnly)

describe('groupEquips', () => {
  it('counts each kind, its free copies and its improvements by type', () => {
    expect(group(false)).toEqual([
      {
        typeId: 1,
        entries: [
          {
            masterId: 10,
            count: 3,
            free: 2,
            stars: [
              [10, 1],
              [4, 1],
            ],
          },
        ],
      },
      { typeId: 47, entries: [{ masterId: 20, count: 1, free: 0, stars: [] }] },
    ])
  })

  it('leaves unlocked equipment out when asked', () => {
    expect(group(true)[0].entries[0]).toMatchObject({ count: 2, free: 1 })
  })

  it('puts types without a button of their own under others', () => {
    expect(equipCategory(1)).toBe('MainGuns')
    expect(equipCategory(999)).toBe('Others')
  })
})
