import { describe, expect, it, vi } from 'vitest'
vi.mock('../src/lib/db', () => ({ assetIds: () => [], getAsset: async () => undefined, putAsset: async () => {} }))
import { parseGiftId } from '../src/lib/gifts'
import { clock, dayLabel } from '../src/lib/strings'
import { addMinutes, message, sampleProject } from '../src/lib/defaults'
import { readProject } from '../src/lib/projectIO'
import { album } from '../src/render/album'
import { paginate } from '../src/render/export'
import { together } from '../src/render/layout'
import { onlyEmoji, wrap } from '../src/render/text'

describe('gift ID', () => {
  it.each([['PlushPepe-1', 'plushpepe', '1'], ['https://t.me/nft/PlushPepe-12?x=1', 'plushpepe', '12'], ['Plush Pepe #7', 'plushpepe', '7'], ['Durov’s Cap #10', 'durovscap', '10'], ['b-day candle 5', 'bdaycandle', '5']])('%s', (t, slug, number) => expect(parseGiftId(t)).toEqual({ slug, number }))
  it.each(['5170145012310081615', 'PlushPepe', '', 'pepe-0'])('refuses %s', t => expect(parseGiftId(t)).toBeNull())
})
describe('dates', () => {
  it('labels days', () => {
    expect(dayLabel('2027-01-01', '2027-01-01', 'uk')).toBe('Сьогодні')
    expect(dayLabel('2027-01-02', '2027-01-01', 'ru')).toBe('2 января')
    expect(dayLabel('2026-12-31', '2027-01-01', 'en')).toBe('December 31, 2026')
  })
  it('formats 12h', () => expect(['00:05', '12:00', '15:28'].map(t => clock(t, '12'))).toEqual(['12:05 AM', '12:00 PM', '3:28 PM']))
  it('passes midnight', () => expect(addMinutes('2026-12-31', '23:59', 1)).toEqual({ date: '2027-01-01', time: '00:00' }))
  it('groups close bubbles of one author', () => {
    const a = message({ from: 'a', date: '2027-01-01', time: '10:00' })
    expect(together(a, { ...a, time: '10:09' })).toBe(true); expect(together(a, { ...a, time: '10:10' })).toBe(false); expect(together(a, { ...a, from: 'b' })).toBe(false); expect(together(a, { ...a, kind: 'gift' })).toBe(false)
  })
})
describe('text', () => {
  const w = (s: string) => [...s].length
  it('wraps words, long words and empty lines', () => {
    expect(wrap('aa bb cc', 5, w).map(l => l.text)).toEqual(['aa bb', 'cc'])
    expect(wrap('abcdefgh ij', 3, w).map(l => l.text)).toEqual(['abc', 'def', 'gh', 'ij'])
    expect(wrap('a\n\nb', 5, w).map(l => l.text)).toEqual(['a', '', 'b'])
  })
  it('finds lone emoji', () => { expect(onlyEmoji('❤️👨‍👩‍👧🇺🇦')).toHaveLength(3); for (const t of ['123', 'ok 👍', '👍👍👍👍', '', '©']) expect(onlyEmoji(t)).toBeNull() })
})
describe('layout', () => {
  it('album keeps its width and every picture', () => {
    for (let n = 2; n <= 10; n++) { const a = album(Array.from({ length: n }, (_, i) => 0.5 + (i % 4) * 0.5), 300, 378); expect(a.cells).toHaveLength(n); expect(a.h).toBeLessThanOrEqual(379); for (const c of a.cells) { expect(c.x + c.w).toBeLessThanOrEqual(300.01); expect(c.w).toBeGreaterThan(20) } }
  })
  it('pages lose nothing, do not repeat and keep dates with messages', () => {
    const rows = [[null, 20], ['a', 30], ['b', 30], [null, 20], ['c', 90], ['d', 300], [null, 20], ['e', 200]] as const
    let y = 0; const r = rows.map(([id, h]) => { const q = { date: id === null, y, h }; y += h; return q }), p = paginate(r, 100)
    expect(p.flatMap(([a, b]) => r.slice(a, b))).toEqual(r)
    for (const [, b] of p) expect(r[b - 1]!.date).toBe(false)
  })
})
describe('project file', () => {
  it('reads its own format and gives new identifiers', () => {
    const p = sampleProject(), r = readProject(JSON.stringify({ app: 'chat-studio', version: 1, project: p, assets: [] })).project
    expect(r.id).not.toBe(p.id); expect(r.messages.map(m => m.text)).toEqual(p.messages.map(m => m.text)); expect(r.appearance).toEqual(p.appearance)
  })
  it('refuses strangers and survives damage', () => {
    expect(() => readProject('{')).toThrow(); expect(() => readProject('{"a":1}')).toThrow()
    const r = readProject(JSON.stringify({ app: 'chat-studio', version: 1, project: { messages: [null, 5, { text: 7, from: 'x', kind: 'zzz', time: 'soon', media: [{ asset: 'none' }], reactions: [{}] }], appearance: { zoom: 1e9, outTop: 'url(x)', wallpaper: null } } })).project
    expect(r.messages).toHaveLength(1); expect(r.messages[0]).toMatchObject({ text: '', from: 'a', kind: 'text', time: '12:00', media: [], reactions: [] }); expect(r.appearance.zoom).toBe(160); expect(r.appearance.outTop).toBeNull()
  })
})
