import type { Message, Reaction } from '../../types'
import { clock } from '../../lib/strings'
import { CHECKS, checks } from '../icons'
import { avatar, roundRect } from '../shapes'
import { font, measure, wrap } from '../text'
import type { BubbleStyle, Env } from '../theme'
import type { Paint } from './block'

/** Time and read marks. */
export function meta(m: Message, e: Env, out: boolean) {
  const f = font(11, 500), t = m.showTime ? clock(m.time, e.app.clock) : '', tw = t ? measure(t, f) : 0, c = out && m.read !== 'none'
  const w = tw + (c ? (t ? 2.5 : 0) + CHECKS : 0)
  return {
    w, inset: c ? 7.3 : 11,
    draw(ctx: CanvasRenderingContext2D, x: number, baseline: number, color: string, check: string) {
      ctx.font = f; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = color
      if (t) ctx.fillText(t, x, baseline)
      if (c) checks(ctx, x + w - CHECKS, baseline, m.read, check)
    },
  }
}
/** Time over a picture. */
export function metaPill({ ctx }: Paint, m: Message, e: Env, out: boolean, right: number, bottom: number) {
  const t = meta(m, e, out)
  if (!t.w) return
  const w = t.w + 12
  ctx.fillStyle = 'rgba(0,0,0,.42)'; roundRect(ctx, right - w, bottom - 18, w, 18, 9); ctx.fill()
  t.draw(ctx, right - w + 6, bottom - 5, '#fff', '#fff')
}

const MARK = /(https?:\/\/\S+|(?<![\p{L}\d])[@#][\p{L}\d_]{2,})/u
export function drawLine(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, f: string, color: string, link: string) {
  ctx.font = f; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'
  for (const part of MARK.test(text) ? text.split(MARK) : [text]) {
    if (!part) continue
    ctx.fillStyle = MARK.test(part) ? link : color
    ctx.fillText(part, x, y); x += measure(part, f)
  }
}

const PILL = 29.5
function reactionRow(list: Reaction[], e: Env, out: boolean, max: number) {
  const items: { r: Reaction; x: number; row: number; w: number }[] = []; let x = 0, row = 0, w = 0
  for (const r of list) {
    const width = 38 + (r.by.length > 1 ? 24 + 14 : 30)
    if (x && x + width > max) { x = 0; row++ }
    items.push({ r, x, row, w: width }); x += width + 6; w = Math.max(w, x - 6)
  }
  return {
    w, last: x - 6, h: (row + 1) * PILL + row * 6,
    draw({ ctx }: Paint, X: number, Y: number, s: BubbleStyle) {
      for (const i of items) {
        const mine = i.r.by.includes(e.project.owner), y = Y + i.row * (PILL + 6)
        ctx.fillStyle = mine ? (out ? '#ffffff' : e.theme.accent) : s.text === '#000000' ? 'rgba(0,0,0,.08)' : 'rgba(255,255,255,.16)'
        roundRect(ctx, X + i.x, y, i.w, PILL, PILL / 2); ctx.fill()
        ctx.fillStyle = '#000'; ctx.font = font(18); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'
        ctx.fillText(i.r.emoji, X + i.x + 21, y + 21.3)
        i.r.by.forEach((b, n) => avatar(ctx, e, b, X + i.x + i.w - 27 - (i.r.by.length - 1 - n) * 14, y + 2.75, 24))
      }
    },
  }
}

const L = 9.5, TOP = 6
/** Text, reactions and time as one piece; the bubble around it is drawn by the caller. */
export function content(m: Message, e: Env, out: boolean, max: number, min = 0) {
  const f = font(e.fs, e.weight), lh = Math.round(e.fs * 1.235), t = meta(m, e, out)
  const lines = m.text ? wrap(m.text, max - L - 10, s => measure(s, f)) : []
  const reacts = m.reactions.length ? reactionRow(m.reactions, e, out, max - L - 8) : null
  const textH = lines.length * lh, tail = t.w + t.inset
  let w = Math.max(min, L + 10 + Math.max(0, ...lines.map(l => l.w))), h: number
  if (reacts) {
    h = TOP + textH + (textH ? 4.3 : 0) + reacts.h + 5.7
    w = Math.max(w, L + reacts.w + 8)
    const need = L - 1 + reacts.last + 6 + tail
    if (need <= max) w = Math.max(w, need); else { h += 17; w = Math.max(w, L + tail) }
  } else {
    h = TOP + textH + TOP
    const need = L + (lines.at(-1)?.w ?? 0) + (t.w ? 5 + tail : 10)
    if (need <= max) w = Math.max(w, need); else { h += 15; w = Math.max(w, L + tail) }
  }
  return {
    w, h,
    draw(p: Paint, x: number, y: number, s: BubbleStyle) {
      lines.forEach((l, i) => drawLine(p.ctx, l.text, x + L, y + TOP + i * lh + e.fs * 0.94, f, s.text, s.link))
      reacts?.draw(p, x + L - 0.5, y + TOP + textH + (textH ? 4.3 : 0), s)
      t.draw(p.ctx, x + w - tail, y + h - (reacts ? 8.3 : 7.5), s.meta, s.check)
    },
  }
}
