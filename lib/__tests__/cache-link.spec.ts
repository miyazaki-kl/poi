import fs from 'fs-extra'
import os from 'os'
import path from 'path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { linkCacheFolders } from '../cache-link'

vi.mock('../utils', () => ({ warn: vi.fn() }))

describe('linkCacheFolders', () => {
  let dir: string
  let session: string
  let root: string

  const isLink = (name: string) => fs.lstatSync(path.join(session, name)).isSymbolicLink()

  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'poi-cache-link-'))
    session = path.join(dir, 'session')
    root = path.join(dir, 'root')
    fs.outputFileSync(path.join(session, 'Cache', 'entry'), 'old')
  })

  afterEach(() => fs.removeSync(dir))

  it('leaves the folders alone without a parent folder', () => {
    linkCacheFolders(session, '')

    expect(isLink('Cache')).toBe(false)
    expect(fs.readdirSync(session)).toEqual(['Cache'])
  })

  it('puts the caches under the parent folder', () => {
    linkCacheFolders(session, root)
    linkCacheFolders(session, root)
    fs.outputFileSync(path.join(session, 'Cache', 'new'), 'new')

    expect(isLink('Cache')).toBe(true)
    expect(isLink('Code Cache')).toBe(true)
    expect(fs.readdirSync(path.join(root, 'Cache'))).toEqual(['new'])
    expect(fs.existsSync(path.join(session, 'Cache.old'))).toBe(false)
  })

  it('takes its links away when the parent folder is cleared', () => {
    linkCacheFolders(session, root)
    linkCacheFolders(session, '')

    expect(fs.readdirSync(session)).toEqual([])
  })

  it('keeps a link made by hand', () => {
    const mine = path.join(dir, 'mine')
    fs.ensureDirSync(mine)
    fs.removeSync(path.join(session, 'Cache'))
    fs.symlinkSync(mine, path.join(session, 'Cache'), 'junction')

    linkCacheFolders(session, '')

    expect(isLink('Cache')).toBe(true)
  })

  it('keeps the usual folders when the parent folder cannot be made', () => {
    fs.writeFileSync(root, 'a file in the way')

    linkCacheFolders(session, root)

    expect(isLink('Cache')).toBe(false)
    expect(fs.readdirSync(path.join(session, 'Cache'))).toEqual(['entry'])
  })
})
