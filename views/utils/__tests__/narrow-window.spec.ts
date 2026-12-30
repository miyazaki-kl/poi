import type { RootState } from 'views/redux/reducer-factory'

import { describe, expect, it } from 'vitest'

import { isNarrowWindow } from '../narrow-window'

const windowOf = (width: number) =>
  // @ts-expect-error only the window width is read
  isNarrowWindow({ layout: { window: { width, height: 900 } } } satisfies RootState)

describe('isNarrowWindow', () => {
  it('is true on the 14" and 16" MacBook Pro', () => {
    expect(windowOf(1512)).toBe(true)
    expect(windowOf(1728)).toBe(true)
  })

  it('is false on a maximized 4K screen at 150%', () => {
    expect(windowOf(2560)).toBe(false)
  })
})
