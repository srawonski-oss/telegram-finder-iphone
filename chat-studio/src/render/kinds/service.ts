import { dayLabel } from '../../lib/strings'
import { roundRect } from '../shapes'
import { font, measure, wrap } from '../text'
import type { Env } from '../theme'
import type { Block, Kind } from './block'

/** A label in the middle: a date or an event. */
export function label(text: string, e: Env): Block {
  const f = font(13, 600), lh = 18, lines = wrap(text, e.W * 0.78, s => measure(s, f)), w = Math.max(...lines.map(l => l.w)) + 15, h = lines.length * lh + 4
  return {
    w, h, center: true,
    draw({ ctx }, x, y) {
      ctx.fillStyle = e.theme.pill; roundRect(ctx, x, y, w, h, 11); ctx.fill()
      ctx.fillStyle = '#fff'; ctx.font = f; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'
      lines.forEach((l, i) => ctx.fillText(l.text, x + w / 2, y + 15.6 + i * lh))
    },
  }
}
export const system: Kind = (m, e) => label(m.text || '…', e)
export const date: Kind = (m, e) => label(m.text || dayLabel(m.date, e.app.today, e.app.lang), e)
