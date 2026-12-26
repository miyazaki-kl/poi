import { createAction } from '@reduxjs/toolkit'

export interface QuestLogEntry {
  time: number
  questId: number
  /** The name as the game gives it */
  title: string
}

export const createInfoQuestLogAddAction = createAction<QuestLogEntry>('@@info.questLog@Add')
