import { bubbleFill, bubblePath } from '../shapes'
import { font, measure, onlyEmoji } from '../text'
import type { Kind } from './block'
import { content, metaPill } from './content'

export const text: Kind = (m, e, place) => {
  const s = e.theme.bubble[m.from], emoji = m.reactions.length ? null : onlyEmoji(m.text)
  if (emoji) {
    const size = [88, 62, 50][emoji.length - 1]! * (e.fs / 17), f = font(size), t = emoji.join(''), w = measure(t, f) + 4, h = size * 1.12 + 20
    return {
      w, h,
      draw(p, x, y) {
        p.ctx.font = f; p.ctx.fillStyle = '#000'; p.ctx.textAlign = 'left'; p.ctx.textBaseline = 'alphabetic'
        p.ctx.fillText(t, x + 2, y + size * 0.95)
        metaPill(p, m, e, place.out, x + w, y + h)
      },
    }
  }
  const c = content(m, e, place.out, maxBubble(e.W, e.app.messageAvatars && !place.out), 33)
  return {
    w: c.w, h: c.h,
    draw(p, x, y) {
      p.ctx.fillStyle = bubbleFill(p.ctx, s, p.H)
      bubblePath(p.ctx, x, y, c.w, c.h, place); p.ctx.fill()
      c.draw(p, x, y, s)
    },
  }
}
export const maxBubble = (W: number, avatar: boolean) => W * 0.8 - (avatar ? 24 : 0)
