import { Button, HTMLTable, Tag } from '@blueprintjs/core'
import React from 'react'
import FontAwesome from 'react-fontawesome'
import { Trans, useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import { styled } from 'styled-components'
import { MaterialIcon } from 'views/components/etc/icon'
import { CondPill } from 'views/components/ship-parts/gauges'
import { constSelector, shipsSelector } from 'views/utils/selectors'
import { remainingRemodels, remodelCost, totalExpForLevel } from 'views/utils/training-plan'

import { toggleTrainingShip, trainingShipsSelector } from './plan'
import { TrainingShipCard } from './ship-card'

export const name = 'training-view'

export const displayName = <Trans>main:TrainingPlan</Trans>

export const icon = <FontAwesome name="star" />

const Scroll = styled.div`
  height: 100%;
  overflow: auto;
  padding: 4px 8px;
`

const PlanTable = styled(HTMLTable)`
  width: 100%;

  th,
  td {
    white-space: nowrap;
    vertical-align: middle !important;
  }

  /* tighter than compact, so that a ship takes as little height as possible */
  &&& td {
    padding-top: 2px;
    padding-bottom: 2px;
  }

  /* the table layout is fixed, so the card's column has to be named */
  th.ship {
    width: 252px;
  }

  th.cond {
    width: 72px;
  }

  th.cond,
  td.cond {
    text-align: center;
  }

  /* narrow number columns leave the room to the costs */
  th.level {
    width: 80px;
  }

  th.exp {
    width: 110px;
  }

  th.cost {
    width: 45%;
  }

  th.remove {
    width: 180px;
  }

  td.remove {
    text-align: right;
  }

  .number {
    text-align: right;
    font-variant-numeric: tabular-nums;
  }
`

const Cost = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 2px 12px;

  img {
    width: 18px;
    height: 18px;
    margin-right: 3px;
    vertical-align: middle;
  }
`

const Empty = styled.div`
  padding: 24px;
  text-align: center;
  opacity: 0.7;
`

const TrainingView = () => {
  const { t } = useTranslation(['main', 'resources'])
  const ids = useSelector(trainingShipsSelector)
  const ships = useSelector(shipsSelector)
  const { $ships, $shipUpgrades, $useitems } = useSelector(constSelector)
  const shipName = (apiName: string) => t(`resources:${apiName}`, { keySeparator: 'chiba' })

  const planned = ids
    .flatMap((id) => {
      const ship = ships[id]
      const $ship = ship && $ships?.[ship.api_ship_id]
      return ship && $ship ? [{ ship, $ship }] : []
    })
    .sort((a, b) => (b.ship.api_lv ?? 0) - (a.ship.api_lv ?? 0))

  if (!planned.length) {
    return <Empty>{t('main:TrainingPlanEmpty')}</Empty>
  }

  return (
    <Scroll>
      <PlanTable compact>
        <thead>
          <tr>
            <th className="ship">{t('main:Ships')}</th>
            <th className="cond">cond</th>
            <th>{t('main:RemodelTo')}</th>
            <th className="number level">{t('main:RemodelLevel')}</th>
            <th className="number exp">{t('main:ExpToRemodel')}</th>
            <th className="cost">{t('main:RemodelCost')}</th>
            <th className="remove" />
          </tr>
        </thead>
        {planned.map(({ ship, $ship }) => {
          const totalExp = ship.api_exp?.[0] ?? 0
          const stages = remainingRemodels($ships ?? {}, $ship.api_id)
          const rows = stages.length ? stages : [undefined]
          return (
            <tbody key={ship.api_id}>
              {rows.map((stage, index) => {
                const target = stage && totalExpForLevel(stage.level)
                const cost = stage && remodelCost($shipUpgrades ?? [], stage)
                return (
                  <tr key={stage?.to.api_id ?? 'none'}>
                    {index === 0 && (
                      <td rowSpan={rows.length}>
                        <TrainingShipCard shipId={ship.api_id} />
                      </td>
                    )}
                    {index === 0 && (
                      <td className="cond" rowSpan={rows.length}>
                        <CondPill cond={ship.api_cond ?? 49} />
                      </td>
                    )}
                    {stage ? (
                      <>
                        <td>{shipName(stage.to.api_name)}</td>
                        <td className="number">{stage.level}</td>
                        <td className="number">
                          {(ship.api_lv ?? 0) >= stage.level ? (
                            <Tag minimal intent="success">
                              {t('main:RemodelReady')}
                            </Tag>
                          ) : target != null ? (
                            Math.max(0, target - totalExp).toLocaleString()
                          ) : (
                            '-'
                          )}
                        </td>
                        <td>
                          <Cost>
                            <span>
                              <MaterialIcon materialId={2} />
                              {cost?.ammo.toLocaleString()}
                            </span>
                            <span>
                              <MaterialIcon materialId={3} />
                              {cost?.steel.toLocaleString()}
                            </span>
                            {cost?.items.map(({ useitemId, count }) => (
                              <span key={useitemId}>
                                {shipName($useitems?.[useitemId]?.api_name ?? '??')} ×{count}
                              </span>
                            ))}
                          </Cost>
                        </td>
                      </>
                    ) : (
                      <td colSpan={4}>{t('main:NoMoreRemodel')}</td>
                    )}
                    {index === 0 && (
                      <td className="remove" rowSpan={rows.length}>
                        <Button small onClick={() => toggleTrainingShip(ship.api_id)}>
                          {t('main:RemoveFromTrainingPlan')}
                        </Button>
                      </td>
                    )}
                  </tr>
                )
              })}
            </tbody>
          )
        })}
      </PlanTable>
    </Scroll>
  )
}

export const reactClass = TrainingView
