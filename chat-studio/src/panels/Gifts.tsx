import { useState } from 'react'
import { GiftEditor, GiftFinder } from '../components/GiftEditor'
import { Picture } from '../components/Picture'
import { Button, Section, Segmented } from '../components/ui'
import { fullName, gift, other } from '../lib/defaults'
import { useProject, useStore } from '../store'
import type { Gift, Side } from '../types'

export function Gifts() {
  const p = useProject(), { add, select } = useStore.getState(), [from, setFrom] = useState<Side>('b'), [draft, setDraft] = useState<Gift | null>(null)
  const name = (s: Side) => p.participants[s].firstName || fullName(p.participants[s]), list = p.messages.filter(m => m.kind === 'gift')
  return (
    <>
      <Section title="Новый подарок">
        <Segmented label="Кто дарит" value={from} options={[['b', `${name('b')} → ${name('a')}`], ['a', `${name('a')} → ${name('b')}`]]} onChange={setFrom} />
        <GiftFinder onFound={setDraft} />
        {!draft && <Button className="w-full" onClick={() => setDraft(gift())}>Заполнить вручную</Button>}
      </Section>
      {draft && (
        <Section title={draft.image && draft.slug ? 'Подарок найден' : 'Подарок вручную'}>
          <GiftEditor gift={draft} onChange={f => setDraft(d => { const n = structuredClone(d!); f(n); return n })} />
          <div className="grid grid-cols-2 gap-2"><Button onClick={() => setDraft(null)}>Отмена</Button><Button primary onClick={() => { add({ from, kind: 'gift', gift: draft }); setDraft(null) }}>Добавить в чат</Button></div>
        </Section>
      )}
      {list.length > 0 && <Section title="В переписке">{list.map(m => <button key={m.id} type="button" onClick={() => select(m.id)} className="flex w-full items-center gap-3 text-left"><span className="size-12 shrink-0 overflow-hidden rounded-xl" style={{ background: `radial-gradient(${m.gift!.center}, ${m.gift!.edge})` }}><Picture asset={m.gift!.image} contain className="size-full p-1" /></span><span className="min-w-0"><span className="block truncate text-[15px]">{m.gift!.title || 'Без названия'} {m.gift!.number && `#${m.gift!.number}`}</span><span className="block text-[13px] text-dim">{name(m.from)} → {name(other(m.from))}</span></span></button>)}</Section>}
    </>
  )
}
