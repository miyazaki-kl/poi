import type { RootState } from 'views/redux/reducer-factory'

import moment from 'moment-timezone'
import { observe, observer } from 'redux-observers'
import { store } from 'views/create-store'
import i18next from 'views/env-parts/i18next'
import { appendLogLine } from 'views/utils/log-file'
import { describeResourceCause, resourceChanges } from 'views/utils/resource-log'

const resultKeys = [
  'main:ExpeditionFailed',
  'main:ExpeditionSuccess',
  'main:ExpeditionGreatSuccess',
]

const formatTime = (time: number) => moment(time).format('YYYY/MM/DD HH:mm')

/** Writes each new log entry to a file too, which keeps what the screen drops. */
observe(store, [
  observer(
    (state: RootState) => state.info.expeditionLog?.[0],
    (_dispatch, entry) => {
      if (!entry) return
      const text = i18next.t(resultKeys[entry.result] ?? resultKeys[0], {
        fleet: i18next.t('main:FleetNumberName', {
          fleetId: entry.fleetId,
          name: entry.fleetName || '???',
        }),
        mission: i18next.t(`resources:${entry.missionName}`),
      })
      void appendLogLine('expedition', `${formatTime(entry.time)} ${text}`)
    },
  ),
  observer(
    (state: RootState) => state.info.questLog?.[0],
    (_dispatch, entry) => {
      if (entry) void appendLogLine('quest', `${formatTime(entry.time)} ${entry.title}`)
    },
  ),
  observer(
    (state: RootState) => state.info.resourceLog?.latest,
    (_dispatch, entry) => {
      if (!entry) return
      const t = (key: string, options?: Record<string, unknown>) => i18next.t(key, options ?? {})
      const changes = resourceChanges(entry, t).map(({ name, amount }) => `${name}${amount}`)
      const line = [formatTime(entry.time), describeResourceCause(entry, t), ...changes].join(' ')
      void appendLogLine('resource', line)
    },
  ),
])
