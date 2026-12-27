import { mkdtempSync, outputFileSync, readFileSync, readJsonSync, removeSync } from 'fs-extra'
import { tmpdir } from 'os'
import { join } from 'path'
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const dir = vi.hoisted(() => ({ path: '' }))

vi.mock('views/env', () => ({
  get APPDATA_PATH() {
    return dir.path
  },
}))

const file = (id: string) => join(dir.path, 'resource-history', `${id}.json`)
// the service keeps what it has read, so each test takes a fresh copy of it
const importService = async () => {
  vi.resetModules()
  return await import('../resource-history')
}
const noon = (day: number) => new Date(2026, 0, day, 12).getTime()

describe('resource history service', () => {
  const made: string[] = []

  beforeEach(() => {
    dir.path = mkdtempSync(join(tmpdir(), 'poi-resource-history-'))
    made.push(dir.path)
  })

  afterEach(() => vi.restoreAllMocks())
  afterAll(() => made.forEach((path) => removeSync(path)))

  it('saves a file for each admiral and adds to it after a restart', async () => {
    const first = await importService()
    first.recordResourceHistory('1', [100], noon(5))
    first.recordResourceHistory('2', [7], noon(5))

    const second = await importService()
    second.recordResourceHistory('1', [90], noon(6))

    expect(readJsonSync(file('1'))).toEqual({
      '2026-01-05': { first: [100], last: [100], at: noon(5) },
      '2026-01-06': { first: [90], last: [90], at: noon(6) },
    })
    expect(readJsonSync(file('2'))).toEqual({
      '2026-01-05': { first: [7], last: [7], at: noon(5) },
    })
  })

  it('leaves a file it cannot read as it is', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    outputFileSync(file('1'), '{ broken')

    const service = await importService()
    service.recordResourceHistory('1', [100], noon(5))

    expect(readFileSync(file('1'), 'utf8')).toBe('{ broken')
  })
})
