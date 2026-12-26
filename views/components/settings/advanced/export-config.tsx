import type { ExportListKind } from 'views/utils/export-lists'

import { Button } from '@blueprintjs/core'
import * as remote from '@electron/remote'
import { writeFile } from 'fs-extra'
import { join } from 'path'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { Section } from 'views/components/settings/components/section'
import { SettingRow } from 'views/components/settings/components/setting-row'
import { exportList } from 'views/utils/export-lists'

import { settingEntryAnchor } from '../schema-types'
import { ADVANCED_ENTRY } from './schema'

const LISTS: { kind: ExportListKind; label: string }[] = [
  { kind: 'ships', label: 'Ship list' },
  { kind: 'equips', label: 'Equipment list' },
  { kind: 'quests', label: 'Quest list' },
  { kind: 'useitems', label: 'Item list' },
]

export const ExportConfig = () => {
  const { t } = useTranslation('setting')

  const save = async (kind: ExportListKind, label: string) => {
    const csv = exportList(kind, window.getStore(), (key) => t(`export-${key}`))
    if (csv == null) {
      window.toast(t('export-empty'), { type: 'warning', title: t(label) })
      return
    }
    // yyyymmddhhmmss in local time
    const stamp = new Date().toLocaleString('sv-SE').replaceAll(/\D/g, '')
    const { canceled, filePath } = await remote.dialog.showSaveDialog(remote.getCurrentWindow(), {
      title: t(label),
      defaultPath: join(remote.app.getPath('documents'), `poi-${kind}-${stamp}.csv`),
      filters: [{ name: 'CSV', extensions: ['csv'] }],
    })
    if (canceled || !filePath) return
    try {
      await writeFile(filePath, csv, 'utf8')
      window.toast(t('export-saved'), { type: 'success', title: t(label) })
    } catch (e) {
      console.error(e)
      window.toast(t('export-failed'), { type: 'warning', title: t(label) })
    }
  }

  return (
    <Section title={t('Export')}>
      <SettingRow
        id={settingEntryAnchor(ADVANCED_ENTRY.exportLists)}
        label={t('Export lists as CSV')}
        description={t('export-lists-description')}
        stacked
      >
        {LISTS.map(({ kind, label }) => (
          <Button key={kind} variant="outlined" onClick={() => void save(kind, label)}>
            {t(label)}…
          </Button>
        ))}
      </SettingRow>
    </Section>
  )
}
