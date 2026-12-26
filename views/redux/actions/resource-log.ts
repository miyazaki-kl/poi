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
  source: ResourceLogSource
  /** The expedition, quest or ship, as the game names it, or the fleet number */
  detail?: string
  /** Change of each material, in the order of info.resources */
  delta: number[]
}

export const createInfoResourceLogAddAction =
  createAction<ResourceLogEntry>('@@info.resourceLog@Add')
