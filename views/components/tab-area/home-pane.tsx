import { SegmentedControl } from '@blueprintjs/core'
import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import { isNarrowWindow } from 'views/utils/narrow-window'

import { KiraList } from '../kira'
import * as MAIN_VIEW from '../main'
import * as SHIP_VIEW from '../ship'
import { ExpeditionOdds } from '../ship/expedition-odds'
import { LogPanel } from '../ship/log-panel'
import { ExpeditionColumn, FleetColumn, FleetSection, KiraColumn, OverviewSection } from './styles'

/**
 * The contents of the Home tab. It holds its own state, as `TabContentsUnion` does not redraw its
 * children when only their contents change.
 */
export const HomePane = () => {
  const { t } = useTranslation('main')
  const narrow = useSelector(isNarrowWindow)
  const [homeTab, setHomeTab] = useState('fleet')
  const showFleet = !narrow || homeTab === 'fleet'
  const showLists = !narrow || homeTab === 'lists'

  return (
    <>
      <OverviewSection>
        <MAIN_VIEW.reactClass />
      </OverviewSection>
      {narrow && (
        <SegmentedControl
          fill
          aria-label={t('main:Overview')}
          value={homeTab}
          onValueChange={setHomeTab}
          options={[
            { value: 'fleet', label: t('main:Fleet') },
            { value: 'lists', label: t('main:ListsAndLogs') },
          ]}
        />
      )}
      <FleetSection $narrow={narrow}>
        <FleetColumn $split $narrow={narrow} $inactive={!showFleet}>
          <div id={SHIP_VIEW.name} className="ship-view">
            <SHIP_VIEW.reactClass />
          </div>
          <ExpeditionColumn>
            <ExpeditionOdds wrapRewards={narrow} />
          </ExpeditionColumn>
        </FleetColumn>
        <KiraColumn $split $inactive={!showLists}>
          <KiraList />
          <LogPanel />
        </KiraColumn>
      </FleetSection>
    </>
  )
}
