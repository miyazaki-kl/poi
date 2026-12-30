// Success requirements and great success rates of the expeditions worth listing.
// The conditions follow poi-plugin-ezexped (MIT, https://github.com/Javran/poi-plugin-ezexped),
// the great success rates the estimates on https://en.kancollewiki.net/Expedition,
// the incomes those of poi-plugin-ezexped's exped-extra-info.json.

export interface ExpeditionShip {
  shipId: number
  level: number
  cond: number
  stype: number
  isEscortCarrier: boolean
  asw: number
  antiAir: number
  los: number
  /** Master ids of the equipment */
  equips: number[]
}

type ShipKind = 'DE' | 'DD' | 'DDorDE' | 'CL' | 'CT' | 'CVE'

const shipKinds: ShipKind[] = ['DE', 'DD', 'DDorDE', 'CL', 'CT', 'CVE']

const DRUM = 75
const countDrums = (ship: ExpeditionShip) => ship.equips.filter((id) => id === DRUM).length

const kindTypes: Record<Exclude<ShipKind, 'CVE'>, number[]> = {
  DE: [1],
  DD: [2],
  DDorDE: [1, 2],
  CL: [3],
  CT: [21],
}

/** One of these has to be met */
type Compositions = Partial<Record<ShipKind, number>>[]

interface Expedition {
  id: number
  /** Fuel, ammo, steel and bauxite of a plain success; the master data does not carry them */
  income: [number, number, number, number]
  flagshipLevel: number
  shipCount: number
  levelSum?: number
  compositions?: Compositions
  drumCarriers?: number
  drums?: number
  /** Great success depends on the drums: [needed at the least, needed for the better rate] */
  greatSuccessDrums?: [number, number]
}

const escorts: Compositions = [
  { CL: 1, DDorDE: 2 },
  { DD: 1, DE: 3 },
  { CT: 1, DE: 2 },
  { CVE: 1, DE: 2 },
  { CVE: 1, DD: 2 },
]

export const listedExpeditions: Expedition[] = [
  { id: 2, income: [0, 100, 30, 0], flagshipLevel: 2, shipCount: 4 },
  { id: 3, income: [30, 30, 40, 0], flagshipLevel: 3, shipCount: 3 },
  { id: 5, income: [200, 200, 20, 20], flagshipLevel: 3, shipCount: 4, compositions: escorts },
  { id: 6, income: [0, 0, 0, 80], flagshipLevel: 4, shipCount: 4 },
  { id: 9, income: [350, 0, 0, 0], flagshipLevel: 3, shipCount: 4, compositions: escorts },
  { id: 11, income: [0, 0, 0, 250], flagshipLevel: 6, shipCount: 4, compositions: [{ DDorDE: 2 }] },
  {
    id: 21,
    income: [320, 270, 0, 0],
    flagshipLevel: 15,
    shipCount: 5,
    levelSum: 30,
    compositions: [{ CL: 1, DD: 4 }],
    drumCarriers: 3,
    greatSuccessDrums: [3, 4],
  },
  {
    id: 37,
    income: [0, 380, 270, 0],
    flagshipLevel: 50,
    shipCount: 6,
    levelSum: 200,
    compositions: [{ CL: 1, DD: 5 }],
    drumCarriers: 3,
    drums: 4,
    greatSuccessDrums: [4, 5],
  },
  {
    id: 38,
    income: [420, 0, 200, 0],
    flagshipLevel: 65,
    shipCount: 6,
    levelSum: 240,
    compositions: [{ DD: 5 }],
    drumCarriers: 4,
    drums: 8,
    greatSuccessDrums: [8, 10],
  },
]

export type Shortage =
  | {
      type: 'flagshipLevel' | 'shipCount' | 'levelSum' | 'drumCarriers' | 'drums'
      need: number
      /** How far the fleet is from `need` */
      lack: number
    }
  | { type: 'composition'; compositions: Compositions }

export interface ExpeditionResult {
  shortages: Shortage[]
  /** Percentage, 0 when a great success cannot happen */
  greatSuccessRate: number
  /** What would raise the rate, undefined when there is nothing to add to it */
  greatSuccessLack?: GreatSuccessLack
}

export interface GreatSuccessLack {
  /** Ships still to sparkle */
  unsparkled: number
  drums: number
  /** Sparkled ships to add, listed only when the rest does not reach 100% */
  ships: number
}

const isKind = (ship: ExpeditionShip, kind: ShipKind) =>
  kind === 'CVE' ? ship.isEscortCarrier : kindTypes[kind].includes(ship.stype)

const meets = (ships: ExpeditionShip[], composition: Compositions[number]) =>
  shipKinds.every(
    (kind) => ships.filter((ship) => isKind(ship, kind)).length >= (composition[kind] ?? 0),
  )

const greatSuccessRate = (expedition: Expedition, ships: ExpeditionShip[], drums: number) => {
  const sparkled = ships.filter((ship) => ship.cond >= 50).length
  let points: number
  if (expedition.greatSuccessDrums) {
    const [min, max] = expedition.greatSuccessDrums
    if (drums < min) return 0
    points = sparkled * 15 + (drums >= max ? 41 : 6)
  } else {
    if (sparkled < ships.length) return 0
    points = sparkled * 15 + 21
  }
  return Math.min(100, points)
}

const FLEET_SIZE = 6

const greatSuccessLack = (
  expedition: Expedition,
  ships: ExpeditionShip[],
  drums: number,
): GreatSuccessLack => {
  const [, max] = expedition.greatSuccessDrums ?? [0, 0]
  const reachable = ships.length * 15 + (expedition.greatSuccessDrums ? 41 : 21)
  const sparkled = ships.filter((ship) => ship.cond >= 50).length
  const unsparkled = ships.length - sparkled
  return {
    // with the drums for the better rate, only as many as reach 100% are needed
    unsparkled: expedition.greatSuccessDrums
      ? Math.min(unsparkled, Math.max(0, Math.ceil((100 - 41) / 15) - sparkled))
      : unsparkled,
    drums: Math.max(0, max - drums),
    ships: reachable < 100 ? Math.max(0, FLEET_SIZE - ships.length) : 0,
  }
}

export const checkExpedition = (
  expedition: Expedition,
  ships: ExpeditionShip[],
): ExpeditionResult => {
  const shortages: Shortage[] = []
  const atLeast = (
    type: 'flagshipLevel' | 'shipCount' | 'levelSum' | 'drumCarriers' | 'drums',
    actual: number,
    need = 0,
  ) => {
    if (actual < need) shortages.push({ type, need, lack: need - actual })
  }
  const drums = ships.reduce((sum, ship) => sum + countDrums(ship), 0)

  atLeast('flagshipLevel', ships[0]?.level ?? 0, expedition.flagshipLevel)
  atLeast('shipCount', ships.length, expedition.shipCount)
  atLeast(
    'levelSum',
    ships.reduce((sum, ship) => sum + ship.level, 0),
    expedition.levelSum,
  )
  if (
    expedition.compositions &&
    !expedition.compositions.some((composition) => meets(ships, composition))
  ) {
    shortages.push({ type: 'composition', compositions: expedition.compositions })
  }
  atLeast(
    'drumCarriers',
    ships.filter((ship) => countDrums(ship) > 0).length,
    expedition.drumCarriers,
  )
  atLeast('drums', drums, expedition.drums)

  if (shortages.length) return { shortages, greatSuccessRate: 0 }
  const rate = greatSuccessRate(expedition, ships, drums)
  return {
    shortages,
    greatSuccessRate: rate,
    greatSuccessLack: rate < 100 ? greatSuccessLack(expedition, ships, drums) : undefined,
  }
}

/** Percentage each landing craft adds to the income; the ones without a known figure are left out */
const landingCraftBonus = new Map([
  [68, 5], // 大発動艇
  [166, 2], // 大発動艇(八九式中戦車&陸戦隊)
  [167, 1], // 特二式内火艇
  [193, 5], // 特大発動艇
  [230, 0], // 特大発動艇+戦車第11連隊
  [408, 2], // 装甲艇(AB艇)
  [409, 3], // 武装大発
  [436, 2], // 大発動艇(II号戦車/北アフリカ仕様)
  [449, 2], // 特大発動艇+一式砲戦車
  [525, 4], // 特四式内火艇
  [526, 5], // 特四式内火艇改
  [576, 3], // 大発動艇(R35&フランス兵)
])

const TOKU_DAIHATSU = 193
/** 鬼怒改二 counts as one more 大発動艇 */
const KINU_KAI_NI = 487
export const LANDING_CRAFT_CAP = 20

/** The extra of the 特大発動艇, by their number and by that of the 大発動艇 */
const tokuBonus = (toku: number, normal: number) => {
  if (toku <= 2) return toku * 2
  if (toku === 3) return normal <= 1 ? 5 : normal === 2 ? 5.2 : 5.4
  return [5.4, 5.6, 5.8, 5.9][normal] ?? 6
}

/** The income bonus of a fleet from its landing craft, improvements aside */
export const landingCraft = (ships: ExpeditionShip[]) => {
  const equips = ships.flatMap((ship) => ship.equips).filter((id) => landingCraftBonus.has(id))
  const kinu = ships.filter((ship) => ship.shipId === KINU_KAI_NI).length
  const total = equips.reduce((sum, id) => sum + (landingCraftBonus.get(id) ?? 0), kinu * 5)
  const bonus = Math.min(LANDING_CRAFT_CAP, total)
  return {
    count: equips.length,
    bonus,
    /** 大発動艇 still to add to reach the cap */
    remaining: Math.ceil((LANDING_CRAFT_CAP - bonus) / 5),
    toku: tokuBonus(
      equips.filter((id) => id === TOKU_DAIHATSU).length,
      equips.filter((id) => id === 68).length,
    ),
  }
}
