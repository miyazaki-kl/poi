import type { RootState } from 'views/redux/reducer-factory'

export function getFleetSortieLocation(
  {
    sortie,
    fcd,
  }: {
    sortie: Pick<
      RootState['sortie'],
      'sortieStatus' | 'sortieMapId' | 'currentNode' | 'spotHistory'
    >
    fcd: Pick<RootState['fcd'], 'map'>
  },
  { fleetId, showName, isMini }: { fleetId: number; showName?: boolean; isMini?: boolean },
) {
  if (fleetId !== 0 || !showName || isMini || !sortie.sortieStatus[0]) return undefined

  const { sortieMapId, currentNode, spotHistory } = sortie
  const mapId = Number(sortieMapId)
  if (!mapId || currentNode == null) return undefined

  const map = `${Math.floor(mapId / 10)}-${mapId % 10}` as const
  const nodeLetter = fcd?.map?.[map]?.route?.[currentNode]?.[1]
  return { map, node: nodeLetter || currentNode, count: spotHistory.length - 1 }
}
