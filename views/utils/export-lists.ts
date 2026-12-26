import type { RootState } from 'views/redux/reducer-factory'

import { QuestProgressFlag, QuestState } from './game-utils'

/** CSV dumps of the player's ships, equipment, quests and items. */
export type ExportListKind = 'ships' | 'equips' | 'quests' | 'useitems'

export type ExportState = Pick<RootState, 'info' | 'const'>

/** Translates a column name or state label. */
export type Translate = (label: string) => string

type Cell = string | number | null | undefined

const escapeCell = (cell: Cell): string => {
  const text = String(cell ?? '')
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}

/** With a BOM, so that Excel reads the Japanese names as UTF-8. */
export const toCSV = (rows: Cell[][]): string =>
  '\uFEFF' + rows.map((row) => row.map(escapeCell).join(',') + '\r\n').join('')

const equipLabel = ({ info, const: master }: ExportState, equipId: number): string => {
  const equip = info.equips[equipId]
  if (!equip) return ''
  const name = master.$equips?.[equip.api_slotitem_id]?.api_name ?? String(equip.api_slotitem_id)
  return equip.api_level ? `${name}★${equip.api_level}` : name
}

const shipRows = (state: ExportState, t: Translate): Cell[][] => {
  const { info, const: master } = state
  const fleetOf = new Map<number, number>()
  info.fleets.forEach((fleet) => fleet?.api_ship.forEach((id) => fleetOf.set(id, fleet.api_id)))
  const header = [
    ...['ID', 'Master ID', 'Name', 'Type', 'Level', 'HP', 'Max HP', 'Morale'],
    ...['Firepower', 'Torpedo', 'Anti-air', 'Armor', 'Evasion', 'ASW', 'LoS', 'Luck'],
    ...['Locked', 'Fleet'],
  ].map(t)
  const slots = [1, 2, 3, 4, 5].map((index) => `${t('Equipment')}${index}`)
  const rows = Object.values(info.ships)
    .sort((a, b) => a.api_id - b.api_id)
    .map((ship) => {
      const mst = master.$ships?.[ship.api_ship_id]
      return [
        ship.api_id,
        ship.api_ship_id,
        mst?.api_name,
        mst ? master.$shipTypes?.[mst.api_stype]?.api_name : null,
        ship.api_lv,
        ship.api_nowhp,
        ship.api_maxhp,
        ship.api_cond,
        ship.api_karyoku?.[0],
        ship.api_raisou?.[0],
        ship.api_taiku?.[0],
        ship.api_soukou?.[0],
        ship.api_kaihi?.[0],
        ship.api_taisen?.[0],
        ship.api_sakuteki?.[0],
        ship.api_lucky?.[0],
        ship.api_locked ? 1 : 0,
        fleetOf.get(ship.api_id),
        ...slots.map((_, index) => equipLabel(state, ship.api_slot?.[index] ?? -1)),
        equipLabel(state, ship.api_slot_ex),
      ]
    })
  return [[...header, ...slots, t('Expansion slot')], ...rows]
}

const equipRows = ({ info, const: master }: ExportState, t: Translate): Cell[][] => {
  const owner = new Map<number, string>()
  Object.values(info.ships).forEach((ship) => {
    const name = master.$ships?.[ship.api_ship_id]?.api_name ?? String(ship.api_ship_id)
    const label = `${name} (Lv.${ship.api_lv}, ID ${ship.api_id})`
    for (const id of [...(ship.api_slot ?? []), ship.api_slot_ex]) {
      if (id > 0) owner.set(id, label)
    }
  })
  const header = [
    ...['ID', 'Master ID', 'Name', 'Type', 'Improvement', 'Proficiency'],
    ...['Locked', 'Equipped by'],
  ].map(t)
  const rows = Object.values(info.equips)
    .sort((a, b) => a.api_slotitem_id - b.api_slotitem_id || a.api_id - b.api_id)
    .map((equip) => {
      const mst = master.$equips?.[equip.api_slotitem_id]
      return [
        equip.api_id,
        equip.api_slotitem_id,
        mst?.api_name,
        mst ? master.$equipTypes?.[mst.api_type[2]]?.api_name : null,
        equip.api_level ?? 0,
        equip.api_alv ?? 0,
        equip.api_locked ? 1 : 0,
        owner.get(equip.api_id),
      ]
    })
  return [header, ...rows]
}

const questRows = ({ info }: ExportState, t: Translate): Cell[][] => {
  const { questList = {}, activeQuests } = info.quests
  const header = ['ID', 'Name', 'Description', 'State', 'Progress', 'Last seen'].map(t)
  // Quests accepted before the list was kept are only in `activeQuests`.
  const rows = Object.values({ ...activeQuests, ...questList })
    .sort((a, b) => a.detail.api_no - b.detail.api_no)
    .map((quest) => {
      const { detail, time } = quest
      const claimed = 'claimed' in quest && quest.claimed
      const state = claimed
        ? 'Claimed'
        : detail.api_state === QuestState.Completed
          ? 'Completed'
          : detail.api_state === QuestState.InProgress
            ? 'In progress'
            : 'Not accepted'
      const progress = claimed
        ? ''
        : detail.api_state === QuestState.Completed
          ? '100%'
          : detail.api_progress_flag === QuestProgressFlag.Most
            ? '80%'
            : detail.api_progress_flag === QuestProgressFlag.Half
              ? '50%'
              : ''
      return [
        detail.api_no,
        detail.api_title,
        detail.api_detail.replaceAll(/<br\s*\/?>/gi, ' '),
        t(state),
        progress,
        new Date(time).toLocaleString(),
      ]
    })
  return [header, ...rows]
}

const useitemRows = ({ info, const: master }: ExportState, t: Translate): Cell[][] => {
  const header = ['ID', 'Name', 'Count'].map(t)
  const rows = Object.entries(info.useitems)
    .filter(([, item]) => item.api_count > 0)
    .sort(([a], [b]) => Number(a) - Number(b))
    .map(([id, item]) => [id, master.$useitems?.[Number(id)]?.api_name, item.api_count])
  return [header, ...rows]
}

const BUILDERS: Record<ExportListKind, (state: ExportState, t: Translate) => Cell[][]> = {
  ships: shipRows,
  equips: equipRows,
  quests: questRows,
  useitems: useitemRows,
}

/** The list as CSV text, or `null` when there is nothing to list yet. */
export const exportList = (
  kind: ExportListKind,
  state: ExportState,
  t: Translate,
): string | null => {
  const rows = BUILDERS[kind](state, t)
  return rows.length > 1 ? toCSV(rows) : null
}
