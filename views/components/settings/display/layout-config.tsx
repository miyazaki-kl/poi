import { compact } from 'lodash'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { styled } from 'styled-components'
import { OptionTiles, SettingRow } from 'views/components/settings/components/setting-row'
import { useConfig } from 'views/components/settings/components/use-config'

import { settingEntryAnchor } from '../schema-types'
import { DISPLAY_ENTRY, TAB_LAYOUT_OPTIONS } from './schema'

const SVG = {
  singleTab: (
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16">
      <path fill="currentColor" d="M1 1v12h14V1H1zm1 3h12v8H2V4z" />
    </svg>
  ),
  doubleTabHorizontal: (
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16">
      <path fill="currentColor" d="M1 1v12h14V1H1zm1 3h4.999v8H2V4zm12 8H8.999V4H14v8z" />
    </svg>
  ),
  doubleTabVertical: (
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16">
      <path d="M1 2v12h14V2H1zm13 11H2v-3h12v3zm0-5H2V5h12v3z" id="iconBg" fill="currentColor" />
    </svg>
  ),
}

interface IconProps {
  $invertX?: boolean
  $invertY?: boolean
  children?: React.ReactNode
}

const Icon = styled.span<IconProps>`
  height: 16px;
  line-height: 16px;
  min-width: 16px;
  display: flex;
  transform: ${(props) =>
    compact([props.$invertX && 'scaleX(-1)', props.$invertY && 'scaleY(-1)']).join(' ')};
`

/** Single or split tab area; lives in the Panels section of the Display tab. */
export const TabAreaRow = () => {
  const { t } = useTranslation('setting')
  const enableDoubleTabbed = useConfig('poi.tabarea.double', false)
  const verticalDoubleTabbed = useConfig('poi.tabarea.vertical', false)

  const handleSetDoubleTabbed = (doubleTabbed: boolean, vertical?: boolean) => {
    config.set('poi.tabarea.double', doubleTabbed)
    if (doubleTabbed && vertical !== undefined) {
      config.set('poi.tabarea.vertical', vertical)
    }
  }

  return (
    <SettingRow id={settingEntryAnchor(DISPLAY_ENTRY.tabArea)} label={t('Tab area')} stacked>
      <OptionTiles
        options={[
          {
            key: 'single',
            label: t(TAB_LAYOUT_OPTIONS.single),
            icon: <Icon $invertX>{SVG.singleTab}</Icon>,
            active: !enableDoubleTabbed,
            onClick: () => handleSetDoubleTabbed(false),
          },
          {
            key: 'side-by-side',
            label: t(TAB_LAYOUT_OPTIONS['side-by-side']),
            icon: <Icon>{SVG.doubleTabHorizontal}</Icon>,
            active: enableDoubleTabbed && !verticalDoubleTabbed,
            onClick: () => handleSetDoubleTabbed(true, false),
          },
          {
            key: 'stacked',
            label: t(TAB_LAYOUT_OPTIONS.stacked),
            icon: <Icon $invertY>{SVG.doubleTabVertical}</Icon>,
            active: enableDoubleTabbed && verticalDoubleTabbed,
            onClick: () => handleSetDoubleTabbed(true, true),
          },
        ]}
      />
    </SettingRow>
  )
}
