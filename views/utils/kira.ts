/** A ship sparkles from this condition up. */
export const KIRA_COND = 50

/** 野埼 raises condition up to 54; the list takes the ships below these */
export const NOSAKI_TARGET_COND = 53
export const NOSAKI_NARROW_COND = 52

/** The ship types behind each filter button, by `api_stype`. */
export const KIRA_TYPE_GROUPS = [
  { key: 'de', stypes: [1] },
  { key: 'dd', stypes: [2] },
  { key: 'cl', stypes: [3] },
  { key: 'clt', stypes: [4, 21] },
  { key: 'ca', stypes: [5, 6] },
  { key: 'bb', stypes: [8, 9, 10, 12] },
  { key: 'cv', stypes: [7, 11, 18] },
  { key: 'ss', stypes: [13, 14] },
  { key: 'other', stypes: [15, 16, 17, 19, 20, 22] },
]

export const EXPEDITION_TYPES = ['daihatsu', 'cl', 'dd', 'de', 'ss']

export const KIRA_SORTS = ['lvAsc', 'lvDesc', 'condDesc', 'condAsc', 'type'] as const

export type KiraSort = (typeof KIRA_SORTS)[number]

export interface KiraFilter {
  sort: KiraSort
  types: string[]
  excludeExpedition: boolean
  lock: 'all' | 'locked' | 'unlocked'
  marriage: 'all' | 'married' | 'unmarried'
}

export interface KiraShip {
  api_id: number
  api_lv?: number
  api_cond?: number
  api_locked?: number
}

export interface KiraEntry<T extends KiraShip> {
  ship: T
  stype: number
}

/**
 * The types to show on the sparkling list: one of them, or every one. A saved
 * set of some other size, from before the choice became exclusive, falls back to
 * its first type.
 */
export const selectKiraTypes = (saved: string[] | undefined, fallback: string[]): string[] => {
  const keys = KIRA_TYPE_GROUPS.map(({ key }) => key).filter((key) => saved?.includes(key))
  if (keys.length === KIRA_TYPE_GROUPS.length) return keys
  return keys.length > 0 ? keys.slice(0, 1) : fallback
}

type Comparator = (a: KiraEntry<KiraShip>, b: KiraEntry<KiraShip>) => number

const byLevel: Comparator = (a, b) => (a.ship.api_lv ?? 0) - (b.ship.api_lv ?? 0)
const byCond: Comparator = (a, b) => (a.ship.api_cond ?? 0) - (b.ship.api_cond ?? 0)

/** Ties fall back to the lower level, then to the older ship. */
const COMPARATORS: Record<KiraSort, Comparator> = {
  lvAsc: byLevel,
  lvDesc: (a, b) => byLevel(b, a),
  condDesc: (a, b) => byCond(b, a),
  condAsc: byCond,
  type: (a, b) => a.stype - b.stype,
}

/** The ships that pass the filter, in the chosen order; the sparkling ones by default. */
export const filterKiraShips = <T extends KiraShip, E extends KiraEntry<T>>(
  entries: E[],
  filter: KiraFilter,
  onExpedition: Set<number>,
  matchesCond: (cond: number) => boolean = (cond) => cond >= KIRA_COND,
  matchesAdditionalType: (entry: E) => boolean = () => false,
): E[] => {
  const stypes = new Set(
    KIRA_TYPE_GROUPS.filter(({ key }) => filter.types.includes(key)).flatMap(
      (group) => group.stypes,
    ),
  )
  return entries
    .filter((entry) => {
      const { ship, stype } = entry
      const married = (ship.api_lv ?? 0) >= 100
      const locked = ship.api_locked === 1
      return (
        matchesCond(ship.api_cond ?? 0) &&
        (stypes.has(stype) || matchesAdditionalType(entry)) &&
        !(filter.excludeExpedition && onExpedition.has(ship.api_id)) &&
        (filter.lock === 'all' || locked === (filter.lock === 'locked')) &&
        (filter.marriage === 'all' || married === (filter.marriage === 'married'))
      )
    })
    .sort(
      (a, b) =>
        (COMPARATORS[filter.sort] ?? byLevel)(a, b) ||
        byLevel(a, b) ||
        a.ship.api_id - b.ship.api_id,
    )
}

export const filterExpeditionShips = <E extends KiraEntry<KiraShip & { api_ship_id: number }>>(
  entries: E[],
  filter: KiraFilter & { kiraOnly: boolean },
  onExpedition: Set<number>,
  canEquipDaihatsu: (shipMstId: number) => boolean,
): E[] => {
  const types = EXPEDITION_TYPES.filter((type) => filter.types.includes(type))
  const includeDaihatsu = types.includes('daihatsu')
  return filterKiraShips(
    entries,
    { ...filter, types },
    onExpedition,
    (cond) => !filter.kiraOnly || cond >= KIRA_COND,
    ({ ship }) => includeDaihatsu && canEquipDaihatsu(ship.api_ship_id),
  )
}
