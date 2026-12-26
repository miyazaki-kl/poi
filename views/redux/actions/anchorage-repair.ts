import { createAction } from '@reduxjs/toolkit'

/** `since` is when the anchorage repair timer last restarted, 0 while it is not running */
export const createInfoAnchorageRepairSetAction = createAction<{ since: number }>(
  '@@info.anchorageRepair@Set',
)
