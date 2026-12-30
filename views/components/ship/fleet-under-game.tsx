import type { RootState } from 'views/redux/reducer-factory'

import { ResizeSensor } from '@blueprintjs/core'
import React, { useCallback, useState } from 'react'
import { useSelector } from 'react-redux'
import { css, styled } from 'styled-components'
import { ExpeditionPanel } from 'views/components/main/parts/expedition-panel'
import { RepairPanel } from 'views/components/main/parts/repair-panel'
import { Panel } from 'views/components/main/parts/styled-components'
import { TaskPanel } from 'views/components/main/parts/task-panel'
import { isNarrowWindow } from 'views/utils/narrow-window'

import { FleetShipView } from '.'

const Container = styled.div`
  display: flex;
  flex: 1 1 0;
  gap: 4px;
  min-height: 0;
  overflow: hidden;
  padding: 2px;
`

const Fleet = styled.div<{ $narrow: boolean }>`
  display: flex;

  /* the ship rows stack above 100 among themselves, which must not cover the quest tooltips */
  isolation: isolate;
  flex: 1 1 0;
  flex-direction: column;
  min-width: 0;
  overflow: hidden;

  ${({ $narrow }) =>
    $narrow &&
    css`
      /* the low ship rows are not squeezed; the column beside them gives way first */
      flex-basis: 475px;

      .fleet-stat {
        margin: 2px 0;
      }

      .fleet-stat > div {
        gap: 2px;
      }
    `}
`

const Side = styled.div<{ $narrow: boolean }>`
  display: flex;
  flex: 0 1 ${({ $narrow }) => ($narrow ? 400 : 340)}px;
  flex-direction: column;
  font-size: 12px;
  gap: 2px;
  min-width: 180px;
  overflow: auto;

  /* the quests, expeditions and docks are read at a glance, so they are drawn larger */
  zoom: ${({ $narrow }) => ($narrow ? 1 : 1.25)};

  .countdown-timer-label {
    flex: none;
  }

  /* the quests get the full width and a line each, so that eight fit without scrolling;
     the expeditions and docks stand side by side below them */
  ${({ $narrow }) =>
    $narrow &&
    css`
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      grid-template-rows: minmax(0, 1fr) auto;

      > * {
        min-width: 0;
        min-height: 0;
      }

      > :first-child {
        grid-column: 1 / -1;
      }

      .task-card {
        padding-block: 2px;
      }

      .task-item {
        height: 16px;
        padding-block: 0;
      }

      /* the lower two cards take the height of their rows rather than the space given */
      > :not(:first-child) .bp6-card {
        container-type: inline-size;
        height: auto;
        overflow: hidden;
        padding-block: 2px;

        > div {
          height: auto;
        }
      }

      h6 {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      /* one dock per row, without the faces: half the column has no room beside the names */
      ${Panel} {
        grid-template-columns: minmax(0, 1fr);
      }

      .expedition-item,
      .ndock-item {
        flex: none;
        height: 17px;
      }

      .expedition-item {
        padding: 0;
      }

      .ndock-item > * {
        height: 17px;
        padding: 0;
      }

      .ndock-item :has(+ .ndock-name) {
        display: none;
      }

      .expedition-name,
      .ndock-name {
        padding-right: 2px;
      }

      .ndock-name {
        opacity: 1;
      }
    `}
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
  const narrow = useSelector(isNarrowWindow)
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
        <Fleet $narrow={narrow}>
          <FleetShipView
            fleetId={0}
            enableAvatar={enableAvatar}
            width={width}
            wideSupply
            showFleetName
            lowProfile={narrow}
          />
        </Fleet>
      </ResizeSensor>
      <Side $narrow={narrow}>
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
