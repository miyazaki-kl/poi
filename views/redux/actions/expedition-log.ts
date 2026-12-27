import { createAction } from '@reduxjs/toolkit'

export interface ExpeditionLogEntry {
  time: number
  fleetId: number
  fleetName: string
  /** The untranslated name, a key of the `resources` namespace */
  missionName: string
  /** api_clear_result: 0 failed, 1 success, 2 great success */
  result: number
}

export const createInfoExpeditionLogAddAction = createAction<ExpeditionLogEntry>(
  '@@info.expeditionLog@Add',
)

/** The log after joining in the entries of another PC */
export const createInfoExpeditionLogMergedAction = createAction<ExpeditionLogEntry[]>(
  '@@info.expeditionLog@Merged',
)
