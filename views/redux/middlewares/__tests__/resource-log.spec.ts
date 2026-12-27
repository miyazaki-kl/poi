import { applyMiddleware, combineReducers, createStore } from 'redux'
import { describe, expect, it } from 'vitest'

import {
  createAPIGetMemberMaterialResponseAction,
  createAPIReqHokyuChargeResponseAction,
  createAPIReqMissionResultResponseAction,
  createAPIReqNyukyoStartResponseAction,
} from '../../actions'
import { createInfoResourceLogAddAction } from '../../actions/resource-log'
import { reducer as resourceLog, RESOURCE_LOG_LIMIT } from '../../info/resource-log'
import { reducer as resources } from '../../info/resources'
import { resourceLogMiddleware } from '../resource-log'
import { resourcesCrossSliceMiddleware } from '../resources-cross-slice'

const START = [1000, 1000, 1000, 1000, 10, 10, 10, 10]

const createTestStore = (materials: number[] = START) => {
  const fleets = [{ api_ship: [1] }, { api_ship: [2] }]
  const ships = { 2: { api_ship_id: 9, api_ndock_item: [30, 60] } }
  const $ships = { 9: { api_name: '吹雪' } }
  return createStore(
    combineReducers({
      info: combineReducers({
        resources,
        resourceLog,
        fleets: (state = fleets) => state,
        ships: (state = ships) => state,
      }),
      const: (state = { $ships }) => state,
    }),
    { info: { resources: materials } },
    applyMiddleware(resourceLogMiddleware, resourcesCrossSliceMiddleware),
  )
}

const material = (values: number[], time = 2000) =>
  createAPIGetMemberMaterialResponseAction({
    method: 'POST',
    path: '/kcsapi/api_get_member/material',
    // @ts-expect-error only the values are read
    body: values.map((api_value) => ({ api_value })),
    postBody: { api_verno: '1' },
    time,
  })

const charge = createAPIReqHokyuChargeResponseAction({
  method: 'POST',
  path: '/kcsapi/api_req_hokyu/charge',
  // @ts-expect-error only the materials are read
  body: { api_material: [900, 800, 1000, 1000] },
  // @ts-expect-error only the ship ids are read
  postBody: { api_id_items: '2' },
  time: 1000,
})

const entriesOf = (store: ReturnType<typeof createTestStore>) =>
  store.getState().info.resourceLog.entries

describe('resource log', () => {
  it('records what supplying a fleet spent', () => {
    const store = createTestStore()
    store.dispatch(charge)

    expect(entriesOf(store)).toEqual([
      { time: 1000, source: 'supply', detail: '2', delta: [-100, -200, 0, 0, 0, 0, 0, 0] },
    ])
  })

  it('counts a derived repair cost once, for the ship repaired', () => {
    const store = createTestStore()
    store.dispatch(
      createAPIReqNyukyoStartResponseAction({
        method: 'POST',
        path: '/kcsapi/api_req_nyukyo/start',
        body: { api_result: 1, api_result_msg: 'ok' },
        postBody: { api_verno: '1', api_ship_id: '2', api_highspeed: '1', api_ndock_id: '1' },
        time: 1000,
      }),
    )

    expect(entriesOf(store)).toEqual([
      { time: 1000, source: 'repair', detail: '吹雪', delta: [-30, 0, -60, 0, 0, -1, 0, 0] },
    ])
  })

  it('gives an expedition reward its name when the materials arrive', () => {
    const store = createTestStore()
    store.dispatch(
      createAPIReqMissionResultResponseAction({
        method: 'POST',
        path: '/kcsapi/api_req_mission/result',
        // @ts-expect-error only the name and the materials are read
        body: { api_quest_name: '長距離練習航海', api_get_material: [100, 30, 0, 0] },
        postBody: { api_verno: '1', api_deck_id: '2' },
        time: 1000,
      }),
    )
    expect(entriesOf(store)).toEqual([])

    store.dispatch(material([1100, 1030, 1000, 1000, 10, 10, 10, 10]))

    expect(entriesOf(store)).toEqual([
      {
        time: 2000,
        source: 'expedition',
        detail: '長距離練習航海',
        delta: [100, 30, 0, 0, 0, 0, 0, 0],
      },
    ])
  })

  it('adds up changes of no known cause', () => {
    const store = createTestStore()
    store.dispatch(material([1003, 1000, 1000, 1000, 10, 10, 10, 10], 1000))
    store.dispatch(material([1006, 1000, 1000, 1000, 10, 10, 10, 10], 2000))

    expect(entriesOf(store)).toEqual([
      { time: 2000, since: 1000, source: 'other', delta: [6, 0, 0, 0, 0, 0, 0, 0] },
    ])
    expect(store.getState().info.resourceLog.latest?.delta[0]).toBe(3)
  })

  it('records nothing when the materials were not known before', () => {
    const store = createTestStore([])
    store.dispatch(material(START))

    expect(entriesOf(store)).toEqual([])
  })

  it('keeps the newest entries first, up to the limit', () => {
    let state = resourceLog(undefined, { type: '@@INIT' })
    for (let i = 0; i <= RESOURCE_LOG_LIMIT; i++) {
      state = resourceLog(
        state,
        createInfoResourceLogAddAction({ time: i, source: 'supply', delta: [-1] }),
      )
    }

    expect(state.entries).toHaveLength(RESOURCE_LOG_LIMIT)
    expect(state.entries[0].time).toBe(RESOURCE_LOG_LIMIT)
  })
})
