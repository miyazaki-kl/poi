// Shares the quest counts, the accepted quests and the daily resource history between PCs,
// through the Worker in `cloud-sync/`. Nothing here may throw into the game handling: a
// failure leaves the local data as it is and is retried later.
import type { Dispatch } from 'redux'

import { outputJsonSync, readJsonSync, renameSync } from 'fs-extra'
import { isEqual, pickBy } from 'lodash'
import { join } from 'path'
import { useSyncExternalStore } from 'react'
import { APPDATA_PATH } from 'views/env'
import { mergeLogs, parseLogs, type Logs } from 'views/utils/log-merge'
import { mergeResourceHistory } from 'views/utils/resource-history'

import type { ActiveQuest, QuestRecord } from '../redux/info/quests/types'
import type { RootState } from '../redux/reducer-factory'

import { createInfoQuestsCloudAppliedAction } from '../redux/actions'
import { createInfoExpeditionLogMergedAction } from '../redux/actions/expedition-log'
import { createInfoQuestLogMergedAction } from '../redux/actions/quest-log'
import { createInfoResourceLogMergedAction } from '../redux/actions/resource-log'
import {
  getResourceHistory,
  isHistory,
  replaceResourceHistory,
  subscribeResourceHistory,
} from './resource-history'

/** Waits, so that the several changes one screen brings go up as one. */
const QUEST_DELAY = 3 * 1000
/** Amounts change with every sortie; the other PC only needs them once this one is left. */
const RESOURCE_DELAY = 30 * 1000
const RETRY_DELAY = 60 * 1000

interface SyncedQuests {
  /** The cloud's revision this PC last matched. */
  rev?: number
  /** When the game last changed the quests here, if the cloud does not have that yet. */
  dirtyAt?: number
}

interface SyncFile {
  url: string
  token: string
  quests: Record<string, SyncedQuests>
}

export interface CloudSyncStatus {
  state: 'idle' | 'syncing' | 'done' | 'error'
  time?: number
  message?: string
}

interface Store {
  getState: () => RootState
  dispatch: Dispatch
}

interface RemoteDoc {
  rev: number
  updatedAt?: number
  data?: unknown
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const filePath = () => join(APPDATA_PATH, 'cloud-sync.json')

let file: SyncFile | undefined

const load = (): SyncFile => {
  if (!file) {
    let saved: unknown
    try {
      saved = readJsonSync(filePath())
    } catch (e) {
      if (!(e instanceof Error && 'code' in e && e.code === 'ENOENT')) {
        console.error('Cannot read the cloud sync settings', e)
      }
    }
    const value = isObject(saved) ? saved : {}
    file = {
      url: typeof value.url === 'string' ? value.url : '',
      token: typeof value.token === 'string' ? value.token : '',
      // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
      quests: isObject(value.quests) ? (value.quests as SyncFile['quests']) : {},
    }
  }
  return file
}

const save = () => {
  try {
    outputJsonSync(`${filePath()}.tmp`, load(), { spaces: 2 })
    renameSync(`${filePath()}.tmp`, filePath())
  } catch (e) {
    console.error('Cannot save the cloud sync settings', e)
  }
}

export const isCloudSyncConfigured = () => !!load().url && !!load().token

export const getCloudSyncSettings = () => ({ url: load().url, token: load().token })

// The token goes with every request, so the address has to be encrypted.
export const isValidCloudSyncUrl = (url: string) =>
  /^(https:\/\/|http:\/\/(localhost|127\.0\.0\.1)[:/])/.test(url)

let status: CloudSyncStatus = { state: 'idle' }
const listeners = new Set<() => void>()

const setStatus = (next: CloudSyncStatus) => {
  status = next
  listeners.forEach((listener) => listener())
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const useCloudSyncStatus = () => useSyncExternalStore(subscribe, () => status)

const request = async (path: string, body?: unknown): Promise<Record<string, unknown>> => {
  const { url, token } = load()
  const response = await fetch(`${url.replace(/\/+$/, '')}/v1/${path}`, {
    method: body === undefined ? 'GET' : 'PUT',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(15 * 1000),
  })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  const result: unknown = await response.json()
  if (!isObject(result)) throw new Error('unexpected answer')
  return result
}

const getDoc = async (path: string): Promise<RemoteDoc> => {
  const { rev, updatedAt, data } = await request(path)
  if (typeof rev !== 'number') throw new Error('unexpected answer')
  return { rev, updatedAt: typeof updatedAt === 'number' ? updatedAt : 0, data }
}

const putDoc = async (path: string, baseRev: number, updatedAt: number, data: unknown) => {
  const { rev } = await request(path, { baseRev, updatedAt, data })
  if (typeof rev !== 'number') throw new Error('unexpected answer')
  return rev
}

let store: Store | undefined
/** The admiral who has logged in to the game in this run; nothing is synced before that. */
let memberId: string | undefined

const parseQuests = (data: unknown) => {
  if (!isObject(data) || !isObject(data.records) || !isObject(data.activeQuests)) return
  return {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
    records: pickBy(data.records, isObject) as unknown as Record<string, QuestRecord>,
    // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
    activeQuests: pickBy(
      data.activeQuests,
      (quest) =>
        isObject(quest) &&
        typeof quest.time === 'number' &&
        isObject(quest.detail) &&
        typeof quest.detail.api_no === 'number',
    ) as unknown as Record<string, ActiveQuest>,
    savedAt: typeof data.savedAt === 'number' ? data.savedAt : Date.now(),
  }
}

const syncQuests = async (id: string) => {
  const path = `${id}/quests`
  const remote = await getDoc(path)
  // read after the wait: the game may have changed the quests meanwhile
  const synced = load().quests[id] ?? {}
  const current = store!.getState().info.basic.api_member_id
  if (current != null && String(current) !== id) return

  const theyMoved = remote.rev !== 0 && remote.rev !== synced.rev
  if (theyMoved && !((synced.dirtyAt ?? 0) > (remote.updatedAt ?? 0))) {
    const quests = parseQuests(remote.data)
    if (!quests) throw new Error('unexpected quest data')
    store!.dispatch(createInfoQuestsCloudAppliedAction(quests))
    load().quests[id] = { rev: remote.rev }
    save()
    return
  }

  const { records, activeQuests } = store!.getState().info.quests
  const nothingToStart =
    remote.rev === 0 && !Object.keys(records).length && !Object.keys(activeQuests).length
  if (nothingToStart || (remote.rev !== 0 && !theyMoved && !synced.dirtyAt)) return

  const sent = synced.dirtyAt
  const rev = await putDoc(path, remote.rev, sent ?? Date.now(), {
    records,
    activeQuests,
    savedAt: Date.now(),
  })
  const latest = load().quests[id]?.dirtyAt
  load().quests[id] = { rev, ...(latest !== sent && { dirtyAt: latest }) }
  save()
}

const syncResources = async (id: string) => {
  const path = `${id}/resources`
  const remote = await getDoc(path)
  if (remote.rev !== 0 && !isHistory(remote.data)) throw new Error('unexpected resource data')
  const theirs = isHistory(remote.data) ? remote.data : {}
  const mine = getResourceHistory(id)
  const merged = mergeResourceHistory(mine, theirs)
  if (!isEqual(merged, mine)) replaceResourceHistory(id, merged)
  if (!isEqual(merged, theirs)) await putDoc(path, remote.rev, Date.now(), merged)
}

type LogWriter = (local: Logs, merged: Logs) => Promise<void>
let writeLines: LogWriter | undefined

/** The log files are written elsewhere, which registers itself here. */
export const setCloudLogWriter = (writer: LogWriter) => {
  writeLines = writer
}

const syncLogs = async (id: string) => {
  const path = `${id}/logs`
  const remote = await getDoc(path)
  const theirs = parseLogs(remote.data)
  // read after the wait: an entry may have been added meanwhile
  const { info } = store!.getState()
  if (info.basic.api_member_id != null && String(info.basic.api_member_id) !== id) return
  const mine = {
    quest: info.questLog ?? [],
    resource: info.resourceLog?.entries ?? [],
    expedition: info.expeditionLog ?? [],
  }
  const merged = mergeLogs(mine, theirs)
  if (!isEqual(merged, mine)) {
    // marks the new entries before the store's watcher sees them
    const written = writeLines?.(mine, merged)
    store!.dispatch(createInfoQuestLogMergedAction(merged.quest))
    store!.dispatch(createInfoResourceLogMergedAction(merged.resource))
    store!.dispatch(createInfoExpeditionLogMergedAction(merged.expedition))
    await written
  }
  if (!isEqual(merged, theirs)) await putDoc(path, remote.rev, Date.now(), merged)
}

const SYNCS = { quests: syncQuests, resources: syncResources, logs: syncLogs }
type SyncName = keyof typeof SYNCS

// one request chain, so a sync never overtakes another
let queue: Promise<void> = Promise.resolve()
const timers = new Map<string, ReturnType<typeof setTimeout>>()

const run = (name: SyncName) => {
  const sync = SYNCS[name]
  queue = queue.then(async () => {
    const id = memberId
    if (!id || !isCloudSyncConfigured()) return
    setStatus({ state: 'syncing' })
    try {
      await sync(id)
      setStatus({ state: 'done', time: Date.now() })
    } catch (e) {
      console.warn(`Cloud sync of ${name} failed`, e)
      setStatus({ state: 'error', message: e instanceof Error ? e.message : String(e) })
      schedule(name, RETRY_DELAY)
    }
  })
  return queue
}

function schedule(name: SyncName, delay: number) {
  clearTimeout(timers.get(name))
  timers.set(
    name,
    setTimeout(() => void run(name), delay),
  )
}

const syncAll = () => {
  void run('quests')
  void run('resources')
  void run('logs')
}

subscribeResourceHistory(() => {
  // a sync writing the merged history lands here too, and then finds nothing to send
  if (memberId && isCloudSyncConfigured()) schedule('resources', RESOURCE_DELAY)
})

export const startCloudSync = (target: Store, id: string) => {
  store = target
  memberId = id
  syncAll()
}

export const markCloudQuestsChanged = (id: string) => {
  if (!isCloudSyncConfigured()) return
  load().quests[id] = { ...load().quests[id], dirtyAt: Date.now() }
  save()
  if (memberId) schedule('quests', QUEST_DELAY)
}

export const markCloudLogsChanged = () => {
  if (memberId && isCloudSyncConfigured()) schedule('logs', RESOURCE_DELAY)
}

export const saveCloudSyncSettings = (url: string, token: string) => {
  const current = load()
  // revisions belong to one server
  if (current.url !== url || current.token !== token) current.quests = {}
  current.url = url
  current.token = token
  save()
  setStatus({ state: 'idle' })
  syncAll()
}
