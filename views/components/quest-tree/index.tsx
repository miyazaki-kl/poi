import type { RootState } from 'views/redux/reducer-factory'

import { Button, ButtonGroup, Checkbox, Icon } from '@blueprintjs/core'
import questData from 'assets/data/quest-tree.json'
import React, { useMemo, useState } from 'react'
import FontAwesome from 'react-fontawesome'
import { Trans, useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import { styled } from 'styled-components'

import type { Period, QuestNode, QuestTreeData } from './tree'

import {
  buildQuestForest,
  PERIODS,
  prerequisitesOf,
  questCategory,
  questPeriod,
  remainingQuests,
} from './tree'

export const name = 'quest-tree-view'

export const displayName = <Trans>main:QuestTree</Trans>

export const icon = <FontAwesome name="sitemap" />

const data: QuestTreeData = questData
const prerequisites = prerequisitesOf(data)

const PERIOD_LABELS = {
  all: 'main:QuestPeriod.All',
  daily: 'main:QuestPeriod.Daily',
  weekly: 'main:QuestPeriod.Weekly',
  monthly: 'main:QuestPeriod.Monthly',
  quarterly: 'main:QuestPeriod.Quarterly',
  yearly: 'main:QuestPeriod.Yearly',
  once: 'main:QuestPeriod.Once',
} as const

/** The colors the game gives its quest categories */
const CATEGORY_COLORS: Record<string, string> = {
  A: '#2e8b57',
  B: '#c23030',
  C: '#5c9e31',
  D: '#1f8a99',
  E: '#b8860b',
  F: '#8a5a3b',
  G: '#7d4fa3',
}

const Container = styled.div`
  height: 100%;
  display: flex;
  flex-direction: column;
  padding: 4px 8px;
  font-size: 12px;
`

const Bar = styled.div`
  flex: none;
  display: flex;
  align-items: center;
  gap: 8px;
  padding-bottom: 6px;
`

const Count = styled.span`
  opacity: 0.6;
  font-variant-numeric: tabular-nums;
`

const Spacer = styled.span`
  flex: 1;
`

const Note = styled.div`
  flex: none;
  padding-bottom: 6px;
  opacity: 0.7;
`

const Scroll = styled.div`
  flex: 1;
  overflow: auto;
`

const Children = styled.div`
  margin-left: 9px;
  padding-left: 9px;
  border-left: 1px solid rgb(128 128 128 / 0.35);
`

const Row = styled.div<{ $active: boolean; $completed: boolean }>`
  display: flex;
  align-items: center;
  gap: 6px;
  height: 24px;
  border-radius: 3px;
  cursor: pointer;
  opacity: ${(props) => (props.$completed ? 0.45 : 1)};
  background: ${(props) => (props.$active ? 'rgb(45 114 210 / 30%)' : 'transparent')};

  &:hover {
    background: rgb(128 128 128 / 0.2);
  }

  .name {
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }
`

const Toggle = styled.span`
  flex: none;
  width: 18px;
  text-align: center;
  opacity: 0.7;
`

const Code = styled.span<{ $color?: string }>`
  flex: none;
  min-width: 44px;
  padding: 0 4px;
  border-radius: 3px;
  background: ${(props) => props.$color ?? '#5f6b7c'};
  color: #fff;
  text-align: center;
  font-weight: 700;
`

const Tag = styled.span`
  flex: none;
  opacity: 0.6;
  white-space: nowrap;
`

const Detail = styled.div`
  margin: 2px 0 6px 24px;
  padding: 6px 10px;
  border-radius: 3px;
  background: rgb(128 128 128 / 0.14);
  white-space: pre-line;
  line-height: 1.6;
`

const codes = (ids: number[]) =>
  ids
    .filter((id) => data[id])
    .map((id) => `${data[id].code} ${data[id].name}`)
    .join('、')

interface NodeViewProps {
  node: QuestNode
  closed: ReadonlySet<number>
  selected: number | null
  activeStates: Record<string, number>
  remaining: ReadonlySet<number> | undefined
  onToggle: (id: number) => void
  onSelect: (id: number) => void
}

const NodeView = (props: NodeViewProps): React.ReactElement => {
  const { node, closed, selected, activeStates, remaining, onToggle, onSelect } = props
  const { t } = useTranslation(['main'])
  const quest = data[node.id]
  const category = questCategory(quest.code)
  const period = questPeriod(quest.code)
  const open = !closed.has(node.id)
  const before = prerequisites.get(node.id) ?? []
  const state = activeStates[node.id]
  const completed = remaining != null && !remaining.has(node.id)

  return (
    <div>
      <Row $active={state != null} $completed={completed} onClick={() => onSelect(node.id)}>
        <Toggle
          onClick={(e) => {
            e.stopPropagation()
            onToggle(node.id)
          }}
        >
          {node.children.length > 0 && <Icon icon={open ? 'chevron-down' : 'chevron-right'} />}
        </Toggle>
        <Code $color={category ? CATEGORY_COLORS[category] : undefined}>{quest.code}</Code>
        <span className="name">{quest.name}</span>
        {period !== 'once' && <Tag>{t(PERIOD_LABELS[period])}</Tag>}
        {state != null && <Tag>{t(state === 3 ? 'main:QuestDone' : 'main:QuestAccepted')}</Tag>}
        {completed && <Tag>{t('main:QuestCompleted')}</Tag>}
        {!open && <Tag>+{node.size}</Tag>}
        {before.length > 1 && (
          <Tag>{t('main:QuestOtherPrerequisites', { num: before.length })}</Tag>
        )}
      </Row>
      {selected === node.id && (
        <Detail>
          <div>{quest.desc}</div>
          {quest.memo && <div>{quest.memo}</div>}
          {before.length > 0 && (
            <div>
              {t('main:QuestPrerequisites')}: {codes(before)}
            </div>
          )}
          {quest.unlock.length > 0 && (
            <div>
              {t('main:QuestUnlocks')}: {codes(quest.unlock)}
            </div>
          )}
        </Detail>
      )}
      {open && node.children.length > 0 && (
        <Children>
          {node.children.map((child) => (
            <NodeView {...props} key={child.id} node={child} />
          ))}
        </Children>
      )}
    </div>
  )
}

const parentIds = (nodes: QuestNode[]): number[] =>
  nodes.flatMap((node) => (node.children.length ? [node.id, ...parentIds(node.children)] : []))

const QuestTreeView = (): React.ReactElement => {
  const { t } = useTranslation(['main'])
  const [period, setPeriod] = useState<Period>('all')
  const [closed, setClosed] = useState<ReadonlySet<number>>(new Set())
  const [selected, setSelected] = useState<number | null>(null)
  const [showCompleted, setShowCompleted] = useState(false)
  const activeQuests = useSelector((state: RootState) => state.info?.quests?.activeQuests)
  const fullList = useSelector((state: RootState) => state.info?.quests?.fullList)
  const questList = useSelector((state: RootState) => state.info?.quests?.questList)

  const remaining = useMemo(
    () => remainingQuests(data, fullList, questList ?? {}),
    [fullList, questList],
  )
  const forest = useMemo(
    () => buildQuestForest(data, period, showCompleted ? undefined : remaining),
    [period, showCompleted, remaining],
  )
  const total = forest.reduce((sum, node) => sum + 1 + node.size, 0)
  const activeStates = useMemo(
    () =>
      Object.fromEntries(
        Object.entries(activeQuests ?? {}).map(([id, quest]) => [id, quest.detail.api_state]),
      ),
    [activeQuests],
  )

  const toggle = (id: number) =>
    setClosed((prev) => {
      const next = new Set(prev)
      if (!next.delete(id)) next.add(id)
      return next
    })

  return (
    <Container>
      <Bar>
        <ButtonGroup>
          {PERIODS.map((key) => (
            <Button key={key} size="small" active={period === key} onClick={() => setPeriod(key)}>
              {t(PERIOD_LABELS[key])}
            </Button>
          ))}
        </ButtonGroup>
        <Count>{total}</Count>
        <Spacer />
        <Checkbox
          checked={showCompleted}
          disabled={!remaining}
          onChange={(e) => setShowCompleted(e.currentTarget.checked)}
          style={{ margin: 0 }}
        >
          {t('main:ShowCompletedQuests')}
        </Checkbox>
        <Button size="small" variant="minimal" onClick={() => setClosed(new Set())}>
          {t('main:ExpandAll')}
        </Button>
        <Button
          size="small"
          variant="minimal"
          onClick={() => setClosed(new Set(parentIds(forest)))}
        >
          {t('main:CollapseAll')}
        </Button>
      </Bar>
      {!remaining && <Note>{t('main:QuestListNeeded')}</Note>}
      <Scroll>
        {forest.map((node) => (
          <NodeView
            key={node.id}
            node={node}
            closed={closed}
            selected={selected}
            activeStates={activeStates}
            remaining={remaining}
            onToggle={toggle}
            onSelect={(id) => setSelected((prev) => (prev === id ? null : id))}
          />
        ))}
      </Scroll>
    </Container>
  )
}

export const reactClass = QuestTreeView
