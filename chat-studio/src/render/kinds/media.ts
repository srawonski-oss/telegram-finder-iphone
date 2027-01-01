import { image } from '../../lib/assets'
import type { MediaItem } from '../../types'
import { album } from '../album'
import { icon } from '../icons'
import { bubbleFill, bubblePath, bubbleRadii, roundRect, type Radii } from '../shapes'
import { font, measure } from '../text'
import type { Kind, Paint } from './block'
import { content, metaPill } from './content'

const ratio = (i: MediaItem) => (i.w * i.crop.w) / (i.h * i.crop.h) || 1
const length = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

function picture({ ctx }: Paint, i: MediaItem, x: number, y: number, w: number, h: number) {
  const img = image(i.asset)
  if (!img) { ctx.fillStyle = 'rgba(128,128,128,.35)'; ctx.fillRect(x, y, w, h); return }
  // the crop itself, then as much of it as fits the cell
  let sx = i.crop.x * img.naturalWidth, sy = i.crop.y * img.naturalHeight, sw = i.crop.w * img.naturalWidth, sh = i.crop.h * img.naturalHeight
  const k = w / h
  if (sw / sh > k) { const v = sh * k; sx += (sw - v) / 2; sw = v } else { const v = sw / k; sy += (sh - v) / 2; sh = v }
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h)
}
function videoMarks({ ctx }: Paint, i: MediaItem, x: number, y: number, w: number, h: number) {
  if (!i.video) return
  const d = Math.min(50, w * 0.4, h * 0.4)
  ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.beginPath(); ctx.arc(x + w / 2, y + h / 2, d / 2, 0, 7); ctx.fill()
  icon(ctx, 'play', x + w / 2 - d * 0.28, y + h / 2 - d * 0.28, d * 0.56, '#fff')
  const t = length(i.video.duration), f = font(11, 500), tw = measure(t, f)
  ctx.fillStyle = 'rgba(0,0,0,.42)'; roundRect(ctx, x + 6, y + 6, tw + 12, 18, 9); ctx.fill()
  ctx.font = f; ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.fillText(t, x + 12, y + 19)
}

export const media: Kind = (m, e, place) => {
  const s = e.theme.bubble[m.from], k = m.mediaSize / 100, B = 1, items = m.media
  const maxW = Math.min(e.W * 0.7, 340) * k, maxH = 378 * k
  let w: number, h: number, cells: { x: number; y: number; w: number; h: number }[]
  if (items.length <= 1) {
    const r = items[0] ? ratio(items[0]) : 1
    w = Math.min(maxW, maxH * r); h = w / r
    w = Math.max(w, 74); h = Math.max(h, 44)
    if (m.text || m.reactions.length) w = Math.max(w, Math.min(maxW, 170))
    cells = [{ x: 0, y: 0, w, h }]
  } else { w = maxW; const a = album(items.map(ratio), w, maxH); h = a.h; cells = a.cells }
  const c = m.text || m.reactions.length ? content(m, e, place.out, w + 2 * B, w + 2 * B) : null
  const W = w + 2 * B, H = h + 2 * B + (c?.h ?? 0)
  return {
    w: W, h: H,
    draw(p, x, y) {
      const { ctx } = p
      ctx.fillStyle = bubbleFill(ctx, s, p.H); bubblePath(ctx, x, y, W, H, place); ctx.fill()
      const r = bubbleRadii(place).map(v => v - B) as Radii
      if (c) r[2] = r[3] = 0
      ctx.save(); roundRect(ctx, x + B, y + B, w, h, r); ctx.clip()
      if (!items.length) { ctx.fillStyle = 'rgba(128,128,128,.35)'; ctx.fillRect(x, y, W, H) }
      items.forEach((it, i) => { const q = cells[i]!; picture(p, it, x + B + q.x, y + B + q.y, q.w, q.h); videoMarks(p, it, x + B + q.x, y + B + q.y, q.w, q.h) })
      ctx.restore()
      if (c) c.draw(p, x, y + h + B, s)
      else metaPill(p, m, e, place.out, x + W - 7, y + H - 7)
    },
  }
}
