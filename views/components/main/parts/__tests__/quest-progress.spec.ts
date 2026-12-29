import { expect, it } from 'vitest'

import { getInProgressQuestIds } from '../quest-progress'

it('lists partially advanced quests in numeric ID order regardless of acceptance', () => {
  expect(
    getInProgressQuestIds({
      1050: {
        id: 1050,
        active: false,
        'sally@first': { count: 2, required: 2 },
        'sally@second': { count: 0, required: 3 },
      },
      203: { id: 203, active: true, sally: { count: 1, required: 5 } },
      204: { id: 204, sally: { count: 0, required: 5 } },
      205: { id: 205, sally: { count: 5, required: 5 } },
      206: { id: 206, active: true },
    }),
  ).toEqual([203, 1050])
})
