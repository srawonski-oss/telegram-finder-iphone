import { useState } from 'react'
import { PICTURES, importPicture, saveAsset, videoFrame } from '../lib/assets'
import { getAsset } from '../lib/db'
import { uid } from '../lib/defaults'
import { useStore } from '../store'
import type { MediaItem, Message } from '../types'
import { Cropper } from './Cropper'
import { Picture } from './Picture'
import { Button, FileButton, IconButton, Problem, Slider, reason } from './ui'

const FULL = { x: 0, y: 0, w: 1, h: 1 }
export const MOST = 10
/** Reads every file it can; the message lists the ones it could not. */
export async function readPictures(files: File[]): Promise<{ items: MediaItem[]; error: string }> {
  const items: MediaItem[] = [], errors: string[] = []
  for (const f of files) try { const p = await importPicture(f); items.push({ id: uid(), asset: p.id, w: p.w, h: p.h, crop: FULL }) } catch (e) { errors.push(reason(e)) }
  return { items, error: errors.join('\n') }
}
export async function readVideo(file: File): Promise<MediaItem> {
  const f = await videoFrame(file, 0), video = await saveAsset(file, file.name)
  return { id: uid(), asset: f.id, w: f.w, h: f.h, crop: FULL, video: { asset: video, duration: f.duration, at: f.at } }
}

function Frame({ item, onChange }: { item: MediaItem; onChange: (i: MediaItem) => void }) {
  const [at, setAt] = useState(item.video!.at), [busy, setBusy] = useState(false), [error, setError] = useState('')
  const take = async () => {
    setBusy(true); setError('')
    try {
      const a = await getAsset(item.video!.asset); if (!a) throw Error('Файл видео не найден')
      const f = await videoFrame(a.blob, at); onChange({ ...item, asset: f.id, w: f.w, h: f.h, video: { ...item.video!, at: f.at } })
    } catch (e) { setError(reason(e)) } finally { setBusy(false) }
  }
  return <div className="space-y-2"><Slider label="Кадр на обложке" unit=" с" value={Number(at.toFixed(1))} min={0} max={Math.max(0.1, Number(item.video!.duration.toFixed(1)))} step={0.1} onChange={setAt} /><Button className="w-full" disabled={busy} onClick={() => void take()}>{busy ? 'Загрузка…' : 'Взять этот кадр'}</Button><Problem text={error} /></div>
}

export function MediaEditor({ m }: { m: Message }) {
  const edit = useStore(s => s.editMessage), [cropping, setCropping] = useState<string | null>(null), [error, setError] = useState('')
  const item = m.media.find(i => i.id === cropping), video = m.kind === 'video'
  const replace = (i: MediaItem) => edit(m.id, d => { d.media = d.media.map(x => (x.id === i.id ? i : x)) })
  if (item) return <Cropper key={item.id} item={item} onCancel={() => setCropping(null)} onDone={crop => { replace({ ...item, crop }); setCropping(null) }} />
  return (
    <div className="space-y-3">
      {m.media.map((i, n) => (
        <div key={i.id} className="flex items-center gap-1">
          <Picture asset={i.asset} crop={i.crop} className="mr-auto size-14 rounded-lg bg-raised" />
          {m.media.length > 1 && <IconButton icon="up" label="Выше" disabled={!n} onClick={() => edit(m.id, d => { d.media.splice(n - 1, 0, ...d.media.splice(n, 1)) })} />}
          <IconButton icon="crop" label="Обрезать" onClick={() => setCropping(i.id)} />
          <IconButton icon="trash" danger label="Удалить изображение" onClick={() => edit(m.id, d => { d.media = d.media.filter(x => x.id !== i.id) })} />
        </div>
      ))}
      {m.media.map(i => i.video && <Frame key={i.video.asset} item={i} onChange={replace} />)}
      {video
        ? <FileButton className="w-full" icon="plus" accept="video/*" onFiles={async ([f]) => { setError(''); try { const v = await readVideo(f!); edit(m.id, d => { d.media = [v] }) } catch (e) { setError(reason(e)) } }}>{m.media.length ? 'Заменить видео' : 'Выбрать видео'}</FileButton>
        : m.media.length < MOST && <FileButton className="w-full" icon="plus" accept={PICTURES} multiple onFiles={async f => { const r = await readPictures(f.slice(0, MOST - m.media.length)); setError(r.error); edit(m.id, d => { d.media.push(...r.items) }) }}>{m.media.length ? 'Добавить ещё' : 'Выбрать фото'}</FileButton>}
      <Problem text={error} />
      {m.media.length > 0 && <Slider label="Размер в переписке" unit="%" value={m.mediaSize} min={30} max={100} onChange={v => edit(m.id, d => { d.mediaSize = v }, 'size')} />}
    </div>
  )
}
