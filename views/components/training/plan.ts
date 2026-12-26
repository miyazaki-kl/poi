import type { RootState } from 'views/redux/reducer-factory'

import { config } from 'views/env'

const CONFIG_PATH = 'poi.training.ships'
const EMPTY: number[] = []

/** Roster ids of the ships the user plans to level. */
export const trainingShipsSelector = (state: RootState): number[] =>
  state.config?.poi?.training?.ships ?? EMPTY

export const toggleTrainingShip = (shipId: number): void => {
  const ids: number[] = config.get(CONFIG_PATH, EMPTY)
  config.set(
    CONFIG_PATH,
    ids.includes(shipId) ? ids.filter((id) => id !== shipId) : [...ids, shipId],
  )
}
