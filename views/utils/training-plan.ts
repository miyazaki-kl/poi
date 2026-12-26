import type { APIMstShip, APIMstShipupgrade } from 'kcsapi/api_start2/getData/response'

/** Total experience at levels 52 to 99. Up to 51 it is `50 * level * (level - 1)`. */
const EXP_FROM_52 = [
  132700, 138100, 143700, 149500, 155500, 161700, 168100, 174700, 181500, 188500, 195800, 203400,
  211300, 219500, 228000, 236800, 245900, 255300, 265000, 275000, 285400, 296200, 307400, 319000,
  331000, 343400, 356200, 369400, 383000, 397000, 411500, 426500, 442000, 458000, 474500, 491500,
  509000, 527000, 545500, 564500, 584500, 606500, 631500, 661500, 701500, 761500, 851500, 1000000,
]

/** Total experience a ship has on reaching `level`; remodels never ask for more than 99. */
export const totalExpForLevel = (level: number): number | undefined =>
  level <= 51 ? 50 * level * (level - 1) : EXP_FROM_52[level - 52]

export interface RemodelStage {
  level: number
  from: APIMstShip
  to: APIMstShip
}

type ShipMaster = Record<number, APIMstShip | undefined>

/** The forms from `start` onwards, ending before the line repeats itself. */
const walkLine = ($ships: ShipMaster, start: APIMstShip): APIMstShip[] => {
  const line: APIMstShip[] = []
  const seen = new Set<number>()
  let form: APIMstShip | undefined = start
  while (form && !seen.has(form.api_id)) {
    seen.add(form.api_id)
    line.push(form)
    form = $ships[Number(form.api_aftershipid ?? 0)]
  }
  return line
}

/**
 * Every remodel still ahead of a form. The line is walked from its first form, so that
 * a convertible pair at the end does not count turning back as another remodel.
 */
export const remainingRemodels = ($ships: ShipMaster, mstId: number): RemodelStage[] => {
  const current = $ships[mstId]
  if (!current) return []
  const forms = Object.values($ships).filter((form): form is APIMstShip => !!form)
  const targets = new Set(forms.map((form) => Number(form.api_aftershipid ?? 0)))
  const line =
    forms
      .filter((form) => form.api_aftershipid != null && !targets.has(form.api_id))
      .map((root) => walkLine($ships, root))
      .find((candidate) => candidate.some((form) => form.api_id === mstId)) ??
    walkLine($ships, current)
  const from = line.findIndex((form) => form.api_id === mstId)
  return line.slice(from + 1).map((to, index) => {
    const before = line[from + index] ?? current
    return { level: before.api_afterlv ?? 0, from: before, to }
  })
}

/** Which use item each count in `api_mst_shipupgrade` stands for. */
const UPGRADE_ITEMS = [
  ['api_drawing_count', 58],
  ['api_catapult_count', 65],
  ['api_report_count', 78],
  ['api_aviation_mat_count', 77],
  ['api_arms_mat_count', 94],
  ['api_tech_count', 75],
] as const

export interface RemodelCost {
  ammo: number
  steel: number
  items: { useitemId: number; count: number }[]
}

/**
 * What the master data says a remodel takes. Development materials and instant
 * construction are only known to the game client, so they are not here.
 */
export const remodelCost = (
  upgrades: APIMstShipupgrade[],
  { from, to }: RemodelStage,
): RemodelCost => {
  const upgrade = upgrades.find(
    (entry) => entry.api_id === to.api_id && entry.api_current_ship_id === from.api_id,
  )
  return {
    ammo: from.api_afterbull ?? 0,
    // the game calls the steel cost "afterfuel"
    steel: from.api_afterfuel ?? 0,
    items: UPGRADE_ITEMS.flatMap(([key, useitemId]) => {
      const count = upgrade?.[key] ?? 0
      return count > 0 ? [{ useitemId, count }] : []
    }),
  }
}
