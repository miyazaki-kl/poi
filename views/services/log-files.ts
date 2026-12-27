import type { RootState } from 'views/redux/reducer-factory'

import moment from 'moment-timezone'
import { observe, observer } from 'redux-observers'
import { store } from 'views/create-store'
import i18next from 'views/env-parts/i18next'
import { appendLogLine } from 'views/utils/log-file'
import { describeResourceCause, resourceChanges } from 'views/utils/resource-log'

import type { ExpeditionLogEntry } from '../redux/actions/expedition-log'
import type { QuestLogEntry } from '../redux/actions/quest-log'
import type { ResourceLogEntry } from '../redux/actions/resource-log'
import type { Logs } from '../utils/log-merge'

import { setCloudLogWriter } from './cloud-sync'

const resultKeys = [
  'main:ExpeditionFailed',
  'main:ExpeditionSuccess',
  'main:ExpeditionGreatSuccess',
]

const formatTime = (time: number) => moment(time).format('YYYY/MM/DD HH:mm')

const writeExpeditionLine = (entry: ExpeditionLogEntry) => {
  const text = i18next.t(resultKeys[entry.result] ?? resultKeys[0], {
    fleet: i18next.t('main:FleetNumberName', {
      fleetId: entry.fleetId,
      name: entry.fleetName || '???',
    }),
    mission: i18next.t(`resources:${entry.missionName}`),
  })
  return appendLogLine('expedition', `${formatTime(entry.time)} ${text}`)
}

const writeQuestLine = (entry: QuestLogEntry) =>
  appendLogLine('quest', `${formatTime(entry.time)} ${entry.title}`)

const writeResourceLine = (entry: ResourceLogEntry) => {
  const t = (key: string, options?: Record<string, unknown>) => i18next.t(key, options ?? {})
  const changes = resourceChanges(entry, t).map(({ name, amount }) => `${name}${amount}`)
  const line = [formatTime(entry.time), describeResourceCause(entry, t), ...changes].join(' ')
  return appendLogLine('resource', line)
}

/** Entries taken over from another PC, which the store's watcher must not write again */
const fromCloud = new WeakSet<object>()

/** Writes the entries which `merged` adds to `local`, oldest first */
const writeCloudLines = async (local: Logs, merged: Logs) => {
  const added = <T extends object>(before: T[], after: T[]) => {
    const known = new Set(before)
    const entries = after.filter((entry) => !known.has(entry)).reverse()
    entries.forEach((entry) => fromCloud.add(entry))
    return entries
  }
  const quests = added(local.quest, merged.quest)
  const resources = added(local.resource, merged.resource)
  const expeditions = added(local.expedition, merged.expedition)
  for (const entry of quests) await writeQuestLine(entry)
  for (const entry of resources) await writeResourceLine(entry)
  for (const entry of expeditions) await writeExpeditionLine(entry)
}

setCloudLogWriter(writeCloudLines)

/** Writes each new log entry to a file too, which keeps what the screen drops. */
observe(store, [
  observer(
    (state: RootState) => state.info.expeditionLog?.[0],
    (_dispatch, entry) => {
      if (entry && !fromCloud.has(entry)) void writeExpeditionLine(entry)
    },
  ),
  observer(
    (state: RootState) => state.info.questLog?.[0],
    (_dispatch, entry) => {
      if (entry && !fromCloud.has(entry)) void writeQuestLine(entry)
    },
  ),
  observer(
    (state: RootState) => state.info.resourceLog?.latest,
    (_dispatch, entry) => {
      if (entry) void writeResourceLine(entry)
    },
  ),
])
