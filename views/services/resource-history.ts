import { outputJsonSync, readJsonSync, renameSync } from 'fs-extra'
import { join } from 'path'
import { useSyncExternalStore } from 'react'
import { APPDATA_PATH } from 'views/env'
import { dateKey, recordResources, type ResourceHistory } from 'views/utils/resource-history'

// One file per admiral, outside the store cache, which is dropped on an account change.
const filePath = (memberId: string) => join(APPDATA_PATH, 'resource-history', `${memberId}.json`)

const histories = new Map<string, ResourceHistory>()
const unreadable = new Set<string>()
const listeners = new Set<() => void>()
const empty: ResourceHistory = {}

export const isHistory = (value: unknown): value is ResourceHistory =>
  typeof value === 'object' &&
  value !== null &&
  Object.values(value).every(
    (day: unknown) =>
      typeof day === 'object' &&
      day !== null &&
      'first' in day &&
      Array.isArray(day.first) &&
      'last' in day &&
      Array.isArray(day.last),
  )

export const getResourceHistory = (memberId: string): ResourceHistory => {
  let history = histories.get(memberId)
  if (!history) {
    try {
      const saved: unknown = readJsonSync(filePath(memberId))
      if (!isHistory(saved)) throw new Error('not a resource history')
      history = saved
    } catch (e) {
      // a file that exists but cannot be read must not be written over
      if (!(e instanceof Error && 'code' in e && e.code === 'ENOENT')) {
        console.error('Cannot read the resource history', e)
        unreadable.add(memberId)
      }
      history = empty
    }
    histories.set(memberId, history)
  }
  return history
}

export const recordResourceHistory = (memberId: string, values: number[], time: number) => {
  const history = getResourceHistory(memberId)
  const next = recordResources(history, dateKey(time), values, time)
  if (next === history) return
  replaceResourceHistory(memberId, next)
}

export const replaceResourceHistory = (memberId: string, next: ResourceHistory) => {
  histories.set(memberId, next)
  if (!unreadable.has(memberId)) {
    try {
      const path = filePath(memberId)
      outputJsonSync(`${path}.tmp`, next)
      renameSync(`${path}.tmp`, path)
    } catch (e) {
      console.error('Cannot save the resource history', e)
    }
  }
  listeners.forEach((listener) => listener())
}

export const subscribeResourceHistory = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const useResourceHistory = (memberId: string | undefined): ResourceHistory =>
  useSyncExternalStore(subscribeResourceHistory, () =>
    memberId ? getResourceHistory(memberId) : empty,
  )
