import { createSlice } from '@reduxjs/toolkit'

import type { ResourceLogEntry } from '../actions/resource-log'

import {
  createInfoResourceLogAddAction,
  createInfoResourceLogMergedAction,
} from '../actions/resource-log'

export interface ResourceLogState {
  /** newest first */
  entries: ResourceLogEntry[]
  /** the change last recorded, before it is added up with others */
  latest?: ResourceLogEntry
}

export const RESOURCE_LOG_LIMIT = 300

const initialState: ResourceLogState = { entries: [] }

/** Changes of the materials. Those of no known cause are added up while nothing comes between. */
const resourceLogSlice = createSlice({
  name: 'resourceLog',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder.addCase(createInfoResourceLogMergedAction, ({ latest }, { payload }) => ({
      latest,
      entries: payload,
    }))
    builder.addCase(createInfoResourceLogAddAction, ({ entries }, { payload }) => {
      const [head, ...rest] = entries
      if (payload.source !== 'other' || head?.source !== 'other') {
        return { latest: payload, entries: [payload, ...entries].slice(0, RESOURCE_LOG_LIMIT) }
      }
      const delta = payload.delta.map((value, i) => value + (head.delta[i] ?? 0))
      return {
        latest: payload,
        entries: delta.some((value) => value !== 0)
          ? [{ ...payload, delta, since: head.since ?? head.time }, ...rest]
          : rest,
      }
    })
  },
})

export const reducer = resourceLogSlice.reducer
