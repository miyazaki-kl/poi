import { describe, expect, it, vi } from 'vitest'

import { createAPIReqMissionResultResponseAction } from '../../actions'
import { createInfoExpeditionLogAddAction } from '../../actions/expedition-log'
import fixture from '../../info/__tests__/__fixtures__/api_req_mission_result_success.json'
import { expeditionLogMiddleware } from '../expedition-log'

describe('expedition log middleware', () => {
  it('logs the result under the fleet the request names', () => {
    const fleets = [{ api_name: '第1艦隊' }, { api_name: '遠征隊' }]
    const dispatch = vi.fn()
    const action = createAPIReqMissionResultResponseAction({
      ...fixture,
      postBody: { api_verno: '1', api_deck_id: '2' },
      time: 1000,
    })

    // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
    expeditionLogMiddleware({ dispatch, getState: () => ({ info: { fleets } }) as never })(
      (passed) => passed,
    )(action)

    expect(dispatch).toHaveBeenCalledExactlyOnceWith(
      createInfoExpeditionLogAddAction({
        time: 1000,
        fleetId: 2,
        fleetName: '遠征隊',
        missionName: '長距離練習航海',
        result: 1,
      }),
    )
  })
})
