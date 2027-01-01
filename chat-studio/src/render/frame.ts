import type { Project } from '../types'
import { chrome, insets, mark } from './chrome'
import { layout, type Layout, type Row } from './layout'
import { avatar, roundRect } from './shapes'
import { drawWallpaper } from './wallpaper'

export interface Frame {
  W: number; H: number
  /** Pixels per point. */
  s: number
  /** Messages are laid out for W / zoom. */
  zoom: number
  layout: Layout
  /** How far the chat is scrolled up from its end, in points of the screen. */
  scroll: number
  /** Only these rows; used for pages and to leave out cut messages. */
  rows?: Row[]
  /** Where the first row stands instead of the bottom alignment. */
  top?: number
  fictional: boolean
  selected?: string | null
}
export const chatZoom = (p: Project) => p.appearance.zoom / 100
export const chatLayout = (p: Project, W: number) => layout(p, W / chatZoom(p))

/** y of the first row on the screen. A short chat stands at the bottom, like in the messenger. */
export function origin(l: Layout, H: number, zoom: number, scroll: number) {
  return H - insets(l.env).bottom - l.h * zoom + scroll
}
export const maxScroll = (l: Layout, H: number, zoom: number) => { const i = insets(l.env); return Math.max(0, l.h * zoom - (H - i.top - i.bottom)) }

/** The only place where a chat is drawn: the editor and the export use the same code. */
export function drawFrame(ctx: CanvasRenderingContext2D, f: Frame) {
  const { W, H, s, zoom, layout: l } = f, e = l.env, rows = f.rows ?? l.rows
  ctx.setTransform(s, 0, 0, s, 0, 0)
  ctx.clearRect(0, 0, W, H)
  drawWallpaper(ctx, e.app.wallpaper, W, H, s, W * e.app.device.h / e.app.device.w)
  ctx.save(); ctx.scale(zoom, zoom)
  const y0 = (f.top ?? origin(l, H, zoom, f.scroll) + (rows[0]?.y ?? 0) * zoom) / zoom - (rows[0]?.y ?? 0), paint = { ctx, H: H / zoom }
  for (const r of rows) {
    const y = y0 + r.y
    if (y + r.h < -4 || y > H / zoom + 4) continue
    r.block.draw(paint, r.x, y)
    if (r.avatar) avatar(ctx, e, r.avatar, 6, y + r.h - 34, 34)
    if (f.selected && r.id === f.selected) { ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 1.5; ctx.setLineDash([5, 4]); roundRect(ctx, r.x - 4, y - 4, r.w + 8, r.h + 8, 19); ctx.stroke(); ctx.setLineDash([]) }
  }
  ctx.restore()
  chrome(ctx, e, W, H, s)
  if (f.fictional) mark(ctx, W, H)
}
