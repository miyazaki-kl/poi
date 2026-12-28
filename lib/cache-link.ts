// Electron has no setting for where Chromium keeps its caches, and moving `sessionData`
// would take the cookies and the login along. So the two cache folders are made links.
import fs from 'fs-extra'
import path from 'path'

import { warn } from './utils'

const CACHE_FOLDERS = ['Cache', 'Code Cache']

const isLink = (target: string) => {
  try {
    return fs.lstatSync(target).isSymbolicLink()
  } catch {
    return false
  }
}

const isInside = (parent: string, child: string) => {
  const relative = path.relative(parent, child)
  return !relative.startsWith('..') && !path.isAbsolute(relative)
}

/**
 * Puts the caches of `sessionData` under `root`, or back in place when `root` is empty.
 * Call before `ready`, while Chromium has none of them open.
 */
export const linkCacheFolders = (sessionData: string, root: string) => {
  for (const name of CACHE_FOLDERS) {
    const link = path.join(sessionData, name)
    const target = root && path.join(root, name)
    // tells the links made here from one the user made by hand, which stays
    const marker = `${link}.poi-link`
    try {
      // a folder cannot be a link into itself
      if (target && !isInside(link, target)) {
        fs.ensureDirSync(target)
        if (isLink(link) && fs.realpathSync(link) === fs.realpathSync(target)) continue
        const old = `${link}.old`
        if (isLink(link)) fs.unlinkSync(link)
        // renamed first: a folder still held by a closing poi would keep its name when removed
        else if (fs.existsSync(link)) {
          fs.removeSync(old)
          fs.renameSync(link, old)
        }
        fs.ensureDirSync(sessionData)
        fs.symlinkSync(target, link, 'junction')
        fs.writeFileSync(marker, '')
        fs.removeSync(old)
      } else if (fs.existsSync(marker)) {
        if (isLink(link)) fs.unlinkSync(link)
        fs.removeSync(marker)
      }
    } catch (e) {
      warn(`Cannot move ${name} to the storage folder`, e)
      // a link to a drive which is gone would leave no cache at all
      if (isLink(link) && !fs.existsSync(link)) fs.unlinkSync(link)
    }
  }
}
