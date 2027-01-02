import { expect, it } from 'vitest'

import { getFleetSortieLocation } from '../fleet-sortie-location'

const state = {
  sortie: {
    sortieStatus: [true, true, false, false],
    sortieMapId: '23',
    currentNode: 8,
    spotHistory: [0, 2, 8],
  },
  fcd: { map: { '2-3': { route: { 8: ['A', 'C'] }, spots: {} } } },
} satisfies Parameters<typeof getFleetSortieLocation>[0]

it('shows the current node and step only for the named, full first fleet on sortie', () => {
  const props = { fleetId: 0, showName: true }
  expect(getFleetSortieLocation(state, props)).toEqual({
    map: '2-3',
    node: 'C',
    count: 2,
    boss: false,
  })
  expect(getFleetSortieLocation({ ...state, fcd: { map: {} } }, props)?.node).toBe(8)
  expect(getFleetSortieLocation(state, { ...props, fleetId: 1 })).toBeUndefined()
  expect(getFleetSortieLocation(state, { ...props, isMini: true })).toBeUndefined()
  expect(getFleetSortieLocation(state, { ...props, showName: false })).toBeUndefined()
  expect(
    getFleetSortieLocation(
      {
        ...state,
        sortie: { ...state.sortie, sortieStatus: [false, true, false, false] },
      },
      props,
    ),
  ).toBeUndefined()
})
