export interface QuestTreeEntry {
  code: string
  name: string
  desc: string
  memo?: string
  /** quests that this one is a prerequisite of */
  unlock: number[]
}

export type QuestTreeData = Record<string, QuestTreeEntry>

export const PERIODS = ['all', 'daily', 'weekly', 'monthly', 'quarterly', 'yearly', 'once'] as const
export type Period = (typeof PERIODS)[number]

/** "Bd1" is daily, "Bw1" weekly and so on; a code without such a letter is a one-time quest. */
export const questPeriod = (code: string): Exclude<Period, 'all'> => {
  const letter = /^[A-Z]([dwmqy])\d/.exec(code)?.[1]
  if (letter === 'd') return 'daily'
  if (letter === 'w') return 'weekly'
  if (letter === 'm') return 'monthly'
  if (letter === 'q') return 'quarterly'
  if (letter === 'y') return 'yearly'
  return 'once'
}

/** The A (composition) to G (modernization) letter of a code, if it has one. */
export const questCategory = (code: string): string | undefined =>
  /([A-G])[a-z]?\d+$/.exec(code)?.[1]

export interface QuestNode {
  id: number
  children: QuestNode[]
  /** number of quests below this one */
  size: number
}

export const prerequisitesOf = (data: QuestTreeData): Map<number, number[]> => {
  const result = new Map<number, number[]>()
  for (const [id, quest] of Object.entries(data)) {
    for (const next of quest.unlock) {
      result.set(next, [...(result.get(next) ?? []), Number(id)])
    }
  }
  return result
}

/**
 * The quests that are not completed: the ones the game lists as open, and everything they lead to.
 * The game never says what was completed, so anything else is taken to be. Undefined until the
 * "all" tab has been opened once.
 */
export const remainingQuests = (
  data: QuestTreeData,
  fullList: { ids: number[]; time: number } | undefined,
  seen: Record<string, { time: number; claimed?: boolean }>,
): Set<number> | undefined => {
  if (!fullList) return undefined
  const newer = Object.keys(seen)
    .filter((id) => seen[id].time >= fullList.time)
    .map(Number)
  const remaining = new Set([...fullList.ids, ...newer])
  // a Set also iterates over what is added while iterating
  for (const id of remaining) {
    for (const next of data[id]?.unlock ?? []) remaining.add(next)
  }
  for (const id of remaining) {
    if (seen[id]?.claimed) remaining.delete(id)
  }
  return remaining
}

/**
 * Turns the prerequisite graph into a tree that lists every quest once. A quest with several
 * prerequisites hangs under the deepest one, the one that is normally cleared last. With a period,
 * only its quests are listed, each under its nearest ancestor of the same period. The same goes for
 * `shown`, which limits the tree to those quests.
 */
export const buildQuestForest = (
  data: QuestTreeData,
  period: Period,
  shown?: ReadonlySet<number>,
): QuestNode[] => {
  const prerequisites = prerequisitesOf(data)

  const depths = new Map<number, number>()
  const parents = new Map<number, number>()
  const visiting = new Set<number>()
  const depthOf = (id: number): number => {
    const known = depths.get(id)
    if (known != null) return known
    visiting.add(id)
    let depth = 0
    for (const before of prerequisites.get(id) ?? []) {
      if (visiting.has(before)) continue
      const next = depthOf(before) + 1
      if (next > depth) {
        depth = next
        parents.set(id, before)
      }
    }
    visiting.delete(id)
    depths.set(id, depth)
    return depth
  }

  const matches = (id: number) =>
    (shown?.has(id) ?? true) && (period === 'all' || questPeriod(data[id].code) === period)

  const nodes = new Map<number, QuestNode>()
  for (const id of Object.keys(data).map(Number)) {
    depthOf(id)
    if (matches(id)) nodes.set(id, { id, children: [], size: 0 })
  }

  const roots: QuestNode[] = []
  for (const node of nodes.values()) {
    let parent = parents.get(node.id)
    while (parent != null && !nodes.has(parent)) parent = parents.get(parent)
    const siblings = parent != null ? nodes.get(parent)?.children : undefined
    ;(siblings ?? roots).push(node)
  }

  const count = (node: QuestNode): number => {
    node.size = node.children.reduce((sum, child) => sum + 1 + count(child), 0)
    return node.size
  }
  roots.forEach(count)
  // the long chains first, lone quests last
  return roots.sort((a, b) => b.size - a.size || a.id - b.id)
}
