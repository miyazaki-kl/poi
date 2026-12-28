import { join } from 'path'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { getLogDirectory } from '../log-file'

describe('getLogDirectory', () => {
  afterEach(() => vi.unstubAllGlobals())

  const setup = (storageRoot: string) =>
    vi.stubGlobal('window', { APPDATA_PATH: 'appdata', config: { get: () => storageRoot } })

  it('is in the app data by default', () => {
    setup('')

    expect(getLogDirectory()).toBe(join('appdata', 'logs'))
  })

  it('follows the chosen parent folder', () => {
    setup('parent')

    expect(getLogDirectory()).toBe(join('parent', 'logs'))
  })
})
