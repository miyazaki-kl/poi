import type { RootState } from 'views/redux/reducer-factory'

import { Button, Card } from '@blueprintjs/core'
import moment from 'moment-timezone'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import { styled } from 'styled-components'
import { PanelTitle } from 'views/components/etc/panel-title'
import { success } from 'views/services/alert'

/** How many of the latest entries the button copies */
const COPIED_ENTRIES = 10

const Container = styled(Card)`
  display: flex;
  flex-direction: column;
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

const Entries = styled.div`
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  user-select: text;
  cursor: text;
`

const Row = styled.div`
  padding: 2px 0;
`

/** The claimed quests, to read back or to copy out. */
export const QuestLog = () => {
  const { t } = useTranslation('main')
  const log = useSelector((state: RootState) => state.info?.questLog)
  const lines = (log ?? []).map((entry) => ({
    key: `${entry.time}-${entry.questId}`,
    text: `${moment(entry.time).format('MM/DD HH:mm')} ${entry.title}`,
  }))

  const copy = () => {
    const latest = lines.slice(0, COPIED_ENTRIES)
    return navigator.clipboard
      .writeText(latest.map((line) => line.text).join('\n'))
      .then(() => success(t('main:QuestLogCopied', { num: latest.length })))
  }

  return (
    <Container className="quest-log">
      <Header>
        <PanelTitle>{t('main:QuestLog')}</PanelTitle>
        <Button small icon="duplicate" disabled={!lines.length} onClick={copy}>
          {t('main:CopyLatest', { num: COPIED_ENTRIES })}
        </Button>
      </Header>
      <Entries>
        {lines.map((line) => (
          <Row key={line.key}>{line.text}</Row>
        ))}
      </Entries>
    </Container>
  )
}
