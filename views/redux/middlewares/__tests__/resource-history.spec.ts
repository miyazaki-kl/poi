import { applyMiddleware, createStore, type UnknownAction } from 'redux'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { resourceHistoryMiddleware } from '../resource-history'

const recordResourceHistory = vi.hoisted(() => vi.fn())

vi.mock('views/env', () => ({ isMain: true }))
vi.mock('views/services/resource-history', () => ({ recordResourceHistory }))

const port = '@@Response/kcsapi/api_port/port'

type State = { info: { basic: { api_member_id?: string }; resources: number[] } }

// the reducer takes the new amounts from the action, when it has any
const createTestStore = (memberId: string | undefined, resources: number[]) =>
  createStore(
    (
      state: State = { info: { basic: { api_member_id: memberId }, resources } },
      action: UnknownAction,
    ): State =>
      Array.isArray(action.resources)
        ? { info: { ...state.info, resources: action.resources.map(Number) } }
        : state,
    applyMiddleware(resourceHistoryMiddleware),
  )

describe('resourceHistoryMiddleware', () => {
  beforeEach(() => recordResourceHistory.mockClear())

  it('records a visit to the home port even when nothing has changed', () => {
    createTestStore('1', [100]).dispatch({ type: port })
    expect(recordResourceHistory).toHaveBeenCalledWith('1', [100], expect.any(Number))
  })

  it('records a change made by any other action', () => {
    createTestStore('1', [100]).dispatch({ type: 'spend', resources: [80] })
    expect(recordResourceHistory).toHaveBeenCalledWith('1', [80], expect.any(Number))
  })

  it('ignores actions that leave the amounts alone', () => {
    createTestStore('1', [100]).dispatch({ type: 'other' })
    expect(recordResourceHistory).not.toHaveBeenCalled()
  })

  it('records nothing before the admiral is known', () => {
    createTestStore(undefined, [100]).dispatch({ type: port })
    expect(recordResourceHistory).not.toHaveBeenCalled()
  })
})
