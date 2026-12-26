import type { RootState } from 'views/redux/reducer-factory'
import type { KiraFilter } from 'views/utils/kira'

import { Card, Tag } from '@blueprintjs/core'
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
import { PanelTitle } from 'views/components/etc/panel-title'
import { CondPill } from 'views/components/ship-parts/gauges'
import { config } from 'views/env'
import { selectShipAvatarColor } from 'views/utils/game-utils'
import { filterKiraShips, KIRA_SORTS, KIRA_TYPE_GROUPS } from 'views/utils/kira'
import {
  constSelector,
  fcdShipTagColorSelector,
  fleetsSelector,
  shipsSelector,
} from 'views/utils/selectors'

const defaultFilter: KiraFilter = {
  sort: 'lvAsc',
  types: ['de', 'dd', 'cl', 'ss'],
  excludeExpedition: true,
  lock: 'all',
  marriage: 'unmarried',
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

const Cond = styled.div`
  grid-column: 4 / 6;
  grid-row: 1 / 3;
  place-self: center end;
`

export const KiraList = () => {
  const { t } = useTranslation(['main', 'resources'])
  const ships = useSelector(shipsSelector)
  const { $ships } = useSelector(constSelector)
  const fleets = useSelector(fleetsSelector)
  const shipTagColor = useSelector(fcdShipTagColorSelector)
  const avatarType = useSelector(
    (state: RootState) => state.config?.poi?.appearance?.avatarType ?? 'rarity',
  )
  const enableAvatar = useSelector(
    (state: RootState) => state.config?.poi?.appearance?.avatar ?? true,
  )
  const saved = useSelector((state: RootState) => state.config?.poi?.kira)
  const filter = useMemo(() => ({ ...defaultFilter, ...saved }), [saved])

  const change = (next: Partial<KiraFilter>) => config.set('poi.kira', { ...filter, ...next })
  const toggleType = (key: string) =>
    change({
      types: filter.types.includes(key)
        ? filter.types.filter((type) => type !== key)
        : [...filter.types, key],
    })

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
  const shown = filterKiraShips(entries, filter, onExpedition)

  return (
    <Panel className="kira-list">
      <PanelTitle>{t('main:KiraListTitle')}</PanelTitle>
      <FilterRow>
        {KIRA_TYPE_GROUPS.map(({ key }) => (
          <TabButton
            key={key}
            small
            aria-pressed={filter.types.includes(key)}
            $selected={filter.types.includes(key)}
            onClick={() => toggleType(key)}
          >
            {t(`main:KiraType_${key}`)}
          </TabButton>
        ))}
      </FilterRow>
      <FilterRow>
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
        <Tag minimal>{t('main:KiraCount', { count: shown.length })}</Tag>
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
            <Cond>
              <CondPill cond={ship.api_cond ?? 49} />
            </Cond>
          </ShipTile>
        ))}
      </List>
    </Panel>
  )
}
