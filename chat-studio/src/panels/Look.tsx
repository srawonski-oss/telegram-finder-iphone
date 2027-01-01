import { useState } from 'react'
import { Color, Field, FileButton, Group, Input, Problem, Section, Segmented, Select, Slider, Toggle, reason } from '../components/ui'
import { PICTURES, importPicture } from '../lib/assets'
import { DEFAULTS } from '../render/theme'
import { PRESETS } from '../render/wallpaper'
import { useProject, useStore } from '../store'
import type { Appearance } from '../types'

const DEVICES = [['430x932', 'iPhone Pro Max / Plus'], ['440x956', 'iPhone 16–17 Pro Max'], ['402x874', 'iPhone 16–17 Pro'], ['393x852', 'iPhone 14–16'], ['375x812', 'iPhone mini / X'], ['412x915', 'Android'], ['820x1180', 'Планшет']] as const
export function Look() {
  const a = useProject().appearance, edit = useStore(s => s.edit), [error, setError] = useState(''), d = DEFAULTS[a.theme], h = a.header, w = a.wallpaper
  const change = (f: (x: Appearance) => void, key?: string) => edit(p => f(p.appearance), key && 'look' + key)
  const size = `${a.device.w}x${a.device.h}`
  return (
    <>
      <Section title="Тема">
        <Segmented label="Тема" value={a.theme} options={[['dark', 'Тёмная'], ['light', 'Светлая']]} onChange={v => change(x => { x.theme = v; if (x.wallpaper.type === 'preset') x.wallpaper.id = v === 'dark' ? 'forest' : 'meadow' })} />
        <Color label="Мои сообщения, верх" value={a.outTop} auto={d.outTop} onChange={v => change(x => { x.outTop = v }, 'ot')} />
        <Color label="Мои сообщения, низ" value={a.outBottom} auto={a.outTop ?? d.outBottom} onChange={v => change(x => { x.outBottom = v }, 'ob')} />
        <Color label="Входящие" value={a.incoming} auto={d.incoming} onChange={v => change(x => { x.incoming = v }, 'in')} />
        <Color label="Акцент" value={a.accent} auto={d.accent} onChange={v => change(x => { x.accent = v }, 'ac')} />
      </Section>
      <Section title="Фон переписки">
        <div className="grid grid-cols-5 gap-2">{Object.entries(PRESETS).map(([id, p]) => <button key={id} type="button" aria-label={p.name} title={p.name} aria-pressed={w.type === 'preset' && w.id === id} onClick={() => change(x => { x.wallpaper = { type: 'preset', id, pattern: w.type === 'preset' ? w.pattern : true } })} className={`aspect-[3/4] rounded-xl border border-line ${w.type === 'preset' && w.id === id ? 'ring-2 ring-ink' : ''}`} style={{ background: `linear-gradient(160deg, ${p.colors.join(',')})` }} />)}</div>
        <FileButton className="w-full" icon="media" accept={PICTURES} onFiles={async ([f]) => { setError(''); try { const i = await importPicture(f!); change(x => { x.wallpaper = { type: 'asset', asset: i.id, dim: 0, blur: 0 } }) } catch (e) { setError(reason(e)) } }}>{w.type === 'asset' ? 'Заменить свой фон' : 'Загрузить свой фон'}</FileButton>
        <Problem text={error} />
        {w.type === 'preset' ? <Toggle label="Рисунок на фоне" value={w.pattern} onChange={v => change(x => { if (x.wallpaper.type === 'preset') x.wallpaper.pattern = v })} />
          : <><Slider label="Затемнение" unit="%" value={w.dim} min={0} max={80} onChange={v => change(x => { if (x.wallpaper.type === 'asset') x.wallpaper.dim = v }, 'dim')} /><Slider label="Размытие" value={w.blur} min={0} max={40} onChange={v => change(x => { if (x.wallpaper.type === 'asset') x.wallpaper.blur = v }, 'blur')} /></>}
      </Section>
      <Section title="Размер и текст">
        <Field label="Экран"><Select value={size} options={DEVICES.some(([v]) => v === size) ? DEVICES : [...DEVICES, [size, size]]} onChange={v => change(x => { const [dw, dh] = v.split('x').map(Number); x.device = { w: dw!, h: dh! } })} /></Field>
        <Slider label="Масштаб переписки" unit="%" value={a.zoom} min={60} max={160} step={5} onChange={v => change(x => { x.zoom = v }, 'zoom')} />
        <Slider label="Размер шрифта" value={a.fontSize} min={12} max={26} onChange={v => change(x => { x.fontSize = v }, 'fs')} />
        <Group label="Толщина текста"><Segmented label="Толщина текста" value={a.weight} options={[[400, 'Обычная'], [500, 'Средняя'], [600, 'Жирная']]} onChange={v => change(x => { x.weight = v })} /></Group>
        <Group label="Язык чата"><Segmented label="Язык чата" value={a.lang} options={[['ru', 'Русский'], ['uk', 'Українська'], ['en', 'English']]} onChange={v => change(x => { x.lang = v })} /></Group>
      </Section>
      <Section title="Время и даты">
        <Segmented label="Формат времени" value={a.clock} options={[['24', '24 часа'], ['12', '12 часов']]} onChange={v => change(x => { x.clock = v })} />
        <Toggle label="Показывать даты между днями" value={a.showDates} onChange={v => change(x => { x.showDates = v })} />
        <Field label="Какой день считать сегодняшним"><Input type="date" value={a.today} onChange={e => e.target.value && change(x => { x.today = e.target.value })} /></Field>
      </Section>
      <Section title="Верхняя панель">
        <Toggle label="Показывать панель" value={h.show} onChange={v => change(x => { x.header.show = v })} />
        <Toggle label="Аватарка в панели" value={h.avatar} onChange={v => change(x => { x.header.avatar = v })} />
        <Toggle label="Статус под именем" value={h.status} onChange={v => change(x => { x.header.status = v })} />
        <Toggle label="Аватарки у входящих сообщений" value={a.messageAvatars} onChange={v => change(x => { x.messageAvatars = v })} />
        <Field label="Непрочитанные у кнопки «Назад»"><Input inputMode="numeric" value={h.unread} placeholder="Нет" onChange={e => change(x => { x.header.unread = e.target.value.slice(0, 5) }, 'un')} /></Field>
      </Section>
      <Section title="Строка состояния телефона">
        <Toggle label="Показывать" value={h.statusBar} onChange={v => change(x => { x.header.statusBar = v })} />
        {h.statusBar && <>
          <div className="grid grid-cols-2 gap-3"><Field label="Время"><Input type="time" value={h.time} onChange={e => e.target.value && change(x => { x.header.time = e.target.value.slice(0, 5) }, 'ht')} /></Field><Field label="Сеть"><Select value={h.network} options={[['LTE', 'LTE'], ['5G', '5G'], ['4G', '4G'], ['3G', '3G'], ['Wi-Fi', 'Wi-Fi'], ['', 'Без подписи']]} onChange={v => change(x => { x.header.network = v })} /></Field></div>
          <Slider label="Сигнал" value={h.signal} min={0} max={4} onChange={v => change(x => { x.header.signal = v }, 'sig')} />
          <Slider label="Заряд" unit="%" value={h.battery} min={0} max={100} onChange={v => change(x => { x.header.battery = v }, 'bat')} /></>}
      </Section>
      <Section title="Поле ввода">
        <Toggle label="Показывать поле ввода" value={a.composer.show} onChange={v => change(x => { x.composer.show = v })} />
        <Field label="Текст в поле"><Input value={a.composer.placeholder} placeholder="Как в Telegram" onChange={e => change(x => { x.composer.placeholder = e.target.value }, 'ph')} /></Field>
      </Section>
    </>
  )
}
