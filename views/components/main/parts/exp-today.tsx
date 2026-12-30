import type { RootState } from 'views/redux/reducer-factory'

import { Button, Popover } from '@blueprintjs/core'
import React, { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import { styled } from 'styled-components'
import { useExpHistory } from 'views/services/exp-history'
import { countedShips, gameDateKey, gained, shipsGained } from 'views/utils/exp-history'

const TOP_SHIPS = 10
const PAST_DAYS = 7

const signed = (value: number) => `+${value.toLocaleString('en-US')}`

const Content = styled.div`
  font-variant-numeric: tabular-nums;
  width: 260px;
  padding: 8px 12px;
`

const Table = styled.table`
  border-collapse: collapse;
  width: 100%;

  td,
  th {
    padding: 1px 0;
    text-align: right;
    white-space: nowrap;
  }

  td + td,
  th + th {
    padding-left: 16px;
  }

  td:first-child,
  th:first-child {
    text-align: left;
  }
`

/* a long day is scrolled, so the past days below stay in sight */
const Ships = styled.div`
  max-height: 360px;
  overflow-y: auto;
`

const Heading = styled.div`
  font-weight: 600;
  margin: 8px 0 2px;

  &:first-child {
    margin-top: 0;
  }
`

const Muted = styled.div`
  opacity: 0.6;
`

const ExpDetail = ({ today }: { today: string }) => {
  const { t } = useTranslation(['main', 'resources'])
  const memberId = useSelector((state: RootState) => state.info?.basic?.api_member_id)
  const $ships = useSelector((state: RootState) => state.const?.$ships)
  const history = useExpHistory(memberId)
  const [showAll, setShowAll] = useState(false)
  const day = history.days[today]
  const ships = countedShips(day).sort(([, a], [, b]) => gained(b.exp) - gained(a.exp))
  const past = Object.keys(history.days).sort().reverse().slice(0, PAST_DAYS)

  return (
    <Content>
      <Heading>{t('main:ExpShipsToday')}</Heading>
      {ships.length ? (
        <Ships>
          <Table>
            <tbody>
              {(showAll ? ships : ships.slice(0, TOP_SHIPS)).map(([id, ship]) => {
                const name = $ships?.[ship.shipId]?.api_name
                return (
                  <tr key={id}>
                    <td>{name ? t(`resources:${name}`) : id}</td>
                    <td>{signed(gained(ship.exp))}</td>
                  </tr>
                )
              })}
            </tbody>
          </Table>
        </Ships>
      ) : (
        <Muted>{t('main:ExpNoGain')}</Muted>
      )}
      {ships.length > TOP_SHIPS && (
        <Button variant="minimal" size="small" onClick={() => setShowAll(!showAll)}>
          {showAll
            ? t('main:ExpTopShips', { count: TOP_SHIPS })
            : t('main:ExpOtherShips', { count: ships.length - TOP_SHIPS })}
        </Button>
      )}
      {past.length > 0 && (
        <>
          <Heading>{t('main:ExpPastDays')}</Heading>
          <Table>
            <thead>
              <tr>
                <th />
                <th>{t('main:Ships')}</th>
                <th>{t('main:ExpAdmiral')}</th>
              </tr>
            </thead>
            <tbody>
              {past.map((date) => (
                <tr key={date}>
                  <td>{date.slice(5).replace('-', '/')}</td>
                  <td>{signed(shipsGained(history.days[date]))}</td>
                  <td>{signed(gained(history.days[date].admiral))}</td>
                </tr>
              ))}
            </tbody>
          </Table>
        </>
      )}
    </Content>
  )
}

/** The experience the ships gained since the game day began, with a breakdown on click. */
export const ExpToday = () => {
  const { t } = useTranslation('main')
  const memberId = useSelector((state: RootState) => state.info?.basic?.api_member_id)
  const history = useExpHistory(memberId)
  // moved on by the timer below, so the count follows the start of the next game day
  const [today, setToday] = useState(() => gameDateKey(Date.now()))

  useEffect(() => {
    const timer = window.setInterval(() => setToday(gameDateKey(Date.now())), 60 * 1000)
    return () => clearInterval(timer)
  }, [])

  if (!memberId) return null
  return (
    <Popover content={<ExpDetail today={today} />} placement="bottom">
      <Button className="exp-today" variant="minimal" size="small" icon="trending-up">
        {t('main:ExpToday', { exp: signed(shipsGained(history.days[today])) })}
      </Button>
    </Popover>
  )
}
