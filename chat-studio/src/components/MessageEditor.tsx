import { addMinutes, fullName, gift } from '../lib/defaults'
import { useProject, useStore } from '../store'
import type { Message, MessageKind, ReadState } from '../types'
import { GiftEditor, GiftFinder } from './GiftEditor'
import { MediaEditor } from './MediaEditor'
import { Area, Button, Field, Group, IconButton, Input, Section, Segmented, Select, Toggle } from './ui'

export const KIND_NAMES: Record<MessageKind, string> = { text: 'Текст', photo: 'Фото', video: 'Видео', gift: 'NFT-подарок', call: 'Звонок', system: 'Событие', date: 'Разделитель даты' }
const READ: [ReadState, string][] = [['read', 'Прочитано'], ['sent', 'Отправлено'], ['sending', 'Часы'], ['none', 'Без галочек']]
const EMOJI = ['❤️', '👍', '🔥', '😂', '🥰', '😢', '😱', '🎉', '👎', '💯', '🤡', '🙏']

export function MessageEditor({ m }: { m: Message }) {
  const p = useProject(), { editMessage, duplicate, remove, move, select, add } = useStore.getState(), i = p.messages.findIndex(x => x.id === m.id)
  const change = (f: (d: Message) => void, key?: string) => editMessage(m.id, f, key)
  const plain = m.kind === 'date' || m.kind === 'system'
  return (
    <div className="rise" data-testid="editor">
      <div className="sticky top-0 z-10 flex items-center border-b border-line bg-panel/95 pr-2 pl-1 backdrop-blur">
        <IconButton icon="back" label="К списку сообщений" onClick={() => select(null)} />
        <span className="mr-auto text-[15px] font-semibold">{i + 1} из {p.messages.length}</span>
        <IconButton icon="up" label="Переместить выше" disabled={!i} onClick={() => move(m.id, i - 1)} />
        <IconButton icon="down" label="Переместить ниже" disabled={i === p.messages.length - 1} onClick={() => move(m.id, i + 1)} />
        <IconButton icon="copy" label="Копировать сообщение" onClick={() => duplicate(m.id)} />
        <IconButton icon="trash" danger label="Удалить сообщение" onClick={() => remove(m.id)} />
      </div>
      <Section>
        {m.kind !== 'date' && <Segmented label="Отправитель" value={m.from} options={[['b', fullName(p.participants.b)], ['a', fullName(p.participants.a)]]} onChange={v => change(d => { d.from = v })} />}
        {m.kind === 'text' && <Area aria-label="Текст" rows={3} value={m.text} placeholder="Текст сообщения" onChange={e => change(d => { d.text = e.target.value }, 'text')} />}
        {(m.kind === 'photo' || m.kind === 'video') && <><MediaEditor m={m} /><Field label="Подпись"><Area rows={2} value={m.text} placeholder="Без подписи" onChange={e => change(d => { d.text = e.target.value }, 'text')} /></Field></>}
        {m.kind === 'system' && <><Area aria-label="Текст события" rows={2} value={m.text} placeholder="Например: Лёва закрепил сообщение" onChange={e => change(d => { d.text = e.target.value }, 'text')} />
          <div className="flex flex-wrap gap-2">{[`${fullName(p.participants[m.from])} закрепил(а) сообщение`, `${fullName(p.participants[m.from])} теперь в Telegram`, `${fullName(p.participants[m.from])} сделал(а) скриншот`, 'Автоудаление включено: 1 день'].map(t => <button key={t} type="button" onClick={() => change(d => { d.text = t })} className="min-h-9 rounded-full bg-raised px-3 text-left text-[13px] text-dim">{t}</button>)}</div></>}
        {m.kind === 'date' && <Field label="Своя надпись"><Input value={m.text} placeholder="По дате" onChange={e => change(d => { d.text = e.target.value }, 'text')} /></Field>}
        {m.kind === 'call' && <>
          <Segmented label="Вид звонка" value={m.call.video ? 'v' : 'a'} options={[['v', 'Видео'], ['a', 'Аудио']]} onChange={v => change(d => { d.call.video = v === 'v' })} />
          <Toggle label="Пропущенный" value={m.call.missed} onChange={v => change(d => { d.call.missed = v })} />
          {!m.call.missed && <Field label="Длительность"><Input value={m.call.duration} placeholder="12 мин" onChange={e => change(d => { d.call.duration = e.target.value }, 'dur')} /></Field>}
          <Field label="Своя надпись"><Input value={m.text} placeholder="Как в Telegram" onChange={e => change(d => { d.text = e.target.value }, 'text')} /></Field></>}
      </Section>
      <Section title="Время и дата">
        <div className="grid grid-cols-2 gap-3">
          {m.kind !== 'date' && <Field label="Время"><Input type="time" value={m.time} onChange={e => e.target.value && change(d => { d.time = e.target.value.slice(0, 5) }, 'time')} /></Field>}
          <Field label="Дата"><Input type="date" value={m.date} onChange={e => e.target.value && change(d => { d.date = e.target.value }, 'date')} /></Field>
        </div>
        {m.kind !== 'date' && <div className="grid grid-cols-4 gap-2">{([['−1 мин', -1], ['+1 мин', 1], ['+5 мин', 5], ['+1 ч', 60]] as const).map(([t, n]) => <button key={t} type="button" onClick={() => change(d => { Object.assign(d, addMinutes(d.date, d.time, n)) })} className="min-h-10 rounded-xl bg-raised text-[14px] text-dim">{t}</button>)}</div>}
        {!plain && m.kind !== 'gift' && <>
          <Toggle label="Показывать время" value={m.showTime} onChange={v => change(d => { d.showTime = v })} />
          {m.kind !== 'call' && <Group label={m.from === p.owner ? 'Статус прочтения' : 'Статус прочтения (виден у сообщений справа)'}><Segmented label="Статус" value={m.read} options={READ} onChange={v => change(d => { d.read = v })} /></Group>}
          {i > 0 && m.from === p.owner && m.read === 'read' && p.messages.slice(0, i).some(x => x.read !== 'read') && <Button className="w-full" onClick={() => useStore.getState().edit(d => { d.messages.slice(0, i).forEach(x => { x.read = 'read' }) })}>Отметить прочитанными все выше</Button>}
        </>}
        {m.kind !== 'date' && <Button className="w-full" icon="plus" onClick={() => { const at = p.messages[i - 1]?.id ?? null; const id = add({ from: m.from, kind: 'date', date: m.date, time: m.time }, at); if (!at) move(id, 0) }}>Разделитель даты перед сообщением</Button>}
      </Section>
      {(m.kind === 'text' || m.kind === 'photo' || m.kind === 'video') && (
        <Section title="Реакции">
          {(['b', 'a'] as const).map(s => {
            const mine = m.reactions.find(r => r.by.includes(s))?.emoji
            const react = (e: string) => change(d => { d.reactions = d.reactions.map(r => ({ ...r, by: r.by.filter(x => x !== s) })).filter(r => r.by.length); if (e && e !== mine) { const same = d.reactions.find(r => r.emoji === e); if (same) same.by.push(s); else d.reactions.push({ emoji: e, by: [s] }) } })
            return <Group key={s} label={fullName(p.participants[s])}><div className="scroll scroll-hidden flex gap-1 overflow-x-auto">{EMOJI.map(e => <button key={e} type="button" aria-label={`Реакция ${e}`} aria-pressed={mine === e} onClick={() => react(e)} className={`size-11 shrink-0 rounded-xl text-[22px] ${mine === e ? 'bg-accent' : 'bg-raised'}`}>{e}</button>)}</div></Group>
          })}
        </Section>
      )}
      {m.kind === 'gift' && <Section title="Подарок"><GiftFinder onFound={g => change(d => { d.gift = { ...g, caption: d.gift?.caption ?? '' } })} /><GiftEditor gift={m.gift ?? gift()} onChange={(f, k) => change(d => { d.gift ??= gift(); f(d.gift) }, k)} /></Section>}
      <Section title="Тип сообщения"><Select value={m.kind} options={Object.entries(KIND_NAMES) as [MessageKind, string][]} onChange={v => change(d => { if ((v === 'video') !== (d.kind === 'video')) d.media = []; d.kind = v; if (v === 'gift') d.gift ??= gift() })} /></Section>
    </div>
  )
}
