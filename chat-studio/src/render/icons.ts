import type { ReadState } from '../types'
type Ctx = CanvasRenderingContext2D

interface Icon { d: string; fill?: boolean; width?: number }
const ICONS = {
  back: { d: 'M17.2 4 8.6 12l8.6 8', width: 2.1 },
  clip: { d: 'M20.3 11.2 11.6 19.9a5.4 5.4 0 0 1-7.7-7.7l8.9-8.9a3.6 3.6 0 0 1 5.1 5.1l-8.8 8.8a1.8 1.8 0 0 1-2.6-2.6l7.9-7.9', width: 1.9 },
  sticker: { d: 'M12 2.2c.6 6.2 3.4 9.6 9.8 9.8M12 2.2A9.8 9.8 0 1 0 21.8 12M12 2.2c4.6 1 8.9 5.4 9.8 9.8', width: 1.7 },
  mic: { d: 'M12 2.3a3.5 3.5 0 0 1 3.5 3.5v6a3.5 3.5 0 0 1-7 0v-6A3.5 3.5 0 0 1 12 2.3zM5 11.5a7 7 0 0 0 14 0M12 18.5v3.2', width: 1.9 },
  video: { d: 'M4.2 5.6h8.6a2.8 2.8 0 0 1 2.8 2.8v7.2a2.8 2.8 0 0 1-2.8 2.8H4.2a2.8 2.8 0 0 1-2.8-2.8V8.4a2.8 2.8 0 0 1 2.8-2.8zM15.6 10.8l5.5-4.1a.9.9 0 0 1 1.5.7v9.2a.9.9 0 0 1-1.5.7l-5.5-4.1', width: 1.35 },
  phone: { d: 'M6.1 3.2 8.6 2.6a1.3 1.3 0 0 1 1.5.8l1.3 3.3a1.3 1.3 0 0 1-.4 1.5L9.3 9.6a12.5 12.5 0 0 0 5.1 5.1l1.4-1.7a1.3 1.3 0 0 1 1.5-.4l3.3 1.3a1.3 1.3 0 0 1 .8 1.5l-.6 2.5a2.4 2.4 0 0 1-2.5 1.9C10.6 19.4 4.6 13.4 4.2 5.7a2.4 2.4 0 0 1 1.9-2.5z', width: 1.5 },
  arrowIn: { d: 'M19 5 5.5 18.5M5.5 8v10.5H16', width: 2.6 },
  arrowOut: { d: 'M5 19 18.5 5.5M8 5.5h10.5V16', width: 2.6 },
  play: { d: 'M8 4.8v14.4a.8.8 0 0 0 1.2.7l11.6-7.2a.8.8 0 0 0 0-1.4L9.2 4.1A.8.8 0 0 0 8 4.8z', fill: true },
  gift: { d: 'M3 8.5h18v4H3zM4.5 12.5h15v8h-15zM12 8.5v12M12 8.5C9 8.5 6.5 7.4 6.5 5.4 6.5 3.9 7.6 3 8.8 3 10.8 3 12 5.8 12 8.5zM12 8.5c3 0 5.5-1.1 5.5-3.1C17.5 3.9 16.4 3 15.2 3 13.2 3 12 5.8 12 8.5z', width: 1.5 },
} satisfies Record<string, Icon>
export type IconName = keyof typeof ICONS

const paths = new Map<string, Path2D>()
export const path = (d: string) => { let p = paths.get(d); if (!p) { if (paths.size > 400) paths.clear(); paths.set(d, (p = new Path2D(d))) } return p }

/** Draws an icon from a 24×24 box into a square. */
export function icon(ctx: Ctx, name: IconName, x: number, y: number, size: number, color: string) {
  const i: Icon = ICONS[name]
  ctx.save(); ctx.translate(x, y); ctx.scale(size / 24, size / 24)
  if (i.fill) { ctx.fillStyle = color; ctx.fill(path(i.d)) }
  else { ctx.strokeStyle = color; ctx.lineWidth = i.width ?? 1.8; ctx.lineCap = ctx.lineJoin = 'round'; ctx.stroke(path(i.d)) }
  ctx.restore()
}
export const CHECKS = 14
/** Read marks: the bottom stands on the line of the time. */
export function checks(ctx: Ctx, x: number, baseline: number, state: ReadState, color: string) {
  if (state === 'none') return
  ctx.save(); ctx.translate(x, baseline - 7.7); ctx.strokeStyle = color; ctx.lineWidth = 1.15; ctx.lineCap = ctx.lineJoin = 'round'
  ctx.beginPath()
  if (state === 'sending') { ctx.arc(8, 4, 4.3, 0, 7); ctx.moveTo(8, 1.5); ctx.lineTo(8, 4.2); ctx.lineTo(9.8, 4.2) }
  else {
    const d = state === 'sent' ? 3.5 : 0
    ctx.moveTo(0.4 + d, 4.3); ctx.lineTo(3.7 + d, 7.5); ctx.lineTo(10.4 + d, 0.3)
    if (state === 'read') { ctx.moveTo(6.9, 7.5); ctx.lineTo(13.7, 0.3) }
  }
  ctx.stroke(); ctx.restore()
}
