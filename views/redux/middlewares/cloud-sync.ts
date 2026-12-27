import type { Middleware } from 'redux'

import { isMain } from 'views/env'
import { markCloudQuestsChanged, startCloudSync } from 'views/services/cloud-sync'

import type { RootState } from '../reducer-factory'

import {
  createAPIGetMemberQuestlistResponseAction,
  createAPIGetMemberRequireInfoAction,
  createAPIReqQuestClearitemgetResponseAction,
  createInfoQuestsApplyProgressAction,
} from '../actions'

/** Fetches the shared data when the admiral logs in, and notes what play changes. */
export const cloudSyncMiddleware: Middleware<unknown, RootState> =
  (store) => (next) => (action) => {
    const before = store.getState().info?.quests
    const result = next(action)
    if (!isMain || window.isSafeMode) return result

    if (createAPIGetMemberRequireInfoAction.match(action)) {
      const memberId = action.payload.body.api_basic?.api_member_id
      if (memberId != null) startCloudSync(store, String(memberId))
    } else if (
      createAPIGetMemberQuestlistResponseAction.match(action) ||
      createAPIReqQuestClearitemgetResponseAction.match(action) ||
      createInfoQuestsApplyProgressAction.match(action)
    ) {
      const { info } = store.getState()
      const memberId = info.basic.api_member_id
      const changed =
        info.quests.records !== before.records || info.quests.activeQuests !== before.activeQuests
      if (memberId != null && changed) markCloudQuestsChanged(String(memberId))
    }
    return result
  }
