import { describe, expect, it } from 'vitest'

import type { ExportState } from '../export-lists'

import { exportList, toCSV } from '../export-lists'

const identity = (label: string) => label
const lines = (csv: string | null) => csv?.replace('\uFEFF', '').split('\r\n').slice(0, -1)

const state = {
  const: {
    $ships: { 9: { api_name: '吹雪', api_stype: 2 } },
    $shipTypes: { 2: { api_name: '駆逐艦' } },
    $equips: { 2: { api_name: '12.7cm連装砲', api_type: [1, 1, 1] } },
    $equipTypes: { 1: { api_name: '小口径主砲' } },
    $useitems: { 10: { api_name: '家具箱（小）' } },
  },
  info: {
    ships: { 1: { api_id: 1, api_ship_id: 9, api_lv: 5, api_slot: [100, -1], api_slot_ex: 0 } },
    fleets: [{ api_id: 1, api_ship: [1, -1] }],
    equips: { 100: { api_id: 100, api_slotitem_id: 2, api_level: 4, api_locked: 1 } },
    useitems: { 10: { api_count: 3 }, 11: { api_count: 0 } },
    quests: {
      activeQuests: {},
      questList: {
        201: {
          time: 0,
          detail: {
            api_no: 201,
            api_title: '敵艦隊を撃破せよ！',
            api_detail: '1行目<br>2行目',
            api_state: 2,
            api_progress_flag: 1,
          },
        },
        202: {
          time: 0,
          claimed: true,
          detail: { api_no: 202, api_title: 'b', api_detail: '', api_state: 3 },
        },
      },
    },
  },
}

// Only the fields the export reads.
// eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
const exportState = state as unknown as ExportState

describe('export lists', () => {
  it('quotes cells and starts with a BOM', () => {
    expect(toCSV([['a,b', 'say "hi"', null, 1]])).toBe('\uFEFF"a,b","say ""hi""",,1\r\n')
  })

  it('lists ships with their equipment and fleet', () => {
    const [, row] = lines(exportList('ships', exportState, identity)) ?? []
    expect(row).toContain('1,9,吹雪,駆逐艦,5,')
    expect(row).toContain(',0,1,12.7cm連装砲★4,,,,,')
  })

  it('lists equipment with its owner', () => {
    expect(lines(exportList('equips', exportState, identity))?.[1]).toBe(
      '100,2,12.7cm連装砲,小口径主砲,4,0,1,"吹雪 (Lv.5, ID 1)"',
    )
  })

  it('lists seen quests with their state', () => {
    const rows = lines(exportList('quests', exportState, identity)) ?? []
    expect(rows[1]).toContain('201,敵艦隊を撃破せよ！,1行目 2行目,In progress,50%,')
    expect(rows[2]).toContain('202,b,,Claimed,,')
  })

  it('lists only owned items', () => {
    expect(lines(exportList('useitems', exportState, identity))).toEqual([
      'ID,Name,Count',
      '10,家具箱（小）,3',
    ])
  })

  it('returns null when there is nothing to list', () => {
    const empty = { ...state, info: { ...state.info, useitems: {} } }
    // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
    expect(exportList('useitems', empty as unknown as ExportState, identity)).toBeNull()
  })
})
