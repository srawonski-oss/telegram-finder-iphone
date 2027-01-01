import type { Project } from '../types'
import { assetIds } from '../lib/db'
import { loadImage, toBlob } from '../lib/assets'
import { insets } from './chrome'
import { chatLayout, chatZoom, drawFrame, origin, type Frame } from './frame'
import { GROUP, type Layout, type Row } from './layout'

export interface ExportOptions {
  type: 'png' | 'jpg'
  format: '9:16' | '1:1' | 'screen' | 'free'
  /** Width in pixels. */
  width: number
  /** Height in pixels, for the free format. */
  height: number
  /** Percent: how large the chat is inside the picture. */
  scale: number
  part: 'visible' | 'all'
  /** For the whole chat: one long picture or pages of the chosen format. */
  long: boolean
  /** Leave out messages that would be cut by the top edge. */
  whole: boolean
}
/** Safari on iPhone cannot make a larger canvas. */
export const MAX_PIXELS = 16_700_000
const MAX_SIDE = 16_000

export function pageSize(o: ExportOptions, p: Project) {
  const r = o.format === '9:16' ? 16 / 9 : o.format === '1:1' ? 1 : o.format === 'screen' ? p.appearance.device.h / p.appearance.device.w : o.height / o.width
  const W = p.appearance.device.w / (o.scale / 100)
  return { W, H: W * r, s: o.width / W }
}

/** Splits the chat between messages, never inside one. */
export function paginate(rows: Pick<Row, 'date' | 'y' | 'h'>[], room: number): [number, number][] {
  const out: [number, number][] = []; let from = 0
  while (from < rows.length) {
    let end = from + 1
    while (end < rows.length && rows[end]!.y + rows[end]!.h - rows[from]!.y <= room) end++
    if (end < rows.length && rows[end - 1]!.date) end += end - 1 > from ? -1 : 1 // a date stays with its message
    out.push([from, end]); from = end
  }
  return out
}

/** All pictures of this export, ready to be drawn. */
export function frames(p: Project, o: ExportOptions, scroll: number): { frames: Frame[]; reduced: boolean } {
  const { W, H, s } = pageSize(o, p), zoom = chatZoom(p), l: Layout = chatLayout(p, W), i = insets(l.env), base = { W, zoom, layout: l, fictional: true }
  if (o.part === 'visible' || !l.rows.length) {
    const top = origin(l, H, zoom, scroll)
    let rows = l.rows.filter(r => top + (r.y + r.h) * zoom > 0 && top + r.y * zoom < H)
    if (o.whole) { const full = rows.filter(r => top + r.y * zoom >= i.top - 2 && top + (r.y + r.h) * zoom <= H - i.bottom + 2); if (full.length) rows = full }
    return { frames: [{ ...base, H, s, scroll, rows }], reduced: false }
  }
  if (o.long) {
    const h = Math.max(i.top + l.h * zoom + i.bottom, 200), k = Math.min(1, Math.sqrt(MAX_PIXELS / (W * s * h * s)), MAX_SIDE / (h * s))
    return { frames: [{ ...base, H: h, s: s * k, scroll: 0 }], reduced: k < 1 }
  }
  const room = H - i.top - i.bottom
  return {
    reduced: false,
    frames: paginate(l.rows, room / zoom).map(([a, b]) => {
      const rows = l.rows.slice(a, b), h = (rows.at(-1)!.y + rows.at(-1)!.h - rows[0]!.y) * zoom
      if (h > room) { // one message is taller than the page: show it smaller
        const z = zoom * room / h, small = chatLayout({ ...p, appearance: { ...p.appearance, zoom: z * 100 } }, W), same = small.rows.slice(a, b)
        return { ...base, layout: small, zoom: z, H, s, scroll: 0, rows: same, top: i.top }
      }
      return { ...base, H, s, scroll: 0, rows, top: a === 0 && b < l.rows.length ? i.top : Math.max(i.top, H - i.bottom - h - (b < l.rows.length ? GROUP : 0)) }
    }),
  }
}
export async function prepare(p: Project) {
  await document.fonts.ready
  const missing = (await Promise.all(assetIds(p, true).map(loadImage))).filter(x => !x).length
  if (missing) throw Error(`Не загрузились изображения: ${missing}. Замените их и повторите.`)
}
export function paintFrame(f: Frame, maxWidth = Infinity): HTMLCanvasElement {
  const k = Math.min(1, maxWidth / (f.W * f.s)), c = document.createElement('canvas')
  c.width = Math.round(f.W * f.s * k); c.height = Math.round(f.H * f.s * k)
  drawFrame(c.getContext('2d')!, { ...f, s: f.s * k })
  return c
}
export async function exportImages(p: Project, o: ExportOptions, scroll: number, onPage: (n: number, of: number) => void): Promise<File[]> {
  await prepare(p)
  const list = frames(p, o, scroll).frames, out: File[] = [], name = p.name.replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'chat'
  for (const [n, f] of list.entries()) {
    onPage(n + 1, list.length)
    await new Promise(r => setTimeout(r))
    const c = paintFrame(f), type = o.type === 'png' ? 'image/png' : 'image/jpeg', blob = await toBlob(c, type, 0.95)
    c.width = c.height = 0 // gives the memory back at once: phones have little
    out.push(new File([blob], `${name}${list.length > 1 ? ` ${n + 1}` : ''}.${o.type}`, { type }))
  }
  return out
}
