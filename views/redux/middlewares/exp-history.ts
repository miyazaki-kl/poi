import type { Middleware } from 'redux'

import { isMain } from 'views/env'
import { recordExpHistory } from 'views/services/exp-history'

import type { RootState } from '../reducer-factory'

import { createAPIPortPortResponseAction } from '../actions'

/**
 * Keeps the daily experience record. Only the home port counts: it reports every ship at
 * once, and totals restored from the store cache may be days old.
 */
export const expHistoryMiddleware: Middleware<unknown, RootState> =
  (store) => (next) => (action) => {
    const result = next(action)
    if (isMain && createAPIPortPortResponseAction.match(action)) {
      const { info } = store.getState()
      const memberId = info?.basic?.api_member_id
      const admiral = info?.basic?.api_experience
      if (memberId && admiral != null) {
        recordExpHistory(
          String(memberId),
          {
            admiral,
            ships: Object.values(info.ships ?? {}).map((ship) => ({
              id: ship.api_id,
              shipId: ship.api_ship_id ?? 0,
              exp: ship.api_exp?.[0] ?? 0,
              locked: !!ship.api_locked,
            })),
          },
          Date.now(),
        )
      }
    }
    return result
  }
