import { useEffect, useRef, useState } from 'react'
import { ChatStage } from './components/ChatStage'
import { Projects } from './components/Projects'
import { Icon, IconButton, type UiIcon } from './components/ui'
import { Export } from './panels/Export'
import { Gifts } from './panels/Gifts'
import { Look } from './panels/Look'
import { Media } from './panels/Media'
import { Messages } from './panels/Messages'
import { People } from './panels/People'
import { useStore, type Tab } from './store'

const TABS: { id: Tab; name: string; icon: UiIcon; panel: () => React.ReactNode }[] = [
  { id: 'people', name: 'Участники', icon: 'people', panel: People }, { id: 'messages', name: 'Сообщения', icon: 'messages', panel: Messages }, { id: 'media', name: 'Фото', icon: 'media', panel: Media },
  { id: 'gifts', name: 'Подарки', icon: 'gifts', panel: Gifts }, { id: 'look', name: 'Вид', icon: 'look', panel: Look }, { id: 'export', name: 'Экспорт', icon: 'export', panel: Export },
]
const query = matchMedia('(max-width: 819px)')
function usePhone() { const [v, set] = useState(query.matches); useEffect(() => { const f = () => set(query.matches); query.addEventListener('change', f); return () => query.removeEventListener('change', f) }, []); return v }
/** The part of the screen above the keyboard. */
function useVisibleHeight() {
  const [v, set] = useState({ h: window.visualViewport?.height ?? innerHeight, keyboard: false })
  useEffect(() => {
    const w = window.visualViewport
    if (!w) return
    const f = () => { set({ h: w.height, keyboard: innerHeight - w.height > 120 }); if (w.scale === 1) scrollTo(0, 0) }
    w.addEventListener('resize', f); w.addEventListener('scroll', f); addEventListener('resize', f)
    return () => { w.removeEventListener('resize', f); w.removeEventListener('scroll', f); removeEventListener('resize', f) }
  }, [])
  return v
}

function TopBar() {
  const name = useStore(s => s.project!.name), saved = useStore(s => s.saved), past = useStore(s => s.past.length), future = useStore(s => s.future.length), { undo, redo, set, flush } = useStore.getState()
  return (
    <header className="flex items-center border-b border-line bg-panel pt-[env(safe-area-inset-top)] pr-2 pl-2">
      <button type="button" onClick={() => set({ projectsOpen: true })} className="flex min-h-12 min-w-0 items-center gap-2 rounded-xl px-2 text-left"><Icon name="folder" /><span className="truncate text-[15px] font-semibold">{name}</span></button>
      <button type="button" disabled={saved === 'saved'} onClick={() => void flush()} className={`mr-auto min-h-11 shrink-0 px-2 text-[13px] opacity-100! ${saved === 'error' ? 'text-[#ff7b72]' : 'text-dim'}`}>{saved === 'saved' ? 'Сохранено' : saved === 'dirty' ? 'Сохранить' : 'Не сохранено: нет места'}</button>
      <IconButton icon="undo" label="Отменить" disabled={!past} onClick={undo} /><IconButton icon="redo" label="Вернуть" disabled={!future} onClick={redo} />
    </header>
  )
}
function Tabs({ phone }: { phone: boolean }) {
  const tab = useStore(s => s.tab), sheet = useStore(s => s.sheet), open = useStore(s => s.open), set = useStore(s => s.set)
  return (
    <nav aria-label="Разделы" className={`grid shrink-0 grid-cols-6 border-line bg-panel ${phone ? 'border-t pb-[env(safe-area-inset-bottom)]' : 'border-b'}`}>
      {TABS.map(t => { const on = t.id === tab && (!phone || sheet !== 'closed'); return <button key={t.id} type="button" aria-current={on ? 'page' : undefined} onClick={() => (phone ? open(t.id) : set({ tab: t.id }))} className={`flex h-14 flex-col items-center justify-center gap-1 text-[11px] transition-colors ${on ? 'text-ink' : 'text-[#7c828a]'}`}><Icon name={t.icon} size={22} />{t.name}</button> })}
    </nav>
  )
}
function Handle() {
  const sheet = useStore(s => s.sheet), set = useStore(s => s.set), from = useRef<number | null>(null), moved = useRef(false)
  const step = (up: boolean) => set({ sheet: up ? 'full' : sheet === 'full' ? 'half' : 'closed' })
  return (
    <button type="button" aria-label={sheet === 'full' ? 'Уменьшить панель' : 'Увеличить панель'} className="grid h-7 w-full shrink-0 touch-none place-items-center bg-panel" onClick={() => { if (!moved.current) set({ sheet: sheet === 'full' ? 'half' : 'full' }); moved.current = false }}
      onPointerDown={e => { from.current = e.clientY; moved.current = false; e.currentTarget.setPointerCapture(e.pointerId) }} onPointerUp={e => { const d = e.clientY - (from.current ?? e.clientY); from.current = null; if (Math.abs(d) > 24) { moved.current = true; step(d < 0) } }}>
      <span className="h-1 w-10 rounded-full bg-[#4a5058]" />
    </button>
  )
}
export function App() {
  const ready = useStore(s => !!s.project), tab = useStore(s => s.tab), selected = useStore(s => s.selected), sheet = useStore(s => s.sheet), projects = useStore(s => s.projectsOpen), [failed, setFailed] = useState(false), phone = usePhone(), { h, keyboard } = useVisibleHeight(), panel = useRef<HTMLDivElement>(null)
  useEffect(() => { useStore.getState().start().catch(() => setFailed(true)) }, [])
  useEffect(() => {
    const hide = () => { if (document.visibilityState === 'hidden') void useStore.getState().flush() }
    const keys = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== 'z' || (e.target as HTMLElement).matches?.('input,textarea')) return
      e.preventDefault(); if (e.shiftKey) useStore.getState().redo(); else useStore.getState().undo()
    }
    document.addEventListener('visibilitychange', hide); addEventListener('keydown', keys)
    return () => { document.removeEventListener('visibilitychange', hide); removeEventListener('keydown', keys) }
  }, [])
  useEffect(() => { panel.current?.scrollTo(0, 0) }, [tab, selected])
  if (failed) return <p className="p-8 text-[15px] leading-relaxed">Браузер не дал доступ к хранилищу, поэтому проекты негде держать. Откройте страницу не в приватном режиме.</p>
  if (!ready) return null
  const Panel = TABS.find(t => t.id === tab)!.panel, body = <div ref={panel} className="scroll min-h-0 flex-1 bg-panel"><Panel /></div>
  if (!phone) return (
    <div className="grid h-full grid-cols-[minmax(0,1fr)_420px]">
      <main className="min-h-0 p-6"><ChatStage phone={false} /></main>
      <aside className="flex min-h-0 flex-col border-l border-line bg-panel"><TopBar /><Tabs phone={false} />{body}</aside>
      {projects && <Projects />}
    </div>
  )
  const share = keyboard ? '58%' : sheet === 'closed' ? '0%' : sheet === 'half' ? '52%' : '84%'
  return (
    <div className="flex flex-col" style={{ height: h }}>
      {!keyboard && <TopBar />}
      <div className="flex min-h-0 flex-1 flex-col">
        <main className="min-h-0 flex-1"><ChatStage phone /></main>
        <aside className="flex flex-col overflow-hidden rounded-t-2xl bg-panel transition-[height] duration-200" style={{ height: sheet === 'closed' && !keyboard ? 0 : share }} inert={sheet === 'closed'}><Handle />{body}</aside>
      </div>
      {!keyboard && <Tabs phone />}
      {projects && <Projects />}
    </div>
  )
}
