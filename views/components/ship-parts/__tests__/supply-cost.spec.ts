import { describe, expect, it, vi } from 'vitest'

import { fullSupplyCost } from '../supply-cost'

vi.mock('views/components/etc/icon', () => ({ MaterialIcon: () => null }))

describe('fullSupplyCost', () => {
  it('keeps the original cost below level 100', () => {
    expect(fullSupplyCost(30, 99)).toBe(30)
  })

  it('rounds down to 85% of the original cost at level 100 and above', () => {
    expect(fullSupplyCost(30, 100)).toBe(25)
    expect(fullSupplyCost(30, 101)).toBe(25)
  })

  it('keeps the discounted cost at a minimum of 1 for positive amounts', () => {
    expect(fullSupplyCost(1, 100)).toBe(1)
  })

  it('leaves zero and undefined unchanged', () => {
    expect(fullSupplyCost(0, 100)).toBe(0)
    expect(fullSupplyCost(undefined, 100)).toBeUndefined()
  })
})
