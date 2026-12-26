import type { RootState } from 'views/redux/reducer-factory'

import React, { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import { styled } from 'styled-components'

import { shipRowDataSelectorFactory } from '../ship-parts/selector-factories'
import {
  Gradient,
  ShipAvatar,
  ShipBasic,
  ShipExpBar,
  ShipLabel,
  ShipName,
  ShipSubText,
} from '../ship-parts/styled-components'

/** The left end of a fleet row under the game view: avatar, level, name and next level. */
const Card = styled.div<{ $avatar: boolean }>`
  display: grid;
  grid-template-columns: ${({ $avatar }) => ($avatar ? '70px' : 0)} 150px;
  grid-template-rows: 16px 10px 16px 28px;
  column-gap: 6px;
  align-items: center;
  padding: 3px 0 0 3px;
`

export const TrainingShipCard = ({ shipId }: { shipId: number }) => {
  const { t } = useTranslation(['main', 'resources'])
  const selector = useMemo(() => shipRowDataSelectorFactory(shipId), [shipId])
  const { ship, $ship, $shipTypes, shipAvatarColor } = useSelector((state: RootState) =>
    selector(state),
  )
  const enableAvatar = useSelector(
    (state: RootState) => state.config?.poi?.appearance?.avatar ?? true,
  )
  const [, nextExp = 0, expPercent = 0] = ship?.api_exp ?? []
  const typeName = $shipTypes[$ship?.api_stype ?? 0]?.api_name

  return (
    <Card $avatar={enableAvatar}>
      {enableAvatar && (
        <>
          <ShipAvatar
            mstId={$ship?.api_id ?? -1}
            isDamaged={(ship?.api_nowhp ?? 0) * 2 <= (ship?.api_maxhp ?? 1)}
            height={70}
            useDefaultBG={false}
            useFixedWidth={false}
          />
          <Gradient color={shipAvatarColor} />
        </>
      )}
      <ShipExpBar className="ship-exp-bar" percent={expPercent} $avatar={enableAvatar} />
      <ShipBasic avatar={enableAvatar}>
        <span className="ship-lv">{t('main:Lv', { level: ship?.api_lv || '??' })}</span>
        <ShipLabel className="ship-type">{typeName ? t(`resources:${typeName}`) : '??'}</ShipLabel>
      </ShipBasic>
      <ShipName avatar={enableAvatar}>
        {$ship?.api_name ? t(`resources:${$ship.api_name}`, { keySeparator: 'chiba' }) : '??'}
      </ShipName>
      <ShipSubText avatar={enableAvatar}>{t('main:NextExp', { nextExp })}</ShipSubText>
    </Card>
  )
}
