/** The first and the latest amounts seen on one day, in the order of `info.resources`. */
export interface ResourceDay {
  first: number[]
  last: number[]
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
): ResourceHistory => {
  const day = history[date]
  if (day && values.every((value, i) => value === day.last[i])) return history
  return { ...history, [date]: { first: day?.first ?? values, last: values } }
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
