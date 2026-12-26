import React from 'react'
import { styled } from 'styled-components'

import { GlobalSearch } from './components/etc/global-search'
import { ControlledTabArea } from './components/tab-area'

const PoiAppE = styled.div`
  position: relative;
  flex: 1 0 0;
  max-width: 100vw;
  width: 0;
  height: 100%;

  .container {
    overflow-x: hidden;
    padding-left: 0;
    padding-right: 0;
    width: auto;
  }
`

const PoiAppContainer = styled.div`
  overflow: hidden;
  height: 100%;
`

export const PoiApp = () => {
  return (
    <PoiAppE
      // modals that should cover the panels but never the game view mount here
      id="poi-app-area"
    >
      <PoiAppContainer id="poi-app-container" className="poi-app-container">
        <poi-nav>
          <poi-nav-tabs>
            <ControlledTabArea />
          </poi-nav-tabs>
        </poi-nav>
      </PoiAppContainer>
      {/* Scoped to PoiAppE so the search never reaches over the game view */}
      <GlobalSearch />
    </PoiAppE>
  )
}
