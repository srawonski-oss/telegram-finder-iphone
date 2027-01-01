import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useStore, useProject } from '../store'
import { chatLayout, chatZoom, drawFrame, maxScroll, origin } from '../render/frame'
import { headerTop, insets } from '../render/chrome'
import { forgetWidths } from '../render/text'
import { useAssets } from './Picture'

/** The live chat. The page scrolls an empty tall block, and the visible part is drawn on a canvas that stays in place. */
export function ChatStage({ phone }: { phone: boolean }) {
  const project = useProject(), selected = useStore(s => s.selected), scroll = useStore(s => s.scroll), { select, set, open } = useStore.getState()
  const room = useRef<HTMLDivElement>(null), box = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null)
  const [size, setSize] = useState({ w: 0, h: 0 }), [fonts, setFonts] = useState(0), assets = useAssets()
  const device = project.appearance.device

  useEffect(() => { void Promise.all([400, 500, 600, 700].map(w => document.fonts.load(`${w} 17px "Inter Variable"`, 'Aяії'))).then(() => { forgetWidths(); setFonts(1) }) }, [])
  useLayoutEffect(() => {
    const el = room.current!, o = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }))
    o.observe(el); return () => o.disconnect()
  }, [])

  // a phone shows the chat over its whole width, a computer shows the whole device
  const k = phone ? size.w / device.w : Math.min(size.w / device.w, size.h / device.h, 1.15), W = device.w, H = phone ? size.h / (k || 1) : device.h
  const l = useMemo(() => chatLayout(project, W), [project, W, fonts]), zoom = chatZoom(project), max = maxScroll(l, H, zoom)

  // From the store to the page: after opening, adding, selecting. Before painting, otherwise the browser reports its own correction as a scroll.
  useLayoutEffect(() => {
    const el = box.current
    if (el && Math.abs(el.scrollTop - (max - scroll) * k) > 1.5) el.scrollTop = (max - scroll) * k
  }, [max, k, scroll])
  useEffect(() => {
    const r = selected && l.rows.find(x => x.id === selected)
    if (!r) return
    const i = insets(l.env), s = Math.min(useStore.getState().scroll, max), top = origin(l, H, zoom, s) + r.y * zoom, bottom = top + r.h * zoom
    const d = bottom > H - i.bottom ? bottom - (H - i.bottom) : top < i.top ? Math.max(top - i.top, bottom - (H - i.bottom)) : 0
    if (d) set({ scroll: Math.min(max, Math.max(0, s - d)) })
    // only when another message is chosen or the room changes, not on every scroll
  }, [selected, H, l])

  useLayoutEffect(() => {
    const c = canvas.current
    if (!c || !k) return
    const s = k * Math.min(3, window.devicePixelRatio || 1), w = Math.round(W * s), h = Math.round(H * s)
    const draw = requestAnimationFrame(() => {
      if (c.width !== w || c.height !== h) { c.width = w; c.height = h }
      drawFrame(c.getContext('2d')!, { W, H, s, zoom, layout: l, scroll: Math.min(scroll, max), fictional: false, selected })
    })
    return () => cancelAnimationFrame(draw)
  }, [l, W, H, k, zoom, scroll, max, selected, assets, fonts])

  const tap = (e: React.MouseEvent) => {
    const r = canvas.current!.getBoundingClientRect(), x = (e.clientX - r.left) / k, y = (e.clientY - r.top) / k, i = insets(l.env)
    if (l.env.app.header.show && y > headerTop(l.env) - 6 && y < i.top - 4) return open('people')
    if (l.env.app.composer.show && y > H - 74) { select(null); set({ tab: 'messages', sheet: 'half' }); setTimeout(() => document.getElementById('composer')?.focus()); return }
    const top = origin(l, H, zoom, Math.min(scroll, max)), hit = l.rows.find(q => q.id && y >= top + q.y * zoom - 2 && y <= top + (q.y + q.h) * zoom + 2 && x >= q.x * zoom - 8 && x <= (q.x + q.w) * zoom + 8)
    select(hit?.id ?? null)
  }
  return (
    <div ref={room} className="grid h-full min-h-0 w-full place-items-center overflow-hidden">
      {k > 0 && (
        <div ref={box} data-testid="chat" role="img" aria-label={`Переписка, сообщений: ${project.messages.length}. Список и правка — в разделе «Сообщения».`} onClick={tap} onScroll={e => { const v = max - e.currentTarget.scrollTop / k; if (Math.abs(v - scroll) * k > 1.5) set({ scroll: v < 1.5 ? 0 : Math.min(max, v) }) }}
          className={`scroll scroll-hidden relative ${phone ? '' : 'rounded-[44px] shadow-[0_0_0_1px_#33373d,0_30px_80px_-20px_#000]'}`} style={{ width: W * k, height: H * k }}>
          <div style={{ height: (H + max) * k }}><canvas ref={canvas} className="sticky top-0 block" style={{ width: W * k, height: H * k }} /></div>
        </div>
      )}
    </div>
  )
}
