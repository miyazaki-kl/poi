import { createAction } from '@reduxjs/toolkit'

/** `since` is when 野埼's supply timer last restarted, 0 while it is not running */
export const createInfoNosakiTimerSetAction = createAction<{ since: number }>(
  '@@info.nosakiTimer@Set',
)
