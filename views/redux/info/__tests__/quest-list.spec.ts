import {
  createAPIGetMemberQuestlistResponseAction,
  createAPIReqQuestClearitemgetResponseAction,
} from 'views/redux/actions'
import { describe, expect, it, vi } from 'vitest'

import { reducer } from '../quests'

vi.mock('../quests/cson', () => ({
  loadCSON: () => ({ parseCSONFile: () => ({}), stringify: JSON.stringify }),
}))

const quest = (api_no: number, api_state: number) => ({
  api_bonus_flag: 1,
  api_category: 2,
  api_detail: 'detail',
  api_get_material: [0, 0, 0, 0],
  api_invalid_flag: 0,
  api_no,
  api_progress_flag: 0,
  api_state,
  api_title: 'title',
  api_type: 1,
  api_voice_id: 0,
})

const questlist = createAPIGetMemberQuestlistResponseAction({
  method: 'POST',
  path: '/kcsapi/api_get_member/questlist',
  body: {
    api_completed_kind: 0,
    api_count: 2,
    api_exec_count: 1,
    api_exec_type: 0,
    api_list: [quest(201, 1), quest(202, 3), -1],
  },
  postBody: { api_verno: '1', api_tab_id: '0' },
  time: 0,
})

describe('quest list', () => {
  it('keeps every listed quest, accepted or not', () => {
    const state = reducer(undefined, questlist)
    expect(Object.keys(state.questList ?? {})).toEqual(['201', '202'])
    expect(Object.keys(state.activeQuests)).toEqual(['202'])
  })

  it('marks a quest whose reward was claimed', () => {
    const claim = createAPIReqQuestClearitemgetResponseAction({
      method: 'POST',
      path: '/kcsapi/api_req_quest/clearitemget',
      body: { api_bounus: [], api_bounus_count: 0, api_material: [0, 0, 0, 0] },
      postBody: { api_verno: '1', api_quest_id: '202' },
      time: 0,
    })
    const state = reducer(reducer(undefined, questlist), claim)
    expect(state.questList?.[202]?.claimed).toBe(true)
    expect(state.questList?.[201]?.claimed).toBeUndefined()
  })

  it('remembers what the "all" tab listed', () => {
    expect(reducer(undefined, questlist).fullList?.ids).toEqual([201, 202])
  })
})
