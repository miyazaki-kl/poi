/** `[first, latest]` total experience seen on one day. */
export type ExpRange = [number, number]

export interface ExpShip {
  exp: ExpRange
  /** Master id, so a ship that has since been scrapped can still be named. */
  shipId: number
  /** Unlocked ships are throwaway ones, kept here but left out of what is shown. */
  locked?: boolean
}

export interface ExpDay {
  admiral: ExpRange
  /** Keyed by the ship's own id. Only ships that gained experience are kept. */
  ships: Record<string, ExpShip>
}

/** The totals seen last, which the next day is counted from. */
export interface ExpSnapshot {
  date: string
  at: number
  admiral: number
  ships: Record<string, number>
}

export interface ExpHistory {
  latest?: ExpSnapshot
  /** Keyed by game day, `YYYY-MM-DD`. */
  days: Record<string, ExpDay>
}

export interface ExpNow {
  admiral: number
  ships: { id: number; shipId: number; exp: number; locked: boolean }[]
}

export const EXP_HISTORY_DAYS = 90

/** A game day starts at 05:00 JST, which is 20:00 UTC of the day before. */
export const gameDateKey = (time: number): string =>
  new Date(time + 4 * 60 * 60 * 1000).toISOString().slice(0, 10)

const previousDate = (date: string): string =>
  new Date(Date.parse(date) - 24 * 60 * 60 * 1000).toISOString().slice(0, 10)

/**
 * A day is counted from the last totals of the day before, or from the first ones of its own
 * when the day before has no record.
 */
export const recordExp = (history: ExpHistory, now: ExpNow, time: number): ExpHistory => {
  const date = gameDateKey(time)
  const { latest } = history
  const base =
    latest && (latest.date === date || latest.date === previousDate(date)) ? latest : undefined
  const day = history.days[date]

  const admiral: ExpRange = [
    day?.admiral[0] ?? base?.admiral ?? now.admiral,
    Math.max(day?.admiral[1] ?? 0, now.admiral),
  ]
  const ships = { ...day?.ships }
  const totals: Record<string, number> = {}
  for (const { id, shipId, exp, locked } of now.ships) {
    totals[id] = exp
    const from = ships[id]?.exp[0] ?? base?.ships[id] ?? exp
    if (exp > from) {
      ships[id] = { exp: [from, Math.max(ships[id]?.exp[1] ?? 0, exp)], shipId, locked }
    }
  }

  return {
    latest: { date, at: time, admiral: now.admiral, ships: totals },
    days: trimDays({ ...history.days, [date]: { admiral, ships } }),
  }
}

const trimDays = (days: ExpHistory['days']): ExpHistory['days'] =>
  Object.fromEntries(
    Object.entries(days)
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-EXP_HISTORY_DAYS),
  )

const widen = (a: ExpRange, b: ExpRange): ExpRange => [Math.min(a[0], b[0]), Math.max(a[1], b[1])]

/** Joins two PCs' records. Experience only grows, so each day takes the widest range. */
export const mergeExpHistory = (local: ExpHistory, cloud: ExpHistory): ExpHistory => {
  const days = { ...local.days }
  for (const [date, theirs] of Object.entries(cloud.days)) {
    const mine = days[date]
    if (!mine) {
      days[date] = theirs
      continue
    }
    const ships = { ...mine.ships }
    for (const [id, ship] of Object.entries(theirs.ships)) {
      const own = ships[id]
      ships[id] = own
        ? { ...ship, exp: widen(own.exp, ship.exp), locked: own.locked || ship.locked }
        : ship
    }
    days[date] = { admiral: widen(mine.admiral, theirs.admiral), ships }
  }
  const latest =
    (local.latest?.at ?? 0) > (cloud.latest?.at ?? 0)
      ? local.latest
      : (cloud.latest ?? local.latest)
  return { ...(latest && { latest }), days: trimDays(days) }
}

export const gained = ([from, to]: ExpRange): number => to - from

/** The ships to show: days recorded before the lock was noted count every ship. */
export const countedShips = (day: ExpDay | undefined): [string, ExpShip][] =>
  Object.entries(day?.ships ?? {}).filter(([, ship]) => ship.locked !== false)

export const shipsGained = (day: ExpDay | undefined): number =>
  countedShips(day).reduce((sum, [, ship]) => sum + gained(ship.exp), 0)
