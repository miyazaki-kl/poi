import { describe, expect, it } from 'vitest'

import { arrangeTabs, shiftTab } from '../nav-tabs'

describe('nav tabs', () => {
  it('follows the saved order, with unnamed tabs after it', () => {
    expect(arrangeTabs(['training-view', 'a', 'b'], ['b', 'gone', 'training-view'])).toEqual([
      'b',
      'training-view',
      'a',
    ])
  })

  it('moves a tab one place, and not past either end', () => {
    expect(shiftTab(['a', 'b', 'c'], 'b', 1)).toEqual(['a', 'c', 'b'])
    expect(shiftTab(['a', 'b', 'c'], 'a', -1)).toEqual(['a', 'b', 'c'])
  })
})
