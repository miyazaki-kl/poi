import * as remote from '@electron/remote'
import { dispatch, getStore } from 'views/create-store'
import { config } from 'views/env'
import { subscribeConfigSet } from 'views/env-parts/config-events'
import { createLayoutWebviewUseFixedResolutionAction } from 'views/redux/actions/layout'

import { MIN_WEBVIEW_WIDTH } from './utils'

// polyfill
if (!(config.get('poi.webview.width', 1200) >= MIN_WEBVIEW_WIDTH)) {
  config.set('poi.webview.width', 1200)
}
const additionalStyle = document.createElement('style')
const layoutWebContents = remote.getCurrentWindow().webContents

const handleLayoutDomReady = () => {
  document.head.appendChild(additionalStyle)
}

layoutWebContents.on('dom-ready', handleLayoutDomReady)

const adjustSize = () => {
  try {
    dispatch(
      createLayoutWebviewUseFixedResolutionAction(
        Boolean(getStore('config.poi.webview.useFixedResolution')),
      ),
    )
  } catch (error) {
    console.error(error)
  }
}

// Keep sizing synchronous on startup; only the cleanup below is deferred to unload.
adjustSize()

let zoomSyncTimer: ReturnType<typeof setTimeout> | undefined

const handleConfigSet = (path: string, value: unknown) => {
  switch (path) {
    case 'poi.appearance.zoom': {
      const [width, height] = remote.getCurrentWindow().getContentSize()
      remote.getCurrentWebContents().zoomFactor = Number(value)
      remote.getCurrentWindow().setContentSize(width - 10, height - 10)
      adjustSize()
      if (zoomSyncTimer !== undefined) {
        clearTimeout(zoomSyncTimer)
      }
      zoomSyncTimer = setTimeout(() => {
        zoomSyncTimer = undefined
        remote.getCurrentWindow().setContentSize(width, height)
        const webviewRef = getStore('layout.webview.ref')
        if (webviewRef) {
          webviewRef.forceSyncZoom()
        }
      }, 1000)
      break
    }
    case 'poi.tabarea.double':
    case 'poi.webview.width':
    case 'poi.webview.useFixedResolution':
    case 'poi.webview.ratio.horizontal': {
      adjustSize()
      break
    }
    default:
      break
  }
}

window.addEventListener('game.start', adjustSize)
window.addEventListener('resize', adjustSize)
const unsubscribeConfigSet = subscribeConfigSet(handleConfigSet)

let cleanedUp = false
const cleanupLayoutService = () => {
  if (cleanedUp) return
  cleanedUp = true
  window.removeEventListener('game.start', adjustSize)
  window.removeEventListener('resize', adjustSize)
  unsubscribeConfigSet()
  layoutWebContents.removeListener('dom-ready', handleLayoutDomReady)
  if (zoomSyncTimer !== undefined) {
    clearTimeout(zoomSyncTimer)
    zoomSyncTimer = undefined
  }
}

window.addEventListener('unload', cleanupLayoutService)
