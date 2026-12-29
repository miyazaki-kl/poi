import { describe, expect, it } from 'vitest'

import type { ExpeditionShip } from '../expedition-check'

import { checkExpedition, landingCraft, listedExpeditions } from '../expedition-check'

const DRUM = 75
const DAIHATSU = 68
const TOKU_DAIHATSU = 193

const ship = (extra: Partial<ExpeditionShip> = {}): ExpeditionShip => ({
  shipId: 1,
  level: 99,
  cond: 49,
  stype: 2,
  isEscortCarrier: false,
  asw: 0,
  antiAir: 0,
  los: 0,
  equips: [],
  ...extra,
})

const fleet = (count: number, extra: Partial<ExpeditionShip> = {}) =>
  Array.from({ length: count }, () => ship(extra))

const check = (id: number, ships: ExpeditionShip[]) =>
  checkExpedition(
    listedExpeditions.find((expedition) => expedition.id === id)!,
    ships,
  )

describe('checkExpedition', () => {
  it('tells what an empty fleet lacks', () => {
    expect(check(2, []).shortages.map((shortage) => shortage.type)).toEqual([
      'flagshipLevel',
      'shipCount',
    ])
  })

  it('needs one of the escort compositions', () => {
    expect(check(5, fleet(4)).shortages.map((shortage) => shortage.type)).toEqual(['composition'])
    expect(check(5, [ship({ stype: 3 }), ...fleet(3)]).shortages).toEqual([])
    expect(check(5, [ship({ stype: 7, isEscortCarrier: true }), ...fleet(3)]).shortages).toEqual([])
  })

  it('gives a great success only to a fully sparkled fleet', () => {
    expect(check(2, [ship({ cond: 50 }), ...fleet(3)])).toMatchObject({
      greatSuccessRate: 0,
      greatSuccessLack: { unsparkled: 3, drums: 0 },
    })
    expect(check(2, fleet(4, { cond: 50 }))).toMatchObject({
      greatSuccessRate: 81,
      greatSuccessLack: { unsparkled: 0, ships: 2 },
    })
    expect(check(2, fleet(6, { cond: 50 }))).toEqual({
      shortages: [],
      greatSuccessRate: 100,
      greatSuccessLack: undefined,
    })
  })

  it('counts the extra drums of a drum expedition without sparkles', () => {
    const escorted = (drums: number) => [
      ship({ stype: 3 }),
      ...Array.from({ length: 4 }, (_, i) => ship({ equips: i < drums ? [DRUM] : [] })),
    ]

    expect(check(21, escorted(3))).toMatchObject({
      greatSuccessRate: 6,
      greatSuccessLack: { unsparkled: 5, drums: 1 },
    })
    expect(check(21, escorted(4))).toMatchObject({
      greatSuccessRate: 41,
      greatSuccessLack: { drums: 0 },
    })
    expect(check(21, escorted(2)).shortages).toEqual([{ type: 'drumCarriers', need: 3 }])
  })
})

describe('listedExpeditions', () => {
  it('carries the fuel, ammo, steel and bauxite of a plain success', () => {
    expect(Object.fromEntries(listedExpeditions.map(({ id, income }) => [id, income]))).toEqual({
      2: [0, 100, 30, 0],
      3: [30, 30, 40, 0],
      5: [200, 200, 20, 20],
      6: [0, 0, 0, 80],
      9: [350, 0, 0, 0],
      11: [0, 0, 0, 250],
      21: [320, 270, 0, 0],
      37: [0, 380, 270, 0],
      38: [420, 0, 200, 0],
    })
  })
})

describe('landingCraft', () => {
  it('counts up to the cap', () => {
    expect(landingCraft([ship({ equips: [DAIHATSU, DAIHATSU, DAIHATSU] })])).toEqual({
      count: 3,
      bonus: 15,
      remaining: 1,
      toku: 0,
    })
    expect(landingCraft(fleet(5, { equips: [DAIHATSU] }))).toMatchObject({
      bonus: 20,
      remaining: 0,
    })
  })

  it('adds the extra of the toku daihatsu', () => {
    expect(landingCraft([ship({ equips: [TOKU_DAIHATSU, TOKU_DAIHATSU] })])).toMatchObject({
      count: 2,
      bonus: 10,
      toku: 4,
    })
  })
})
