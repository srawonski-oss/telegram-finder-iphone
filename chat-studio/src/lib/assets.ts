import { getAsset, putAsset } from './db'
import { uid } from './defaults'

/** Decoded pictures. Drawing is synchronous: what is not loaded yet is requested and the listeners are told when it arrives. */
const images = new Map<string, HTMLImageElement | 'loading' | 'missing'>()
const listeners = new Set<() => void>()
export const onAssets = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f) } }

export async function decode(blob: Blob): Promise<HTMLImageElement> {
  const img = new Image()
  img.src = URL.createObjectURL(blob)
  await img.decode()
  return img
}
export async function loadImage(id: string): Promise<HTMLImageElement | null> {
  const have = images.get(id)
  if (have instanceof HTMLImageElement) return have
  images.set(id, 'loading')
  try {
    const a = await getAsset(id)
    if (!a) throw Error('missing')
    const img = await decode(a.blob)
    images.set(id, img)
    return img
  } catch { images.set(id, 'missing'); return null } finally { listeners.forEach(f => f()) }
}
export function image(id: string | null | undefined): HTMLImageElement | null {
  if (!id) return null
  const x = images.get(id)
  if (!x) void loadImage(id)
  return x instanceof HTMLImageElement ? x : null
}
export async function saveAsset(blob: Blob, name = ''): Promise<string> {
  const id = uid()
  await putAsset({ id, blob, name })
  return id
}

export const PICTURES = 'image/jpeg,image/png,image/webp'
const MAX_SIDE = 2560 // enough for a 4K export and safe for the memory of a phone

export const toBlob = (c: HTMLCanvasElement, type = 'image/png', q?: number) =>
  new Promise<Blob>((ok, no) => c.toBlob(b => (b ? ok(b) : no(Error('Браузеру не хватило памяти для картинки'))), type, q))

/** Checks and stores a picture from the device. */
export async function importPicture(file: File): Promise<{ id: string; w: number; h: number; alpha: boolean }> {
  if (!PICTURES.split(',').includes(file.type)) throw Error(`«${file.name}»: нужен файл JPG, PNG или WEBP`)
  let img: HTMLImageElement
  try { img = await decode(file) } catch { throw Error(`«${file.name}»: файл не удалось прочитать`) }
  const k = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight))
  const w = Math.round(img.naturalWidth * k), h = Math.round(img.naturalHeight * k)
  let blob: Blob = file
  if (k < 1) {
    const c = document.createElement('canvas'); c.width = w; c.height = h
    const x = c.getContext('2d')!; x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, w, h)
    blob = await toBlob(c, file.type === 'image/jpeg' ? 'image/jpeg' : 'image/png', 0.93)
  }
  const id = await saveAsset(blob, file.name)
  await loadImage(id)
  return { id, w, h, alpha: file.type !== 'image/jpeg' && hasAlpha(img) }
}
function hasAlpha(img: HTMLImageElement) {
  const c = document.createElement('canvas'); c.width = c.height = 32
  const x = c.getContext('2d')!; x.drawImage(img, 0, 0, 32, 32)
  const d = x.getImageData(0, 0, 32, 32).data
  return [3, 31 * 4 + 3, 31 * 32 * 4 + 3, 1023 * 4 + 3].some(i => d[i]! < 200)
}

const once = (el: HTMLElement, ok: string) => new Promise<void>((a, b) => {
  const t = setTimeout(() => b(Error('timeout')), 15000)
  el.addEventListener(ok, () => { clearTimeout(t); a() }, { once: true })
  el.addEventListener('error', () => { clearTimeout(t); b(Error('video')) }, { once: true })
})
/** Takes one frame of a video as its picture in the chat. */
export async function videoFrame(blob: Blob, at: number): Promise<{ id: string; w: number; h: number; duration: number; at: number }> {
  const v = document.createElement('video'), url = URL.createObjectURL(blob)
  try {
    v.muted = true; v.playsInline = true; v.preload = 'auto'
    const ready = once(v, 'loadeddata'); v.src = url; v.load(); await ready
    const duration = Number.isFinite(v.duration) ? v.duration : 0, t = Math.min(Math.max(at, 0.01), Math.max(0.01, duration - 0.05))
    const sought = once(v, 'seeked'); v.currentTime = t; await sought
    const k = Math.min(1, 1920 / Math.max(v.videoWidth, v.videoHeight)), c = document.createElement('canvas')
    c.width = Math.round(v.videoWidth * k); c.height = Math.round(v.videoHeight * k)
    c.getContext('2d')!.drawImage(v, 0, 0, c.width, c.height)
    const id = await saveAsset(await toBlob(c, 'image/jpeg', 0.92), 'frame.jpg')
    await loadImage(id)
    return { id, w: c.width, h: c.height, duration, at: t }
  } catch { throw Error('Это видео браузер не смог открыть. Подойдёт MP4 (H.264).') } finally { v.removeAttribute('src'); URL.revokeObjectURL(url) }
}
