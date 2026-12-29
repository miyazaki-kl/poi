import type { RootState } from 'views/redux/reducer-factory'

import { Button, ButtonGroup, Checkbox, InputGroup, Position, Tooltip } from '@blueprintjs/core'
import React, { useMemo, useState } from 'react'
import FontAwesome from 'react-fontawesome'
import { Trans, useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import { styled } from 'styled-components'
import { SlotitemIcon } from 'views/components/etc/icon'
import { useConfig } from 'views/components/settings/components/use-config'
import { getItemData } from 'views/components/ship/slotitems-data'
import { config } from 'views/env'
import { constSelector, equipsSelector, shipsSelector } from 'views/utils/selectors'

import type { EquipEntry } from './equip-list'

import {
  EQUIP_CATEGORIES,
  equipCategory,
  getCraftableMark,
  groupEquips,
  OTHER_CATEGORY,
} from './equip-list'

export const name = 'inventory-view'

export const displayName = <Trans>main:Inventory</Trans>

export const icon = <FontAwesome name="archive" />

const Container = styled.div`
  height: 100%;
  display: flex;
  flex-direction: column;
  padding: 4px 8px;
  font-size: 12px;
`

const Title = styled.div`
  display: flex;
  align-items: baseline;
  gap: 12px;
  padding-bottom: 4px;
  font-size: 14px;
  font-weight: 700;

  small {
    font-size: 12px;
    font-weight: 400;
    opacity: 0.6;
  }
`

const Items = styled.div`
  flex: none;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 4px;
  padding-bottom: 8px;
`

const Line = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 0 6px;
  height: 22px;

  .name {
    flex: 1;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .count,
  .free {
    text-align: right;
    font-variant-numeric: tabular-nums;
  }

  .count {
    width: 28px;
    font-weight: 700;
  }

  .free {
    width: 36px;
  }

  .craftable {
    flex: 0 0 30px;
    text-align: center;
    font-weight: 700;
  }

  .none {
    opacity: 0.5;
  }

  .star {
    color: #00bc8c;
    font-size: 11px;
  }

  img,
  svg {
    width: 22px;
    height: 22px;
    margin: 0;
  }
`

const Item = styled(Line)`
  height: 26px;
  border-radius: 4px;
  background: rgb(128 128 128 / 0.1);
`

const Filters = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 16px;
  padding-bottom: 8px;

  .bp6-checkbox {
    margin: 0 0 0 auto;
  }
`

const Scroll = styled.div`
  flex: 1;
  min-height: 0;
  overflow-y: auto;
`

const Columns = styled.div`
  column-width: 300px;
  column-gap: 8px;
`

const Group = styled.div`
  break-inside: avoid;
  margin-bottom: 8px;
  border-radius: 4px;
  background: rgb(128 128 128 / 0.07);
`

const GroupHead = styled(Line)`
  font-weight: 700;
  border-bottom: 1px solid rgb(128 128 128 / 0.4);

  .count,
  .free,
  .craftable {
    font-weight: 400;
    font-size: 11px;
    opacity: 0.6;
  }
`

const Row = styled(Line)`
  &:nth-child(odd) {
    background: rgb(128 128 128 / 0.07);
  }
`

const airbaseSelector = (state: RootState) => state.info.airbase
const useitemsSelector = (state: RootState) => state.info.useitems
const wctfItemsSelector = (state: RootState) => state.wctf.items

interface EquipTooltipContentProps {
  equip: Parameters<typeof getItemData>[1] | undefined
  label: string
  level: number
}

// Blueprint mounts the content on demand, so only hovered rows format their stats.
const EquipTooltipContent = ({ equip, label, level }: EquipTooltipContentProps) => {
  const { t } = useTranslation('data')
  return (
    <div>
      <div>
        {label}
        {level > 0 && (
          <strong style={{ color: '#45A9A5' }}>
            {' '}
            <FontAwesome name="star" />
            {level}
          </strong>
        )}
      </div>
      {equip && getItemData(t, equip).map((stat) => <div key={stat}>{stat}</div>)}
    </div>
  )
}

const InventoryView = () => {
  const { t } = useTranslation(['main', 'resources'])
  const equips = useSelector(equipsSelector)
  const ships = useSelector(shipsSelector)
  const airbase = useSelector(airbaseSelector)
  const useitems = useSelector(useitemsSelector)
  const wctfItems = useSelector(wctfItemsSelector)
  const { $equips, $equipTypes, $useitems } = useSelector(constSelector)
  const lockedOnly = useConfig('poi.inventory.lockedOnly', false)
  const [category, setCategory] = useState('All')
  const [query, setQuery] = useState('')
  const translate = (apiName = '??') => t(`resources:${apiName}`, { keySeparator: 'chiba' })

  const groups = useMemo(
    () => groupEquips(equips, ships, airbase, $equips, lockedOnly),
    [equips, ships, airbase, $equips, lockedOnly],
  )
  const needle = query.trim().toLowerCase()
  const matches = (entry: EquipEntry) =>
    !needle || translate($equips?.[entry.masterId]?.api_name).toLowerCase().includes(needle)
  const shown = groups.flatMap(({ typeId, entries }) => {
    if (category !== 'All' && equipCategory(typeId) !== category) return []
    const matched = entries.filter(matches)
    return matched.length ? [{ typeId, entries: matched }] : []
  })
  const listed = shown.flatMap(({ entries }) => entries)
  const items = Object.entries(useitems)
    .filter(([, item]) => item.api_count > 0)
    .sort(([a], [b]) => Number(a) - Number(b))

  return (
    <Container className="inventory">
      <Title>{t('main:Items')}</Title>
      <Items>
        {items.map(([id, item]) => {
          const label = translate($useitems?.[id]?.api_name)
          return (
            <Item key={id} title={label}>
              <span className="name">{label}</span>
              <span className="count">{item.api_count}</span>
            </Item>
          )
        })}
      </Items>
      <Title>
        {t('main:Equipment')}
        <small>
          {t('main:EquipmentTotal', {
            num: listed.reduce((sum, entry) => sum + entry.count, 0),
            kinds: new Set(listed.map((entry) => entry.masterId)).size,
          })}
        </small>
      </Title>
      <Filters>
        <ButtonGroup>
          {['All', ...EQUIP_CATEGORIES.map(({ key }) => key), OTHER_CATEGORY].map((key) => (
            <Button
              key={key}
              size="small"
              active={category === key}
              intent={category === key ? 'primary' : 'none'}
              onClick={() => setCategory(key)}
            >
              {t(`main:EquipCategory.${key}`)}
            </Button>
          ))}
        </ButtonGroup>
        <InputGroup
          size="small"
          type="search"
          leftIcon="search"
          placeholder={t('main:SearchByName')}
          value={query}
          onValueChange={setQuery}
        />
        <Checkbox
          checked={lockedOnly}
          label={t('main:ExcludeUnlockedEquipment')}
          onChange={() => config.set('poi.inventory.lockedOnly', !lockedOnly)}
        />
      </Filters>
      <Scroll>
        <Columns>
          {shown.map(({ typeId, entries }) => (
            <Group key={typeId}>
              <GroupHead>
                <span className="name">{translate($equipTypes?.[typeId]?.api_name)}</span>
                <span className="count">{t('main:Owned')}</span>
                <span className="free">{t('main:Unequipped')}</span>
                <span className="craftable">{t('main:EquipmentCraftable')}</span>
              </GroupHead>
              {entries.map((entry) => {
                const $equip = $equips?.[entry.masterId]
                const label = translate($equip?.api_name)
                const craftableMark = getCraftableMark(wctfItems, entry.masterId)
                return (
                  <Tooltip
                    key={`${entry.masterId}:${entry.level}`}
                    position={Position.TOP}
                    openOnTargetFocus={false}
                    content={
                      <EquipTooltipContent equip={$equip} label={label} level={entry.level} />
                    }
                    renderTarget={({ isOpen: _isOpen, ...targetProps }) => (
                      <Row {...targetProps}>
                        <SlotitemIcon slotitemId={$equip?.api_type[3]} />
                        <span className="name">{label}</span>
                        {entry.level > 0 && <span className="star">★{entry.level}</span>}
                        <span className="count">{entry.count}</span>
                        <span className={entry.free ? 'free' : 'free none'}>{entry.free}</span>
                        <span className={craftableMark === '○' ? 'craftable' : 'craftable none'}>
                          {craftableMark}
                        </span>
                      </Row>
                    )}
                  />
                )
              })}
            </Group>
          ))}
        </Columns>
      </Scroll>
    </Container>
  )
}

export const reactClass = InventoryView
