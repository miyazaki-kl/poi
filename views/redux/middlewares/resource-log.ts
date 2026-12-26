import type { Middleware, UnknownAction } from 'redux'

import type { ResourceLogSource } from '../actions/resource-log'
import type { RootState } from '../reducer-factory'

import {
  createAPIGetMemberMaterialResponseAction,
  createAPIPortPortResponseAction,
  createAPIReqAirCorpsSetPlaneResponseAction,
  createAPIReqAirCorpsSupplyResponseAction,
  createAPIReqHokyuChargeResponseAction,
  createAPIReqKousyouCreateitemResponseAction,
  createAPIReqKousyouCreateshipResponseAction,
  createAPIReqKousyouCreateShipSpeedChangeResponseAction,
  createAPIReqKousyouDestroyitem2ResponseAction,
  createAPIReqKousyouDestroyshipResponseAction,
  createAPIReqKousyouRemodelSlotResponseAction,
  createAPIReqMissionResultResponseAction,
  createAPIReqNyukyoSpeedchangeResponseAction,
  createAPIReqNyukyoStartResponseAction,
  createAPIReqQuestClearitemgetResponseAction,
  createInfoResourcesApplyDeltaAction,
} from '../actions'
import { createInfoResourceLogAddAction } from '../actions/resource-log'

interface Cause {
  source: ResourceLogSource
  detail?: string
}

/** Rewards, which the game shows only when it next sends the materials */
const rewardOf = (action: UnknownAction, state: RootState): Cause | undefined => {
  if (createAPIReqMissionResultResponseAction.match(action)) {
    const { body } = action.payload
    return Array.isArray(body.api_get_material)
      ? { source: 'expedition', detail: body.api_quest_name }
      : undefined
  }
  if (createAPIReqQuestClearitemgetResponseAction.match(action)) {
    const questId = Number(action.payload.postBody.api_quest_id)
    const quests = state.info?.quests
    const seen = quests?.activeQuests?.[questId] ?? quests?.questList?.[questId]
    return { source: 'quest', detail: seen?.detail?.api_title ?? `#${questId}` }
  }
  return undefined
}

const shipName = (state: RootState, id: number) =>
  state.const?.$ships?.[state.info?.ships?.[id]?.api_ship_id ?? 0]?.api_name

const fleetOf = (state: RootState, shipId: number) => {
  const index = state.info?.fleets?.findIndex((fleet) => fleet.api_ship.includes(shipId)) ?? -1
  return index < 0 ? undefined : String(index + 1)
}

/** What the action itself spends or gains */
const causeOf = (action: UnknownAction, state: RootState): Cause => {
  if (createAPIReqHokyuChargeResponseAction.match(action)) {
    const [first] = String(action.payload.postBody.api_id_items).split(',')
    return { source: 'supply', detail: fleetOf(state, Number(first)) }
  }
  if (createAPIReqNyukyoStartResponseAction.match(action)) {
    return {
      source: 'repair',
      detail: shipName(state, Number(action.payload.postBody.api_ship_id)),
    }
  }
  if (createAPIReqNyukyoSpeedchangeResponseAction.match(action)) {
    return { source: 'repair' }
  }
  if (
    createAPIReqKousyouCreateshipResponseAction.match(action) ||
    createAPIReqKousyouCreateShipSpeedChangeResponseAction.match(action)
  ) {
    return { source: 'construction' }
  }
  if (createAPIReqKousyouCreateitemResponseAction.match(action)) return { source: 'development' }
  if (createAPIReqKousyouRemodelSlotResponseAction.match(action)) return { source: 'improvement' }
  if (createAPIReqKousyouDestroyshipResponseAction.match(action)) return { source: 'scrapShip' }
  if (createAPIReqKousyouDestroyitem2ResponseAction.match(action)) return { source: 'scrapItem' }
  if (
    createAPIReqAirCorpsSetPlaneResponseAction.match(action) ||
    createAPIReqAirCorpsSupplyResponseAction.match(action)
  ) {
    return { source: 'airbase' }
  }
  return { source: 'other' }
}

const timeOf = (action: UnknownAction) => {
  const { payload } = action
  return typeof payload === 'object' &&
    payload !== null &&
    'time' in payload &&
    typeof payload.time === 'number'
    ? payload.time
    : Date.now()
}

/**
 * Records how each action changed info.resources. It has to come before the middleware which
 * derives costs, so that those are counted for the action that caused them.
 */
export const resourceLogMiddleware: Middleware<unknown, RootState> = (store) => {
  /** rewards waiting for the materials to be sent */
  let rewards: Cause[] = []

  return (next) => (action) => {
    // part of an action which is being measured already
    if (createInfoResourcesApplyDeltaAction.match(action)) return next(action)
    if (typeof action !== 'object' || action === null || !('type' in action)) return next(action)

    // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
    const current = action as UnknownAction
    const state = store.getState()
    const before = state.info?.resources
    const reward = rewardOf(current, state)
    if (reward) rewards.push(reward)
    let cause = causeOf(current, state)

    const result = next(action)

    const isSync =
      createAPIPortPortResponseAction.match(current) ||
      createAPIGetMemberMaterialResponseAction.match(current)
    if (isSync && rewards.length) {
      const details = rewards.map((r) => r.detail).filter(Boolean)
      cause = { source: rewards[0].source, detail: details.join(', ') }
      rewards = []
    }

    const after = store.getState().info?.resources
    // nothing to compare with before the materials are first known
    if (before?.length && after && after !== before) {
      const delta = after.map((value, i) => value - (before[i] ?? value))
      if (delta.some((value) => Number.isFinite(value) && value !== 0)) {
        store.dispatch(createInfoResourceLogAddAction({ time: timeOf(current), ...cause, delta }))
      }
    }
    return result
  }
}
