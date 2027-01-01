import { useRef, useState } from 'react'
import { image } from '../lib/assets'
import type { Crop, MediaItem } from '../types'
import { useAssets } from './Picture'
import { Button, Segmented, Slider } from './ui'

const SHAPES = [['orig', 'Исходные'], ['1', '1:1'], ['0.8', '4:5'], ['0.75', '3:4'], ['0.5625', '9:16'], ['1.7778', '16:9'], ['free', 'Свои']] as const
type Shape = (typeof SHAPES)[number][0]

/** Drag to move, pinch or use the slider to enlarge. */
export function Cropper({ item, onDone, onCancel }: { item: MediaItem; onDone: (c: Crop) => void; onCancel: () => void }) {
  useAssets()
  const src = item.w / item.h, now = (item.w * item.crop.w) / (item.h * item.crop.h)
  const [shape, setShape] = useState<Shape>(() => Math.abs(now - src) < 0.01 ? 'orig' : SHAPES.find(([v]) => Math.abs(Number(v) - now) < 0.01)?.[0] ?? 'free'), [free, setFree] = useState(now)
  const r = shape === 'orig' ? src : shape === 'free' ? free : Number(shape)
  const largest = (ratio: number) => (ratio > src ? { w: 1, h: src / ratio } : { w: ratio / src, h: 1 })
  const fit = largest(r)
  const [zoom, setZoom] = useState(() => Math.max(1, largest(now).w / item.crop.w)), [mid, setMid] = useState({ x: item.crop.x + item.crop.w / 2, y: item.crop.y + item.crop.h / 2 })
  const w = fit.w / zoom, h = fit.h / zoom, clamp = (v: number, half: number) => Math.min(1 - half, Math.max(half, v)), cx = clamp(mid.x, w / 2), cy = clamp(mid.y, h / 2)
  const crop: Crop = { x: cx - w / 2, y: cy - h / 2, w, h }
  const frame = useRef<HTMLDivElement>(null), fingers = useRef(new Map<number, { x: number; y: number }>()), img = image(item.asset)
  const spread = () => { const [a, b] = [...fingers.current.values()]; return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0 }
  const move = (e: React.PointerEvent) => {
    const old = fingers.current.get(e.pointerId)
    if (!old) return
    const before = spread(), n = fingers.current.size; fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (n === 2 && before) setZoom(z => Math.min(6, Math.max(1, z * spread() / before)))
    const b = frame.current!.getBoundingClientRect()
    setMid({ x: cx - (e.clientX - old.x) / n / b.width * w, y: cy - (e.clientY - old.y) / n / b.height * h })
  }
  const up = (e: React.PointerEvent) => { fingers.current.delete(e.pointerId) }
  const side = 240
  return (
    <div className="rise space-y-3">
      <div className="grid h-[256px] place-items-center rounded-2xl bg-black">
        <div ref={frame} data-testid="cropper" className="relative touch-none overflow-hidden rounded-lg ring-1 ring-white/70" style={{ width: r >= 1 ? side : side * r, height: r >= 1 ? side / r : side }}
          onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY }) }} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
          {img && <img src={img.src} alt="" draggable={false} className="pointer-events-none absolute max-w-none select-none" style={{ width: `${100 / w}%`, height: `${100 / h}%`, left: `${-crop.x / w * 100}%`, top: `${-crop.y / h * 100}%` }} />}
        </div>
      </div>
      <div className="scroll scroll-hidden overflow-x-auto"><div className="min-w-[440px]"><Segmented label="Пропорции" value={shape} options={SHAPES} onChange={setShape} /></div></div>
      {shape === 'free' && <Slider label="Ширина к высоте" value={Number(free.toFixed(2))} min={0.4} max={2.5} step={0.01} onChange={setFree} />}
      <Slider label="Приближение" value={Number(zoom.toFixed(2))} min={1} max={6} step={0.01} unit="×" onChange={setZoom} />
      <div className="grid grid-cols-2 gap-2"><Button onClick={onCancel}>Отмена</Button><Button primary onClick={() => onDone(crop)}>Готово</Button></div>
    </div>
  )
}
