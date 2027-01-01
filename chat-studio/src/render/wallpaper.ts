import { image } from '../lib/assets'
import type { Wallpaper } from '../types'

export const PRESETS: Record<string, { name: string; colors: string[]; ink: string }> = {
  forest: { name: 'Лес', colors: ['#0d1410', '#16211a', '#0b100d'], ink: 'rgba(160,190,160,.085)' },
  night: { name: 'Ночь', colors: ['#0c0d12', '#14161f', '#0a0b0f'], ink: 'rgba(170,180,220,.08)' },
  plum: { name: 'Слива', colors: ['#1d1230', '#2b1a3f', '#120c22'], ink: 'rgba(210,180,255,.085)' },
  ocean: { name: 'Океан', colors: ['#08202c', '#0f3443', '#061720'], ink: 'rgba(160,220,240,.085)' },
  ember: { name: 'Закат', colors: ['#3a1a1c', '#5a2c22', '#241016'], ink: 'rgba(255,200,170,.09)' },
  black: { name: 'Чёрный', colors: ['#000000', '#000000', '#000000'], ink: 'rgba(255,255,255,.05)' },
  meadow: { name: 'Луг', colors: ['#dbe3a8', '#a9cb95', '#7fb6a0'], ink: 'rgba(40,80,40,.13)' },
  sky: { name: 'Небо', colors: ['#cfe3f5', '#b7d0ec', '#dcd6f0'], ink: 'rgba(40,70,120,.12)' },
  sand: { name: 'Песок', colors: ['#f0e6d6', '#e6d5bd', '#efe3d3'], ink: 'rgba(110,80,40,.12)' },
}
// own small drawings in 24×24 boxes
const DOODLES = [
  'M12 20S3.5 14.8 3.5 8.9A4.4 4.4 0 0 1 12 7a4.4 4.4 0 0 1 8.5 1.9C20.5 14.8 12 20 12 20z',
  'M12 3l2.6 5.7 6.2.7-4.6 4.2 1.3 6.1L12 16.6 6.5 19.7l1.3-6.1L3.2 9.4l6.2-.7z',
  'M19.5 14.5A8 8 0 1 1 9.5 4.5a6.5 6.5 0 0 0 10 10z',
  'M5 8h11v6a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM16 9.5h1.5a2.5 2.5 0 0 1 0 5H16M8 5V3M12 5V3',
  'M9 17.5V6l10-2v11.5M9 17.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0zM19 15.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z',
  'M4 20C4 10 10 4 20 4c0 10-6 16-16 16zM4 20 14 10',
  'M7 18a4 4 0 0 1-.5-8 5.5 5.5 0 0 1 10.7 1A3.5 3.5 0 0 1 17 18z',
  'M13 3 5 14h6l-1 7 8-11h-6z',
  'M5 20V9L4 4l5 3h6l5-3-1 5v11zM9.5 12v1M14.5 12v1M10.5 16h3',
  'M12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM12 9.5c-3-6 3-6 0 0M14.5 12c6-3 6 3 0 0M12 14.5c3 6-3 6 0 0M9.5 12c-6 3-6-3 0 0',
  'M12 3.5a8.5 8.5 0 1 0 .01 0zM3.5 12h17M12 3.5v17M6 6c3 3.5 3 8.5 0 12M18 6c-3 3.5-3 8.5 0 12',
  'M4 8h3l1.5-2.5h7L17 8h3v11H4zM12 10.5a3 3 0 1 0 .01 0z',
]

let tile: { key: string; canvas: HTMLCanvasElement } | null = null
const TILE = 360
function doodles(ink: string, s: number): HTMLCanvasElement {
  const key = ink + s
  if (tile?.key === key) return tile.canvas
  const c = document.createElement('canvas'); c.width = c.height = Math.round(TILE * s)
  const x = c.getContext('2d')!; x.scale(c.width / TILE, c.width / TILE)
  x.strokeStyle = ink; x.lineWidth = 1.5; x.lineCap = x.lineJoin = 'round'
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const N = 8, step = TILE / N
  for (let r = 0; r < N; r++) for (let q = 0; q < N; q++) {
    const k = 0.95 + rnd() * 0.45, px = q * step + (r % 2 ? step / 2 : 0) + rnd() * 8, py = r * step + rnd() * 8, a = (rnd() - 0.5) * 1.2, d = new Path2D(DOODLES[(q * 5 + r * 3 + Math.floor(rnd() * 3)) % DOODLES.length]!)
    for (const ox of [0, -TILE]) for (const oy of [0, -TILE]) { x.save(); x.translate(px + ox + step / 2, py + oy + step / 2); x.rotate(a); x.scale(k, k); x.translate(-12, -12); x.stroke(d); x.restore() }
  }
  tile = { key, canvas: c }
  return c
}

/** Blur without ctx.filter, which Safari does not have. */
export function blurInto(ctx: CanvasRenderingContext2D, src: CanvasImageSource, sx: number, sy: number, sw: number, sh: number, dx: number, dy: number, dw: number, dh: number, radius: number) {
  const steps = [0.5, 0.25], k = Math.max(1, radius), w = Math.max(2, Math.round(dw / k)), h = Math.max(2, Math.round(dh / k))
  const make = (a: number, b: number) => { const c = document.createElement('canvas'); c.width = Math.max(2, Math.round(a)); c.height = Math.max(2, Math.round(b)); const x = c.getContext('2d')!; x.imageSmoothingQuality = 'high'; return [c, x] as const }
  // shrink in halves, otherwise single pixels flicker through
  let [c, x] = make(sw, sh); x.drawImage(src, sx, sy, sw, sh, 0, 0, c.width, c.height)
  while (c.width > w * 2 || c.height > h * 2) { const [n, nx] = make(Math.max(w, c.width / 2), Math.max(h, c.height / 2)); nx.drawImage(c, 0, 0, n.width, n.height); c = n }
  const [s, sxx] = make(w, h); sxx.drawImage(c, 0, 0, w, h); c = s
  for (const q of steps) { const [n, nx] = make(Math.max(w, dw * q), Math.max(h, dh * q)); nx.drawImage(c, 0, 0, n.width, n.height); c = n }
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(c, dx, dy, dw, dh)
}

const blurred = new Map<string, HTMLCanvasElement>()
function photo(id: string, blur: number): HTMLImageElement | HTMLCanvasElement | null {
  const img = image(id)
  if (!img || !blur) return img
  const key = id + blur; let c = blurred.get(key)
  if (!c) {
    const k = Math.min(1, 900 / Math.max(img.naturalWidth, img.naturalHeight)); c = document.createElement('canvas'); c.width = img.naturalWidth * k; c.height = img.naturalHeight * k
    blurInto(c.getContext('2d')!, img, 0, 0, img.naturalWidth, img.naturalHeight, 0, 0, c.width, c.height, 1 + blur * 0.6)
    blurred.clear(); blurred.set(key, c)
  }
  return c
}

/** s is pixels per point; screen is the height of one screen: a longer picture repeats the background. */
export function drawWallpaper(ctx: CanvasRenderingContext2D, w: Wallpaper, W: number, H: number, s: number, screen: number) {
  if (w.type === 'asset') {
    ctx.fillStyle = '#101112'; ctx.fillRect(0, 0, W, H)
    const img = photo(w.asset, w.blur)
    if (img) {
      const iw = img instanceof HTMLImageElement ? img.naturalWidth : img.width, ih = img instanceof HTMLImageElement ? img.naturalHeight : img.height
      const ph = H > screen * 1.5 ? screen : H, k = Math.max(W / iw, ph / ih), sw = W / k, sh = ph / k
      ctx.imageSmoothingQuality = 'high'
      for (let y = 0, n = 0; y < H; y += ph, n++) { // every second copy is mirrored, so the joints do not show
        ctx.save(); ctx.translate(0, n % 2 ? y + ph : y); ctx.scale(1, n % 2 ? -1 : 1)
        ctx.drawImage(img, (iw - sw) / 2, (ih - sh) / 2, sw, sh, 0, 0, W, ph); ctx.restore()
      }
    }
    if (w.dim) { ctx.fillStyle = `rgba(0,0,0,${w.dim / 100})`; ctx.fillRect(0, 0, W, H) }
    return
  }
  const p = PRESETS[w.id] ?? PRESETS.forest!, g = ctx.createLinearGradient(0, 0, W * 0.5, H)
  p.colors.forEach((c, i) => g.addColorStop(i / (p.colors.length - 1), c))
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H)
  if (w.pattern) { const t = doodles(p.ink, s); for (let y = 0; y < H; y += TILE) for (let x = 0; x < W; x += TILE) ctx.drawImage(t, x, y, TILE, TILE) }
}
