import { image } from '../../lib/assets'
import { gift as blank, fullName, other } from '../../lib/defaults'
import { icon, path } from '../icons'
import { roundRect } from '../shapes'
import { ellipsis, font, measure, wrap } from '../text'
import type { Kind } from './block'
import { label } from './service'

const W = 254, HEAD = 148
// rings of symbols around the gift: angle step, radius, size, opacity
const RINGS: [number, number, number, number, number][] = [[6, 30, 84, 20, 0.3], [8, 0, 116, 17, 0.2], [12, 15, 152, 15, 0.12], [14, 0, 190, 14, 0.07]]

export const gift: Kind = (m, e, place) => {
  const g = m.gift ?? blank(), p = e.project.participants
  const giver = p[m.from], taker = p[other(m.from)], line = label(g.caption || e.str.giftLine(place.out, fullName(place.out ? taker : giver)), e)
  const title = e.str.giftTitle(place.out, (place.out ? taker : giver).displayName || (place.out ? taker : giver).firstName || fullName(place.out ? taker : giver)), name = [g.title, g.number && `#${g.number}`].filter(Boolean).join(' ')
  const rows: [string, string][] = [[e.str.model, g.model], [e.str.backdrop, g.backdrop], [e.str.symbol, g.symbol], ...g.extra.map((x): [string, string] => [x.label, x.value])]
  const shown = rows.filter(r => r[1].trim())
  const keyF = font(13, 400), valF = font(13, 600), titleF = font(15, 600)
  const titles = wrap(title, W - 30, s => measure(s, titleF))
  const keyW = Math.min(110, Math.max(0, ...shown.map(r => measure(r[0], keyF)))), valW = Math.min(W - 40 - keyW, Math.max(0, ...shown.map(r => measure(r[1], valF))))
  const y1 = HEAD + titles.length * 19, y2 = y1 + (name ? 19 : 2), y3 = y2 + (shown.length ? 9 + shown.length * 19 : 0), cardH = y3 + 12 + 32 + 15
  return {
    w: Math.max(W, line.w), h: line.h + 8 + cardH, center: true,
    draw(paint, X, Y) {
      const { ctx } = paint, full = Math.max(W, line.w)
      line.draw(paint, X + (full - line.w) / 2, Y)
      const x = X + (full - W) / 2, y = Y + line.h + 8, cx = x + W / 2, cy = y + 80
      ctx.save()
      roundRect(ctx, x, y, W, cardH, 22); ctx.clip()
      const bg = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.hypot(W / 2, cardH - 80) * 0.86)
      bg.addColorStop(0, g.center); bg.addColorStop(1, g.edge)
      ctx.fillStyle = bg; ctx.fillRect(x, y, W, cardH)
      if (g.symbolPath) {
        const d = path(g.symbolPath)
        ctx.fillStyle = g.pattern
        for (const [n, shift, r, size, alpha] of RINGS) for (let i = 0; i < n; i++) {
          const a = ((i * 360) / n + shift) * Math.PI / 180
          ctx.save(); ctx.globalAlpha = alpha; ctx.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.86); ctx.scale(size / 400, size / 400); ctx.translate(-256, -256); ctx.fill(d); ctx.restore()
        }
      }
      const img = image(g.image)
      if (img) {
        const box = g.cutout ? 118 : 112, k = box / Math.max(img.naturalWidth, img.naturalHeight), w = img.naturalWidth * k, h = img.naturalHeight * k
        ctx.save()
        if (!g.cutout) { roundRect(ctx, cx - w / 2, cy - h / 2, w, h, 18); ctx.clip() }
        ctx.imageSmoothingQuality = 'high'; ctx.drawImage(img, cx - w / 2, cy - h / 2, w, h); ctx.restore()
      } else icon(ctx, 'gift', cx - 44, cy - 44, 88, 'rgba(255,255,255,.9)')

      // ribbon in the corner
      ctx.save(); ctx.translate(x + W - 29, y + 29); ctx.rotate(Math.PI / 4)
      ctx.fillStyle = g.edge; ctx.fillRect(-60, -10, 120, 20); ctx.fillStyle = 'rgba(0,0,0,.14)'; ctx.fillRect(-60, -10, 120, 20)
      ctx.fillStyle = '#fff'; ctx.font = font(e.str.ribbon.length > 7 ? 10 : 11, 600); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(e.str.ribbon, 0, 0.5); ctx.restore()

      ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.font = titleF
      titles.forEach((l, i) => ctx.fillText(l.text, cx, y + HEAD + 15 + i * 19))
      ctx.globalAlpha = 0.72; ctx.font = font(13, 500); if (name) ctx.fillText(ellipsis(name, ctx.font, W - 24), cx, y + y1 + 13); ctx.globalAlpha = 1
      const left = cx - (keyW + 8 + valW) / 2
      shown.forEach(([k, v], i) => {
        const b = y + y2 + 9 + i * 19 + 13
        ctx.textAlign = 'right'; ctx.font = keyF; ctx.globalAlpha = 0.72; ctx.fillText(ellipsis(k, keyF, keyW), left + keyW, b); ctx.globalAlpha = 1
        ctx.textAlign = 'left'; ctx.font = valF; ctx.fillText(ellipsis(v, valF, valW), left + keyW + 8, b)
      })
      const bf = font(14, 600), bw = measure(e.str.view, bf) + 34, by = y + cardH - 47
      ctx.fillStyle = 'rgba(255,255,255,.17)'; roundRect(ctx, cx - bw / 2, by, bw, 32, 16); ctx.fill()
      ctx.fillStyle = '#fff'; ctx.font = bf; ctx.textAlign = 'center'; ctx.fillText(e.str.view, cx, by + 21)
      ctx.restore()
    },
  }
}
