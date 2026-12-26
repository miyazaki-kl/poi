import type { RootState } from 'views/redux/reducer-factory'

import { Button, ButtonGroup, Switch } from '@blueprintjs/core'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import { styled } from 'styled-components'
import { Section } from 'views/components/settings/components/section'
import { RowDescription } from 'views/components/settings/components/setting-row'
import { arrangeTabs, shiftTab, TRAINING_TAB_ID } from 'views/components/tab-area/nav-tabs'
import { sortPlugins } from 'views/components/tab-area/plugin-order'
import { config } from 'views/env'
import { getPluginExports, getPluginLauncher } from 'views/services/plugin-manager/runtime'

import { settingEntryAnchor } from '../schema-types'
import { DISPLAY_ENTRY } from './schema'

const Row = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  padding-block: 2px;

  .bp6-switch {
    flex: 1;
    margin: 0;
  }
`

const emptyList: string[] = []

/** Which tabs show at the top of the right panel, and in what order. */
export const TabConfig = () => {
  const { t } = useTranslation(['setting', 'main'])
  const plugins = useSelector((state: RootState) => state.plugins)
  const pluginConfig = useSelector((state: RootState) => state.config?.poi?.plugin)
  const order = useSelector((state: RootState) => state.config?.poi?.tabarea?.taborder ?? emptyList)
  const hidden = useSelector(
    (state: RootState) => state.config?.poi?.tabarea?.hiddentabs ?? emptyList,
  )

  // the same plugins the tab area can give a tab of their own
  const tabbed = sortPlugins(plugins, pluginConfig?.order, pluginConfig?.favorite).filter(
    (plugin) =>
      plugin.enabled &&
      !getPluginLauncher(plugin) &&
      !plugin.windowURL &&
      !(pluginConfig?.windowmode?.[plugin.id] ?? plugin.windowMode) &&
      getPluginExports(plugin).reactClass,
  )
  const names = new Map([
    [TRAINING_TAB_ID, t('main:TrainingPlan')],
    ...tabbed.map((plugin): [string, string] => [plugin.id, plugin.name]),
  ])
  const ids = arrangeTabs([...names.keys()], order)

  return (
    <Section id={settingEntryAnchor(DISPLAY_ENTRY.tabs)} title={<span>{t('Tabs')}</span>}>
      <RowDescription>{t('tabs-description')}</RowDescription>
      <div>
        {ids.map((id, index) => (
          <Row key={id}>
            <Switch
              checked={!hidden.includes(id)}
              label={names.get(id)}
              onChange={() =>
                config.set(
                  'poi.tabarea.hiddentabs',
                  hidden.includes(id) ? hidden.filter((other) => other !== id) : [...hidden, id],
                )
              }
            />
            <ButtonGroup variant="minimal" size="small">
              <Button
                icon="chevron-up"
                aria-label={t('Move up')}
                disabled={index === 0}
                onClick={() => config.set('poi.tabarea.taborder', shiftTab(ids, id, -1))}
              />
              <Button
                icon="chevron-down"
                aria-label={t('Move down')}
                disabled={index === ids.length - 1}
                onClick={() => config.set('poi.tabarea.taborder', shiftTab(ids, id, 1))}
              />
            </ButtonGroup>
          </Row>
        ))}
      </div>
    </Section>
  )
}
