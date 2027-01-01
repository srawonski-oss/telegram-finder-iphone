import { useEffect, useMemo, useRef, useState } from 'react'
import { useAssets } from '../components/Picture'
import { Button, Group, Input, Problem, Field, Section, Segmented, Slider, Toggle, reason } from '../components/ui'
import { download, share, canShare } from '../lib/files'
import { exportImages, frames, MAX_PIXELS, pageSize, paintFrame, type ExportOptions } from '../render/export'
import { useProject, useStore } from '../store'

const START: ExportOptions = { type: 'png', format: '9:16', width: 1080, height: 1920, scale: 100, part: 'visible', long: false, whole: true }
let kept = START // the choice stays while the panel is closed
export function Export() {
  const p = useProject(), scroll = useStore(s => s.scroll), assets = useAssets(), [o, setO] = useState(kept), [files, setFiles] = useState<{ file: File; url: string }[]>([]), [busy, setBusy] = useState(''), [error, setError] = useState('')
  const done = useRef<HTMLDivElement>(null), view = useRef<HTMLDivElement>(null), set = (x: Partial<ExportOptions>) => { kept = { ...o, ...x }; setO(kept) }
  const plan = useMemo(() => { try { return frames(p, o, scroll) } catch { return null } }, [p, o, scroll]), size = pageSize(o, p), f = plan?.frames[0]
  const W = f ? Math.round(f.W * f.s) : o.width, H = f ? Math.round(f.H * f.s) : Math.round(size.H * size.s), tooBig = o.part === 'visible' || !o.long ? W * H > MAX_PIXELS : false
  const wrong = !(o.width >= 200 && o.width <= 8000) || (o.format === 'free' && !(o.height >= 200 && o.height <= 8000))

  useEffect(() => { setFiles(old => { old.forEach(x => URL.revokeObjectURL(x.url)); return [] }) }, [p, o, scroll])
  useEffect(() => {
    if (!f || wrong) return
    const t = setTimeout(() => { const c = paintFrame(f, 560); c.className = 'mx-auto block max-h-72 w-auto max-w-full rounded-xl'; view.current?.replaceChildren(c) }, 120)
    return () => clearTimeout(t)
  }, [f, assets, wrong])
  const run = async () => {
    setError(''); setBusy('Готовлю…')
    try { const r = await exportImages(p, o, scroll, (n, of) => setBusy(of > 1 ? `Страница ${n} из ${of}…` : 'Рисую…')); setFiles(r.map(file => ({ file, url: URL.createObjectURL(file) }))) }
    catch (e) { setError(reason(e)) } finally { setBusy('') }
  }
  useEffect(() => { if (files.length) done.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }, [files])
  const list = files.map(x => x.file)
  return (
    <>
      <Section title="Картинка">
        <div ref={view} data-testid="export-preview" className="min-h-24 rounded-2xl bg-base p-3" />
        <p className="text-center text-[13px] text-dim tabular-nums">{W}×{H} пикселей{plan && plan.frames.length > 1 ? `, страниц: ${plan.frames.length}` : ''}</p>
        {plan?.reduced && <p className="text-[13px] leading-snug text-dim">Одна картинка такой длины не поместится в память телефона, поэтому разрешение уменьшено. Для полной чёткости выберите страницы.</p>}
        <Group label="Что сохранить"><Segmented label="Что сохранить" value={o.part} options={[['visible', 'Видимая часть'], ['all', 'Вся переписка']]} onChange={v => set({ part: v })} /></Group>
        {o.part === 'all' ? <Segmented label="Как разбить" value={o.long ? 'long' : 'pages'} options={[['pages', 'Страницами'], ['long', 'Одной картинкой']]} onChange={v => set({ long: v === 'long' })} /> : <Toggle label="Не обрезать сообщения краем" value={o.whole} onChange={v => set({ whole: v })} />}
        {!(o.part === 'all' && o.long) && <Group label="Формат"><Segmented label="Формат" value={o.format} options={[['9:16', '9:16'], ['1:1', '1:1'], ['screen', 'Экран'], ['free', 'Свой']]} onChange={v => set({ format: v, scale: v === '1:1' ? 65 : 100 })} /></Group>}
        {o.format === 'free' && !(o.part === 'all' && o.long)
          ? <div className="grid grid-cols-2 gap-3"><Field label="Ширина, px"><Input type="number" inputMode="numeric" value={o.width || ''} onChange={e => set({ width: Number(e.target.value) })} /></Field><Field label="Высота, px"><Input type="number" inputMode="numeric" value={o.height || ''} onChange={e => set({ height: Number(e.target.value) })} /></Field></div>
          : <Group label="Ширина"><Segmented label="Ширина" value={o.width} options={[[1080, '1080'], [1290, '1290'], [1440, '1440'], [2160, '2160']]} onChange={v => set({ width: v })} /></Group>}
        <Slider label="Масштаб содержимого" unit="%" value={o.scale} min={50} max={160} step={5} onChange={v => set({ scale: v })} />
        <Segmented label="Тип файла" value={o.type} options={[['png', 'PNG'], ['jpg', 'JPG']]} onChange={v => set({ type: v })} />
        {wrong && <Problem text="Стороны должны быть от 200 до 8000 пикселей." />}
        {tooBig && !wrong && <Problem text="Картинка больше 16 мегапикселей: iPhone такую не создаст. Уменьшите размер." />}
        <Button primary className="w-full" disabled={!!busy || wrong || tooBig} onClick={() => void run()}>{busy || (files.length ? 'Создать заново' : 'Создать картинку')}</Button>
        <Problem text={error} />
        <p className="text-[13px] leading-snug text-dim">Внизу каждой картинки стоит небольшая пометка «Fictional chat».</p>
      </Section>
      {files.length > 0 && (
        <div ref={done}><Section title="Готово">
          <div className="grid grid-cols-2 gap-2">{canShare(list) && <Button primary onClick={() => void share(list).catch(e => setError(reason(e)))}>Поделиться</Button>}<Button className={canShare(list) ? '' : 'col-span-2'} onClick={() => void download(list)}>Скачать</Button></div>
          {canShare(list) && <p className="text-[13px] leading-snug text-dim">На iPhone: «Поделиться», затем «Сохранить изображение».</p>}
          <div className={files.length > 1 ? 'grid grid-cols-2 gap-2' : ''}>{files.map(x => <img key={x.url} data-testid="result" src={x.url} alt={x.file.name} className="w-full rounded-xl" />)}</div>
        </Section></div>
      )}
    </>
  )
}
