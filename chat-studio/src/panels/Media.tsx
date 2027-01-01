import { useState } from 'react'
import { readPictures } from '../components/MediaEditor'
import { Picture } from '../components/Picture'
import { FileButton, Icon, Problem, Section, Segmented, Toggle } from '../components/ui'
import { PICTURES } from '../lib/assets'
import { fullName } from '../lib/defaults'
import { useProject, useStore } from '../store'
import type { Side } from '../types'

export function Media() {
  const p = useProject(), { add, select, editMessage, remove } = useStore.getState(), [from, setFrom] = useState<Side>('a'), [together, setTogether] = useState(true), [error, setError] = useState('')
  const all = p.messages.flatMap(m => m.media.map(i => ({ m, i })))
  return (
    <>
      <Section title="Добавить фотографии">
        <Segmented label="От кого" value={from} options={[['b', fullName(p.participants.b)], ['a', fullName(p.participants.a)]]} onChange={setFrom} />
        <Toggle label="Несколько фото одним альбомом" value={together} onChange={setTogether} />
        <FileButton primary className="w-full" icon="plus" accept={PICTURES} multiple onFiles={async f => {
          const r = await readPictures(f); setError(r.error)
          const step = together ? 10 : 1
          for (let i = 0; i < r.items.length; i += step) add({ from, kind: 'photo', media: r.items.slice(i, i + step) })
        }}>Выбрать на устройстве</FileButton>
        <p className="text-[13px] text-dim">JPG, PNG или WEBP</p><Problem text={error} />
      </Section>
      <Section title={all.length ? `В переписке: ${all.length}` : 'В переписке пока нет фотографий'}>
        <div className="grid grid-cols-3 gap-2">
          {all.map(({ m, i }) => (
            <div key={i.id} className="relative">
              <button type="button" aria-label="Открыть в редакторе" onClick={() => select(m.id)} className="block w-full overflow-hidden rounded-xl"><Picture asset={i.asset} crop={i.crop} className="aspect-square w-full bg-raised" /></button>
              <button type="button" aria-label="Удалить" onClick={() => (m.media.length > 1 || m.text ? editMessage(m.id, d => { d.media = d.media.filter(x => x.id !== i.id); if (!d.media.length) d.kind = 'text' }) : remove(m.id))} className="absolute top-1 right-1 grid size-9 place-items-center rounded-full bg-black/60"><Icon name="trash" size={16} /></button>
            </div>
          ))}
        </div>
      </Section>
    </>
  )
}
