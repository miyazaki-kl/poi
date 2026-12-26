import type { RootState } from 'views/redux/reducer-factory'

import { Position, Intent, Tooltip } from '@blueprintjs/core'
import { map, range, compact } from 'lodash'
import path from 'path'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import { createSelector } from 'reselect'
import { css, styled } from 'styled-components'
import { PanelTitle } from 'views/components/etc/panel-title'
import { getStore } from 'views/create-store'
import { ROOT } from 'views/env'
import i18next from 'views/env-parts/i18next'
import {
  fleetsSelector,
  fleetShipsDataSelectorFactory,
  fleetInBattleSelectorFactory,
} from 'views/utils/selectors'
import { timeToString } from 'views/utils/tools'

import { CountdownNotifierLabel } from './countdown-timer'
import { CardWrapper } from './styled-components'

export const ExpeditionItem = styled.div`
  align-items: center;
  display: flex;
  flex: 1;
  padding: 4px;
`

export const ExpeditionName = styled.span.withConfig({
  shouldForwardProp: (prop) => !['warning', 'success'].includes(prop),
})<{ warning?: boolean; success?: boolean }>`
  flex: 1;
  margin-right: auto;
  overflow: hidden;
  padding-right: 10px;
  text-overflow: ellipsis;
  white-space: nowrap;

  ${({ warning, success }) =>
    warning
      ? css`
          color: #f39c12;
        `
      : success &&
        css`
          color: #00bc8c;
        `}
`

const fleetsExpeditionSelector = createSelector(fleetsSelector, (fleets) =>
  compact(map(fleets, 'api_mission')),
)
const fleetsNamesSelector = createSelector(fleetsSelector, (fleets) =>
  compact(map(fleets, 'api_name')),
)
const emptyMissions: Record<string, never> = {}

const FleetStatus = ({ fleetId, fleetName }: { fleetId: number; fleetName: string }) => {
  const { t } = useTranslation('main')
  // its own element, so that the status stays a text of its own
  const fleet = <span>{t('main:FleetNumberName', { fleetId: fleetId + 1, name: fleetName })} </span>
  const fleetShipsData = useSelector((state: RootState) =>
    fleetShipsDataSelectorFactory(fleetId)(state),
  )
  const fleetInBattle = useSelector((state: RootState) =>
    fleetInBattleSelectorFactory(fleetId)(state),
  )

  if (fleetInBattle) {
    return (
      <ExpeditionName className="expedition-name" success>
        {fleet}
        {t('main:In Sortie')}
      </ExpeditionName>
    )
  }

  const notSuppliedShips = (fleetShipsData ?? []).filter((entry) => {
    const [ship, $ship] = entry ?? []
    if (!ship || !$ship) return false
    return (
      Math.min(
        ship.api_fuel / ($ship?.api_fuel_max ?? 1),
        ship.api_bull / ($ship?.api_bull_max ?? 1),
      ) < 1
    )
  })

  if (notSuppliedShips.length) {
    return (
      <ExpeditionName className="expedition-name" warning>
        {fleet}
        {t('main:Resupply Needed')}
      </ExpeditionName>
    )
  }

  return (
    <ExpeditionName className="expedition-name">
      {fleet}
      {t('main:Ready')}
    </ExpeditionName>
  )
}

const getTagIntent = (_props: unknown, timeRemaining: number): Intent =>
  timeRemaining > 600
    ? Intent.PRIMARY
    : timeRemaining > 60
      ? Intent.WARNING
      : timeRemaining >= 0
        ? Intent.SUCCESS
        : Intent.NONE

const isActive = () => getStore('ui.activeMainTab') === 'main-view'

const basicNotifyConfig = {
  type: 'expedition',
  title: i18next.t('main:Expedition'),
  message: (names: string) => `${names} ${i18next.t('main:mission complete')}`,
  icon: path.join(ROOT, 'assets', 'img', 'operation', 'expedition.png'),
}

export const ExpeditionPanel = ({
  editable,
  alwaysVisible,
}: {
  editable?: boolean
  /** Shown outside the overview tab, so the countdown keeps running on every tab */
  alwaysVisible?: boolean
}) => {
  const fleetsExpedition = useSelector((state: RootState) => fleetsExpeditionSelector(state))
  const fleetNames = useSelector((state: RootState) => fleetsNamesSelector(state))
  const $expeditions = useSelector((state: RootState) => state.const.$missions ?? emptyMissions)
  const notifyBefore = useSelector(
    (state: RootState) => state.config?.poi.notify.expedition.value ?? 60,
  )
  const canNotify = useSelector(
    (state: RootState) => (state.misc as { canNotify?: boolean }).canNotify ?? false,
  )
  const { t } = useTranslation('main')
  return (
    <CardWrapper elevation={editable ? 2 : 0} interactive={editable}>
      {alwaysVisible && <PanelTitle>{t('main:Expedition')}</PanelTitle>}
      {range(1, 4).map((i) => {
        const [status, expeditionId, rawCompleteTime] = fleetsExpedition[i] ?? [-1, 0, -1]
        const fleetName = fleetNames?.[i] ?? '???'
        const expedition = $expeditions?.[expeditionId] ?? {}
        const { api_disp_no, api_name } = expedition
        const expeditionName =
          status === -1
            ? t('main:Locked')
            : `${api_disp_no ?? '???'} - ${api_name ? t(`resources:${api_name}`) : '???'}`
        const completeTime = status > 0 ? rawCompleteTime : -1

        return (
          <ExpeditionItem className="panel-item expedition-item" key={i}>
            {status === 0 ? (
              <FleetStatus fleetId={i} fleetName={fleetName} />
            ) : (
              <ExpeditionName className="expedition-name">{expeditionName}</ExpeditionName>
            )}
            <Tooltip
              position={Position.LEFT}
              disabled={completeTime < 0}
              content={
                <>
                  <strong>{t('main:Return By')}: </strong>
                  {timeToString(completeTime)}
                </>
              }
            >
              <CountdownNotifierLabel
                timerKey={`expedition-${i + 1}`}
                completeTime={completeTime}
                getLabelStyle={getTagIntent}
                getNotifyOptions={() =>
                  canNotify && completeTime >= 0
                    ? {
                        ...basicNotifyConfig,
                        args: fleetName,
                        completeTime,
                        preemptTime: notifyBefore,
                      }
                    : undefined
                }
                isActive={alwaysVisible ? undefined : isActive}
              />
            </Tooltip>
          </ExpeditionItem>
        )
      })}
    </CardWrapper>
  )
}
