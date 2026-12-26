import type { RootState } from 'views/redux/reducer-factory'

import { ResizeSensor } from '@blueprintjs/core'
import React, { useCallback, useState } from 'react'
import { useSelector } from 'react-redux'
import { styled } from 'styled-components'
import { TaskPanel } from 'views/components/main/parts/task-panel'

import { FleetShipView } from '.'

const Container = styled.div`
  display: flex;
  flex: 1 1 0;
  gap: 4px;
  min-height: 0;
  overflow: hidden;
  padding: 2px;
`

const Fleet = styled.div`
  display: flex;
  flex: 1 1 0;
  flex-direction: column;
  min-width: 0;
  overflow: hidden;
`

const Quests = styled.div`
  display: flex;
  flex: 0 1 340px;
  flex-direction: column;
  min-width: 180px;

  /* the card takes the whole height and scrolls within it */
  > * {
    flex: 1;
    min-height: 0;
  }
`

/** The first fleet and the accepted quests, shown in the space under the game view. */
export const FleetUnderGame = () => {
  const enableAvatar = useSelector(
    (state: RootState) => state.config?.poi?.appearance?.avatar ?? true,
  )
  const [width, setWidth] = useState(450)
  const handleResize = useCallback((entries: ResizeObserverEntry[]) => {
    entries.forEach((entry) => setWidth(entry.contentRect.width))
  }, [])

  return (
    <Container className="fleet-under-game">
      <ResizeSensor onResize={handleResize}>
        <Fleet>
          <FleetShipView fleetId={0} enableAvatar={enableAvatar} width={width} wideSupply />
        </Fleet>
      </ResizeSensor>
      <Quests>
        <TaskPanel activeOnly />
      </Quests>
    </Container>
  )
}
