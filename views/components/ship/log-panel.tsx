import type { RootState } from 'views/redux/reducer-factory'

import { Button, Card, SegmentedControl } from '@blueprintjs/core'
import questData from 'assets/data/quest-tree.json'
import moment from 'moment-timezone'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import { styled } from 'styled-components'
import { MaterialIcon } from 'views/components/etc/icon'
import { ResourceChart } from 'views/components/ship/resource-chart'
import { config } from 'views/env'
import { success } from 'views/services/alert'
import { describeResourceCause, resourceChanges } from 'views/utils/resource-log'
import { extensionSelectorFactory } from 'views/utils/selectors'

const questTree: Record<string, { code?: string } | undefined> = questData

const questInfoSelector = extensionSelectorFactory('poi-plugin-quest-info') as (
  state: RootState,
) => { quests?: Record<number, { wiki_id?: string }> } | undefined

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
  padding-bottom: 4px;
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

const Time = styled.span`
  opacity: 0.6;
  margin-right: 6px;
`

const Changes = styled.span`
  display: inline-flex;
  flex-wrap: wrap;
  gap: 0 8px;
  margin-left: 8px;
  vertical-align: bottom;
`

const Change = styled.span<{ $value: number }>`
  display: inline-flex;
  align-items: center;
  gap: 2px;
  color: ${({ $value }) => ($value > 0 ? '#4aa8e8' : '#ff6b5e')};

  img,
  svg {
    height: 16px;
    width: 16px;
  }
`

const resultColors = ['#f39c12', '#00bc8c', '#f1c40f']
const resultKeys = [
  'main:ExpeditionFailed',
  'main:ExpeditionSuccess',
  'main:ExpeditionGreatSuccess',
]

const Text = styled.span<{ $color?: string }>`
  color: ${({ $color }) => $color};
`

const formatTime = (time: number) => moment(time).format('MM/DD HH:mm')

const logTabs = {
  quest: { label: 'main:QuestLog', copied: 'main:QuestLogCopied' },
  resource: { label: 'main:ResourceLog', copied: 'main:ResourceLogCopied' },
  expedition: { label: 'main:ExpeditionLog', copied: 'main:ExpeditionLogCopied' },
  chart: { label: 'main:ResourceChart', copied: undefined },
} as const

type LogTab = keyof typeof logTabs

const isLogTab = (value: unknown): value is LogTab => typeof value === 'string' && value in logTabs

/**
 * The claimed quests, the changes of materials and the past expeditions, to read back or to copy
 * out.
 */
export const LogPanel = () => {
  const { t } = useTranslation(['main', 'resources'])
  const tab = useSelector((state: RootState): LogTab => {
    const value: unknown = state.config?.poi?.tabarea?.logtab
    return isLogTab(value) ? value : 'quest'
  })
  const questLog = useSelector((state: RootState) => state.info?.questLog)
  const resourceLog = useSelector((state: RootState) => state.info?.resourceLog?.entries)
  const expeditionLog = useSelector((state: RootState) => state.info?.expeditionLog)
  const questInfo = useSelector((state: RootState) => questInfoSelector(state)?.quests)

  const listRows: Record<
    Exclude<LogTab, 'chart'>,
    () => {
      key: string
      time: string
      text: string
      color?: string
      changes: ReturnType<typeof resourceChanges>
    }[]
  > = {
    quest: () =>
      (questLog ?? []).map((entry) => {
        // as in the task panel: the quest plugin knows newer quests than the bundled tree
        const code = questInfo?.[entry.questId]?.wiki_id || questTree[entry.questId]?.code
        return {
          key: `${entry.time}-${entry.questId}`,
          time: formatTime(entry.time),
          text: t('main:QuestLogEntry', { quest: code ? `${code} - ${entry.title}` : entry.title }),
          changes: [],
        }
      }),
    resource: () =>
      (resourceLog ?? []).map((entry, i) => ({
        key: `${entry.time}-${entry.source}-${i}`,
        time: formatTime(entry.time),
        text: describeResourceCause(entry, t),
        changes: resourceChanges(entry, t),
      })),
    expedition: () =>
      (expeditionLog ?? []).map((entry) => ({
        key: `${entry.time}-${entry.fleetId}`,
        time: formatTime(entry.time),
        text: t(resultKeys[entry.result] ?? resultKeys[0], {
          fleet: t('main:FleetNumberName', {
            fleetId: entry.fleetId,
            name: entry.fleetName || '???',
          }),
          mission: t(`resources:${entry.missionName}`),
        }),
        color: resultColors[entry.result],
        changes: [],
      })),
  }
  const rows = tab === 'chart' ? [] : listRows[tab]()
  const { copied } = logTabs[tab]

  const copy = (message: string) => {
    const latest = rows
      .slice(0, COPIED_ENTRIES)
      .map((row) =>
        [row.time, row.text, ...row.changes.map((change) => `${change.name}${change.amount}`)].join(
          ' ',
        ),
      )
    return navigator.clipboard
      .writeText(latest.join('\n'))
      .then(() => success(t(message, { num: latest.length })))
  }

  return (
    <Container className="log-panel">
      <Header>
        <SegmentedControl
          size="small"
          options={Object.entries(logTabs).map(([value, { label }]) => ({
            label: t(label),
            value,
          }))}
          value={tab}
          onValueChange={(value) => isLogTab(value) && config.set('poi.tabarea.logtab', value)}
        />
        {copied && (
          <Button small icon="duplicate" disabled={!rows.length} onClick={() => copy(copied)}>
            {t('main:CopyLatest', { num: COPIED_ENTRIES })}
          </Button>
        )}
      </Header>
      {tab === 'chart' ? (
        <ResourceChart />
      ) : (
        <Entries>
          {rows.map((row) => (
            <Row key={row.key}>
              <Time>{row.time}</Time>
              <Text $color={row.color}>{row.text}</Text>
              {row.changes.length > 0 && (
                <Changes>
                  {row.changes.map((change) => (
                    <Change key={change.id} $value={change.value} title={change.name}>
                      <MaterialIcon materialId={change.id} />
                      {change.amount}
                    </Change>
                  ))}
                </Changes>
              )}
            </Row>
          ))}
        </Entries>
      )}
    </Container>
  )
}
