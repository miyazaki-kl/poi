import { sortBy } from 'lodash'

export const TRAINING_TAB_ID = 'training-view'

/**
 * The tabs between the overview and settings, in the order the user gave them
 * (`poi.tabarea.taborder`). Tabs it does not name yet follow in their usual order.
 */
export const arrangeTabs = (ids: readonly string[], order: readonly string[] = []): string[] => {
  const rank = new Map(order.map((id, index) => [id, index]))
  return sortBy(ids, (id) => rank.get(id) ?? Number.POSITIVE_INFINITY)
}

/** Moves `id` one place towards the front or the back. */
export const shiftTab = (ids: readonly string[], id: string, offset: -1 | 1): string[] => {
  const from = ids.indexOf(id)
  const to = from + offset
  if (from < 0 || to < 0 || to >= ids.length) return [...ids]
  const next = [...ids]
  next[from] = next[to]
  next[to] = id
  return next
}
