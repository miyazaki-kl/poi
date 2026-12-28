import type { RootState } from 'views/redux/reducer-factory'

import { Intent } from '@blueprintjs/core'
import path from 'path'
import React, { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import { CountdownNotifierLabel } from 'views/components/main/parts/countdown-timer'
import { ROOT } from 'views/env'
import { canNosakiSupply, NOSAKI_TIMER_INTERVAL } from 'views/redux/middlewares/nosaki-timer'
import { resolveTime } from 'views/utils/tools'

/** How far past ready the timer keeps counting, in seconds */
const OVERTIME = 15 * 60

// the countdown runs to the end of the overtime, so ready is `OVERTIME` before its end
const getTagIntent = (_props: unknown, timeRemaining: number): Intent => {
  if (timeRemaining > OVERTIME) return Intent.PRIMARY
  return timeRemaining > 0 ? Intent.SUCCESS : Intent.DANGER
}

const resolveOvertime = (timeRemaining: number): string => {
  const left = timeRemaining - OVERTIME
  return left < 0 ? `-${resolveTime(-left)}` : resolveTime(left)
}

/**
 * Time left until a return to port cheers up 野埼's fleet, then the time gone by since,
 * down to -15 minutes. The game keeps one timer, but it is drawn only on the fleets whose
 * 野埼 is able to supply them.
 */
export const NosakiTimer = ({ fleetId }: { fleetId: number }) => {
  const { t } = useTranslation('main')
  const since = useSelector((state: RootState) => state.info?.nosakiTimer?.since ?? 0)
  const supplying = useSelector((state: RootState) => canNosakiSupply(state, fleetId))
  const canNotify = useSelector((state: RootState) => state.misc?.canNotify)
  // the ticker keeps one callback per key, and this timer is drawn in more than one place
  const timerId = useId()
  if (!since || !supplying) return null
  const completeTime = since + NOSAKI_TIMER_INTERVAL

  return (
    <span className="nosaki-timer">
      {t('main:NosakiSupply')}{' '}
      <CountdownNotifierLabel
        timerKey={`nosaki-supply-${timerId}`}
        completeTime={completeTime + OVERTIME * 1000}
        resolveTime={resolveOvertime}
        getLabelStyle={getTagIntent}
        getNotifyOptions={() =>
          canNotify
            ? {
                type: 'morale',
                // several fleets' lines can draw this timer: one notification for them all,
                // kept apart from the fatigue ones
                groupKey: 'nosaki',
                title: t('main:NosakiSupply'),
                message: () => t('main:NosakiSupplyReady'),
                icon: path.join(ROOT, 'assets', 'img', 'operation', 'sortie.png'),
                preemptTime: 0,
                completeTime,
              }
            : undefined
        }
      />
    </span>
  )
}
