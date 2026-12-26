import { describe, expect, it } from 'vitest'

import { createInfoExpeditionLogAddAction } from '../../actions/expedition-log'
import { EXPEDITION_LOG_LIMIT, reducer } from '../expedition-log'

const entry = (time: number) => ({
  time,
  fleetId: 2,
  fleetName: '第2艦隊',
  missionName: '長距離練習航海',
  result: 1,
})

describe('expedition log reducer', () => {
  it('keeps the newest entries first, up to the limit', () => {
    let state = reducer(undefined, { type: '@@INIT' })
    for (let time = 0; time <= EXPEDITION_LOG_LIMIT; time++) {
      state = reducer(state, createInfoExpeditionLogAddAction(entry(time)))
    }

    expect(state).toHaveLength(EXPEDITION_LOG_LIMIT)
    expect(state[0]).toEqual(entry(EXPEDITION_LOG_LIMIT))
    expect(state.at(-1)).toEqual(entry(1))
  })
})
