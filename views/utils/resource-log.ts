import type { ResourceLogEntry } from 'views/redux/actions/resource-log'

type Translate = (key: string, options?: Record<string, unknown>) => string

/** What changed the materials, in words */
export const describeResourceCause = ({ source, detail }: ResourceLogEntry, t: Translate) => {
  const label = t(`main:ResourceSource.${source}`)
  if (!detail) return label
  if (source === 'supply') return `${label} ${t('main:ResourceFleet', { num: detail })}`
  if (source === 'expedition') {
    return `${label} ${detail
      .split(', ')
      .map((name) => t(`resources:${name}`))
      .join(', ')}`
  }
  return `${label} ${detail}`
}

/** The materials which changed, with their names and signed amounts */
export const resourceChanges = ({ delta }: ResourceLogEntry, t: Translate) =>
  delta.flatMap((value, i) =>
    value
      ? [
          {
            id: i + 1,
            value,
            name: t(`main:Material.${i}`),
            amount: value > 0 ? `+${value}` : String(value),
          },
        ]
      : [],
  )
