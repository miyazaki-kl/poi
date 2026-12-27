/** The first and the latest amounts seen on one day, in the order of `info.resources`. */
export interface ResourceDay {
  first: number[]
  last: number[]
  /** When `last` was seen, to tell which of two PCs is newer. */
  at?: number
}

/** Keyed by local date, `YYYY-MM-DD`. Two snapshots a day keep years of history small. */
export type ResourceHistory = Record<string, ResourceDay>

export const dateKey = (time: number): string => {
  const date = new Date(time)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** Returns the same object when there is nothing new to keep. */
export const recordResources = (
  history: ResourceHistory,
  date: string,
  values: number[],
  at?: number,
): ResourceHistory => {
  const day = history[date]
  if (day && values.every((value, i) => value === day.last[i])) return history
  const next = { first: day?.first ?? values, last: values, ...(at !== undefined && { at }) }
  return { ...history, [date]: next }
}

/**
 * Joins this PC's history with the cloud's: every day of both, the newer latest amounts, and
 * the cloud's first ones, which were seen before this PC sent anything.
 */
export const mergeResourceHistory = (
  local: ResourceHistory,
  cloud: ResourceHistory,
): ResourceHistory => {
  const merged = { ...local }
  for (const [date, theirs] of Object.entries(cloud)) {
    const mine = local[date]
    const newer = mine && (mine.at ?? 0) > (theirs.at ?? 0) ? mine : theirs
    merged[date] = { ...newer, first: theirs.first }
  }
  return merged
}

/**
 * What today's change is counted from: the last amounts of the latest earlier day,
 * or the first ones of today when there is no earlier day.
 */
export const resourceBaseline = (
  history: ResourceHistory,
  date: string,
): { date: string; values: number[] } | undefined => {
  const previous = Object.keys(history)
    .filter((key) => key < date)
    .sort()
    .at(-1)
  if (previous) return { date: previous, values: history[previous].last }
  const today = history[date]
  return today && { date, values: today.first }
}
