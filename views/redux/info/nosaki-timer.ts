import { createSlice } from '@reduxjs/toolkit'

import { createInfoNosakiTimerSetAction } from '../actions/nosaki-timer'

export interface NosakiTimerState {
  since: number
}

const nosakiTimerSlice = createSlice({
  name: 'nosakiTimer',
  initialState: { since: 0 } as NosakiTimerState,
  reducers: {},
  extraReducers: (builder) => {
    builder.addCase(createInfoNosakiTimerSetAction, (_state, { payload }) => payload)
  },
})

export const reducer = nosakiTimerSlice.reducer
