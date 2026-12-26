import { ipcRenderer, type IpcRendererEvent } from 'electron'
import { UPDATER_EVENT_CHANNEL, type UpdaterEvent } from 'lib/update-contract'
import i18next from 'views/env-parts/i18next'

const onUpdaterEvent = (_event: IpcRendererEvent, message: UpdaterEvent) => {
  switch (message.event) {
    case 'update-available':
      // eslint-disable-next-line no-console
      console.log('Update from poi.moe available')
      break
    case 'update-downloaded':
      window.toast(i18next.t('Quit app and install updates'), {
        type: 'success',
        title: i18next.t('Update successful'),
      })
      break
    case 'update-not-available':
      console.warn('Update from poi.moe not available')
      break
    case 'error':
      window.toast(i18next.t('Please try again or download manually'), {
        type: 'danger',
        title: i18next.t('Update failed'),
      })
      break
    default:
  }
}

if (process.platform === 'win32') {
  ipcRenderer.on(UPDATER_EVENT_CHANNEL, onUpdaterEvent)
  // A renderer reload re-evaluates this module, so drop the old listener when
  // the window unloads instead of accumulating handlers.
  window.addEventListener('unload', () => {
    ipcRenderer.removeListener(UPDATER_EVENT_CHANNEL, onUpdaterEvent)
  })
}
