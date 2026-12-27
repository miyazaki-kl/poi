import { Button, InputGroup, Intent } from '@blueprintjs/core'
import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { styled } from 'styled-components'
import { Section } from 'views/components/settings/components/section'
import { SettingRow } from 'views/components/settings/components/setting-row'
import {
  getCloudSyncSettings,
  isValidCloudSyncUrl,
  saveCloudSyncSettings,
  useCloudSyncStatus,
  type CloudSyncStatus,
} from 'views/services/cloud-sync'

import { settingEntryAnchor } from '../schema-types'
import { ADVANCED_ENTRY } from './schema'

const Input = styled(InputGroup)`
  flex: 1;
  min-width: 12em;

  input {
    font-family: monospace;
  }
`

const useStatusText = (status: CloudSyncStatus, configured: boolean): string => {
  const { t } = useTranslation('setting')
  if (!configured) return t('cloud-sync-off')
  switch (status.state) {
    case 'syncing':
      return t('cloud-sync-syncing')
    case 'done':
      return `${t('cloud-sync-done')} ${new Date(status.time ?? 0).toLocaleTimeString()}`
    case 'error':
      return `${t('cloud-sync-error')} (${status.message})`
    default:
      return t('cloud-sync-waiting')
  }
}

/** Where to share quest counts and resource history with another PC. */
export const CloudSyncConfig = () => {
  const { t } = useTranslation('setting')
  const [saved, setSaved] = useState(getCloudSyncSettings)
  const [url, setUrl] = useState(saved.url)
  const [token, setToken] = useState(saved.token)
  const [showToken, setShowToken] = useState(false)
  const status = useCloudSyncStatus()
  const statusText = useStatusText(status, !!saved.url && !!saved.token)

  const next = { url: url.trim(), token: token.trim() }
  const badUrl = !!next.url && !isValidCloudSyncUrl(next.url)

  const apply = () => {
    saveCloudSyncSettings(next.url, next.token)
    setSaved(next)
  }

  return (
    <Section title={t('Cloud sync')}>
      <SettingRow description={t('cloud-sync-description')}>{null}</SettingRow>
      <SettingRow
        id={settingEntryAnchor(ADVANCED_ENTRY.cloudSyncUrl)}
        label={t('Worker URL')}
        stacked
      >
        <Input
          aria-label={t('Worker URL')}
          placeholder="https://poi-sync.example.workers.dev"
          intent={badUrl ? Intent.DANGER : Intent.NONE}
          value={url}
          onChange={(e) => setUrl(e.currentTarget.value)}
        />
      </SettingRow>
      <SettingRow
        id={settingEntryAnchor(ADVANCED_ENTRY.cloudSyncToken)}
        label={t('Passphrase')}
        stacked
      >
        <Input
          aria-label={t('Passphrase')}
          type={showToken ? 'text' : 'password'}
          value={token}
          onChange={(e) => setToken(e.currentTarget.value)}
          rightElement={
            <Button
              variant="minimal"
              icon={showToken ? 'eye-off' : 'eye-open'}
              aria-label={showToken ? t('Hide token') : t('Show token')}
              onClick={() => setShowToken(!showToken)}
            />
          }
        />
      </SettingRow>
      <SettingRow description={statusText} stacked>
        <Button variant="outlined" icon="cloud-upload" disabled={badUrl} onClick={apply}>
          {t('Save and sync')}
        </Button>
      </SettingRow>
    </Section>
  )
}
