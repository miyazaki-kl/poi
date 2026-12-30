import type { RootState } from 'views/redux/reducer-factory'

import { Colors, Intent, Tag } from '@blueprintjs/core'
import React, { memo } from 'react'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import { css, styled } from 'styled-components'
import { MaterialIcon } from 'views/components/etc/icon'
import { CondPill, HpBar, HpText, SupplyBar } from 'views/components/ship-parts/gauges'
import { useShipContextMenu } from 'views/components/ship-parts/ship-context-menu'
import { StatusLabel } from 'views/components/ship-parts/statuslabel'
import {
  Gradient,
  ShipAvatar,
  ShipBasic,
  ShipCardZone,
  ShipExpBar,
  ShipFB,
  ShipHP,
  ShipHPProgress,
  ShipIndicators,
  ShipItem,
  ShipLabel,
  ShipName,
  ShipSlot,
  ShipSubText,
  StatusLabelContainer,
  ShipStatusContainer,
} from 'views/components/ship-parts/styled-components'
import { fullSupplyCost } from 'views/components/ship-parts/supply-cost'
import { getSpeedColor, getSpeedLabel, getStatusStyle } from 'views/utils/game-utils'

import { shipRowDataSelectorFactory } from '../ship-parts/selector-factories'
import { AACIIndicator } from './aaci-indicator'
import { AAPBIndicator } from './aapb-indicator'
import { EquipNames } from './equip-names'
import { OASWIndicator } from './oasw-indicator'
import { SHIP_CARD_POPOVER_PROPS, ShipInfoCard } from './ship-info-card'
import { Slotitems } from './slotitems'

const SpeedName = styled.span`
  font-weight: bold;
`

const FleetSupplyAmount = styled.span`
  flex: 0 0 22px;
  font-size: 11px;
  line-height: 14px;
  font-variant-numeric: tabular-nums;
  text-align: end;
`

const FleetShipItem = styled(ShipItem)<{ $lowProfile?: boolean }>`
  ${({ $lowProfile }) =>
    $lowProfile &&
    css`
      grid-template-columns: minmax(84px, 1fr) 60px 24px 44px var(--supply-width, 50px) 170px;
      grid-template-rows: 14px 14px;
      column-gap: 5px;
      min-width: min-content;
      margin-bottom: 2px;
      padding: 2px 6px;
      line-height: 14px;

      /* the needed amounts stand beside the bars */
      &:has(.ship-fb-item > :nth-child(3)) {
        --supply-width: 76px;
      }

      .ship-name {
        grid-area: 1 / 1;
        font-size: 13px;
      }

      .ship-basic {
        grid-area: 2 / 1;
        width: auto;
        overflow: hidden;
        font-size: 11px;
        text-overflow: ellipsis;
      }

      .ship-hp {
        grid-area: 1 / 2;
        align-self: end;
        margin: 0;
      }

      .hp-progress {
        grid-area: 2 / 2;
        align-self: center;
      }

      .status-label {
        grid-area: 1 / 3 / 3 / 4;
        margin: 0;
      }

      .status-cond {
        grid-area: 1 / 4 / 3 / 5;
        margin: 0;
      }

      .ship-fb {
        grid-area: 1 / 5 / 3 / 6;
        justify-content: center;
        padding: 0;

        .material-icon {
          width: 12px;
          height: 12px;
        }
      }

      .ship-card-zone {
        grid-area: 1 / 1 / 3 / 6;
      }

      .ship-slot {
        grid-area: 1 / 6 / 3 / 7;
        align-self: center;
        padding-bottom: 2px;
      }

      .slotitem-container {
        width: 24px;
        height: 24px;

        .slotitem-img {
          width: 22px;
          height: 22px;
          margin: 0;
        }

        &::after {
          bottom: -2px;
        }
      }

      .slotitem-level {
        top: -3px;
      }
    `}
`

/** The usual abbreviation of each ship type, keyed by `api_stype` */
const shipTypeCodes: Record<number, string> = {
  1: 'DE',
  2: 'DD',
  3: 'CL',
  4: 'CLT',
  5: 'CA',
  6: 'CAV',
  7: 'CVL',
  8: 'FBB',
  9: 'BB',
  10: 'BBV',
  11: 'CV',
  12: 'BB',
  13: 'SS',
  14: 'SSV',
  15: 'AP',
  16: 'AV',
  17: 'LHA',
  18: 'CVB',
  19: 'AR',
  20: 'AS',
  21: 'CT',
  22: 'AO',
}

/* a wide row shows the cond over its fuel and ammo: a small caption over the coloured number */
const CondColumn = styled.div`
  grid-column: 6 / 7;
  grid-row: 1 / 4;
  place-self: start center;
  z-index: 101;
  line-height: 1.2;
  text-align: center;

  .cond-caption {
    font-size: 11px;
    opacity: 0.8;
  }

  /* doubled class: outranks the pill's own rules */
  .ship-cond.ship-cond {
    min-width: 0;
    padding: 0;
    background: none;
    font-size: 17px;
  }

  .ship-cond.ship-cond::before {
    content: none;
  }

  .ship-cond.ship-cond.poi-ship-cond-53::before,
  .ship-cond.ship-cond.poi-ship-cond-50::before {
    content: '✧';
    margin-right: 3px;
  }

  /* the fatigue bands were solid fills with their own text colour */
  .ship-cond.ship-cond.poi-ship-cond-20 {
    color: ${Colors.ORANGE4};
  }

  .ship-cond.ship-cond.poi-ship-cond-0 {
    color: ${Colors.RED4};
  }
`

/* HP sits right on its bar, the damage state at the far end of the line */
const HpLine = styled.span`
  display: flex;
  align-items: baseline;
  justify-content: space-between;

  .hp-max {
    color: inherit;
    font-size: 13px;
    opacity: 0.55;
  }

  .hp-damage {
    font-size: 12px;
    color: ${Colors.ORANGE4};
  }

  .hp-damage.heavy {
    color: ${Colors.RED4};
  }
`

/** The in-game damage state for an HP percentage, empty when the ship is unhurt enough */
const damageState = (percent: number) => {
  if (percent <= 25) return '大破'
  if (percent <= 50) return '中破'
  if (percent <= 75) return '小破'
  return ''
}

interface ShipRowProps {
  shipId: number
  enableAvatar?: boolean
  compact?: boolean
  showSpAttackLabel?: boolean
  /** Wide fuel and ammo gauges, and the levels left until the next remodel */
  wideSupply?: boolean
  /** Keep the equipment as icons on a `wideSupply` row */
  iconSlots?: boolean
  showSupplyCost?: boolean
  lowProfile?: boolean
}

export const ShipRow = memo(
  ({
    shipId,
    enableAvatar: avatarEnabled,
    compact,
    showSpAttackLabel,
    wideSupply,
    iconSlots,
    showSupplyCost,
    lowProfile,
  }: ShipRowProps) => {
    'use memo'
    const { t } = useTranslation(['main', 'resources'])
    const selector = React.useMemo(() => shipRowDataSelectorFactory(shipId), [shipId])
    const { ship, $ship, $shipTypes, labelStatus, shipAvatarColor } = useSelector(
      (state: RootState) => selector(state),
    )
    const enableAvatar = avatarEnabled && !lowProfile
    const hideShipName = enableAvatar && compact
    const handleContextMenu = useShipContextMenu(ship, $ship)
    const labelStatusStyle = getStatusStyle(labelStatus)
    const shipMstId = $ship?.api_id ?? -1
    const apiNowhp = ship?.api_nowhp ?? 0
    const apiMaxhp = ship?.api_maxhp ?? 1
    const apiFuel = ship?.api_fuel ?? 0
    const apiBull = ship?.api_bull ?? 0
    const apiFuelMax = $ship?.api_fuel_max ?? 1
    const apiBullMax = $ship?.api_bull_max ?? 1
    const apiLv = ship?.api_lv ?? 0
    const apiCond = ship?.api_cond ?? 49
    const apiSoku = ship?.api_soku ?? 0
    const apiStype = $ship?.api_stype ?? 0
    const apiExp = ship?.api_exp ?? []
    const apiName = $ship?.api_name ?? '??'
    const remodelLevel = $ship?.api_afterlv ?? 0
    const hpPercentage = (apiNowhp / apiMaxhp) * 100
    const fuelPercentage = (apiFuel / apiFuelMax) * 100
    const ammoPercentage = (apiBull / apiBullMax) * 100
    const shipName = apiName ? t(`resources:${apiName}`, { keySeparator: 'chiba' }) : '??'
    const level = t('main:Lv', { level: apiLv || '??' })
    const speed = (
      <SpeedName style={{ color: getSpeedColor(apiSoku) }}>
        {t(`main:${getSpeedLabel(apiSoku)}`)}
      </SpeedName>
    )

    const shipBasicContent = (
      <>
        <span className="ship-lv">{level}</span>
        <ShipLabel className="ship-type">
          {$shipTypes[apiStype]?.api_name ? t(`resources:${$shipTypes[apiStype].api_name}`) : '??'}
        </ShipLabel>
      </>
    )
    // the wide fleet rows are laid out as cards
    const card = wideSupply && enableAvatar
    const supplyCostMaster = showSupplyCost ? $ship : undefined
    const damage = damageState(hpPercentage)
    const shipIndicatorsContent = (
      <>
        <ShipLabel className="ship-speed">
          {shipTypeCodes[apiStype] && `${shipTypeCodes[apiStype]} / `}
          {speed}
        </ShipLabel>
        <AACIIndicator shipId={shipId} />
        <AAPBIndicator shipId={shipId} />
        <OASWIndicator shipId={shipId} />
        {wideSupply && remodelLevel > 0 && (
          <ShipLabel className="ship-remodel">
            {remodelLevel > apiLv
              ? t('main:RemodelIn', { levels: remodelLevel - apiLv })
              : t('main:RemodelReady')}
          </ShipLabel>
        )}
        {showSpAttackLabel && (
          <ShipLabel className="ship-skill-indicator ship-sp-attack" isTag>
            <Tag minimal intent={Intent.DANGER}>
              {t('main:Special Attack')}
            </Tag>
          </ShipLabel>
        )}
      </>
    )

    return (
      <FleetShipItem
        className="ship-item"
        onContextMenu={handleContextMenu}
        data-master-id={$ship?.api_id}
        data-ship-id={shipId}
        avatar={enableAvatar}
        shipName={!hideShipName}
        wideSupply={wideSupply}
        $showSupplyCost={Boolean(supplyCostMaster)}
        $lowProfile={lowProfile}
      >
        {enableAvatar && (
          <>
            <ShipAvatar
              mstId={shipMstId}
              isDamaged={hpPercentage <= 50}
              height={wideSupply ? 70 : 58}
              useDefaultBG={false}
              useFixedWidth={false}
            />
            <Gradient color={shipAvatarColor} />
          </>
        )}

        {!lowProfile && (
          <ShipExpBar className="ship-exp-bar" percent={apiExp[2] ?? 0} $avatar={enableAvatar} />
        )}

        {!hideShipName && (
          <ShipBasic className="ship-basic" avatar={enableAvatar}>
            {lowProfile ? (
              <>
                <span className="ship-lv">{level}</span> {speed}
              </>
            ) : (
              <>
                {shipBasicContent}
                {!enableAvatar && shipIndicatorsContent}
              </>
            )}
          </ShipBasic>
        )}

        {enableAvatar && (
          <ShipIndicators className="ship-basic">
            {hideShipName && shipBasicContent}
            {shipIndicatorsContent}
          </ShipIndicators>
        )}

        {!hideShipName && (
          <>
            <ShipName
              className="ship-name"
              avatar={enableAvatar}
              title={lowProfile ? shipName : undefined}
            >
              {shipName}
            </ShipName>
            {!lowProfile && (
              <ShipSubText className="ship-exp" avatar={enableAvatar}>
                {t('main:NextExp', { nextExp: apiExp[1] })}
              </ShipSubText>
            )}
          </>
        )}

        <ShipHP
          className="ship-hp"
          style={
            card ? { ...labelStatusStyle, alignSelf: 'end', margin: '0 0 9px' } : labelStatusStyle
          }
        >
          {card ? (
            <HpLine className="hp-line">
              <span>
                <HpText now={apiNowhp} max={apiMaxhp} />
              </span>
              {damage && (
                <span className={`hp-damage${damage === '大破' ? ' heavy' : ''}`}>{damage}</span>
              )}
            </HpLine>
          ) : (
            <HpText now={apiNowhp} max={apiMaxhp} compact={lowProfile} />
          )}
        </ShipHP>

        <StatusLabelContainer className="status-label">
          <StatusLabel label={labelStatus} tooltip={false} />
        </StatusLabelContainer>

        {card ? (
          <CondColumn className="status-cond" style={labelStatusStyle}>
            <div className="cond-caption">COND</div>
            <CondPill cond={apiCond} />
          </CondColumn>
        ) : (
          <ShipStatusContainer className="status-cond" style={labelStatusStyle}>
            <CondPill cond={apiCond} compact={lowProfile} />
          </ShipStatusContainer>
        )}

        <ShipHPProgress
          className="hp-progress"
          // the bar stops short of the cond column
          style={card ? { ...labelStatusStyle, gridColumn: '3 / 5' } : labelStatusStyle}
        >
          <HpBar percent={hpPercentage} />
        </ShipHPProgress>

        {/* one hover zone over everything but the slots opens the ship card; each slot
              keeps its own equipment card */}
        <ShipCardZone
          className="ship-card-zone"
          {...SHIP_CARD_POPOVER_PROPS}
          placement="top-start"
          content={<ShipInfoCard shipId={shipId} />}
        >
          <div />
        </ShipCardZone>

        <ShipFB className="ship-fb" style={labelStatusStyle}>
          <span className="ship-fb-item">
            {wideSupply && <MaterialIcon materialId={1} className="material-icon" />}
            <SupplyBar percent={fuelPercentage} horizontal={wideSupply} />
            {supplyCostMaster && (
              <FleetSupplyAmount>
                {fullSupplyCost(supplyCostMaster.api_fuel_max, apiLv) ?? '–'}
              </FleetSupplyAmount>
            )}
          </span>
          <span className="ship-fb-item">
            {wideSupply && <MaterialIcon materialId={2} className="material-icon" />}
            <SupplyBar percent={ammoPercentage} horizontal={wideSupply} />
            {supplyCostMaster && (
              <FleetSupplyAmount>
                {fullSupplyCost(supplyCostMaster.api_bull_max, apiLv) ?? '–'}
              </FleetSupplyAmount>
            )}
          </span>
        </ShipFB>

        {wideSupply && !compact && !iconSlots && !lowProfile ? (
          <EquipNames shipId={shipId} />
        ) : (
          <ShipSlot className="ship-slot" style={labelStatusStyle}>
            <Slotitems shipId={shipId} />
          </ShipSlot>
        )}
      </FleetShipItem>
    )
  },
)
ShipRow.displayName = 'ShipRow'
