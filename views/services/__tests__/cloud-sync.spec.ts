/**
 * @vitest-environment node
 */
import { mkdtempSync, readJsonSync, removeSync } from 'fs-extra'
import { tmpdir } from 'os'
import { join } from 'path'
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest'

const dir = vi.hoisted(() => ({ path: '' }))

vi.mock('views/env', () => ({
  get APPDATA_PATH() {
    return dir.path
  },
}))

interface Doc {
  rev: number
  updatedAt?: number
  data?: unknown
}

const made: string[] = []
const docs = new Map<string, Doc>()

const fetchMock = vi.fn(async (url: string, init: RequestInit) => {
  const key = url.split('/v1/')[1]
  if (init.method === 'GET') return new Response(JSON.stringify(docs.get(key) ?? { rev: 0 }))
  const { baseRev, updatedAt, data } = JSON.parse(String(init.body))
  if ((docs.get(key)?.rev ?? 0) !== baseRev) return new Response('{}', { status: 409 })
  docs.set(key, { rev: baseRev + 1, updatedAt, data })
  return new Response(JSON.stringify({ rev: baseRev + 1 }))
})

const record = (count: number) => ({ id: 214, sally: { count, required: 36 } })

/** A poi that has just started, with its own quest counts. */
const startPoi = async (count: number) => {
  vi.resetModules()
  const service = await import('../cloud-sync')
  const state = {
    info: {
      basic: { api_member_id: 1 },
      quests: { records: { 214: record(count) }, activeQuests: {} },
    },
  }
  const dispatch = vi.fn()
  return {
    service,
    dispatch,
    // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
    store: { getState: () => state, dispatch } as unknown as Parameters<
      typeof service.startCloudSync
    >[0],
  }
}

const savedQuests = () => readJsonSync(join(dir.path, 'cloud-sync.json')).quests['1']

describe('cloud sync', () => {
  beforeEach(() => {
    dir.path = mkdtempSync(join(tmpdir(), 'poi-cloud-sync-'))
    made.push(dir.path)
    docs.clear()
    fetchMock.mockClear()
    vi.stubGlobal('fetch', fetchMock)
  })

  afterAll(() => made.forEach((path) => removeSync(path)))

  it('sends nothing until it is set up', async () => {
    const poi = await startPoi(3)
    poi.service.startCloudSync(poi.store, '1')
    await new Promise((resolve) => setTimeout(resolve, 20))

    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('sends its quests to an empty cloud', async () => {
    const poi = await startPoi(3)
    poi.service.saveCloudSyncSettings('https://sync.example', 't')
    poi.service.startCloudSync(poi.store, '1')

    await vi.waitFor(() => expect(savedQuests()).toEqual({ rev: 1 }))
    expect(docs.get('1/quests')?.data).toMatchObject({ records: { 214: record(3) } })
  })

  it('takes what another PC sent', async () => {
    docs.set('1/quests', {
      rev: 4,
      updatedAt: 100,
      data: { records: { 214: record(20) }, activeQuests: {}, savedAt: 100 },
    })
    const poi = await startPoi(3)
    poi.service.saveCloudSyncSettings('https://sync.example', 't')
    poi.service.startCloudSync(poi.store, '1')

    await vi.waitFor(() => expect(savedQuests()).toEqual({ rev: 4 }))
    expect(poi.dispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        payload: { records: { 214: record(20) }, activeQuests: {}, savedAt: 100 },
      }),
    )
    expect(docs.get('1/quests')?.rev).toBe(4)
  })

  it('keeps newer play that the cloud has not had yet', async () => {
    docs.set('1/quests', {
      rev: 4,
      updatedAt: 100,
      data: { records: { 214: record(20) }, activeQuests: {}, savedAt: 100 },
    })
    const poi = await startPoi(25)
    poi.service.saveCloudSyncSettings('https://sync.example', 't')
    poi.service.markCloudQuestsChanged('1')
    poi.service.startCloudSync(poi.store, '1')

    await vi.waitFor(() => expect(savedQuests()).toEqual({ rev: 5 }))
    expect(poi.dispatch).not.toHaveBeenCalled()
    expect(docs.get('1/quests')?.data).toMatchObject({ records: { 214: record(25) } })
  })
})
