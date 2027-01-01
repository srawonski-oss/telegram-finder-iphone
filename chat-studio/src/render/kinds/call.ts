import { clock } from '../../lib/strings'
import { icon } from '../icons'
import { bubbleFill, bubblePath } from '../shapes'
import { font, measure } from '../text'
import type { Kind } from './block'

export const call: Kind = (m, e, place) => {
  const s = e.theme.bubble[m.from], title = m.text || e.str.call(place.out, m.call.missed, m.call.video), f = font(16, 600), sub = font(13.5, 500)
  const line = [m.showTime ? clock(m.time, e.app.clock) : '', m.call.missed ? '' : m.call.duration].filter(Boolean).join(', ')
  const w = Math.max(measure(title, f) + 76, 200), h = 57
  return {
    w, h,
    draw({ ctx, H }, x, y) {
      ctx.fillStyle = bubbleFill(ctx, s, H); bubblePath(ctx, x, y, w, h, place); ctx.fill()
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'
      ctx.font = f; ctx.fillStyle = s.text; ctx.fillText(title, x + 10, y + 24)
      icon(ctx, place.out ? 'arrowOut' : 'arrowIn', x + 9.5, y + 32.5, 12, m.call.missed ? e.theme.red : s.text === '#ffffff' && place.out ? '#fff' : '#4cc35b')
      ctx.font = sub; ctx.fillStyle = s.meta; ctx.fillText(line, x + 24.5, y + 42.7)
      icon(ctx, m.call.video ? 'video' : 'phone', x + w - 36, y + 15, 28, s.icon)
    },
  }
}
