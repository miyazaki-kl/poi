import type { RootState } from 'views/redux/reducer-factory'

import { ResizeSensor } from '@blueprintjs/core'
import React, { useCallback, useState } from 'react'
import { useSelector } from 'react-redux'
import { styled } from 'styled-components'
import { ExpeditionPanel } from 'views/components/main/parts/expedition-panel'
import { RepairPanel } from 'views/components/main/parts/repair-panel'
import { Panel } from 'views/components/main/parts/styled-components'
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

  /* the ship rows stack above 100 among themselves, which must not cover the quest tooltips */
  isolation: isolate;
  flex: 1 1 0;
  flex-direction: column;
  min-width: 0;
  overflow: hidden;
`

const Side = styled.div`
  display: flex;
  flex: 0 1 340px;
  flex-direction: column;
  font-size: 12px;
  gap: 2px;
  min-width: 180px;
  overflow: auto;

  /* the quests, expeditions and docks are read at a glance, so they are drawn larger */
  zoom: 1.25;

  .countdown-timer-label {
    flex: none;
  }
`

const Quests = styled.div`
  display: flex;
  flex: 1 0 90px;
  flex-direction: column;
  min-height: 0;

  /* the card takes the whole height and scrolls within it */
  > * {
    flex: 1;
    min-height: 0;
  }
`

const Expeditions = styled.div`
  display: flex;
  flex: 0 0 110px;
  flex-direction: column;
`

const Repairs = styled.div`
  flex: 0 0 142px;

  /* one dock per row, however wide the card is */
  ${Panel} {
    grid-template-columns: 1fr;
  }
`

/** The first fleet, accepted quests, expeditions and docks, shown under the game view. */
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
          <FleetShipView
            fleetId={0}
            enableAvatar={enableAvatar}
            width={width}
            wideSupply
            showFleetName
          />
        </Fleet>
      </ResizeSensor>
      <Side>
        <Quests>
          <TaskPanel activeOnly />
        </Quests>
        <Expeditions>
          <ExpeditionPanel alwaysVisible />
        </Expeditions>
        <Repairs>
          <RepairPanel alwaysVisible />
        </Repairs>
      </Side>
    </Container>
  )
}
