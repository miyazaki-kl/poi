import { createAction } from '@reduxjs/toolkit'

export type ResourceLogSource =
  | 'expedition'
  | 'quest'
  | 'supply'
  | 'repair'
  | 'construction'
  | 'development'
  | 'improvement'
  | 'scrapShip'
  | 'scrapItem'
  | 'airbase'
  | 'other'

export interface ResourceLogEntry {
  time: number
  /** For changes added up: when the first of them was seen */
  since?: number
  source: ResourceLogSource
  /** The expedition, quest or ship, as the game names it, or the fleet number */
  detail?: string
  /** Change of each material, in the order of info.resources */
  delta: number[]
}

export const createInfoResourceLogAddAction =
  createAction<ResourceLogEntry>('@@info.resourceLog@Add')

/** The log after joining in the entries of another PC */
export const createInfoResourceLogMergedAction = createAction<ResourceLogEntry[]>(
  '@@info.resourceLog@Merged',
)
