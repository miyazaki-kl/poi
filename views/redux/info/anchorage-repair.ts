import { createSlice } from '@reduxjs/toolkit'

import { createInfoAnchorageRepairSetAction } from '../actions/anchorage-repair'

export interface AnchorageRepairState {
  since: number
}

const anchorageRepairSlice = createSlice({
  name: 'anchorageRepair',
  initialState: { since: 0 } as AnchorageRepairState,
  reducers: {},
  extraReducers: (builder) => {
    builder.addCase(createInfoAnchorageRepairSetAction, (_state, { payload }) => payload)
  },
})

export const reducer = anchorageRepairSlice.reducer
