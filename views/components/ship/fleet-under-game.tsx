import type { RootState } from 'views/redux/reducer-factory'

import { ResizeSensor } from '@blueprintjs/core'
import React, { useCallback, useState } from 'react'
import { useSelector } from 'react-redux'
import { styled } from 'styled-components'

import { FleetShipView } from '.'

const Container = styled.div`
  display: flex;
  flex: 1 1 0;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
  padding: 2px;
`

/** The first fleet, shown in the space under the game view. */
export const FleetUnderGame = () => {
  const enableAvatar = useSelector(
    (state: RootState) => state.config?.poi?.appearance?.avatar ?? true,
  )
  const [width, setWidth] = useState(450)
  const handleResize = useCallback((entries: ResizeObserverEntry[]) => {
    entries.forEach((entry) => setWidth(entry.contentRect.width))
  }, [])

  return (
    <ResizeSensor onResize={handleResize}>
      <Container className="fleet-under-game">
        <FleetShipView fleetId={0} enableAvatar={enableAvatar} width={width} wideSupply />
      </Container>
    </ResizeSensor>
  )
}
