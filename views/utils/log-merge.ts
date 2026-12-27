// Joins the logs of this PC with those in the cloud. Entries are only ever added, so the union
// of both is the whole history.
import type { ExpeditionLogEntry } from '../redux/actions/expedition-log'
import type { QuestLogEntry } from '../redux/actions/quest-log'
import type { ResourceLogEntry } from '../redux/actions/resource-log'

import { EXPEDITION_LOG_LIMIT } from '../redux/info/expedition-log'
import { QUEST_LOG_LIMIT } from '../redux/info/quest-log'
import { RESOURCE_LOG_LIMIT } from '../redux/info/resource-log'

export interface Logs {
  quest: QuestLogEntry[]
  resource: ResourceLogEntry[]
  expedition: ExpeditionLogEntry[]
}

const union = <T extends { time: number }>(
  local: T[],
  cloud: T[],
  keyOf: (entry: T) => string,
  limit: number,
): T[] => {
  const byKey = new Map(local.map((entry) => [keyOf(entry), entry]))
  for (const entry of cloud) {
    const mine = byKey.get(keyOf(entry))
    // the same key with a later time is a sum which has grown since
    if (!mine || entry.time > mine.time) byKey.set(keyOf(entry), entry)
  }
  return [...byKey.values()].sort((a, b) => b.time - a.time).slice(0, limit)
}

export const mergeLogs = (local: Logs, cloud: Logs): Logs => ({
  quest: union(local.quest, cloud.quest, (e) => `${e.time} ${e.questId}`, QUEST_LOG_LIMIT),
  resource: union(
    local.resource,
    cloud.resource,
    // changes of no known cause are added up, moving their time; `since` stays
    (e) => (e.source === 'other' ? `other ${e.since ?? e.time}` : `${e.time} ${e.source}`),
    RESOURCE_LOG_LIMIT,
  ),
  expedition: union(
    local.expedition,
    cloud.expedition,
    (e) => `${e.time} ${e.fleetId}`,
    EXPEDITION_LOG_LIMIT,
  ),
})

const isEntry = (value: unknown): value is Record<string, unknown> & { time: number } =>
  typeof value === 'object' && value !== null && 'time' in value && typeof value.time === 'number'

/** What the cloud holds, without the entries which could not be shown */
export const parseLogs = (data: unknown): Logs => {
  const value: Partial<Record<keyof Logs, unknown>> =
    typeof data === 'object' && data !== null ? data : {}
  const list = <T>(entries: unknown, valid: (entry: Record<string, unknown>) => boolean) =>
    // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
    (Array.isArray(entries) ? entries.filter((e) => isEntry(e) && valid(e)) : []) as T[]
  return {
    quest: list(value.quest, (e) => typeof e.title === 'string'),
    resource: list(value.resource, (e) => typeof e.source === 'string' && Array.isArray(e.delta)),
    expedition: list(value.expedition, (e) => typeof e.missionName === 'string'),
  }
}
