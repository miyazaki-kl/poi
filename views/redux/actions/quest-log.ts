import { createAction } from '@reduxjs/toolkit'

export interface QuestLogEntry {
  time: number
  questId: number
  /** The name as the game gives it */
  title: string
}

export const createInfoQuestLogAddAction = createAction<QuestLogEntry>('@@info.questLog@Add')

/** The log after joining in the entries of another PC */
export const createInfoQuestLogMergedAction =
  createAction<QuestLogEntry[]>('@@info.questLog@Merged')
