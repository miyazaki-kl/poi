import React from 'react'

import { SettingsPage } from '../components/section'
import { ControlBarConfig } from './control-bar-config'
import { ResolutionConfig } from './resolution-config'
import { TabConfig } from './tab-config'
import { AppearanceConfig, IconsConfig, PanelsConfig } from './theme-config'

export const DisplayConfig = () => (
  <SettingsPage>
    <AppearanceConfig />
    <PanelsConfig />
    <TabConfig />
    <ControlBarConfig />
    <IconsConfig />
    <ResolutionConfig />
  </SettingsPage>
)
