import type { Middleware } from 'redux'

import type { RootState } from '../reducer-factory'

import { createAPIPortPortResponseAction, createAPIReqHenseiChangeResponseAction } from '../actions'
import { createInfoNosakiTimerSetAction } from '../actions/nosaki-timer'

export const NOSAKI_TIMER_INTERVAL = 15 * 60 * 1000

// 野埼 and 野埼改, by api_ship_id
const NOSAKI_IDS = [996, 1002]

const isNosaki = (state: RootState, shipId: number): boolean =>
  NOSAKI_IDS.includes(state.info?.ships?.[shipId]?.api_ship_id ?? -1)

/** 野埼 feeds her fleet only as its flagship or second ship */
const findNosaki = (state: RootState, fleetIndex: number): number | undefined =>
  state.info?.fleets?.[fleetIndex]?.api_ship?.slice(0, 2).find((id) => isNosaki(state, id))

const isPlaced = (state: RootState): boolean =>
  (state.info?.fleets ?? []).some((_fleet, i) => findNosaki(state, i) != null)

const canSupplyFleet = (state: RootState, fleetIndex: number): boolean => {
  const shipId = findNosaki(state, fleetIndex)
  if (shipId == null) return false
  const ship = state.info?.ships?.[shipId]
  const $ship = state.const?.$ships?.[ship?.api_ship_id ?? -1]
  if (!ship || !$ship) return false
  if (state.info?.fleets?.[fleetIndex]?.api_mission?.[0]) return false
  if (state.info?.repairs?.some((dock) => dock?.api_ship_id === shipId)) return false
  // 小破 or worse, orange fatigue or missing supplies stop her
  if ((ship.api_nowhp ?? 0) * 4 <= (ship.api_maxhp ?? 0) * 3) return false
  if ((ship.api_cond ?? 0) < 30) return false
  return (
    (ship.api_fuel ?? 0) >= ($ship.api_fuel_max ?? 0) &&
    (ship.api_bull ?? 0) >= ($ship.api_bull_max ?? 0)
  )
}

/** Whether any fleet has a 野埼 able to feed it right now */
export const canNosakiSupply = (state: RootState): boolean =>
  (state.info?.fleets ?? []).some((_fleet, i) => canSupplyFleet(state, i))

/**
 * The game keeps one timer for all fleets and never reports it, so it is followed
 * from the responses that restart it:
 * - back at port, it starts, or restarts once 15 minutes have passed
 * - putting a ship into a fleet with 野埼 in the first two slots restarts it;
 *   removing ships and loading a preset do not
 */
export const nosakiTimerMiddleware: Middleware<unknown, RootState> =
  (store) => (next) => (action) => {
    const before = store.getState()
    const result = next(action)
    const state = store.getState()
    const since = state.info?.nosakiTimer?.since ?? 0
    const restart = (time: number) =>
      store.dispatch(createInfoNosakiTimerSetAction({ since: time }))

    if (createAPIPortPortResponseAction.match(action)) {
      const { time } = action.payload
      if (!since || time - since >= NOSAKI_TIMER_INTERVAL) {
        const next = isPlaced(state) ? time : 0
        if (next !== since) restart(next)
      }
    } else if (createAPIReqHenseiChangeResponseAction.match(action)) {
      const { postBody, time } = action.payload
      const shipId = Number(postBody.api_ship_id)
      // negative ids take ships out
      if (shipId >= 0) {
        const source =
          before.info?.fleets?.findIndex((fleet) => fleet?.api_ship?.includes(shipId)) ?? -1
        const touched = [Number(postBody.api_id) - 1, source].some((i) =>
          [before, state].some((s) => findNosaki(s, i) != null),
        )
        if (touched) restart(time)
      }
    }
    return result
  }
