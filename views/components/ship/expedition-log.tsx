import type { RootState } from 'views/redux/reducer-factory'

import { Button, Card } from '@blueprintjs/core'
import moment from 'moment-timezone'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import { styled } from 'styled-components'
import { PanelTitle } from 'views/components/etc/panel-title'
import { success } from 'views/services/alert'

const Container = styled(Card)`
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 6px 8px;
`

const Header = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;

  > :first-child {
    flex: 1;
  }
`

/** How many of the latest entries the button copies */
const COPIED_ENTRIES = 10

const Entries = styled.div`
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  user-select: text;
  cursor: text;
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

  const describe = (entry: NonNullable<typeof log>[number]) =>
    t(resultKeys[entry.result] ?? resultKeys[0], {
      fleet: fleetLabel(entry.fleetId, entry.fleetName),
      mission: t(`resources:${entry.missionName}`),
    })
  const formatTime = (time: number) => moment(time).format('MM/DD HH:mm')

  const copy = () => {
    const lines = (log ?? [])
      .slice(0, COPIED_ENTRIES)
      .map((entry) => `${formatTime(entry.time)} ${describe(entry)}`)
    return navigator.clipboard
      .writeText(lines.join('\n'))
      .then(() => success(t('main:ExpeditionLogCopied', { num: lines.length })))
  }

  return (
    <Container className="expedition-log">
      <Header>
        <PanelTitle>{t('main:ExpeditionLog')}</PanelTitle>
        <Button small icon="duplicate" disabled={!log?.length} onClick={copy}>
          {t('main:CopyLatest', { num: COPIED_ENTRIES })}
        </Button>
      </Header>
      <Entries>
        {(log ?? []).map((entry) => (
          <Row key={`${entry.time}-${entry.fleetId}`}>
            <Time>{formatTime(entry.time)}</Time>
            <Result $result={entry.result}>{describe(entry)}</Result>
          </Row>
        ))}
      </Entries>
    </Container>
  )
}
