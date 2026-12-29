import type { Middleware } from 'redux'

import { isMain } from 'views/env'
import {
  markCloudCsvChanged,
  markCloudLogsChanged,
  markCloudQuestsChanged,
  startCloudSync,
} from 'views/services/cloud-sync'

import type { RootState } from '../reducer-factory'

import {
  createAPIGetMemberQuestlistResponseAction,
  createAPIGetMemberRequireInfoAction,
  createAPIPortPortResponseAction,
  createAPIReqQuestClearitemgetResponseAction,
  createInfoQuestsApplyProgressAction,
} from '../actions'
import { createInfoExpeditionLogAddAction } from '../actions/expedition-log'
import { createInfoQuestLogAddAction } from '../actions/quest-log'
import { createInfoResourceLogAddAction } from '../actions/resource-log'

/** Fetches the shared data when the admiral logs in, and notes what play changes. */
export const cloudSyncMiddleware: Middleware<unknown, RootState> =
  (store) => (next) => (action) => {
    const before = store.getState().info?.quests
    const result = next(action)
    if (!isMain || window.isSafeMode) return result

    // the home port reports ships and items, the quest screen the quests
    if (
      createAPIPortPortResponseAction.match(action) ||
      createAPIGetMemberQuestlistResponseAction.match(action)
    ) {
      markCloudCsvChanged()
    }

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
    } else if (
      createInfoQuestLogAddAction.match(action) ||
      createInfoResourceLogAddAction.match(action) ||
      createInfoExpeditionLogAddAction.match(action)
    ) {
      markCloudLogsChanged()
    }
    return result
  }
