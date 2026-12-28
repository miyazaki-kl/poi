import type { Dispatch, MiddlewareAPI, UnknownAction } from 'redux'

import { describe, expect, it } from 'vitest'

import type { RootState } from '../../reducer-factory'

import {
  createAPIPortPortResponseAction,
  createAPIReqHenseiChangeResponseAction,
} from '../../actions'
import { reducer as anchorageRepair } from '../../info/anchorage-repair'
import {
  ANCHORAGE_REPAIR_INTERVAL,
  anchorageRepairMiddleware,
  canAnchorageRepair,
} from '../anchorage-repair'

const AKASHI_KAI = 187
const DESTROYER = 1

const makeStore = (first: number, second: number, flagshipHp = 45) => {
  const info = {
    fleets: [
      { api_ship: [first], api_mission: [0, 0, 0, 0] },
      { api_ship: [second], api_mission: [0, 0, 0, 0] },
    ],
    ships: {
      1: { api_ship_id: AKASHI_KAI, api_nowhp: flagshipHp, api_maxhp: 45, api_slot: [] },
      2: { api_ship_id: DESTROYER, api_nowhp: 30, api_maxhp: 30, api_slot: [] },
    },
    repairs: [],
    equips: {},
  }
  let timer = anchorageRepair(undefined, { type: '@@INIT' })
  const store: MiddlewareAPI<Dispatch<UnknownAction>, RootState> = {
    // @ts-expect-error minimal fixture: only these parts of info are read by this middleware
    getState: () => ({ info: { ...info, anchorageRepair: timer } }),
    dispatch: (action) => {
      timer = anchorageRepair(timer, action)
      return action
    },
  }
  const run = anchorageRepairMiddleware(store)((action) => action)
  return {
    dispatch: (action: UnknownAction) => run(action),
    getState: store.getState,
  }
}

// the middleware only reads the time and the request of a response
const port = (time: number) => ({ type: createAPIPortPortResponseAction.type, payload: { time } })
const change = (time: number, fleet: number, shipId: number) => ({
  type: createAPIReqHenseiChangeResponseAction.type,
  payload: { time, postBody: { api_id: String(fleet), api_ship_id: String(shipId) } },
})

const since = (store: ReturnType<typeof makeStore>) => store.getState().info?.anchorageRepair?.since

describe('anchorage repair middleware', () => {
  it('starts at port and restarts only after 20 minutes', () => {
    const store = makeStore(1, 2)
    store.dispatch(port(1000))
    expect(since(store)).toBe(1000)
    store.dispatch(port(2000))
    expect(since(store)).toBe(1000)
    store.dispatch(port(1000 + ANCHORAGE_REPAIR_INTERVAL))
    expect(since(store)).toBe(1000 + ANCHORAGE_REPAIR_INTERVAL)
  })

  it('starts for a repair ship leading the second fleet', () => {
    const store = makeStore(2, 1)
    store.dispatch(port(1000))
    expect(since(store)).toBe(1000)
    expect(canAnchorageRepair(store.getState(), 0)).toBe(false)
    expect(canAnchorageRepair(store.getState(), 1)).toBe(true)
  })

  it('does not start while the flagship is moderately damaged', () => {
    const store = makeStore(1, 2, 22)
    store.dispatch(port(1000))
    expect(since(store)).toBe(0)
    expect(canAnchorageRepair(store.getState(), 0)).toBe(false)
  })

  it('restarts when a fleet led by a repair ship changes', () => {
    const store = makeStore(1, 2)
    store.dispatch(port(1000))
    store.dispatch(change(5000, 1, 2))
    expect(since(store)).toBe(5000)
  })
})
