import type { RootState } from 'views/redux/reducer-factory'

import { Card } from '@blueprintjs/core'
import moment from 'moment-timezone'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import { styled } from 'styled-components'
import { PanelTitle } from 'views/components/etc/panel-title'

const Container = styled(Card)`
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 6px 8px;
`

const Entries = styled.div`
  flex: 1;
  min-height: 0;
  overflow-y: auto;
`

const Row = styled.div`
  display: flex;
  gap: 8px;
  padding: 2px 0;
`

const Time = styled.span`
  flex: none;
  opacity: 0.6;
`

const resultColors = ['#f39c12', '#00bc8c', '#f1c40f']
const resultKeys = [
  'main:ExpeditionFailed',
  'main:ExpeditionSuccess',
  'main:ExpeditionGreatSuccess',
]

const Result = styled.span<{ $result: number }>`
  color: ${({ $result }) => resultColors[$result]};
`

/** How the past expeditions went. */
export const ExpeditionLog = () => {
  const { t } = useTranslation(['main', 'resources'])
  const log = useSelector((state: RootState) => state.info?.expeditionLog)

  const fleetLabel = (fleetId: number, name?: string) =>
    t('main:FleetNumberName', { fleetId, name: name || '???' })

  return (
    <Container className="expedition-log">
      <PanelTitle>{t('main:ExpeditionLog')}</PanelTitle>
      <Entries>
        {(log ?? []).map((entry) => (
          <Row key={`${entry.time}-${entry.fleetId}`}>
            <Time>{moment(entry.time).format('MM/DD HH:mm')}</Time>
            <Result $result={entry.result}>
              {t(resultKeys[entry.result] ?? resultKeys[0], {
                fleet: fleetLabel(entry.fleetId, entry.fleetName),
                mission: t(`resources:${entry.missionName}`),
              })}
            </Result>
          </Row>
        ))}
      </Entries>
    </Container>
  )
}
