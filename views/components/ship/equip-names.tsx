import type { RootState } from 'views/redux/reducer-factory'

import path from 'path'
import React, { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import { styled } from 'styled-components'
import { SlotitemIcon } from 'views/components/etc/icon'
import { slotitemsDataSelectorFactory } from 'views/components/ship-parts/selector-factories'
import { ALevel } from 'views/components/ship-parts/styled-components'
import { equipIsAircraft } from 'views/utils/game-utils'

import { Slotitems } from './slotitems'

// above the ship card's hover zone, so the expansion slot keeps its own tooltip
const Area = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  grid-column: 7 / 9;
  grid-row: 1 / 5;
  min-width: 0;
  position: relative;
  z-index: 103;
`

const List = styled.div`
  flex: 0 1 230px;
  min-width: 0;
  font-size: 11px;
`

const Line = styled.div`
  display: flex;
  align-items: center;
  gap: 4px;
  height: 14px;
  line-height: 14px;

  .slotitem-img {
    display: flex;
    flex: 0 0 14px;
    width: 14px;
    height: 14px;

    img,
    svg {
      width: 14px;
      height: 14px;
    }
  }

  .alv-img {
    flex: none;
    height: 13px;
    margin: 0;
  }
`

const Name = styled.span`
  overflow: hidden;
  text-overflow: ellipsis;
`

const Onslot = styled.span<{ $short: boolean }>`
  color: ${({ $short, theme }) => ($short ? theme.ORANGE3 : 'inherit')};
  opacity: 0.8;
`

/**
 * The equipment slots, one to a line: icon, name, proficiency, and planes aboard (over the
 * capacity once some are lost). The reinforcement expansion keeps the fleet tab's icon,
 * beside the list.
 */
export const EquipNames = ({ shipId }: { shipId: number }) => {
  const { t } = useTranslation('resources')
  const selector = useMemo(() => slotitemsDataSelectorFactory(shipId), [shipId])
  const { api_maxeq, equipsData } = useSelector((state: RootState) => selector(state))

  // the last entry is the reinforcement-expansion slot
  return (
    <Area className="ship-equip-names">
      <List>
        {equipsData?.slice(0, -1).map((equipData, i) => {
          const [equip, $equip, onslot] = equipData ?? []
          const name = $equip?.api_name
            ? t(`resources:${$equip.api_name}`, { keySeparator: '%%%%' })
            : '-'
          const level = equip?.api_level ?? 0
          const text = level > 0 ? `${name} ★${level}` : name
          const alv = equip?.api_alv ?? 0
          const maxOnslot = api_maxeq?.[i] ?? 0
          const short = (onslot ?? 0) < maxOnslot
          return (
            <Line key={i} title={text}>
              <SlotitemIcon className="slotitem-img" slotitemId={$equip?.api_type[3] ?? 0} />
              <Name>{text}</Name>
              {$equip && equipIsAircraft($equip) && (
                <>
                  {alv >= 1 && alv <= 7 && (
                    <ALevel
                      className="alv-img"
                      src={path.join('assets', 'svg', 'reconstructed', 'airplane', `alv${alv}.svg`)}
                    />
                  )}
                  <Onslot $short={short}>{short ? `${onslot}/${maxOnslot}` : `×${onslot}`}</Onslot>
                </>
              )}
            </Line>
          )
        })}
      </List>
      <Slotitems shipId={shipId} exslotOnly />
    </Area>
  )
}
