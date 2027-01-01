import { useState } from 'react'
import { Picture } from '../components/Picture'
import { Color, Field, FileButton, Group, IconButton, Input, Problem, Section, Segmented, Select, Toggle, reason } from '../components/ui'
import { PICTURES, importPicture } from '../lib/assets'
import { AVATAR_COLORS, fullName } from '../lib/defaults'
import { DEFAULTS } from '../render/theme'
import { useProject, useStore } from '../store'
import type { Participant, Side, StatusMode } from '../types'

const STATUS: [StatusMode, string][] = [['online', 'В сети'], ['recently', 'Был(а) недавно'], ['lastSeen', 'Был(а) в указанное время'], ['typing', 'Печатает'], ['custom', 'Свой текст']]
function Person({ side }: { side: Side }) {
  const p = useProject(), q = p.participants[side], edit = useStore(s => s.edit), [error, setError] = useState('')
  const change = (f: (x: Participant) => void, key?: string) => edit(d => f(d.participants[side]), key && side + key), d = DEFAULTS[p.appearance.theme], own = side === p.owner
  const text = (k: 'firstName' | 'lastName' | 'displayName' | 'username', label: string, more = {}) => <Field label={label}><Input value={q[k]} {...more} onChange={e => change(x => { x[k] = e.target.value }, k)} /></Field>
  return (
    <Section title={own ? 'Владелец телефона, справа' : 'Собеседник, слева'}>
      <div className="flex items-center gap-3">
        {q.avatar ? <Picture asset={q.avatar} className="size-16 shrink-0 rounded-full" /> : <span className="grid size-16 shrink-0 place-items-center rounded-full text-xl font-semibold" style={{ background: q.avatarColor }}>{Array.from(fullName(q))[0]}</span>}
        <FileButton className="flex-1" accept={PICTURES} onFiles={async ([f]) => { setError(''); try { const i = await importPicture(f!); change(x => { x.avatar = i.id }) } catch (e) { setError(reason(e)) } }}>{q.avatar ? 'Заменить фото' : 'Загрузить аватарку'}</FileButton>
        {q.avatar && <IconButton icon="trash" danger label="Убрать аватарку" onClick={() => change(x => { x.avatar = null })} />}
      </div>
      <Problem text={error} />
      {!q.avatar && <div className="flex gap-2">{AVATAR_COLORS.map(c => <button key={c} type="button" aria-label={`Цвет ${c}`} aria-pressed={q.avatarColor === c} onClick={() => change(x => { x.avatarColor = c })} className={`size-8 rounded-full ${q.avatarColor === c ? 'ring-2 ring-ink ring-offset-2 ring-offset-panel' : ''}`} style={{ background: c }} />)}</div>}
      <div className="grid grid-cols-2 gap-3">{text('firstName', 'Имя')}{text('lastName', 'Фамилия')}</div>
      <div className="grid grid-cols-2 gap-3">{text('displayName', 'Отображаемое имя', { placeholder: `${q.firstName} ${q.lastName}`.trim() })}{text('username', 'Username', { placeholder: 'username', autoCapitalize: 'off' })}</div>
      <Field label="Статус"><Select value={q.status} options={STATUS} onChange={v => change(x => { x.status = v; x.statusText = v === 'lastSeen' ? '12:00' : '' })} /></Field>
      {q.status === 'lastSeen' && <Field label="Время последнего визита"><Input type="time" value={q.statusText} onChange={e => change(x => { x.statusText = e.target.value }, 'st')} /></Field>}
      {q.status === 'custom' && <Field label="Текст статуса"><Input value={q.statusText} onChange={e => change(x => { x.statusText = e.target.value }, 'st')} /></Field>}
      <Toggle label="Свои цвета сообщений" value={!!q.bubble} onChange={v => change(x => { x.bubble = v ? (own ? { top: d.outTop, bottom: d.outBottom } : { top: d.incoming, bottom: d.incoming }) : null })} />
      {q.bubble && <><Color label="Верх экрана" value={null} auto={q.bubble.top} onChange={v => v && change(x => { x.bubble!.top = v }, 'bt')} /><Color label="Низ экрана" value={null} auto={q.bubble.bottom} onChange={v => v && change(x => { x.bubble!.bottom = v }, 'bb')} /></>}
    </Section>
  )
}
export function People() {
  const p = useProject(), edit = useStore(s => s.edit)
  return (
    <>
      <Section><Group label="Чей это телефон"><Segmented label="Чей это телефон" value={p.owner} options={[['b', fullName(p.participants.b)], ['a', fullName(p.participants.a)]]} onChange={v => edit(d => { d.owner = v })} /></Group></Section>
      <Person side={p.owner === 'a' ? 'b' : 'a'} /><Person side={p.owner} />
    </>
  )
}
