import type { Lang } from '../types'

/** Texts that are drawn inside the chat itself. */
export const STR = {
  ru: {
    today: 'Сегодня', message: 'Сообщение', online: 'в сети', recently: 'был(а) недавно', typing: 'печатает...',
    lastSeen: (t: string) => `был(а) в ${t}`,
    months: ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'],
    call: (out: boolean, missed: boolean, video: boolean) =>
      missed ? (out ? 'Отменённый ' : 'Пропущенный ') + (video ? 'видеозвонок' : 'звонок') : (out ? 'Исходящий ' : 'Входящий ') + (video ? 'видеозвонок' : 'звонок'),
    giftLine: (out: boolean, who: string) => out ? 'Вы подарили уникальный подарок' : `${who} дарит Вам уникальный подарок`,
    giftTitle: (out: boolean, who: string) => out ? `Подарок для ${who}` : `Подарок от ${who}`,
    model: 'Модель', backdrop: 'Фон', symbol: 'Узор', view: 'Посмотреть', ribbon: 'подарок',
  },
  uk: {
    today: 'Сьогодні', message: 'Повідомлення', online: 'у мережі', recently: 'активність — недавно', typing: 'друкує...',
    lastSeen: (t: string) => `активність — о ${t}`,
    months: ['січня', 'лютого', 'березня', 'квітня', 'травня', 'червня', 'липня', 'серпня', 'вересня', 'жовтня', 'листопада', 'грудня'],
    call: (out: boolean, missed: boolean, video: boolean) =>
      missed ? (out ? 'Скасований ' : 'Пропущений ') + (video ? 'відеовиклик' : 'виклик') : (out ? 'Вихідний ' : 'Вхідний ') + (video ? 'відеовиклик' : 'виклик'),
    giftLine: (out: boolean, who: string) => out ? 'Ви подарували унікальний подарунок' : `${who} дарує Вам унікальний подарунок`,
    giftTitle: (out: boolean, who: string) => out ? `Подарунок для ${who}` : `Подарунок від ${who}`,
    model: 'Модель', backdrop: 'Тло', symbol: 'Візерунок', view: 'Переглянути', ribbon: 'подарунок',
  },
  en: {
    today: 'Today', message: 'Message', online: 'online', recently: 'last seen recently', typing: 'typing...',
    lastSeen: (t: string) => `last seen at ${t}`,
    months: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    call: (out: boolean, missed: boolean, video: boolean) =>
      missed ? (out ? 'Canceled ' : 'Missed ') + (video ? 'Video Call' : 'Call') : (out ? 'Outgoing ' : 'Incoming ') + (video ? 'Video Call' : 'Call'),
    giftLine: (out: boolean, who: string) => out ? `You sent a unique gift to ${who}` : `${who} sent you a unique gift`,
    giftTitle: (out: boolean, who: string) => out ? `Gift for ${who}` : `Gift from ${who}`,
    model: 'Model', backdrop: 'Backdrop', symbol: 'Symbol', view: 'View', ribbon: 'gift',
  },
}
export type Strings = (typeof STR)['ru']

export function dayLabel(date: string, today: string, lang: Lang): string {
  const s = STR[lang]
  if (date === today) return s.today
  const [y, m, d] = date.split('-').map(Number)
  if (!y || !m || !d) return date
  const base = lang === 'en' ? `${s.months[m - 1]} ${d}` : `${d} ${s.months[m - 1]}`
  return y === Number(today.slice(0, 4)) ? base : lang === 'en' ? `${base}, ${y}` : `${base} ${y}`
}

export function clock(time: string, format: '24' | '12'): string {
  if (format === '24') return time
  const [h, m] = time.split(':').map(Number)
  if (h === undefined || m === undefined || Number.isNaN(h) || Number.isNaN(m)) return time
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`
}
