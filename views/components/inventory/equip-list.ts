import type { AirBase } from 'views/redux/info/airbase'
import type { RootState } from 'views/redux/reducer-factory'

import { countBy, get, groupBy, sortBy } from 'lodash'

export function getCraftableMark(items: unknown, masterId: number) {
  const craftable: unknown = get(items, [masterId, 'craftable'])
  return craftable === true ? '○' : craftable === false ? '×' : '−'
}

export interface EquipEntry {
  masterId: number
  /** improvement level, 0 to 10 */
  level: number
  count: number
  /** how many of them no ship or land base carries */
  free: number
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

/**
 * The player's equipment, one entry per kind and improvement level, grouped by
 * type in the game's type order. The levels of a kind stay together, highest
 * first, and the kinds with the most copies come first.
 */
export const groupEquips = (
  equips: RootState['info']['equips'],
  ships: RootState['info']['ships'],
  airbase: AirBase[],
  $equips: RootState['const']['$equips'],
  lockedOnly: boolean,
): EquipGroup[] => {
  const carried = carriedIds(ships, airbase)
  const owned = Object.values(equips).filter((equip) => !lockedOnly || equip.api_locked)
  const ownedOfKind = countBy(owned, 'api_slotitem_id')
  const entries = Object.values(
    groupBy(owned, (equip) => `${equip.api_slotitem_id}:${equip.api_level ?? 0}`),
  ).map((copies): EquipEntry => ({
    masterId: copies[0].api_slotitem_id,
    level: copies[0].api_level ?? 0,
    count: copies.length,
    free: copies.filter((equip) => !carried.has(equip.api_id)).length,
  }))
  const byType = groupBy(entries, (entry) => $equips?.[entry.masterId]?.api_type[2] ?? 0)
  return sortBy(Object.entries(byType), ([typeId]) => Number(typeId)).map(([typeId, list]) => ({
    typeId: Number(typeId),
    entries: sortBy(list, [
      (entry) => -ownedOfKind[entry.masterId],
      'masterId',
      (entry) => -entry.level,
    ]),
  }))
}
