import type { RootState } from 'views/redux/reducer-factory'

import { Intent } from '@blueprintjs/core'
import path from 'path'
import React, { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import { CountdownNotifierLabel } from 'views/components/main/parts/countdown-timer'
import { ROOT } from 'views/env'
import { canNosakiSupply, NOSAKI_TIMER_INTERVAL } from 'views/redux/middlewares/nosaki-timer'

const getTagIntent = (_props: unknown, timeRemaining: number): Intent =>
  timeRemaining > 0 ? Intent.PRIMARY : Intent.SUCCESS

/**
 * Time left until a return to port cheers up 野埼's fleet, drawn only while a 野埼 is
 * able to supply one.
 */
export const NosakiTimer = () => {
  const { t } = useTranslation('main')
  const since = useSelector((state: RootState) => state.info?.nosakiTimer?.since ?? 0)
  const supplying = useSelector((state: RootState) => canNosakiSupply(state))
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
        completeTime={completeTime}
        getLabelStyle={getTagIntent}
        getNotifyOptions={() =>
          canNotify
            ? {
                type: 'morale',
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
