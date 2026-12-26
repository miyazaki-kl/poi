import type { Middleware } from 'redux'

import type { RootState } from '../reducer-factory'

import { createAPIReqQuestClearitemgetResponseAction } from '../actions'
import { createInfoQuestLogAddAction } from '../actions/quest-log'

/**
 * The claim request only names the quest by number, so the name comes from
 * info.quests, before the claim removes the quest from it.
 */
export const questLogMiddleware: Middleware<unknown, RootState> = (store) => (next) => (action) => {
  if (!createAPIReqQuestClearitemgetResponseAction.match(action)) return next(action)

  const { postBody, time } = action.payload
  const questId = Number(postBody.api_quest_id)
  const quests = store.getState().info?.quests
  const seen = quests?.activeQuests?.[questId] ?? quests?.questList?.[questId]
  const result = next(action)
  store.dispatch(
    createInfoQuestLogAddAction({ time, questId, title: seen?.detail?.api_title ?? `#${questId}` }),
  )
  return result
}
