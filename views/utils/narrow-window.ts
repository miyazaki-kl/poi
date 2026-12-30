import type { RootState } from 'views/redux/reducer-factory'

export const isNarrowWindow = (state: RootState) => (state.layout?.window?.width ?? Infinity) < 1800
