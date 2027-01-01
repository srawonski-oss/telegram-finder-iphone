import type { Message, Project, Side } from '../types'
import { dayLabel } from '../lib/strings'
import { KINDS } from './kinds'
import type { Block } from './kinds/block'
import { label } from './kinds/service'
import type { Place } from './shapes'
import { makeEnv, type Env } from './theme'

export interface Row { id: string | null; x: number; y: number; w: number; h: number; block: Block; avatar: Side | null; date: boolean }
export interface Layout { rows: Row[]; h: number; env: Env }

const CENTER = new Set<Message['kind']>(['system', 'date', 'gift'])
const minutes = (m: Message) => { const [h, n] = m.time.split(':').map(Number); return h! * 60 + n! }
/** Bubbles of one author sent within ten minutes stand close together. */
export const together = (a: Message | undefined, b: Message | undefined) =>
  !!a && !!b && !CENTER.has(a.kind) && !CENTER.has(b.kind) && a.from === b.from && a.date === b.date && Math.abs(minutes(a) - minutes(b)) < 10

// Messages do not change, they are replaced: a size once counted stays right for the same settings.
const cache = new WeakMap<Message, { key: string; block: Block }>()
export const SIDE = 10, GAP = 2, GROUP = 6.7, LABEL = 9, AVATAR = 38

export function layout(project: Project, W: number): Layout {
  const e = makeEnv(project, W), rows: Row[] = [], list = project.messages; let y = 0
  const add = (id: string | null, block: Block, x: number, gap: number, avatar: Side | null = null, date = false) => { if (rows.length) y += gap; rows.push({ id, x, y, w: block.w, h: block.h, block, avatar, date }); y += block.h }
  list.forEach((m, i) => {
    const before = list[i - 1], out = m.from === project.owner, dated = project.appearance.showDates && m.kind !== 'date' && before?.kind !== 'date' && before?.date !== m.date
    if (dated) { const b = label(dayLabel(m.date, e.app.today, e.app.lang), e); add(null, b, (W - b.w) / 2, LABEL, null, true) }
    const place: Place = { out, first: !together(before, m), last: !together(m, list[i + 1]) }
    const key = `${e.key}~${place.first}${place.last}~${m.kind === 'date' ? e.app.today : ''}`
    let c = cache.get(m)
    if (c?.key !== key) cache.set(m, (c = { key, block: KINDS[m.kind](m, e, place) }))
    const b = c.block, shift = e.app.messageAvatars ? AVATAR : 0
    const gap = dated || b.center || (before && CENTER.has(before.kind)) ? LABEL : place.first ? GROUP : GAP
    add(m.id, b, b.center ? (W - b.w) / 2 : out ? W - SIDE - b.w : SIDE + shift, gap, shift && !out && !b.center && place.last ? m.from : null, m.kind === 'date')
  })
  return { rows, h: y, env: e }
}
