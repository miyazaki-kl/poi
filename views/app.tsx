import type { ConfigInstance } from 'lib/config'

import { ResizeSensor, Popover, BlueprintProvider } from '@blueprintjs/core'
import * as remote from '@electron/remote'
import { webFrame } from 'electron'
import { debounce } from 'lodash'
import React, { useEffect, useMemo } from 'react'
import { createRoot } from 'react-dom/client'
import { I18nextProvider } from 'react-i18next'
import { useDispatch, useSelector, Provider } from 'react-redux'

import '../assets/css/app.css'
import '../assets/css/global.css'
import { ThemeProvider } from 'styled-components'

import type { RootState } from './redux/reducer-factory'

import BasicAuth from './components/etc/http-basic-auth'
import { TitleBarWrapper } from './components/etc/menu'
import ModalTrigger from './components/etc/modal'
import { WindowEnv } from './components/etc/window-env'
import { store, getStore } from './create-store'
import i18next from './env-parts/i18next'
import { KanGameWrapper } from './kan-game-wrapper'
import { PoiApp } from './poi-app'
import { createLayoutUpdateAction } from './redux/actions/layout'
import { startBackgroundUpdateService } from './services/background-updates'
import { darkTheme, lightTheme } from './theme'
import { POPOVER_MODIFIERS } from './utils/tools'

const config: ConfigInstance = remote.require('./lib/config')

// Disable OSX zoom
webFrame.setVisualZoomLevelLimits(1, 1)

// Alert functions
require('./services/alert')

// configure Popover (including Tooltip)
// ATTENTION default props will be overridden by providing props
Popover.defaultProps.modifiers = POPOVER_MODIFIERS

const Poi = () => {
  const dispatch = useDispatch()
  const theme = useSelector((state: RootState) => state.config?.poi?.appearance?.theme ?? 'dark')

  const handleResize = useMemo(
    () =>
      debounce((entries: ResizeObserverEntry[]) => {
        entries.forEach((entry) => {
          const { width, height } = entry.contentRect
          if (
            width !== 0 &&
            height !== 0 &&
            (width !== getStore('layout.window.width') ||
              height !== getStore('layout.window.height'))
          ) {
            dispatch(createLayoutUpdateAction({ window: { width, height } }))
          }
        })
      }, 50),
    [dispatch],
  )

  useEffect(() => {
    return () => handleResize.cancel()
  }, [handleResize])

  // Anchor the FCD / WctfDB refresh to the shell actually being mounted and
  // painted, not to services.ts module evaluation (which can precede a slow
  // first render by seconds). The service keeps its own post-paint delay.
  useEffect(() => {
    const frame = requestAnimationFrame(() => startBackgroundUpdateService())
    return () => cancelAnimationFrame(frame)
  }, [])

  return (
    <ThemeProvider theme={theme === 'dark' ? darkTheme : lightTheme}>
      <>
        {config.get(
          'poi.appearance.customtitlebar',
          process.platform === 'win32' || process.platform === 'linux',
        ) && (
          <title-bar>
            <TitleBarWrapper />
          </title-bar>
        )}
        <ResizeSensor onResize={handleResize}>
          <poi-main style={{ flexFlow: 'row nowrap' }}>
            <KanGameWrapper key="frame" />
            <PoiApp />
          </poi-main>
        </ResizeSensor>
        <ModalTrigger />
        <BasicAuth />
      </>
    </ThemeProvider>
  )
}

const ReactRoot = createRoot(document.getElementById('poi')!)
ReactRoot.render(
  <I18nextProvider i18n={i18next}>
    <Provider store={store}>
      <WindowEnv.Provider
        value={{
          window,
          mountPoint: document.body,
        }}
      >
        <BlueprintProvider portalContainer={document.body}>
          <Poi />
        </BlueprintProvider>
      </WindowEnv.Provider>
    </Provider>
  </I18nextProvider>,
)
