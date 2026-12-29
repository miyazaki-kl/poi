import { outputJsonSync, readJsonSync, renameSync } from 'fs-extra'
import { isEqual } from 'lodash'
import { join } from 'path'
import { useSyncExternalStore } from 'react'
import { APPDATA_PATH } from 'views/env'
import { recordExp, type ExpHistory, type ExpNow } from 'views/utils/exp-history'

// One file per admiral, outside the store cache, which is dropped on an account change.
const filePath = (memberId: string) => join(APPDATA_PATH, 'exp-history', `${memberId}.json`)

const histories = new Map<string, ExpHistory>()
const unreadable = new Set<string>()
const listeners = new Set<() => void>()
const empty: ExpHistory = { days: {} }

export const isExpHistory = (value: unknown): value is ExpHistory =>
  typeof value === 'object' &&
  value !== null &&
  'days' in value &&
  typeof value.days === 'object' &&
  value.days !== null &&
  Object.values(value.days).every(
    (day: unknown) =>
      typeof day === 'object' &&
      day !== null &&
      'admiral' in day &&
      Array.isArray(day.admiral) &&
      'ships' in day &&
      typeof day.ships === 'object',
  )

export const getExpHistory = (memberId: string): ExpHistory => {
  let history = histories.get(memberId)
  if (!history) {
    try {
      const saved: unknown = readJsonSync(filePath(memberId))
      if (!isExpHistory(saved)) throw new Error('not an experience history')
      history = saved
    } catch (e) {
      // a file that exists but cannot be read must not be written over
      if (!(e instanceof Error && 'code' in e && e.code === 'ENOENT')) {
        console.error('Cannot read the experience history', e)
        unreadable.add(memberId)
      }
      history = empty
    }
    histories.set(memberId, history)
  }
  return history
}

export const recordExpHistory = (memberId: string, now: ExpNow, time: number) => {
  const history = getExpHistory(memberId)
  const next = recordExp(history, now, time)
  // only the time of the look has moved on
  if (history.latest && isEqual({ ...next.latest, at: history.latest.at }, history.latest)) return
  replaceExpHistory(memberId, next)
}

export const replaceExpHistory = (memberId: string, next: ExpHistory) => {
  histories.set(memberId, next)
  if (!unreadable.has(memberId)) {
    try {
      const path = filePath(memberId)
      outputJsonSync(`${path}.tmp`, next)
      renameSync(`${path}.tmp`, path)
    } catch (e) {
      console.error('Cannot save the experience history', e)
    }
  }
  listeners.forEach((listener) => listener())
}

export const subscribeExpHistory = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const useExpHistory = (memberId: string | undefined): ExpHistory =>
  useSyncExternalStore(subscribeExpHistory, () => (memberId ? getExpHistory(memberId) : empty))
