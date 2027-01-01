import { memo, useRef, useState } from 'react'
import { PICTURES } from '../lib/assets'
import { fullName, gift, other } from '../lib/defaults'
import { clock, dayLabel } from '../lib/strings'
import { useProject, useStore } from '../store'
import type { Message, Side } from '../types'
import { KIND_NAMES, MessageEditor } from '../components/MessageEditor'
import { readPictures, readVideo } from '../components/MediaEditor'
import { Picture } from '../components/Picture'
import { Area, Button, FileButton, Icon, Problem, Segmented, reason } from '../components/ui'

const brief = (m: Message) => m.text || (m.kind === 'gift' ? [m.gift?.title, m.gift?.number && '#' + m.gift.number].filter(Boolean).join(' ') : '') || KIND_NAMES[m.kind]

const Row = memo(function Row({ m, name, right, sub, onGrip }: { m: Message; name: string; right: boolean; sub: string; onGrip: (e: React.PointerEvent, id: string) => void }) {
  const { select } = useStore.getState(), thumb = m.media[0]?.asset ?? m.gift?.image
  return (
    <li data-id={m.id} className="row-lazy flex items-center border-b border-line/60">
      <button type="button" onClick={() => select(m.id)} className="flex min-h-14 min-w-0 flex-1 items-center gap-3 py-2 pl-4 text-left active:bg-raised">
        <span className={`h-8 w-1 shrink-0 rounded-full ${right ? 'bg-accent' : 'bg-[#565c64]'}`} />
        {thumb && <Picture asset={thumb} className="size-10 rounded-lg bg-raised" />}
        <span className="min-w-0 flex-1"><span className="block truncate text-[15px]">{brief(m)}</span><span className="block truncate text-[13px] text-dim">{m.kind === 'date' ? sub : `${name}, ${sub}`}</span></span>
      </button>
      <button type="button" aria-label="Перетащить" onPointerDown={e => onGrip(e, m.id)} className="grid size-12 shrink-0 cursor-grab touch-none place-items-center text-[#656b73]"><Icon name="grip" /></button>
    </li>
  )
})

export function Messages() {
  const p = useProject(), selected = useStore(s => s.selected), { add, move, select } = useStore.getState()
  const [from, setFrom] = useState<Side>('b'), [text, setText] = useState(''), [more, setMore] = useState(false), [error, setError] = useState('')
  const list = useRef<HTMLUListElement>(null), [drop, setDrop] = useState<number | null>(null)
  const m = selected && p.messages.find(x => x.id === selected)

  const grip = useRef((e: React.PointerEvent, id: string) => {
    e.preventDefault()
    const ul = list.current!, box = ul.closest('.scroll')!, target = e.currentTarget as HTMLElement, pointer = e.pointerId; let y = e.clientY, at = -1, run = true
    const row = ul.querySelector<HTMLElement>(`[data-id="${id}"]`)!; row.style.opacity = '.4'
    target.setPointerCapture(pointer)
    const place = () => { const rows = [...ul.querySelectorAll('[data-id]')]; at = rows.findIndex(r => { const b = r.getBoundingClientRect(); return y < b.top + b.height / 2 }); if (at < 0) at = rows.length; setDrop(at) }
    const tick = () => { if (!run) return; const b = box.getBoundingClientRect(); const d = y < b.top + 50 ? -9 : y > b.bottom - 50 ? 9 : 0; if (d) { box.scrollTop += d; place() } requestAnimationFrame(tick) }
    const onMove = (q: PointerEvent) => { if (q.pointerId === pointer) { y = q.clientY; place() } }
    const end = (q: PointerEvent) => {
      if (q.pointerId !== pointer) return
      run = false; row.style.opacity = ''; setDrop(null)
      target.removeEventListener('pointermove', onMove); target.removeEventListener('pointerup', end); target.removeEventListener('pointercancel', end)
      if (q.type === 'pointerup' && at >= 0) { const i = useStore.getState().project!.messages.findIndex(x => x.id === id); move(id, at > i ? at - 1 : at) }
    }
    target.addEventListener('pointermove', onMove); target.addEventListener('pointerup', end); target.addEventListener('pointercancel', end); tick()
  }).current

  if (m) return <MessageEditor key={m.id} m={m} />
  const send = () => { if (!text.trim()) return; add({ from, text: text.trim() }); setText('') }
  const put = (x: Partial<Message>) => { setMore(false); setError(''); select(add({ from, ...x })) }
  return (
    <div className="flex min-h-full flex-col">
      <div className="sticky top-0 z-10 space-y-2 border-b border-line bg-panel/95 p-3 backdrop-blur">
        <Segmented label="От кого" value={from} options={[['b', fullName(p.participants.b)], ['a', fullName(p.participants.a)]]} onChange={setFrom} />
        <div className="flex items-end gap-2">
          <button type="button" aria-label="Другие типы сообщений" aria-expanded={more} onClick={() => setMore(!more)} className={`grid size-11 shrink-0 place-items-center rounded-xl bg-raised transition-transform ${more ? 'rotate-45' : ''}`}><Icon name="plus" /></button>
          <Area id="composer" aria-label="Новое сообщение" rows={Math.min(4, text.split('\n').length)} value={text} placeholder="Новое сообщение" enterKeyHint="send" onChange={e => setText(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send() } }} />
          <button type="button" aria-label="Добавить сообщение" disabled={!text.trim()} onClick={() => { send(); document.getElementById('composer')?.focus() }} className="grid size-11 shrink-0 place-items-center rounded-xl bg-ink text-[#111214]"><Icon name="send" /></button>
        </div>
        {more && (
          <div className="rise grid grid-cols-2 gap-2">
            <FileButton icon="media" accept={PICTURES} multiple onFiles={async f => { const r = await readPictures(f.slice(0, 10)); setError(r.error); if (r.items.length) { setMore(false); select(add({ from, kind: 'photo', media: r.items })) } }}>Фото</FileButton>
            <FileButton icon="media" accept="video/*" onFiles={async ([f]) => { try { put({ kind: 'video', media: [await readVideo(f!)] }) } catch (e) { setError(reason(e)) } }}>Видео</FileButton>
            <Button icon="gifts" onClick={() => put({ kind: 'gift', gift: gift() })}>NFT-подарок</Button>
            <Button icon="look" onClick={() => put({ kind: 'call' })}>Звонок</Button>
            <Button icon="messages" onClick={() => put({ kind: 'system' })}>Событие</Button>
            <Button icon="down" onClick={() => put({ kind: 'date' })}>Дата</Button>
          </div>
        )}
        <Problem text={error} />
      </div>
      {!p.messages.length && <p className="px-6 py-10 text-center text-[15px] leading-relaxed text-dim">Выберите, от кого сообщение, и напишите текст. Оно сразу появится в переписке.</p>}
      <ul ref={list} className="relative">
        {p.messages.map(x => <Row key={x.id} m={x} name={fullName(p.participants[x.from])} right={x.from === p.owner} sub={`${clock(x.time, p.appearance.clock)}, ${dayLabel(x.date, p.appearance.today, p.appearance.lang)}`} onGrip={grip} />)}
        {drop !== null && <li aria-hidden className="pointer-events-none absolute inset-x-3 h-0.5 rounded bg-accent" style={{ top: drop < p.messages.length ? (list.current?.children[drop] as HTMLElement | undefined)?.offsetTop : list.current?.scrollHeight }} />}
      </ul>
      {p.messages.length > 0 && <div className="flex items-center justify-between px-4 py-3 text-[13px] text-dim">Всего: {p.messages.length}<button type="button" className="flex min-h-11 items-center gap-2" onClick={() => { useStore.getState().edit(d => { d.messages.forEach(x => { x.from = other(x.from) }) }) }}><Icon name="swap" size={16} />Поменять стороны у всех</button></div>}
    </div>
  )
}
