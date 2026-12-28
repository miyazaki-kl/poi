import { describe, expect, it } from 'vitest'

import type { QuestNode, QuestTreeData } from '../tree'

import { buildQuestForest, questCategory, questPeriod, remainingQuests } from '../tree'

const quest = (code: string, unlock: number[] = []) => ({ code, name: code, desc: '', unlock })

// 1 -> 2 -> 3 -> 4, 1 -> 4, and 5 on its own
const data: QuestTreeData = {
  1: quest('A1', [2, 4]),
  2: quest('Bw1', [3]),
  3: quest('B2', [4]),
  4: quest('Bw2'),
  5: quest('Fd1'),
}

const shape = (nodes: QuestNode[]): unknown[] =>
  nodes.map((node) => (node.children.length ? [node.id, shape(node.children)] : node.id))

describe('quest codes', () => {
  it('tells the period and the category', () => {
    expect(['Bd1', 'Bw1', 'Bm1', 'Bq1', 'By1', 'B1', '2610B8'].map(questPeriod)).toEqual([
      'daily',
      'weekly',
      'monthly',
      'quarterly',
      'yearly',
      'once',
      'once',
    ])
    expect(['Bd1', '2610F2', 'SN06'].map(questCategory)).toEqual(['B', 'F', undefined])
  })
})

describe('buildQuestForest', () => {
  it('lists each quest once, under its deepest prerequisite', () => {
    expect(shape(buildQuestForest(data, 'all'))).toEqual([[1, [[2, [[3, [4]]]]]], 5])
  })

  it('links the quests of a period through the ones left out', () => {
    expect(shape(buildQuestForest(data, 'weekly'))).toEqual([[2, [4]]])
  })

  it('leaves out the quests that are not shown', () => {
    expect(shape(buildQuestForest(data, 'all', new Set([3, 4, 5])))).toEqual([[3, [4]], 5])
  })
})

describe('remainingQuests', () => {
  const remaining = (...args: Parameters<typeof remainingQuests>) =>
    [...(remainingQuests(...args) ?? [])].sort()

  it('is unknown until the "all" tab has been listed', () => {
    expect(remainingQuests(data, undefined, {})).toBeUndefined()
  })

  it('keeps the listed quests and what they lead to', () => {
    expect(remaining(data, { ids: [2], time: 10 }, { 2: { time: 10 } })).toEqual([2, 3, 4])
  })

  it('drops a claimed quest but keeps what it leads to', () => {
    expect(remaining(data, { ids: [2], time: 10 }, { 2: { time: 10, claimed: true } })).toEqual([
      3, 4,
    ])
  })

  it('adds the quests listed since, not the older ones', () => {
    expect(remaining(data, { ids: [4], time: 10 }, { 1: { time: 5 }, 5: { time: 11 } })).toEqual([
      4, 5,
    ])
  })
})
