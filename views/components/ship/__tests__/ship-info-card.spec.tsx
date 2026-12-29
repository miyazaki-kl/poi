import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it, vi } from 'vitest'

import { ShipInfoCard } from '../ship-info-card'

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }))
vi.mock('react-redux', () => ({ useSelector: (select: () => unknown) => select() }))
vi.mock('views/components/etc/icon', () => ({ MaterialIcon: () => null }))
vi.mock('views/components/main/parts/mini-ship/mini-slotitems', () => ({
  MiniSlotitems: () => null,
}))
vi.mock('views/components/ship-parts/statuslabel', () => ({ useDescribeShipLabel: () => vi.fn() }))
vi.mock('views/utils/combat/aaci', () => ({ AACITable: {} }))
vi.mock('views/utils/game-utils', () => ({ getSpeedLabel: () => 'Slow' }))
vi.mock('../ship-skills', () => ({
  useShipAACI: () => ({ AACIs: [], maxShotdown: 0 }),
  useShipAAPB: () => 0,
  useShipOASW: () => ({ eligible: false }),
}))
vi.mock('views/components/ship-parts/selector-factories', () => ({
  shipRowDataSelectorFactory: () => () => ({
    $shipTypes: {},
    ship: {
      api_karyoku: [17, 60],
      api_raisou: [21, 70],
      api_taiku: [28, 80],
      api_soukou: [35, 90],
      api_taisen: [42, 99],
      api_exp: [100000, 1234],
      api_nowhp: 19,
      api_maxhp: 27,
      api_cond: 56,
    },
  }),
  slotitemsDataSelectorFactory: () => () => ({}),
}))

it('renders current combat stats and total EXP without HP, morale, or next EXP', () => {
  const card = renderToStaticMarkup(<ShipInfoCard shipId={1} />)
  for (const [label, value] of Object.entries({
    Firepower: 17,
    Torpedo: 21,
    AA: 28,
    Armor: 35,
    ASW: 42,
  })) {
    expect(card).toContain(`data:${label}</div><strong>${value}</strong>`)
  }
  expect(card).toContain('main:TotalExp')
  expect(card).not.toMatch(/main:HP|19 \/ 27|>cond<|>56<|main:NextExp|1234/)
})
