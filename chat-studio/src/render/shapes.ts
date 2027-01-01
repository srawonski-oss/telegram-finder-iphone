import type { Side } from '../types'
import type { BubbleStyle, Env } from './theme'
import { font, graphemes } from './text'
import { image } from '../lib/assets'
import { fullName } from '../lib/defaults'

type Ctx = CanvasRenderingContext2D
export type Radii = [number, number, number, number]

export function roundRect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number | Radii) {
  const m = Math.min(w, h) / 2, [a, b, c, d] = (typeof r === 'number' ? [r, r, r, r] : r).map(v => Math.max(0, Math.min(v, m))) as Radii
  ctx.beginPath(); ctx.moveTo(x + a, y)
  ctx.arcTo(x + w, y, x + w, y + h, b); ctx.arcTo(x + w, y + h, x, y + h, c); ctx.arcTo(x, y + h, x, y, d); ctx.arcTo(x, y, x + w, y, a)
  ctx.closePath()
}

const R = 16.5, MERGED = 8
/** Place of a message among neighbours of the same author. */
export interface Place { out: boolean; first: boolean; last: boolean }

export function bubbleRadii(p: Place): Radii {
  const top = p.first ? R : MERGED, bottom = p.last ? R : MERGED
  return p.out ? [R, top, bottom, R] : [top, R, R, bottom]
}
/** The bubble with the tail, measured from real screenshots. */
export function bubblePath(ctx: Ctx, x: number, y: number, w: number, h: number, p: Place) {
  if (!p.last) return roundRect(ctx, x, y, w, h, bubbleRadii(p))
  const r = Math.min(R, h / 2, w / 2), t = Math.min(p.first ? R : MERGED, r), b = y + h
  // drawn for the right side; the left one is a mirror
  const X = (v: number) => (p.out ? x + w - v : x + v)
  ctx.beginPath()
  ctx.moveTo(X(t), y)
  ctx.quadraticCurveTo(X(t * 0.44), y, X(t * 0.22), y + t * 0.22); ctx.quadraticCurveTo(X(0), y + t * 0.44, X(0), y + t)
  ctx.lineTo(X(0), b - 8.5)
  ctx.bezierCurveTo(X(0), b - 4.4, X(-1.6), b - 1.5, X(-4.3), b)
  ctx.bezierCurveTo(X(-0.4), b + 0.2, X(4), b - 1, X(6.8), b - 2.9)
  ctx.bezierCurveTo(X(9.2), b - 1, X(12), b, X(15.5), b)
  ctx.lineTo(X(w - r), b)
  ctx.arcTo(X(w), b, X(w), b - r, r)
  ctx.lineTo(X(w), y + r)
  ctx.arcTo(X(w), y, X(w - r), y, r)
  ctx.closePath()
}
/** The gradient belongs to the screen, not to the bubble: that is why bubbles change colour while scrolling. */
export function bubbleFill(ctx: Ctx, s: BubbleStyle, H: number): string | CanvasGradient {
  if (s.flat) return s.top
  const g = ctx.createLinearGradient(0, 0, 0, H)
  g.addColorStop(0, s.top); g.addColorStop(0.45, s.top); g.addColorStop(1, s.bottom)
  return g
}
export function avatar(ctx: Ctx, e: Env, side: Side, x: number, y: number, d: number) {
  const p = e.project.participants[side], img = image(p.avatar)
  ctx.save(); ctx.beginPath(); ctx.arc(x + d / 2, y + d / 2, d / 2, 0, 7)
  if (img) {
    ctx.clip()
    const s = Math.min(img.naturalWidth, img.naturalHeight)
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) / 2, s, s, x, y, d, d)
  } else {
    ctx.fillStyle = p.avatarColor; ctx.fill()
    const g = ctx.createLinearGradient(0, y, 0, y + d); g.addColorStop(0, 'rgba(255,255,255,.28)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fill()
    const initials = fullName(p).split(/\s+/).map(w => graphemes(w)[0] ?? '').filter(c => /[\p{L}\d]/u.test(c)).slice(0, 2).join('').toUpperCase()
    ctx.fillStyle = '#fff'; ctx.font = font(d * 0.42, 600); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'
    ctx.fillText(initials, x + d / 2, y + d * 0.65)
  }
  ctx.restore()
}
