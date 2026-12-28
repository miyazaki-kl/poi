import type { RootState } from 'views/redux/reducer-factory'

import { Intent } from '@blueprintjs/core'
import path from 'path'
import React, { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import { CountdownNotifierLabel } from 'views/components/main/parts/countdown-timer'
import { ROOT } from 'views/env'
import {
  ANCHORAGE_REPAIR_INTERVAL,
  canAnchorageRepair,
} from 'views/redux/middlewares/anchorage-repair'

const getTagIntent = (_props: unknown, timeRemaining: number): Intent =>
  timeRemaining > 0 ? Intent.PRIMARY : Intent.SUCCESS

/**
 * Time left until a return to port heals the ships under 明石's anchorage repair. The
 * game keeps one timer, but it is drawn only on the fleets that can repair.
 */
export const AnchorageTimer = ({ fleetId }: { fleetId: number }) => {
  const { t } = useTranslation('main')
  const since = useSelector((state: RootState) => state.info?.anchorageRepair?.since ?? 0)
  const repairing = useSelector((state: RootState) => canAnchorageRepair(state, fleetId))
  const canNotify = useSelector((state: RootState) => state.misc?.canNotify)
  // the ticker keeps one callback per key, and this timer is drawn in more than one place
  const timerId = useId()
  if (!since || !repairing) return null
  const completeTime = since + ANCHORAGE_REPAIR_INTERVAL

  return (
    <span className="anchorage-repair">
      {t('main:AnchorageRepair')}{' '}
      <CountdownNotifierLabel
        timerKey={`anchorage-repair-${timerId}`}
        completeTime={completeTime}
        getLabelStyle={getTagIntent}
        getNotifyOptions={() =>
          canNotify
            ? {
                type: 'repair',
                // several fleets' lines can draw this timer: one notification for them all,
                // kept apart from the dock ones
                groupKey: 'anchorage',
                title: t('main:AnchorageRepair'),
                message: () => t('main:AnchorageRepairReady'),
                icon: path.join(ROOT, 'assets', 'img', 'operation', 'repair.png'),
                preemptTime: 0,
                completeTime,
              }
            : undefined
        }
      />
    </span>
  )
}
