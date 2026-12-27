import { createSlice } from '@reduxjs/toolkit'

import type { QuestLogEntry } from '../actions/quest-log'

import { createInfoQuestLogAddAction, createInfoQuestLogMergedAction } from '../actions/quest-log'

export type QuestLogState = QuestLogEntry[]

export const QUEST_LOG_LIMIT = 200

/** Claimed quests, newest first. */
const questLogSlice = createSlice({
  name: 'questLog',
  initialState: [] as QuestLogState,
  reducers: {},
  extraReducers: (builder) => {
    builder.addCase(createInfoQuestLogMergedAction, (_state, { payload }) => payload)
    builder.addCase(createInfoQuestLogAddAction, (state, { payload }) =>
      [payload, ...state].slice(0, QUEST_LOG_LIMIT),
    )
  },
})

export const reducer = questLogSlice.reducer
