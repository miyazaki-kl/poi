import type { RootState } from 'views/redux/reducer-factory'
import type { KiraFilter } from 'views/utils/kira'

import { Card, Checkbox, SegmentedControl, Tag } from '@blueprintjs/core'
import React, { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import { styled } from 'styled-components'
import { FilterSelect } from 'views/components/etc/global-search/filter-select'
import {
  FilterRow,
  RowAvatar,
  ShipTile,
  TabButton,
  TileGradient,
  TileLevel,
  TileName,
} from 'views/components/etc/global-search/styles'
import { CondPill } from 'views/components/ship-parts/gauges'
import { SupplyCost } from 'views/components/ship-parts/supply-cost'
import { config } from 'views/env'
import { selectShipAvatarColor } from 'views/utils/game-utils'
import {
  EXPEDITION_TYPES,
  filterExpeditionShips,
  filterKiraShips,
  KIRA_SORTS,
  KIRA_TYPE_GROUPS,
  NOSAKI_NARROW_COND,
  NOSAKI_TARGET_COND,
  selectKiraTypes,
} from 'views/utils/kira'
import {
  canEquipDaihatsuSelector,
  constSelector,
  fcdShipTagColorSelector,
  fleetsSelector,
  shipsSelector,
} from 'views/utils/selectors'

const defaultFilter: KiraFilter = {
  sort: 'lvAsc',
  types: ['de'],
  excludeExpedition: true,
  lock: 'all',
  marriage: 'unmarried',
}

// every ship shows until narrowed down
const defaultNosakiFilter: KiraFilter & { narrow: boolean } = {
  sort: 'lvDesc',
  types: KIRA_TYPE_GROUPS.map(({ key }) => key),
  excludeExpedition: false,
  lock: 'all',
  marriage: 'all',
  narrow: false,
}

const defaultExpeditionFilter: KiraFilter & { kiraOnly: boolean } = {
  ...defaultFilter,
  types: ['daihatsu'],
  marriage: 'all',
  kiraOnly: false,
}

const Panel = styled(Card)`
  display: flex;
  flex-direction: column;
  gap: 4px;
  height: 100%;
  min-height: 0;
  padding: 4px;
  font-size: 12px;
`

const List = styled.div`
  display: grid;
  flex: 1;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  align-content: start;
  grid-auto-rows: max-content;
  gap: 3px 8px;
  min-height: 0;
  overflow-y: auto;
`

// between the name and the condition: where the ship is now
const Places = styled.div`
  grid-column: 3 / 4;
  grid-row: 1 / 3;
  place-self: center end;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 2px;

  .bp6-tag {
    min-height: 16px;
    padding: 0 4px;
    font-size: 10px;
    line-height: 16px;
  }
`

const Cond = styled.div`
  grid-column: 4 / 6;
  grid-row: 1 / 3;
  place-self: center end;
`

const CandidateSupplyCost = styled(SupplyCost)`
  grid-column: 4 / 5;
  grid-row: 1 / 3;
  place-self: center start;
`

export const KiraList = () => {
  const { t } = useTranslation(['main', 'resources'])
  const ships = useSelector(shipsSelector)
  const { $ships } = useSelector(constSelector)
  const fleets = useSelector(fleetsSelector)
  const canEquipDaihatsu = useSelector(canEquipDaihatsuSelector)
  // the fleet each ship is in, by its number in the game
  const fleetOfShip = useMemo(
    () =>
      new Map<number, number>(
        (fleets ?? []).flatMap((fleet, i) =>
          (fleet?.api_ship ?? []).map((id): [number, number] => [id, i + 1]),
        ),
      ),
    [fleets],
  )
  const shipTagColor = useSelector(fcdShipTagColorSelector)
  const avatarType = useSelector(
    (state: RootState) => state.config?.poi?.appearance?.avatarType ?? 'rarity',
  )
  const enableAvatar = useSelector(
    (state: RootState) => state.config?.poi?.appearance?.avatar ?? true,
  )
  const savedKira = useSelector((state: RootState) => state.config?.poi?.kira)
  const savedNosaki = useSelector((state: RootState) => state.config?.poi?.nosakiList)
  const savedExpedition = useSelector((state: RootState) => state.config?.poi?.expeditionList)
  const tab = savedKira?.tab ?? 'kira'
  const nosaki = tab === 'nosaki'
  const expedition = tab === 'expedition'
  const kiraFilter = useMemo(
    () => ({
      ...defaultFilter,
      ...savedKira,
      types: selectKiraTypes(savedKira?.types, defaultFilter.types),
    }),
    [savedKira],
  )
  const nosakiFilter = useMemo(() => ({ ...defaultNosakiFilter, ...savedNosaki }), [savedNosaki])
  const expeditionFilter = useMemo(() => {
    const selectedType = EXPEDITION_TYPES.find((type) => savedExpedition?.types?.includes(type))
    return {
      ...defaultExpeditionFilter,
      ...savedExpedition,
      types: selectedType ? [selectedType] : defaultExpeditionFilter.types,
    }
  }, [savedExpedition])
  const filter = expedition ? expeditionFilter : nosaki ? nosakiFilter : kiraFilter
  const types = expedition ? EXPEDITION_TYPES : KIRA_TYPE_GROUPS.map(({ key }) => key)
  const configKey = expedition ? 'poi.expeditionList' : nosaki ? 'poi.nosakiList' : 'poi.kira'

  const change = (next: Partial<KiraFilter & { narrow: boolean; kiraOnly: boolean }>) =>
    config.set(configKey, { ...filter, ...next })
  const allKiraTypes = tab === 'kira' && filter.types.length === KIRA_TYPE_GROUPS.length
  const toggleType = (key: string) => {
    if (!nosaki) {
      if (allKiraTypes || !filter.types.includes(key)) change({ types: [key] })
      return
    }
    change({
      types: filter.types.includes(key)
        ? filter.types.filter((type) => type !== key)
        : [...filter.types, key],
    })
  }

  const entries = useMemo(
    () =>
      Object.values(ships).flatMap((ship) => {
        const $ship = $ships?.[ship.api_ship_id]
        return $ship ? [{ ship, $ship, stype: $ship.api_stype }] : []
      }),
    [ships, $ships],
  )
  // the fleets out on an expedition, resupply and return included
  const onExpedition = useMemo(
    () =>
      new Set<number>(
        (fleets ?? []).flatMap((fleet) =>
          (fleet?.api_mission?.[0] ?? 0) > 0 ? (fleet.api_ship ?? []) : [],
        ),
      ),
    [fleets],
  )
  const condLimit = nosakiFilter.narrow ? NOSAKI_NARROW_COND : NOSAKI_TARGET_COND
  const shown = expedition
    ? filterExpeditionShips(entries, expeditionFilter, onExpedition, canEquipDaihatsu)
    : filterKiraShips(
        entries,
        filter,
        onExpedition,
        nosaki ? (cond) => cond < condLimit : undefined,
      )

  return (
    <Panel className="kira-list">
      <SegmentedControl
        size="small"
        options={[
          { label: t('main:KiraListTitle'), value: 'kira' },
          { label: t('main:NosakiListTitle'), value: 'nosaki' },
          { label: t('main:ExpeditionListTitle'), value: 'expedition' },
        ]}
        value={tab}
        onValueChange={(tab) => {
          if (tab === 'kira' || tab === 'nosaki' || tab === 'expedition') {
            config.set('poi.kira.tab', tab)
          }
        }}
      />
      <FilterRow>
        {types.map((key) => {
          const selected = !allKiraTypes && filter.types.includes(key)
          return (
            <TabButton
              key={key}
              small
              aria-pressed={selected}
              $selected={selected}
              onClick={() => toggleType(key)}
            >
              {t(`main:KiraType_${key}`)}
            </TabButton>
          )
        })}
        {tab === 'kira' && (
          <TabButton
            small
            aria-pressed={allKiraTypes}
            $selected={allKiraTypes}
            onClick={() => change({ types: KIRA_TYPE_GROUPS.map(({ key }) => key) })}
          >
            {t('main:KiraType_all')}
          </TabButton>
        )}
      </FilterRow>
      <FilterRow>
        {expedition && (
          <Checkbox
            checked={expeditionFilter.kiraOnly}
            label={t('main:ExpeditionKiraOnly')}
            onChange={(e) => change({ kiraOnly: e.currentTarget.checked })}
            style={{ margin: 0 }}
          />
        )}
        {nosaki && (
          <TabButton
            small
            aria-pressed={nosakiFilter.narrow}
            $selected={nosakiFilter.narrow}
            onClick={() => change({ narrow: !nosakiFilter.narrow })}
          >
            {t('main:NosakiNarrow')}
          </TabButton>
        )}
        <TabButton
          small
          aria-pressed={filter.excludeExpedition}
          $selected={filter.excludeExpedition}
          onClick={() => change({ excludeExpedition: !filter.excludeExpedition })}
        >
          {t('main:ExcludeExpedition')}
        </TabButton>
        <FilterSelect
          value={filter.lock}
          onSelect={(lock) => change({ lock })}
          width="9em"
          options={[
            { value: 'all' as const, label: t('main:LockAll') },
            { value: 'locked' as const, label: t('main:LockedOnly') },
            { value: 'unlocked' as const, label: t('main:UnlockedOnly') },
          ]}
        />
        <FilterSelect
          value={filter.marriage}
          onSelect={(marriage) => change({ marriage })}
          width="10em"
          options={[
            { value: 'all' as const, label: t('main:MarriageAll') },
            { value: 'married' as const, label: t('main:MarriedOnly') },
            { value: 'unmarried' as const, label: t('main:UnmarriedOnly') },
          ]}
        />
        <FilterSelect
          value={filter.sort}
          onSelect={(sort) => change({ sort })}
          width="10em"
          options={KIRA_SORTS.map((value) => ({ value, label: t(`main:KiraSort_${value}`) }))}
        />
        <Tag minimal>
          {t(expedition ? 'main:ExpeditionCount' : nosaki ? 'main:NosakiCount' : 'main:KiraCount', {
            count: shown.length,
          })}
        </Tag>
      </FilterRow>
      <List>
        {shown.map(({ ship, $ship }) => (
          <ShipTile key={ship.api_id} $avatar={enableAvatar}>
            {enableAvatar && (
              <>
                <RowAvatar
                  mstId={$ship.api_id}
                  isDamaged={(ship.api_nowhp ?? 0) * 2 <= (ship.api_maxhp ?? 1)}
                  useDefaultBG={false}
                  useFixedWidth={false}
                  height={38}
                />
                <TileGradient
                  color={selectShipAvatarColor(ship, $ship, shipTagColor, avatarType)}
                />
              </>
            )}
            <TileName $avatar={enableAvatar}>
              {t(`resources:${$ship.api_name}`, { keySeparator: 'chiba' })}
            </TileName>
            <TileLevel $avatar={enableAvatar}>{t('main:Lv', { level: ship.api_lv })}</TileLevel>
            <Places>
              {fleetOfShip.has(ship.api_id) && (
                <Tag minimal intent="primary">
                  {t('main:FleetNumber', { fleetId: fleetOfShip.get(ship.api_id) })}
                </Tag>
              )}
              {onExpedition.has(ship.api_id) && (
                <Tag minimal intent="warning">
                  {t('main:OnExpedition')}
                </Tag>
              )}
            </Places>
            {expedition && <CandidateSupplyCost master={$ship} level={ship.api_lv ?? 0} />}
            <Cond>
              <CondPill cond={ship.api_cond ?? 49} />
            </Cond>
          </ShipTile>
        ))}
      </List>
    </Panel>
  )
}
