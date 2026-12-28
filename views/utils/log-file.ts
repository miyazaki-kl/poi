import { appendFile, ensureDir } from 'fs-extra'
import { join } from 'path'

/** Where the logs are written, undefined outside the app */
export const getLogDirectory = () => {
  const root = window.config?.get('poi.misc.storageRoot', '') || window.APPDATA_PATH
  return root ? join(root, 'logs') : undefined
}

/** Adds one line to the named log. A log that cannot be written is only reported. */
export const appendLogLine = async (name: 'expedition' | 'quest' | 'resource', line: string) => {
  const directory = getLogDirectory()
  if (!directory) return
  try {
    await ensureDir(directory)
    await appendFile(join(directory, `${name}.log`), `${line}\r\n`)
  } catch (error) {
    console.warn(error)
  }
}
