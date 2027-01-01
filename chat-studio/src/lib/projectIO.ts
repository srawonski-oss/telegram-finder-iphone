import type { Asset, Message, Project } from '../types'
import { appearance, emptyProject, gift, message, participant, uid } from './defaults'
import { assetIds, getAsset, putAsset } from './db'

interface Packed { app: 'chat-studio'; version: 1; project: Project; assets: { id: string; name: string; data: string }[] }

const dataUrl = (b: Blob) => new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result as string); r.onerror = () => no(r.error); r.readAsDataURL(b) })
function fromDataUrl(s: string): Blob {
  const m = /^data:((?:image|video)\/[\w.+-]+)(?:;[\w=.,"+ -]+)?;base64,([A-Za-z0-9+/=]+)$/.exec(s)
  if (!m || /svg/.test(m[1]!)) throw Error('bad asset')
  return new Blob([Uint8Array.from(atob(m[2]!), c => c.charCodeAt(0))], { type: m[1]! })
}

/** The whole project in one file: pictures are inside, so nothing is lost on another device. */
export async function exportProject(p: Project): Promise<Blob> {
  const assets: Packed['assets'] = []
  for (const id of assetIds(p)) { const a = await getAsset(id); if (a) assets.push({ id, name: a.name, data: await dataUrl(a.blob) }) }
  return new Blob([JSON.stringify({ app: 'chat-studio', version: 1, project: p, assets } satisfies Packed)], { type: 'application/json' })
}

type Obj = Record<string, unknown>
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v)
const COLOR = /^#[0-9a-f]{6}$/i
/** Keeps the shape of the sample: a field of another type is replaced by the default one. */
function fit<T>(sample: T, v: unknown): T {
  if (Array.isArray(sample)) return (Array.isArray(v) ? v : sample) as T
  if (isObj(sample)) { const o = isObj(v) ? v : {}; return Object.fromEntries(Object.entries(sample).map(([k, s]) => [k, fit(s, o[k])])) as T }
  if (sample === null) return (typeof v === 'string' || isObj(v) ? v : null) as T
  if (typeof sample === 'string' && COLOR.test(sample)) return (typeof v === 'string' && COLOR.test(v) ? v : sample) as T
  if (typeof sample === 'number') return (typeof v === 'number' && Number.isFinite(v) ? v : sample) as T
  return (typeof v === typeof sample ? v : sample) as T
}
const oneOf = <T,>(v: T, list: readonly T[], d: T) => (list.includes(v) ? v : d)
const color = (v: string | null) => (v && COLOR.test(v) ? v : null)
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
const unit = (v: number, min = 0) => clamp(v, min, 1)

function cleanMessage(v: unknown): Message | null {
  if (!isObj(v)) return null
  const m = fit(message({ from: 'a' }), v)
  m.id = uid()
  m.from = oneOf(m.from, ['a', 'b'], 'a'); m.kind = oneOf(m.kind, ['text', 'photo', 'video', 'gift', 'call', 'system', 'date'], 'text'); m.read = oneOf(m.read, ['none', 'sending', 'sent', 'read'], 'read')
  if (!/^\d{4}-\d\d-\d\d$/.test(m.date)) m.date = message({ from: 'a' }).date
  if (!/^\d\d:\d\d$/.test(m.time)) m.time = '12:00'
  m.mediaSize = clamp(m.mediaSize, 30, 100)
  m.media = m.media.filter(isObj).map(x => {
    const i = fit({ id: '', asset: '', w: 1, h: 1, crop: { x: 0, y: 0, w: 1, h: 1 } }, x), vid = isObj(x.video) ? fit({ asset: '', duration: 0, at: 0 }, x.video) : undefined
    return { ...i, id: uid(), w: Math.max(1, i.w), h: Math.max(1, i.h), crop: { x: unit(i.crop.x), y: unit(i.crop.y), w: unit(i.crop.w, 0.01), h: unit(i.crop.h, 0.01) }, ...(vid ? { video: vid } : {}) }
  })
  m.reactions = m.reactions.filter(isObj).map(r => ({ emoji: String(r.emoji ?? '').slice(0, 16), by: (Array.isArray(r.by) ? r.by : []).filter((b): b is 'a' | 'b' => b === 'a' || b === 'b') })).filter(r => r.emoji && r.by.length)
  if (m.gift) { const g = fit(gift(), m.gift); if (!/^[MCLZ\d\s.,-]*$/.test(g.symbolPath)) g.symbolPath = ''; g.extra = g.extra.filter(isObj).map(x => ({ id: uid(), label: String(x.label ?? ''), value: String(x.value ?? '') })); m.gift = g }
  return m
}
/** Checks a file made by anyone and gives the project new identifiers, so it never replaces another one. */
export function readProject(json: string): { project: Project; assets: Asset[] } {
  let d: unknown
  try { d = JSON.parse(json) } catch { throw Error('Это не файл проекта: JSON не читается.') }
  if (!isObj(d) || d.app !== 'chat-studio' || !isObj(d.project)) throw Error('Это не файл проекта Chat Studio.')
  if (d.version !== 1) throw Error('Файл сделан в более новой версии приложения.')
  const src = d.project, base = emptyProject(), parts = isObj(src.participants) ? src.participants : {}, app = fit(appearance(), src.appearance)
  const wp = isObj(src.appearance) && isObj(src.appearance.wallpaper) ? src.appearance.wallpaper : {}
  app.wallpaper = wp.type === 'asset' && typeof wp.asset === 'string' ? fit({ type: 'asset' as const, asset: '', dim: 0, blur: 0 }, wp) : fit({ type: 'preset' as const, id: 'forest', pattern: true }, wp)
  app.theme = oneOf(app.theme, ['dark', 'light'], 'dark'); app.lang = oneOf(app.lang, ['ru', 'uk', 'en'], 'ru'); app.clock = oneOf(app.clock, ['24', '12'], '24'); app.weight = oneOf(app.weight, [400, 500, 600], 600)
  app.outTop = color(app.outTop); app.outBottom = color(app.outBottom); app.incoming = color(app.incoming); app.accent = color(app.accent)
  app.zoom = clamp(app.zoom, 60, 160); app.fontSize = clamp(app.fontSize, 12, 26); app.device = { w: clamp(app.device.w, 280, 1200), h: clamp(app.device.h, 400, 2000) }
  const person = (s: 'a' | 'b') => {
    const q = fit(participant(s), parts[s]); q.id = s
    q.status = oneOf(q.status, ['online', 'recently', 'lastSeen', 'typing', 'custom'], 'recently')
    q.bubble = isObj(q.bubble) && color(q.bubble.top) && color(q.bubble.bottom) ? { top: q.bubble.top, bottom: q.bubble.bottom } : null
    return q
  }
  const project: Project = {
    ...base, name: typeof src.name === 'string' && src.name ? src.name.slice(0, 200) : base.name, owner: src.owner === 'b' ? 'b' : 'a',
    participants: { a: person('a'), b: person('b') }, messages: (Array.isArray(src.messages) ? src.messages : []).map(cleanMessage).filter(m => m !== null), appearance: app,
  }
  const ids = new Map<string, string>(), assets: Asset[] = []
  for (const a of Array.isArray(d.assets) ? d.assets : []) {
    if (!isObj(a) || typeof a.id !== 'string' || typeof a.data !== 'string') continue
    try { const id = uid(); assets.push({ id, name: String(a.name ?? ''), blob: fromDataUrl(a.data) }); ids.set(a.id, id) } catch { /* a broken picture stays empty in the chat */ }
  }
  const map = (id: string | null) => (typeof id === 'string' ? ids.get(id) ?? null : null)
  for (const s of ['a', 'b'] as const) project.participants[s].avatar = map(project.participants[s].avatar)
  if (app.wallpaper.type === 'asset') { const id = map(app.wallpaper.asset); app.wallpaper = id ? { ...app.wallpaper, asset: id } : { type: 'preset', id: 'forest', pattern: true } }
  for (const m of project.messages) {
    m.media = m.media.flatMap(i => { const asset = map(i.asset), v = i.video && map(i.video.asset); return asset ? [{ ...i, asset, ...(i.video ? { video: { ...i.video, asset: v ?? '' } } : {}) }] : [] })
    if (m.gift) m.gift.image = map(m.gift.image)
  }
  return { project, assets }
}
export async function importProject(file: File): Promise<Project> {
  const { project, assets } = readProject(await file.text())
  for (const a of assets) await putAsset(a)
  return project
}
