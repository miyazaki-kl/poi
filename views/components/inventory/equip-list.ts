import type { AirBase } from 'views/redux/info/airbase'
import type { RootState } from 'views/redux/reducer-factory'

import { groupBy, sortBy } from 'lodash'

export interface EquipEntry {
  masterId: number
  count: number
  /** how many of them no ship or land base carries */
  free: number
  /** number of copies at each improvement level above ★0, highest first */
  stars: [level: number, count: number][]
}

export interface EquipGroup {
  typeId: number
  entries: EquipEntry[]
}

/** The buttons above the list, each covering some `api_type[2]` values; the rest are "others". */
export const EQUIP_CATEGORIES: { key: string; typeIds: number[] }[] = [
  { key: 'MainGuns', typeIds: [1, 2, 3, 38] },
  { key: 'SecondaryGuns', typeIds: [4, 95] },
  { key: 'Torpedoes', typeIds: [5, 22, 32] },
  { key: 'CarrierAircraft', typeIds: [6, 7, 8, 9, 56, 57, 58, 59, 91, 94] },
  { key: 'Seaplanes', typeIds: [10, 11, 41, 45] },
  { key: 'LandAircraft', typeIds: [47, 48, 49, 53] },
  { key: 'Radars', typeIds: [12, 13, 93] },
  { key: 'AntiSubmarine', typeIds: [14, 15, 25, 26, 40] },
  { key: 'AntiAir', typeIds: [18, 21, 36] },
  { key: 'Transport', typeIds: [24, 30, 46, 50] },
]

export const OTHER_CATEGORY = 'Others'

export const equipCategory = (typeId: number): string =>
  EQUIP_CATEGORIES.find(({ typeIds }) => typeIds.includes(typeId))?.key ?? OTHER_CATEGORY

const carriedIds = (ships: RootState['info']['ships'], airbase: AirBase[]): Set<number> =>
  new Set([
    ...Object.values(ships).flatMap((ship) => [...(ship.api_slot ?? []), ship.api_slot_ex ?? 0]),
    ...airbase.flatMap(
      (base) => base?.api_plane_info?.map((squad) => squad?.api_slotid ?? 0) ?? [],
    ),
  ])

/** The player's equipment, one entry per kind, grouped by type in the game's type order. */
export const groupEquips = (
  equips: RootState['info']['equips'],
  ships: RootState['info']['ships'],
  airbase: AirBase[],
  $equips: RootState['const']['$equips'],
  lockedOnly: boolean,
): EquipGroup[] => {
  const carried = carriedIds(ships, airbase)
  const owned = Object.values(equips).filter((equip) => !lockedOnly || equip.api_locked)
  const entries = Object.values(groupBy(owned, 'api_slotitem_id')).map((copies): EquipEntry => {
    const improved = copies.filter((equip) => (equip.api_level ?? 0) > 0)
    return {
      masterId: copies[0].api_slotitem_id,
      count: copies.length,
      free: copies.filter((equip) => !carried.has(equip.api_id)).length,
      stars: sortBy(Object.entries(groupBy(improved, 'api_level')), ([level]) => -level).map(
        ([level, list]) => [Number(level), list.length],
      ),
    }
  })
  const byType = groupBy(entries, (entry) => $equips?.[entry.masterId]?.api_type[2] ?? 0)
  return sortBy(Object.entries(byType), ([typeId]) => Number(typeId)).map(([typeId, list]) => ({
    typeId: Number(typeId),
    entries: sortBy(list, [(entry) => -entry.count, 'masterId']),
  }))
}
