import type { ResponsiveLayouts as Layouts } from 'react-grid-layout'

/** The panels drawn under the game instead, when the fleet is shown there. */
const panelsUnderGame = new Set(['task-panel', 'expedition-panel', 'repair-panel'])

/** Only what is drawn changes: the saved layout keeps every panel. */
export const withoutMovedPanels = (layouts: Layouts): Layouts =>
  Object.fromEntries(
    Object.entries(layouts).map(([breakpoint, panels]) => [
      breakpoint,
      (panels ?? []).filter((panel) => !panelsUnderGame.has(panel.i)),
    ]),
  )

/** The panels that `withoutMovedPanels` drops, taken back from the saved layout. */
export const restoreMovedPanels = (drawn: Layouts, saved: Layouts): Layouts =>
  Object.fromEntries(
    Object.entries(drawn).map(([breakpoint, panels]) => [
      breakpoint,
      (saved[breakpoint] ?? []).map(
        (savedPanel) => panels?.find((panel) => panel.i === savedPanel.i) ?? savedPanel,
      ),
    ]),
  )
