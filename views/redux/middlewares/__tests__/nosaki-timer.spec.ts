import type { Dispatch, MiddlewareAPI, UnknownAction } from 'redux'

import { describe, expect, it } from 'vitest'

import type { RootState } from '../../reducer-factory'

import {
  createAPIPortPortResponseAction,
  createAPIReqHenseiChangeResponseAction,
} from '../../actions'
import { reducer as nosakiTimer } from '../../info/nosaki-timer'
import { canNosakiSupply, NOSAKI_TIMER_INTERVAL, nosakiTimerMiddleware } from '../nosaki-timer'

const NOSAKI_KAI = 1002
const DESTROYER = 1

const makeStore = (first: number[], second: number[], nosaki: Record<string, number> = {}) => {
  const info = {
    fleets: [
      { api_ship: first, api_mission: [0, 0, 0, 0] },
      { api_ship: second, api_mission: [0, 0, 0, 0] },
    ],
    ships: {
      1: {
        api_ship_id: NOSAKI_KAI,
        api_nowhp: 38,
        api_maxhp: 38,
        api_cond: 49,
        api_fuel: 10,
        api_bull: 10,
        ...nosaki,
      },
      2: { api_ship_id: DESTROYER },
      3: { api_ship_id: DESTROYER },
    },
    repairs: [],
  }
  const $ships = { [NOSAKI_KAI]: { api_fuel_max: 10, api_bull_max: 10 } }
  let timer = nosakiTimer(undefined, { type: '@@INIT' })
  const store: MiddlewareAPI<Dispatch<UnknownAction>, RootState> = {
    // @ts-expect-error minimal fixture: only these parts of the state are read by this middleware
    getState: () => ({ const: { $ships }, info: { ...info, nosakiTimer: timer } }),
    dispatch: (action) => {
      timer = nosakiTimer(timer, action)
      return action
    },
  }
  const run = nosakiTimerMiddleware(store)((action) => action)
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

const since = (store: ReturnType<typeof makeStore>) => store.getState().info?.nosakiTimer?.since

describe('nosaki timer middleware', () => {
  it('starts at port and restarts only after 15 minutes', () => {
    const store = makeStore([2, 1], [3])
    store.dispatch(port(1000))
    expect(since(store)).toBe(1000)
    store.dispatch(port(2000))
    expect(since(store)).toBe(1000)
    store.dispatch(port(1000 + NOSAKI_TIMER_INTERVAL))
    expect(since(store)).toBe(1000 + NOSAKI_TIMER_INTERVAL)
  })

  it('works from any fleet, but not from the third slot', () => {
    const other = makeStore([2], [1])
    other.dispatch(port(1000))
    expect(since(other)).toBe(1000)
    const third = makeStore([2, 3, 1], [])
    third.dispatch(port(1000))
    expect(since(third)).toBe(0)
  })

  it('restarts when a ship is put into her fleet, not when one is removed', () => {
    const store = makeStore([1, 2], [3])
    store.dispatch(port(1000))
    store.dispatch(change(3000, 1, -1))
    expect(since(store)).toBe(1000)
    store.dispatch(change(5000, 1, 3))
    expect(since(store)).toBe(5000)
  })

  it.each([
    ['lightly damaged', { api_nowhp: 28 }],
    ['orange fatigued', { api_cond: 29 }],
    ['short of supplies', { api_fuel: 9 }],
  ])('cannot supply while %s', (_case, nosaki) => {
    expect(canNosakiSupply(makeStore([1], [], nosaki).getState(), 0)).toBe(false)
    expect(canNosakiSupply(makeStore([1], []).getState(), 0)).toBe(true)
  })

  it('supplies only the fleet she is in', () => {
    const state = makeStore([2], [1]).getState()
    expect(canNosakiSupply(state, 0)).toBe(false)
    expect(canNosakiSupply(state, 1)).toBe(true)
  })
})
