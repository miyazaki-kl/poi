import type { SettingsEntry, SettingsTabSchema } from '../schema-types'

export const ADVANCED_TAB_ID = 5
export const ADVANCED_TAB_TITLE = 'Advanced'

export const ADVANCED_ENTRY = {
  currentCacheSize: 'advanced.current-cache-size',
  maxCacheSize: 'advanced.max-cache-size',
  storageRoot: 'advanced.storage-root',
  thirdPartyCache: 'advanced.third-party-cache',
  logFiles: 'advanced.log-files',
  clearStorage: 'advanced.clear-storage',
  exportLists: 'advanced.export-lists',
  disableHwaccel: 'advanced.disable-hwaccel',
  safeMode: 'advanced.safe-mode',
  networkLog: 'advanced.network-log',
  startupShortcut: 'advanced.startup-shortcut',
  dmmCookie: 'advanced.dmm-cookie',
  disableNetworkAlert: 'advanced.disable-network-alert',
  cloudSyncUrl: 'advanced.cloud-sync-url',
  cloudSyncToken: 'advanced.cloud-sync-token',
  mcpEnabled: 'advanced.mcp-enabled',
  mcpPort: 'advanced.mcp-port',
  mcpToken: 'advanced.mcp-token',
  mcpClientConfig: 'advanced.mcp-client-config',
  mcpAllowScreenshot: 'advanced.mcp-allow-screenshot',
  mcpAllowNavigation: 'advanced.mcp-allow-navigation',
  mcpAllowConfig: 'advanced.mcp-allow-config',
  mcpAllowAppControl: 'advanced.mcp-allow-app-control',
  mcpAllowNotifications: 'advanced.mcp-allow-notifications',
} as const

export const createAdvancedSchema = (
  platform: NodeJS.Platform = process.platform,
): SettingsTabSchema => ({
  id: ADVANCED_TAB_ID,
  title: ADVANCED_TAB_TITLE,
  sections: [
    {
      id: 'advanced.storage',
      title: 'Storage',
      entries: [
        {
          id: ADVANCED_ENTRY.currentCacheSize,
          label: 'Current cache size',
        } satisfies SettingsEntry,
        {
          id: ADVANCED_ENTRY.maxCacheSize,
          label: 'Maximum cache size',
        } satisfies SettingsEntry,
        {
          id: ADVANCED_ENTRY.storageRoot,
          label: 'Parent folder for caches and logs',
        } satisfies SettingsEntry,
        {
          id: ADVANCED_ENTRY.thirdPartyCache,
          label: '3rd party cache',
        } satisfies SettingsEntry,
        {
          id: ADVANCED_ENTRY.logFiles,
          label: 'Log files',
          aliases: ['Open folder'],
        } satisfies SettingsEntry,
        {
          id: ADVANCED_ENTRY.clearStorage,
          label: 'Clear',
          description: 'If connection error occurs frequently, delete both of them',
          aliases: ['Delete cookies', 'Delete cache', 'Revoke trusted / ignored certificates'],
        } satisfies SettingsEntry,
      ],
    },
    {
      id: 'advanced.export',
      title: 'Export',
      entries: [
        {
          id: ADVANCED_ENTRY.exportLists,
          label: 'Export lists as CSV',
          description: 'export-lists-description',
          aliases: ['CSV', 'Ship list', 'Equipment list', 'Quest list', 'Item list'],
        } satisfies SettingsEntry,
      ],
    },
    {
      id: 'advanced.cloud-sync',
      title: 'Cloud sync',
      entries: [
        {
          id: ADVANCED_ENTRY.cloudSyncUrl,
          label: 'Worker URL',
          aliases: ['Cloudflare'],
        } satisfies SettingsEntry,
        {
          id: ADVANCED_ENTRY.cloudSyncToken,
          label: 'Passphrase',
          aliases: ['Cloudflare'],
        } satisfies SettingsEntry,
      ],
    },
    {
      id: 'advanced.system',
      title: 'System',
      entries: [
        {
          id: ADVANCED_ENTRY.disableHwaccel,
          label: 'Disable Hardware Acceleration',
        } satisfies SettingsEntry,
        {
          id: ADVANCED_ENTRY.safeMode,
          label: 'Enter safe mode on next startup',
        } satisfies SettingsEntry,
        {
          id: ADVANCED_ENTRY.networkLog,
          label: 'Show network status in notification bar',
        } satisfies SettingsEntry,
        ...(platform === 'win32'
          ? [
              {
                id: ADVANCED_ENTRY.startupShortcut,
                label: 'Create shortcut on startup',
                description: 'Notification may not be working without shortcut',
              } satisfies SettingsEntry,
            ]
          : []),
      ],
    },
    {
      id: 'advanced.workarounds',
      title: 'Game access workarounds',
      entries: [
        {
          id: ADVANCED_ENTRY.dmmCookie,
          label: 'Editing DMM Cookie Region Flag',
          description: 'workaround-description',
        } satisfies SettingsEntry,
        {
          id: ADVANCED_ENTRY.disableNetworkAlert,
          label: 'Prevent DMM Network Change Popup',
        } satisfies SettingsEntry,
      ],
    },
    {
      id: 'advanced.mcp',
      title: 'MCP server',
      entries: [
        {
          id: ADVANCED_ENTRY.mcpEnabled,
          label: 'Enable MCP server',
          description: 'mcp-server-description',
          aliases: ['MCP'],
        } satisfies SettingsEntry,
        {
          id: ADVANCED_ENTRY.mcpPort,
          label: 'Port',
          aliases: ['MCP'],
          blockedBy: (c) => (c.poi?.mcp?.enabled ? undefined : ADVANCED_ENTRY.mcpEnabled),
        } satisfies SettingsEntry,
        {
          id: ADVANCED_ENTRY.mcpToken,
          label: 'Access token',
          description: 'mcp-token-description',
          aliases: ['MCP', 'Regenerate token'],
          blockedBy: (c) => (c.poi?.mcp?.enabled ? undefined : ADVANCED_ENTRY.mcpEnabled),
        } satisfies SettingsEntry,
        {
          id: ADVANCED_ENTRY.mcpClientConfig,
          label: 'Client configuration',
          description: 'mcp-client-config-description',
          aliases: ['MCP'],
          blockedBy: (c) => (c.poi?.mcp?.enabled ? undefined : ADVANCED_ENTRY.mcpEnabled),
        } satisfies SettingsEntry,
        {
          id: ADVANCED_ENTRY.mcpAllowScreenshot,
          label: 'Allow screenshots',
          aliases: ['MCP'],
        } satisfies SettingsEntry,
        {
          id: ADVANCED_ENTRY.mcpAllowNavigation,
          label: 'Allow switching tabs and panels',
          aliases: ['MCP'],
        } satisfies SettingsEntry,
        {
          id: ADVANCED_ENTRY.mcpAllowConfig,
          label: 'Allow reading and changing settings',
          aliases: ['MCP'],
        } satisfies SettingsEntry,
        {
          id: ADVANCED_ENTRY.mcpAllowAppControl,
          label: 'Allow app control',
          description: 'mcp-allow-app-control-description',
          aliases: ['MCP'],
        } satisfies SettingsEntry,
        {
          id: ADVANCED_ENTRY.mcpAllowNotifications,
          label: 'Forward notifications',
          aliases: ['MCP'],
        } satisfies SettingsEntry,
      ],
    },
  ],
})
