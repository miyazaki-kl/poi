import { createSlice } from '@reduxjs/toolkit'

import type { ExpeditionLogEntry } from '../actions/expedition-log'

import {
  createInfoExpeditionLogAddAction,
  createInfoExpeditionLogMergedAction,
} from '../actions/expedition-log'

export type ExpeditionLogState = ExpeditionLogEntry[]

export const EXPEDITION_LOG_LIMIT = 100

/** Finished expeditions, newest first. */
const expeditionLogSlice = createSlice({
  name: 'expeditionLog',
  initialState: [] as ExpeditionLogState,
  reducers: {},
  extraReducers: (builder) => {
    builder.addCase(createInfoExpeditionLogMergedAction, (_state, { payload }) => payload)
    builder.addCase(createInfoExpeditionLogAddAction, (state, { payload }) =>
      [payload, ...state].slice(0, EXPEDITION_LOG_LIMIT),
    )
  },
})

export const reducer = expeditionLogSlice.reducer
