import type { Layout, LayoutItem, ResponsiveLayouts as Layouts } from 'react-grid-layout'

/** The panels drawn under the game instead, when the fleet is shown there. */
const panelsUnderGame = new Set(['task-panel', 'expedition-panel', 'repair-panel'])

/** The construction docks sit beside the resources, and are drawn as tall as them. */
const matchResourceHeight = (panel: LayoutItem, panels: Layout): LayoutItem => {
  const resources = panels.find((other) => other.i === 'resource-panel')
  return panel.i === 'construction-panel' && resources
    ? { ...panel, h: resources.h, minH: Math.min(panel.minH ?? resources.h, resources.h) }
    : panel
}

/** Only what is drawn changes: the saved layout keeps every panel. */
export const withoutMovedPanels = (layouts: Layouts): Layouts =>
  Object.fromEntries(
    Object.entries(layouts).map(([breakpoint, panels = []]) => [
      breakpoint,
      panels
        .filter((panel) => !panelsUnderGame.has(panel.i))
        .map((panel) => matchResourceHeight(panel, panels)),
    ]),
  )

/**
 * The panels that `withoutMovedPanels` drops, taken back from the saved layout, along with the
 * height of the construction docks it changes.
 */
export const restoreMovedPanels = (drawn: Layouts, saved: Layouts): Layouts =>
  Object.fromEntries(
    Object.entries(drawn).map(([breakpoint, panels]) => [
      breakpoint,
      (saved[breakpoint] ?? []).map((savedPanel) => {
        const panel = panels?.find((drawnPanel) => drawnPanel.i === savedPanel.i)
        if (!panel) return savedPanel
        return panel.i === 'construction-panel'
          ? { ...panel, h: savedPanel.h, minH: savedPanel.minH }
          : panel
      }),
    ]),
  )
