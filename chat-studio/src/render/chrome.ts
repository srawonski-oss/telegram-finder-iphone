import { fullName, other } from '../lib/defaults'
import { clock } from '../lib/strings'
import { icon } from './icons'
import { avatar, roundRect } from './shapes'
import { ellipsis, font, measure } from './text'
import type { Env } from './theme'
import { blurInto } from './wallpaper'

type Ctx = CanvasRenderingContext2D
const STATUS = 46 // what the system bar adds above the header
export const headerTop = (e: Env) => (e.app.header.statusBar ? 64 : 64 - STATUS)
export const insets = (e: Env) => ({
  top: e.app.header.show ? headerTop(e) + 44 + 9 : e.app.header.statusBar ? 58 : 14,
  bottom: e.app.composer.show ? 83 : 34,
})
/** Frosted glass: the picture under it, blurred and tinted. */
function glass(ctx: Ctx, e: Env, x: number, y: number, w: number, h: number, s: number) {
  const r = Math.min(w, h) / 2, c = ctx.canvas, px = (v: number) => Math.round(v * s), sx = Math.max(0, px(x)), sy = Math.max(0, px(y)), sw = Math.min(c.width - sx, px(w)), sh = Math.min(c.height - sy, px(h))
  if (sw > 1 && sh > 1) { ctx.save(); roundRect(ctx, x, y, w, h, r); ctx.clip(); blurInto(ctx, c, sx, sy, sw, sh, x, y, w, h, 9); ctx.restore() }
  ctx.fillStyle = e.theme.glass; roundRect(ctx, x, y, w, h, r); ctx.fill()
  const g = ctx.createLinearGradient(x, y, x + w * 0.3, y + h)
  g.addColorStop(0, e.theme.rim); g.addColorStop(0.5, e.theme.dark ? 'rgba(255,255,255,.07)' : 'rgba(255,255,255,.5)'); g.addColorStop(1, e.theme.rim)
  ctx.strokeStyle = g; ctx.lineWidth = 0.7; roundRect(ctx, x + 0.35, y + 0.35, w - 0.7, h - 0.7, r); ctx.stroke()
}

function statusBar(ctx: Ctx, e: Env, W: number) {
  const h = e.app.header, color = e.theme.chromeText, faint = e.theme.dark ? 'rgba(255,255,255,.3)' : 'rgba(0,0,0,.25)'
  ctx.fillStyle = color; ctx.font = font(17, e.weight === 600 ? 700 : 600); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'
  ctx.fillText(clock(h.time, e.app.clock).replace(/ [AP]M$/, ''), 80.7, 35.3)
  const right = W - 36, level = Math.max(0, Math.min(100, h.battery)) / 100
  ctx.save(); roundRect(ctx, right - 31, 22.2, 28.3, 14.2, 4.3); ctx.clip()
  ctx.fillStyle = e.theme.dark ? 'rgba(255,255,255,.45)' : 'rgba(0,0,0,.3)'; ctx.fillRect(right - 31, 22, 29, 15)
  ctx.fillStyle = h.battery <= 20 ? '#ff453a' : color; ctx.fillRect(right - 31, 22, 28.3 * level, 15); ctx.restore()
  ctx.fillStyle = e.theme.dark ? 'rgba(255,255,255,.45)' : 'rgba(0,0,0,.3)'; roundRect(ctx, right - 1.9, 26.9, 1.7, 4.8, 0.85); ctx.fill()
  const f = font(15, 600), net = h.network.trim(), wifi = /^wi-?fi$/i.test(net), nw = wifi ? 17 : net ? measure(net, f) : 0, nx = right - 31 - 8.5 - nw
  if (wifi) {
    ctx.save(); ctx.beginPath(); ctx.moveTo(nx + 8.5, 35.8); ctx.arc(nx + 8.5, 35.8, 30, -Math.PI * 0.75, -Math.PI * 0.25); ctx.closePath(); ctx.clip()
    ctx.fillStyle = ctx.strokeStyle = color; ctx.lineWidth = 2.5
    ctx.beginPath(); ctx.arc(nx + 8.5, 35.8, 3.7, 0, 7); ctx.fill()
    for (const r of [6.9, 11]) { ctx.beginPath(); ctx.arc(nx + 8.5, 35.8, r, 0, 7); ctx.stroke() }
    ctx.restore()
  } else if (net) { ctx.fillStyle = color; ctx.font = f; ctx.textAlign = 'left'; ctx.fillText(net, nx, 35) }
  for (let i = 0; i < 4; i++) { const bh = 4.6 + i * 2.7; ctx.fillStyle = i < h.signal ? color : faint; roundRect(ctx, nx - (nw ? 8 : 0) - 19 + i * 5, 35.3 - bh, 3.3, bh, 1.1); ctx.fill() }
}

function header(ctx: Ctx, e: Env, W: number, s: number) {
  const h = e.app.header, y = headerTop(e), t = e.theme, who = other(e.project.owner), p = e.project.participants[who]
  const bf = font(15, 600), unread = h.unread.trim(), bw = unread ? Math.max(44, 38 + measure(unread, bf)) : 44
  glass(ctx, e, 16, y, bw, 44, s)
  icon(ctx, 'back', unread ? 21 : 25, y + 10.5, 23, t.chromeText)
  if (unread) { ctx.fillStyle = t.chromeText; ctx.font = bf; ctx.textAlign = 'left'; ctx.fillText(unread, 43, y + 27.3) }
  const nf = font(17, e.weight === 600 ? 700 : 600), sf = font(13, 500), max = W - 2 * (bw + 16 + 10) - 40
  const name = ellipsis(fullName(p), nf, max)
  const status = !h.status ? '' : ellipsis({ online: e.str.online, recently: e.str.recently, typing: e.str.typing, lastSeen: e.str.lastSeen(clock(p.statusText || '12:00', e.app.clock)), custom: p.statusText }[p.status], sf, max)
  const w = Math.max(measure(name, nf), measure(status, sf), 60) + 40
  glass(ctx, e, (W - w) / 2, y, w, 44, s)
  ctx.textAlign = 'center'; ctx.fillStyle = t.chromeText; ctx.font = nf; ctx.fillText(name, W / 2, y + (status ? 20 : 28))
  if (status) { ctx.font = sf; ctx.fillStyle = p.status === 'online' || p.status === 'typing' ? t.accent : t.chromeSub; ctx.fillText(status, W / 2, y + 36) }
  if (h.avatar) { glass(ctx, e, W - 60, y, 44, 44, s); avatar(ctx, e, who, W - 57, y + 3, 38) }
}

function composer(ctx: Ctx, e: Env, W: number, H: number, s: number) {
  const y = H - 68, t = e.theme
  glass(ctx, e, 26, y, 40, 40, s); icon(ctx, 'clip', 33.5, y + 7.5, 25, t.chromeText)
  glass(ctx, e, 72, y, W - 144, 40, s)
  ctx.font = font(17, 500); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = t.chromeSub
  ctx.fillText(ellipsis(e.app.composer.placeholder || e.str.message, ctx.font, W - 210), 85, y + 26)
  icon(ctx, 'sticker', W - 103, y + 9, 22, t.chromeSub)
  glass(ctx, e, W - 66, y, 40, 40, s); icon(ctx, 'mic', W - 58.5, y + 7.5, 25, t.chromeText)
}

export function chrome(ctx: Ctx, e: Env, W: number, H: number, s: number) {
  const h = e.app.header
  if (h.show || h.statusBar) { // messages fade away under the top edge
    const end = insets(e).top + 12, g = ctx.createLinearGradient(0, 0, 0, end), c = e.theme.dark ? '0,0,0' : '255,255,255', a = e.theme.dark ? 0.9 : 0.8
    g.addColorStop(0, `rgba(${c},${a})`); g.addColorStop(0.5, `rgba(${c},${a * 0.78})`); g.addColorStop(1, `rgba(${c},0)`)
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, end)
  }
  if (h.statusBar) statusBar(ctx, e, W)
  if (h.show) header(ctx, e, W, s)
  if (e.app.composer.show) composer(ctx, e, W, H, s)
}
/** Every exported picture says that the chat is made up. */
export function mark(ctx: Ctx, W: number, H: number) {
  const f = font(10.5, 500), t = 'Fictional chat', w = measure(t, f) + 14
  ctx.fillStyle = 'rgba(0,0,0,.38)'; roundRect(ctx, (W - w) / 2, H - 22, w, 16, 8); ctx.fill()
  ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.font = f; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillText(t, W / 2, H - 10.4)
}
