import type { Middleware } from 'redux'

import { isMain } from 'views/env'
import { recordResourceHistory } from 'views/services/resource-history'

import type { RootState } from '../reducer-factory'

import {
  createAPIGetMemberMaterialResponseAction,
  createAPIPortPortResponseAction,
} from '../actions'

/**
 * Keeps the daily resource history. Only game responses count: amounts restored from
 * the store cache may be days old.
 */
export const resourceHistoryMiddleware: Middleware<unknown, RootState> =
  (store) => (next) => (action) => {
    const before = store.getState().info?.resources
    const result = next(action)
    const { info } = store.getState()
    const memberId = info?.basic?.api_member_id
    // a visit to the home port counts even when nothing has changed, to open the day
    const reported =
      createAPIPortPortResponseAction.match(action) ||
      createAPIGetMemberMaterialResponseAction.match(action)
    if (isMain && memberId && info.resources?.length && (reported || info.resources !== before)) {
      recordResourceHistory(String(memberId), info.resources, Date.now())
    }
    return result
  }
