import { describe, expect, it } from 'vitest'

import { restoreMovedPanels, withoutMovedPanels } from '../panels-under-game'

const panel = (i: string, y: number) => ({ i, x: 0, y, w: 5, h: 6 })

const saved = {
  lg: [
    panel('repair-panel', 0),
    panel('construction-panel', 6),
    panel('expedition-panel', 12),
    panel('task-panel', 18),
  ],
}

describe('panels under the game', () => {
  it('leaves only the construction dock of these in the overview', () => {
    expect(withoutMovedPanels(saved)).toEqual({ lg: [panel('construction-panel', 6)] })
  })

  it('keeps the moved panels in the saved layout after an edit', () => {
    const drawn = { lg: [panel('construction-panel', 2)] }

    expect(restoreMovedPanels(drawn, saved)).toEqual({
      lg: [
        panel('repair-panel', 0),
        panel('construction-panel', 2),
        panel('expedition-panel', 12),
        panel('task-panel', 18),
      ],
    })
  })

  it('draws the construction docks as tall as the resources, without saving that', () => {
    const resources = panel('resource-panel', 0)
    const docks = { ...panel('construction-panel', 6), h: 9, minH: 9 }
    const layout = { lg: [resources, docks] }
    const drawn = withoutMovedPanels(layout)

    expect(drawn.lg?.[1]).toEqual({ ...docks, h: resources.h, minH: resources.h })
    expect(restoreMovedPanels(drawn, layout)).toEqual(layout)
  })
})
