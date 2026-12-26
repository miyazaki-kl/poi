import { describe, expect, it, vi } from 'vitest'

import { createAPIReqQuestClearitemgetResponseAction } from '../../actions'
import { createInfoQuestLogAddAction } from '../../actions/quest-log'
import { QUEST_LOG_LIMIT, reducer } from '../../info/quest-log'
import { questLogMiddleware } from '../quest-log'

const claim = (questId: string) =>
  createAPIReqQuestClearitemgetResponseAction({
    method: 'POST',
    path: '/kcsapi/api_req_quest/clearitemget',
    // @ts-expect-error the middleware does not read the body
    body: {},
    postBody: { api_verno: '1', api_quest_id: questId },
    time: 1000,
  })

const run = (quests: object, action: ReturnType<typeof claim>) => {
  const dispatch = vi.fn()
  // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
  questLogMiddleware({ dispatch, getState: () => ({ info: { quests } }) as never })(
    (passed) => passed,
  )(action)
  return dispatch
}

describe('quest log', () => {
  it('logs a claimed quest by its name', () => {
    const quests = { activeQuests: { 201: { detail: { api_title: '敵艦隊を撃破せよ！' } } } }

    expect(run(quests, claim('201'))).toHaveBeenCalledExactlyOnceWith(
      createInfoQuestLogAddAction({ time: 1000, questId: 201, title: '敵艦隊を撃破せよ！' }),
    )
  })

  it('logs the number of a quest it has not seen', () => {
    expect(run({}, claim('999'))).toHaveBeenCalledExactlyOnceWith(
      createInfoQuestLogAddAction({ time: 1000, questId: 999, title: '#999' }),
    )
  })

  it('keeps the newest entries first, up to the limit', () => {
    let state = reducer(undefined, { type: '@@INIT' })
    for (let i = 0; i <= QUEST_LOG_LIMIT; i++) {
      state = reducer(state, createInfoQuestLogAddAction({ time: i, questId: i, title: `${i}` }))
    }

    expect(state).toHaveLength(QUEST_LOG_LIMIT)
    expect(state[0].questId).toBe(QUEST_LOG_LIMIT)
  })
})
