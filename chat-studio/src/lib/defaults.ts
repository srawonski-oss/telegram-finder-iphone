import type { Appearance, Gift, Message, Participant, Project, Side } from '../types'

export const uid = () => Array.from(crypto.getRandomValues(new Uint8Array(9)), b => b.toString(36).padStart(2, '0')).join('').slice(0, 14)
const pad = (n: number) => String(n).padStart(2, '0')
export const today = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const nowTime = (d = new Date()) => `${pad(d.getHours())}:${pad(d.getMinutes())}`
export const other = (s: Side): Side => (s === 'a' ? 'b' : 'a')
export const AVATAR_COLORS = ['#7d6bf0', '#e0605e', '#e08b3e', '#58b36a', '#3fa9c4', '#4d8df0', '#d4609c', '#6b7280']

export function addMinutes(date: string, time: string, n: number): { date: string; time: string } {
  const d = new Date(`${date}T${time}:00`)
  if (Number.isNaN(d.getTime())) return { date, time }
  d.setMinutes(d.getMinutes() + n)
  return { date: today(d), time: nowTime(d) }
}

export const fullName = (p: Participant) => p.displayName.trim() || `${p.firstName} ${p.lastName}`.trim() || p.username || '—'

export const participant = (id: Side, x: Partial<Participant> = {}): Participant => ({
  id, firstName: '', lastName: '', displayName: '', username: '', avatar: null, avatarColor: AVATAR_COLORS[id === 'a' ? 5 : 0]!,
  status: 'recently', statusText: '', bubble: null, ...x,
})

export const message = (x: Partial<Message> & Pick<Message, 'from'>): Message => ({
  id: uid(), kind: 'text', date: today(), time: nowTime(), showTime: true, read: 'read', text: '', media: [], mediaSize: 100,
  gift: null, call: { video: true, missed: true, duration: '' }, reactions: [], ...x,
})

export const gift = (x: Partial<Gift> = {}): Gift => ({
  slug: '', number: '', title: '', model: '', backdrop: '', symbol: '', image: null, cutout: false,
  center: '#7b74c9', edge: '#4a4490', pattern: '#352f70', symbolPath: '', extra: [], caption: '', ...x,
})

export const appearance = (): Appearance => ({
  theme: 'dark', lang: 'ru', clock: '24', outTop: null, outBottom: null, incoming: null, accent: null,
  wallpaper: { type: 'preset', id: 'forest', pattern: true }, zoom: 100, fontSize: 17, weight: 600, showDates: true, today: today(), messageAvatars: false,
  header: { show: true, avatar: true, status: true, unread: '', statusBar: true, time: '19:41', network: 'LTE', signal: 2, battery: 55 },
  composer: { show: true, placeholder: '' }, device: { w: 430, h: 932 },
})

export function emptyProject(name = 'Новая переписка'): Project {
  const t = Date.now()
  return {
    version: 1, id: uid(), name, createdAt: t, updatedAt: t, owner: 'a',
    participants: { a: participant('a', { firstName: 'Я' }), b: participant('b', { firstName: 'Собеседник' }) },
    messages: [], appearance: appearance(),
  }
}

/** The first project: shows what bubbles, groups, reactions and calls look like. */
export function sampleProject(): Project {
  const p = emptyProject('Пример переписки'), d = today()
  p.participants = { a: participant('a', { firstName: 'Марк' }), b: participant('b', { firstName: 'Лёва', lastName: '🐻‍❄️', username: 'lyova' }) }
  const m = (from: Side, time: string, text: string, x: Partial<Message> = {}) => message({ from, time, text, date: d, ...x })
  p.messages = [
    m('a', '02:13', 'бро'), m('a', '02:13', 'ты уже дома?'), m('a', '02:13', 'или как?'),
    m('b', '02:18', 'Да, только зашёл'),
    m('a', '02:18', 'аа'), m('a', '02:18', 'понял'), m('a', '02:19', 'с наступающим вас'),
    m('b', '02:19', 'Спасибо', { reactions: [{ emoji: '❤️', by: ['a'] }] }),
    m('b', '16:17', '', { kind: 'call' }),
    m('a', '17:38', '?'),
  ]
  return p
}
