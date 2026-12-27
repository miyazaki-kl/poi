import { describe, expect, it } from 'vitest'

import { mergeLogs, parseLogs } from '../log-merge'

const empty = { quest: [], resource: [], expedition: [] }

describe('mergeLogs', () => {
  it('keeps the entries of both, newest first and once each', () => {
    const a = { time: 1, questId: 1, title: 'a' }
    const b = { time: 2, questId: 2, title: 'b' }

    expect(mergeLogs({ ...empty, quest: [a] }, { ...empty, quest: [b, a] }).quest).toEqual([b, a])
  })

  it('takes the later sum of the changes of no known cause', () => {
    const sum = { time: 2, since: 1, source: 'other' as const, delta: [3] }
    const grown = { time: 5, since: 1, source: 'other' as const, delta: [9] }

    expect(
      mergeLogs({ ...empty, resource: [sum] }, { ...empty, resource: [grown] }).resource,
    ).toEqual([grown])
  })

  it('leaves out cloud entries it cannot show', () => {
    expect(parseLogs({ quest: [null, { time: 1 }], resource: 'x' })).toEqual(empty)
  })
})
