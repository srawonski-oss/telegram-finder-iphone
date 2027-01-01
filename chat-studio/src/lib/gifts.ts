import { loadImage, saveAsset, toBlob } from './assets'
import { gift } from './defaults'
import type { Gift } from '../types'
import collections from './collections.json'
import backdrops from './backdrops.json'

/** slug → [title, address of the collection in TON] */
export const COLLECTIONS = collections as unknown as Record<string, [string, string]>
export const BACKDROPS = Object.entries(backdrops as Record<string, string>).map(([name, c]) => ({ name, center: '#' + c, edge: shade('#' + c, 0.62), pattern: shade('#' + c, 0.42) }))

export function shade(hex: string, k: number) {
  const n = parseInt(hex.slice(1), 16)
  return '#' + [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.round(v * k).toString(16).padStart(2, '0')).join('')
}

/** Accepts PlushPepe-1, “Plush Pepe #1” and links t.me/nft/PlushPepe-1. */
export function parseGiftId(text: string): { slug: string; number: string } | null {
  const s = text.trim().replace(/[?#]\D.*$/, '').replace(/^.*\/(nft|gift)\//i, '').replace(/[’'`]/g, '')
  const m = /^(.*?\p{L}.*?)[\s#№-]+(\d{1,7})$/u.exec(s) // the collection name has letters, so an ID of an ordinary gift does not fit
  if (!m) return null
  const slug = m[1]!.toLowerCase().replace(/[^a-z0-9]/g, ''), number = String(Number(m[2]))
  return slug && number !== '0' ? { slug, number } : null
}

export class GiftError extends Error {}
const SOURCE = 'https://nft.fragment.com/gift/'

// Only the parts of the Lottie format that are needed here.
interface Shape { ty: string; it?: Shape[]; ks?: { k: unknown }; c?: { k: unknown }; g?: { p: number; k: { k: unknown } }; p?: { k: unknown }; s?: { k: unknown }; a?: { k: unknown }; r?: unknown }
interface Layer { nm: string; ty: number; refId?: string; shapes?: Shape[]; ks?: { p?: { k: unknown }; a?: { k: unknown }; s?: { k: unknown } } }
interface Lottie { nm: string; layers: Layer[]; assets: { id: string; layers?: Layer[] }[] }

const hex = (v: number[]) => '#' + v.slice(0, 3).map(x => Math.round(Math.min(1, Math.max(0, x)) * 255).toString(16).padStart(2, '0')).join('')
const nums = (v: unknown, d: number[]) => (Array.isArray(v) && v.every(x => typeof x === 'number') ? (v as number[]) : d)
function walk(shapes: Shape[] | undefined, f: (s: Shape) => void) { for (const s of shapes ?? []) { f(s); walk(s.it, f) } }

/** The symbol of the pattern as an SVG path. */
function symbolPath(data: Lottie): string {
  const layer = data.assets.find(a => a.id === 'I')?.layers?.[0]
  if (!layer) return ''
  const p = nums(layer.ks?.p?.k, [0, 0]), a = nums(layer.ks?.a?.k, [0, 0]), ls = nums(layer.ks?.s?.k, [100, 100])
  let out = ''
  const group = (shapes: Shape[], map: (q: number[]) => number[]) => {
    const tr = shapes.find(s => s.ty === 'tr'), tp = nums(tr?.p?.k, [0, 0]), ta = nums(tr?.a?.k, [0, 0]), ts = nums(tr?.s?.k, [100, 100])
    const go = (q: number[]) => map([(q[0]! - ta[0]!) * ts[0]! / 100 + tp[0]!, (q[1]! - ta[1]!) * ts[1]! / 100 + tp[1]!])
    for (const s of shapes) {
      if (s.it) group(s.it, go)
      const k = s.ty === 'sh' ? (s.ks?.k as { i: number[][]; o: number[][]; v: number[][]; c: boolean } | undefined) : undefined
      if (!k?.v?.length) continue
      const at = (i: number, t?: number[][]) => go([k.v[i]![0]! + (t ? t[i]![0]! : 0), k.v[i]![1]! + (t ? t[i]![1]! : 0)]).map(x => x.toFixed(1)).join(' ')
      out += 'M' + at(0)
      for (let i = 1; i < k.v.length; i++) out += `C${at(i - 1, k.o)} ${at(i, k.i)} ${at(i)}`
      if (k.c) out += `C${at(k.v.length - 1, k.o)} ${at(0, k.i)} ${at(0)}Z`
    }
  }
  group(layer.shapes ?? [], q => [(q[0]! - a[0]!) * ls[0]! / 100 + p[0]!, (q[1]! - a[1]!) * ls[1]! / 100 + p[1]!])
  return out
}

/** Draws the gift itself, without backdrop and pattern, with a transparent background. */
async function renderModel(data: Lottie): Promise<string> {
  const { default: lottie } = await import('lottie-web/build/player/lottie_light') // the light player does not run expressions
  const box = document.createElement('div')
  box.style.cssText = 'position:fixed;left:-9999px;width:512px;height:512px'
  document.body.append(box)
  const only = structuredClone({ ...data, layers: data.layers.filter(l => l.nm === 'Gift' || l.refId === 'G') })
  const player = lottie.loadAnimation({ container: box, renderer: 'svg', autoplay: false, loop: false, animationData: only })
  try {
    player.goToAndStop(0, true)
    const svg = box.querySelector('svg')
    if (!svg) throw new GiftError('Не удалось нарисовать подарок')
    const S = 1280
    svg.setAttribute('width', String(S)); svg.setAttribute('height', String(S)); svg.removeAttribute('style')
    const img = new Image()
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(svg))
    await img.decode()
    const c = document.createElement('canvas'); c.width = c.height = S
    const x = c.getContext('2d', { willReadFrequently: true })!; x.drawImage(img, 0, 0, S, S)
    // cut to the drawing, keeping a square
    const d = x.getImageData(0, 0, S, S).data; let l = S, t = S, r = 0, b = 0
    for (let y = 0; y < S; y += 2) for (let q = 0; q < S; q += 2) if (d[(y * S + q) * 4 + 3]! > 8) { l = Math.min(l, q); r = Math.max(r, q); t = Math.min(t, y); b = Math.max(b, y) }
    if (r <= l) throw new GiftError('Не удалось нарисовать подарок')
    const side = Math.min(S, Math.max(r - l, b - t) + 12), o = document.createElement('canvas'); o.width = o.height = side
    o.getContext('2d')!.drawImage(c, (l + r - side) / 2, (t + b - side) / 2, side, side, 0, 0, side, side)
    const id = await saveAsset(await toBlob(o), 'gift.png')
    await loadImage(id)
    return id
  } finally { player.destroy(); box.remove() }
}

/** Names of the model, backdrop and symbol are kept in TON; Toncenter lets a page read them. */
async function attributes(slug: string, number: string): Promise<Record<string, string> | null> {
  const address = COLLECTIONS[slug]?.[1]
  if (!address) return null
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${slug}-${number}`)))
  const index = BigInt('0x' + [...hash].map(b => b.toString(16).padStart(2, '0')).join('')).toString()
  for (let n = 0; n < 3; n++) {
    const r = await fetch('https://toncenter.com/api/v3/nft/items?' + new URLSearchParams({ collection_address: address, index, limit: '1' }))
    if (r.status === 429) { await new Promise(a => setTimeout(a, 1200 * (n + 1))); continue }
    if (!r.ok) return null
    const d = await r.json(), item = d.nft_items?.[0]
    const list = item && d.metadata?.[item.address]?.token_info?.[0]?.extra?.attributes
    return Array.isArray(list) ? Object.fromEntries(list.map((a: { trait_type: string; value: unknown }) => [a.trait_type, String(a.value)])) : null
  }
  return null
}

/** Real data of a gift, or an error that says why there is none. Nothing is made up. */
export async function fetchGift(text: string): Promise<{ gift: Gift; partial: boolean }> {
  const id = parseGiftId(text)
  if (!id) throw new GiftError(/^\d+$/.test(text.trim())
    ? 'По одному числу подарок не найти: такие ID доступны только через API Telegram с авторизацией. Укажите коллекцию и номер, например PlushPepe-1, или заполните подарок вручную.'
    : 'Нужны коллекция и номер: PlushPepe-1 или ссылка t.me/nft/PlushPepe-1.')
  const url = `${SOURCE}${id.slug}-${id.number}.lottie.json`, none = `Подарка ${id.slug}-${id.number} нет среди публичных данных Telegram. Проверьте коллекцию и номер или заполните подарок вручную.`
  let r: Response
  try { r = await fetch(url) } catch {
    // “Not found” comes without CORS headers and looks like a broken connection. A blind request tells them apart.
    const reached = await fetch(url, { mode: 'no-cors', cache: 'no-store' }).then(() => true, () => false)
    throw new GiftError(reached ? none : 'Нет связи с nft.fragment.com. Проверьте интернет или заполните подарок вручную.')
  }
  if (r.status === 404) throw new GiftError(none)
  if (!r.ok) throw new GiftError(`Источник ответил ошибкой ${r.status}. Попробуйте позже или заполните подарок вручную.`)
  let data: Lottie
  try { data = await r.json() } catch { throw new GiftError('Источник вернул непонятный ответ.') }
  if (!Array.isArray(data.layers) || !Array.isArray(data.assets)) throw new GiftError('Источник вернул непонятный ответ.')
  const g = gift({ slug: id.slug, number: id.number, cutout: true, title: COLLECTIONS[id.slug]?.[0] ?? data.nm.replace(/\s*#\d+$/, '') })
  walk(data.layers.find(l => l.nm === 'Background')?.shapes, s => {
    const k = s.ty === 'gf' ? nums(s.g?.k.k, []) : []
    if (k.length >= 8) { g.center = hex(k.slice(1, 4)); const e = 4 * (s.g!.p - 1); g.edge = hex(k.slice(e + 1, e + 4)) }
  })
  g.pattern = shade(g.edge, 0.55)
  walk(data.layers.find(l => l.nm === 'Color Icon')?.shapes, s => { if (s.ty === 'fl') { const k = nums(s.c?.k, []); if (k.length >= 3) g.pattern = hex(k) } })
  g.symbolPath = symbolPath(data)
  const [image, at] = await Promise.all([renderModel(data), attributes(id.slug, id.number).catch(() => null)])
  g.image = image
  if (at) {
    g.model = at.Model ?? ''; g.backdrop = at.Backdrop ?? ''; g.symbol = at.Symbol ?? ''
    g.extra = Object.entries(at).filter(([k]) => !['Model', 'Backdrop', 'Symbol'].includes(k)).map(([label, value], i) => ({ id: 'x' + i, label, value }))
  }
  return { gift: g, partial: !at }
}
