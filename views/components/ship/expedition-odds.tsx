import type { RootState } from 'views/redux/reducer-factory'
import type { ExpeditionShip, ExpeditionResult, Shortage } from 'views/utils/expedition-check'

import { Card } from '@blueprintjs/core'
import { compact } from 'lodash'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import { createSelector } from 'reselect'
import { styled } from 'styled-components'
import { PanelTitle } from 'views/components/etc/panel-title'
import {
  LANDING_CRAFT_CAP,
  checkExpedition,
  landingCraft,
  listedExpeditions,
} from 'views/utils/expedition-check'
import {
  allCVEIdsSelector,
  fleetShipsDataSelectorFactory,
  fleetShipsEquipDataSelectorFactory,
  memoizeId,
} from 'views/utils/selectors'

/** Seaplanes and flying boats, whose ASW does not count towards an expedition */
const RECON_TYPES = [10, 11, 41]

/** The ships of one fleet as the requirements see them, undefined while locked */
const expeditionFleetSelectorFactory = memoizeId((fleetIndex: number) =>
  createSelector(
    [
      fleetShipsDataSelectorFactory(fleetIndex),
      fleetShipsEquipDataSelectorFactory(fleetIndex),
      allCVEIdsSelector,
    ],
    (shipsData, equipsData, escortCarrierIds): ExpeditionShip[] | undefined =>
      shipsData &&
      compact(
        shipsData.map((pair, i): ExpeditionShip | undefined => {
          const [ship, $ship] = pair ?? []
          if (!ship || !$ship) return undefined
          const equips = compact(equipsData?.[i]).map(([, $equip]) => $equip)
          const reconAsw = equips
            .filter(($equip) => RECON_TYPES.includes($equip?.api_type?.[2] ?? 0))
            .reduce((sum, $equip) => sum + ($equip?.api_tais ?? 0), 0)
          return {
            shipId: $ship.api_id,
            level: ship.api_lv ?? 0,
            cond: ship.api_cond ?? 0,
            stype: $ship.api_stype ?? 0,
            isEscortCarrier: escortCarrierIds.includes($ship.api_id),
            asw: (ship.api_taisen?.[0] ?? 0) - reconAsw,
            antiAir: ship.api_taiku?.[0] ?? 0,
            los: ship.api_sakuteki?.[0] ?? 0,
            equips: compact(equips.map(($equip) => $equip?.api_id)),
          }
        }),
      ),
  ),
)

const Container = styled(Card)`
  display: flex;
  flex-direction: column;
  padding: 6px 8px;
`

/* the name and the verdict stay together, the reasons take the rest */
const Table = styled.table`
  width: 100%;
  border-collapse: collapse;
  table-layout: auto;

  tr:nth-child(odd) {
    background-color: rgb(128 128 128 / 0.15);
  }

  td {
    padding: 2px 4px;
    vertical-align: top;
    white-space: nowrap;
  }

  td:last-child {
    width: 100%;
    padding-left: 10px;
    white-space: normal;
  }
`

const Reason = styled.span`
  display: inline-block;
  margin-right: 10px;
  opacity: 0.6;
`

const LandingCraft = styled.div`
  padding: 2px 4px;
`

const Verdict = styled.span<{ $color?: string }>`
  color: ${({ $color }) => $color};
  opacity: ${({ $color }) => ($color ? 1 : 0.4)};
`

const useDescribeShortage = () => {
  const { t } = useTranslation('main')
  return (shortage: Shortage) =>
    shortage.type === 'composition'
      ? shortage.compositions
          .map((composition) =>
            Object.entries(composition)
              .map(([kind, need]) => `${t(`main:ShipKind${kind}`)}${need}`)
              .join(' '),
          )
          .join(' / ')
      : t(`main:Need ${shortage.type}`, { count: shortage.need })
}

/** The verdict and what it lacks, as two cells */
const Cells = ({ result }: { result: ExpeditionResult }) => {
  const { t } = useTranslation('main')
  const describe = useDescribeShortage()
  const { shortages, greatSuccessRate, greatSuccessLack } = result
  const { unsparkled = 0, drums = 0, ships = 0 } = greatSuccessLack ?? {}

  const reasons = shortages.length
    ? shortages.map(describe)
    : compact([
        unsparkled > 0 && t('main:LackSparkle', { num: unsparkled }),
        drums > 0 && t('main:LackDrums', { num: drums }),
        ships > 0 && t('main:LackShips', { num: ships }),
      ])

  return (
    <>
      <td>
        {shortages.length ? (
          <Verdict>{t('main:OddsFailure')}</Verdict>
        ) : greatSuccessRate ? (
          <Verdict $color="#f1c40f">
            {t('main:OddsGreatSuccess', { rate: greatSuccessRate })}
          </Verdict>
        ) : (
          <Verdict $color="#00bc8c">{t('main:OddsSuccess')}</Verdict>
        )}
      </td>
      <td>
        {reasons.map((reason) => (
          <Reason key={reason}>{reason}</Reason>
        ))}
      </td>
    </>
  )
}

/** Whether the fleet selected above would succeed at the common expeditions, as it is equipped now. */
export const ExpeditionOdds = () => {
  const { t } = useTranslation(['main', 'resources'])
  const fleetCount = useSelector((state: RootState) => state.info?.fleets?.length ?? 4)
  const selectedFleetId = useSelector((state: RootState) => state.ui?.activeFleetId ?? 0)
  // as in the ship view, which leaves the first fleet to the one under the game
  const fleetIndex = fleetCount > 1 && selectedFleetId === 0 ? 1 : selectedFleetId
  const ships = useSelector((state: RootState) => expeditionFleetSelectorFactory(fleetIndex)(state))
  const $missions = useSelector((state: RootState) => state.const?.$missions)

  // nothing to tell about the land bases
  if (!ships) return null

  const { count, bonus, remaining, toku } = landingCraft(ships)

  return (
    <Container className="expedition-odds">
      <PanelTitle>
        {t('main:ExpeditionOdds')} - {t('main:FleetOrdinal', { fleetId: fleetIndex + 1 })}
      </PanelTitle>
      <LandingCraft>
        {t('main:LandingCraft', { num: count, bonus, cap: LANDING_CRAFT_CAP })}{' '}
        {remaining
          ? t('main:LandingCraftRemaining', { num: remaining })
          : t('main:LandingCraftFull')}
        {toku > 0 && ` ${t('main:LandingCraftToku', { bonus: toku })}`}
      </LandingCraft>
      <Table>
        <tbody>
          {listedExpeditions.map((expedition) => {
            const { api_disp_no, api_name } = $missions?.[expedition.id] ?? {}
            if (!api_name) return null
            return (
              <tr key={expedition.id}>
                <td>
                  {api_disp_no ?? expedition.id} {t(`resources:${api_name}`)}
                </td>
                <Cells result={checkExpedition(expedition, ships)} />
              </tr>
            )
          })}
        </tbody>
      </Table>
    </Container>
  )
}
