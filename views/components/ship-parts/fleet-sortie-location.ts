import type { RootState } from 'views/redux/reducer-factory'

export function getFleetSortieLocation(
  {
    sortie,
    fcd,
  }: {
    sortie: Pick<
      RootState['sortie'],
      'sortieStatus' | 'sortieMapId' | 'currentNode' | 'spotHistory' | 'bossSpot'
    >
    fcd: Pick<RootState['fcd'], 'map'>
  },
  { fleetId, showName, isMini }: { fleetId: number; showName?: boolean; isMini?: boolean },
) {
  if (fleetId !== 0 || !showName || isMini || !sortie.sortieStatus[0]) return undefined

  const { sortieMapId, currentNode, spotHistory, bossSpot } = sortie
  const mapId = Number(sortieMapId)
  if (!mapId || currentNode == null) return undefined

  const map = `${Math.floor(mapId / 10)}-${mapId % 10}` as const
  const route = fcd?.map?.[map]?.route
  const nodeLetter = route?.[currentNode]?.[1]
  // Several edges can lead to the boss node, so compare letters as well as edge ids.
  const boss =
    currentNode === bossSpot || (!!nodeLetter && nodeLetter === route?.[bossSpot ?? -1]?.[1])
  return { map, node: nodeLetter || currentNode, count: spotHistory.length - 1, boss }
}
