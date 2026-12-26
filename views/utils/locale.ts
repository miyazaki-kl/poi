export interface LocaleEntry {
  locale: string
  lng: string
}

export const LOCALES: readonly LocaleEntry[] = [
  { locale: 'ja-JP', lng: '日本語' },
  { locale: 'en-US', lng: 'English' },
]
