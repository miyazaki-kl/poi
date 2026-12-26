import type { Middleware } from 'redux'

import type { RootState } from '../reducer-factory'

import { createAPIReqMissionResultResponseAction } from '../actions'
import { createInfoExpeditionLogAddAction } from '../actions/expedition-log'

/**
 * The mission result response names the expedition but not the fleet, so the fleet
 * comes from the request and its name from info.fleets.
 */
export const expeditionLogMiddleware: Middleware<unknown, RootState> =
  (store) => (next) => (action) => {
    const result = next(action)
    if (createAPIReqMissionResultResponseAction.match(action)) {
      const { body, postBody, time } = action.payload
      const fleetId = Number(postBody.api_deck_id)
      store.dispatch(
        createInfoExpeditionLogAddAction({
          time,
          fleetId,
          fleetName: store.getState().info?.fleets?.[fleetId - 1]?.api_name ?? '',
          missionName: body.api_quest_name,
          result: body.api_clear_result,
        }),
      )
    }
    return result
  }
