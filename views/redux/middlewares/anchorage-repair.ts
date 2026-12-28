import type { Middleware } from 'redux'

import type { RootState } from '../reducer-factory'

import {
  createAPIPortPortResponseAction,
  createAPIReqHenseiChangeResponseAction,
  createAPIReqMissionStartResponseAction,
} from '../actions'
import { createInfoAnchorageRepairSetAction } from '../actions/anchorage-repair'

export const ANCHORAGE_REPAIR_INTERVAL = 20 * 60 * 1000

// 明石, 明石改 and 朝日改, by api_ship_id
const AKASHI_IDS = [182, 187]
const ASAHI_KAI_ID = 958
/** 艦艇修理施設, by api_slotitem_id; 朝日改 cannot repair without one */
const REPAIR_FACILITY_ID = 86

const isRepairShip = (state: RootState, shipId: number): boolean => {
  const mstId = state.info?.ships?.[shipId]?.api_ship_id ?? -1
  return AKASHI_IDS.includes(mstId) || mstId === ASAHI_KAI_ID
}

/** Whether the fleet's flagship can run an anchorage repair right now */
export const canAnchorageRepair = (state: RootState, fleetIndex: number): boolean => {
  const fleet = state.info?.fleets?.[fleetIndex]
  const shipId = fleet?.api_ship?.[0] ?? -1
  const ship = state.info?.ships?.[shipId]
  if (!fleet || !ship || !isRepairShip(state, shipId)) return false
  if (fleet.api_mission?.[0]) return false
  if (state.info?.repairs?.some((dock) => dock?.api_ship_id === shipId)) return false
  // 中破 or worse stops the repair
  if ((ship.api_nowhp ?? 0) * 2 <= (ship.api_maxhp ?? 0)) return false
  return (
    ship.api_ship_id !== ASAHI_KAI_ID ||
    (ship.api_slot ?? []).some(
      (id) => state.info?.equips?.[id]?.api_slotitem_id === REPAIR_FACILITY_ID,
    )
  )
}

/**
 * The game keeps one repair timer for all fleets and never reports it, so it is
 * followed from the responses that restart it:
 * - back at port, it starts, or restarts once 20 minutes have healed the ships
 * - changing a fleet led by a repair ship restarts it; loading a preset does not
 * - sending a repair ship on an expedition restarts or stops it
 */
const canAnyRepair = (state: RootState, except?: number): boolean =>
  (state.info?.fleets ?? []).some((_fleet, i) => i !== except && canAnchorageRepair(state, i))

export const anchorageRepairMiddleware: Middleware<unknown, RootState> =
  (store) => (next) => (action) => {
    const before = store.getState()
    const result = next(action)
    const state = store.getState()
    const since = state.info?.anchorageRepair?.since ?? 0
    const restart = (time: number) =>
      store.dispatch(createInfoAnchorageRepairSetAction({ since: time }))

    if (createAPIPortPortResponseAction.match(action)) {
      const { time } = action.payload
      if (canAnyRepair(state) && (!since || time - since >= ANCHORAGE_REPAIR_INTERVAL)) {
        restart(time)
      }
    } else if (createAPIReqHenseiChangeResponseAction.match(action)) {
      const { postBody, time } = action.payload
      const shipId = Number(postBody.api_ship_id)
      const source =
        before.info?.fleets?.findIndex((fleet) => fleet?.api_ship?.includes(shipId)) ?? -1
      // the flagship may be what was just moved away, so both sides of the change count
      const touched = [Number(postBody.api_id) - 1, source].some((i) =>
        [before, state].some((s) => isRepairShip(s, s.info?.fleets?.[i]?.api_ship?.[0] ?? -1)),
      )
      if (touched) restart(time)
    } else if (createAPIReqMissionStartResponseAction.match(action)) {
      const { postBody, time } = action.payload
      const fleetIndex = Number(postBody.api_deck_id) - 1
      const leader = before.info?.fleets?.[fleetIndex]?.api_ship?.[0] ?? -1
      if (isRepairShip(before, leader)) {
        restart(canAnyRepair(before, fleetIndex) ? time : 0)
      }
    }
    return result
  }
