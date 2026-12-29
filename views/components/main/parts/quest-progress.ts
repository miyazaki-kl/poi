import type { QuestRecord } from 'views/redux/info/quests'

export function sumSubgoals(record?: QuestRecord): [number, number] {
  let count = 0
  let required = 0
  for (const subgoal of Object.values(record ?? {})) {
    if (subgoal && typeof subgoal === 'object') {
      count += subgoal.count
      required += subgoal.required
    }
  }
  return [count, required]
}

export function getInProgressQuestIds(records?: Record<string, QuestRecord>): number[] {
  return Object.entries(records ?? {})
    .filter(([, record]) => {
      const [count, required] = sumSubgoals(record)
      return count > 0 && count < required
    })
    .map(([id]) => Number(id))
    .sort((a, b) => a - b)
}
