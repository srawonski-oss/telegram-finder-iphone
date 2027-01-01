import { useState } from 'react'
import { PICTURES, importPicture } from '../lib/assets'
import { uid } from '../lib/defaults'
import { BACKDROPS, COLLECTIONS, GiftError, fetchGift } from '../lib/gifts'
import type { Gift } from '../types'
import { Picture } from './Picture'
import { Button, Color, Field, FileButton, Group, IconButton, Input, Problem, reason } from './ui'

const names = Object.entries(COLLECTIONS).map(([slug, [title]]) => ({ slug, title })).sort((a, b) => a.title.localeCompare(b.title))
/** Looks for a real gift by its ID. */
export function GiftFinder({ onFound }: { onFound: (g: Gift) => void }) {
  const [id, setId] = useState(''), [busy, setBusy] = useState(false), [error, setError] = useState(''), [note, setNote] = useState('')
  const find = async () => {
    setBusy(true); setError(''); setNote('')
    try { const r = await fetchGift(id); onFound(r.gift); if (r.partial) setNote('Изображение, фон и узор получены. Названия модели, фона и узора источник сейчас не отдал: впишите их в редакторе подарка.') }
    catch (e) { setError(e instanceof GiftError ? e.message : reason(e)) } finally { setBusy(false) }
  }
  return (
    <form className="space-y-2" onSubmit={e => { e.preventDefault(); void find() }}>
      <Field label="ID подарка или ссылка"><Input list="collections" value={id} onChange={e => setId(e.target.value)} placeholder="PlushPepe-1" autoCapitalize="off" autoCorrect="off" spellCheck={false} enterKeyHint="search" /></Field>
      <datalist id="collections">{names.map(n => <option key={n.slug} value={`${n.title} #1`} />)}</datalist>
      <Button primary className="w-full" disabled={busy || !id.trim()} onClick={() => void find()}>{busy ? 'Ищу…' : 'Найти подарок'}</Button>
      <Problem text={error} />{note && <p className="text-[14px] leading-snug text-dim">{note}</p>}
    </form>
  )
}

export function GiftEditor({ gift: g, onChange }: { gift: Gift; onChange: (f: (g: Gift) => void, key?: string) => void }) {
  const [error, setError] = useState('')
  const text = (k: 'title' | 'number' | 'model' | 'backdrop' | 'symbol' | 'caption', label: string, more: React.ComponentProps<'input'> = {}) => <Field label={label}><Input value={g[k]} {...more} onChange={e => onChange(x => { x[k] = e.target.value }, k)} /></Field>
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <div className="size-20 shrink-0 overflow-hidden rounded-2xl" style={{ background: `radial-gradient(${g.center}, ${g.edge})` }}><Picture asset={g.image} contain className="size-full p-2" /></div>
        <FileButton className="flex-1" accept={PICTURES} onFiles={async ([f]) => { setError(''); try { const p = await importPicture(f!); onChange(x => { x.image = p.id; x.cutout = p.alpha }) } catch (e) { setError(reason(e)) } }}>{g.image ? 'Заменить изображение' : 'Загрузить изображение'}</FileButton>
        {g.image && <IconButton icon="trash" danger label="Убрать изображение" onClick={() => onChange(x => { x.image = null })} />}
      </div>
      <Problem text={error} />
      <div className="grid grid-cols-[1fr_110px] gap-3">{text('title', 'Название', { placeholder: 'Plush Pepe' })}{text('number', 'Номер', { inputMode: 'numeric', placeholder: '1' })}</div>
      <div className="grid grid-cols-2 gap-3">{text('model', 'Модель')}{text('symbol', 'Узор')}</div>
      {text('backdrop', 'Фон')}
      <Group label="Готовые фоны"><div className="flex flex-wrap gap-1.5">{BACKDROPS.map(b => <button key={b.name} type="button" title={b.name} aria-label={b.name} onClick={() => onChange(x => { x.center = b.center; x.edge = b.edge; x.pattern = b.pattern; x.backdrop = b.name })} className={`size-9 rounded-full ${g.backdrop === b.name ? 'ring-2 ring-ink ring-offset-2 ring-offset-panel' : ''}`} style={{ background: `radial-gradient(${b.center}, ${b.edge})` }} />)}</div></Group>
      <Color label="Центр фона" value={null} auto={g.center} onChange={v => v && onChange(x => { x.center = v }, 'center')} />
      <Color label="Край фона" value={null} auto={g.edge} onChange={v => v && onChange(x => { x.edge = v }, 'edge')} />
      {g.extra.map(r => (
        <div key={r.id} className="flex items-end gap-2">
          <Field label="Характеристика"><Input value={r.label} onChange={e => onChange(x => { x.extra.find(q => q.id === r.id)!.label = e.target.value }, r.id + 'l')} /></Field>
          <Field label="Значение"><Input value={r.value} onChange={e => onChange(x => { x.extra.find(q => q.id === r.id)!.value = e.target.value }, r.id + 'v')} /></Field>
          <IconButton icon="trash" danger label="Удалить характеристику" onClick={() => onChange(x => { x.extra = x.extra.filter(q => q.id !== r.id) })} />
        </div>
      ))}
      <Button className="w-full" icon="plus" onClick={() => onChange(x => { x.extra.push({ id: uid(), label: '', value: '' }) })}>Ещё характеристика</Button>
      {text('caption', 'Строка над карточкой', { placeholder: 'Как в Telegram' })}
    </div>
  )
}
