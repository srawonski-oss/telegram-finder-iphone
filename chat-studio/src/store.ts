import { produce, setAutoFreeze } from 'immer'
import { create } from 'zustand'
import type { Message, Project, Side } from './types'
import { addMinutes, emptyProject, message, nowTime, sampleProject, uid } from './lib/defaults'
import { allProjects, collectGarbage, getSetting, putProject, removeProject, setSetting } from './lib/db'

setAutoFreeze(false)
export type Tab = 'people' | 'messages' | 'media' | 'gifts' | 'look' | 'export'
export interface ProjectInfo { id: string; name: string; updatedAt: number; count: number }
const info = (p: Project): ProjectInfo => ({ id: p.id, name: p.name, updatedAt: p.updatedAt, count: p.messages.length })

interface State {
  project: Project | null
  projects: ProjectInfo[]
  saved: 'saved' | 'dirty' | 'error'
  selected: string | null
  tab: Tab
  /** Height of the panel on a phone. */
  sheet: 'closed' | 'half' | 'full'
  projectsOpen: boolean
  past: Project[]
  future: Project[]
  /** How far the preview is scrolled up from the end of the chat. */
  scroll: number

  start(): Promise<void>
  edit(f: (p: Project) => void, key?: string): void
  editMessage(id: string, f: (m: Message) => void, key?: string): void
  add(x: Partial<Message> & { from: Side }, after?: string | null): string
  duplicate(id: string): void
  remove(id: string): void
  move(id: string, to: number): void
  select(id: string | null): void
  open(tab: Tab): void
  set(x: Partial<Pick<State, 'sheet' | 'projectsOpen' | 'scroll' | 'tab'>>): void
  undo(): void
  redo(): void
  flush(): Promise<void>
  openProject(id: string): Promise<void>
  newProject(): Promise<void>
  adopt(p: Project): Promise<void>
  rename(id: string, name: string): Promise<void>
  copyProject(id: string): Promise<void>
  deleteProject(id: string): Promise<void>
}

let timer: ReturnType<typeof setTimeout> | undefined, lastKey = '', lastAt = 0
const byId = async (id: string) => (await allProjects()).find(p => p.id === id)

export const useStore = create<State>((set, get) => {
  const later = () => { clearTimeout(timer); timer = setTimeout(() => void get().flush(), 500) }
  const show = async (p: Project) => {
    lastKey = ''
    set({ project: p, past: [], future: [], selected: null, scroll: 0, saved: 'saved' })
    await setSetting('last', p.id)
  }
  const refresh = async () => set({ projects: (await allProjects()).map(info) })
  return {
    project: null, projects: [], saved: 'saved', selected: null, tab: 'messages', sheet: 'half', projectsOpen: false, past: [], future: [], scroll: 0,

    async start() {
      const all = await allProjects(), last = await getSetting('last')
      await collectGarbage(all)
      let p = all.find(x => x.id === last) ?? all[0]
      if (!p) { p = sampleProject(); await putProject(p) }
      await refresh(); await show(p)
    },
    edit(f, key = '') {
      const p = get().project
      if (!p) return
      const next = produce(p, d => { f(d as Project) })
      if (next === p) return
      const joined = key !== '' && key === lastKey && Date.now() - lastAt < 1500 // typing is undone as one step
      lastKey = key; lastAt = Date.now()
      set(s => ({ project: { ...next, updatedAt: Date.now() }, past: joined ? s.past : [...s.past.slice(-99), p], future: [], saved: 'dirty' }))
      later()
    },
    editMessage(id, f, key) { get().edit(p => { const m = p.messages.find(x => x.id === id); if (m) f(m) }, key && id + key) },
    add(x, after) {
      const p = get().project!, at = after ? p.messages.findIndex(m => m.id === after) + 1 : p.messages.length, prev = p.messages[at - 1]
      const when = prev ? addMinutes(prev.date, prev.time, 1) : { date: p.appearance.today, time: nowTime() }
      const m = message({ ...when, read: prev && prev.read !== 'sending' ? prev.read : 'read', ...x })
      get().edit(d => { d.messages.splice(at, 0, m) })
      if (at === p.messages.length) set({ scroll: 0 })
      return m.id
    },
    duplicate(id) {
      const p = get().project!, i = p.messages.findIndex(m => m.id === id)
      if (i < 0) return
      const copy = structuredClone(p.messages[i]!); copy.id = uid(); copy.media.forEach(x => { x.id = uid() })
      get().edit(d => { d.messages.splice(i + 1, 0, copy) }); set({ selected: copy.id })
    },
    remove(id) { get().edit(d => { d.messages = d.messages.filter(m => m.id !== id) }); if (get().selected === id) set({ selected: null }) },
    move(id, to) {
      get().edit(d => {
        const i = d.messages.findIndex(m => m.id === id), t = Math.max(0, Math.min(d.messages.length - 1, to))
        if (i >= 0 && t !== i) d.messages.splice(t, 0, ...d.messages.splice(i, 1))
      })
    },
    select(id) { set(id ? { selected: id, tab: 'messages', sheet: get().sheet === 'closed' ? 'half' : get().sheet } : { selected: null }) },
    open(tab) { const s = get(); set(s.tab === tab && s.sheet !== 'closed' ? { sheet: 'closed' } : { tab, sheet: s.sheet === 'closed' ? 'half' : s.sheet, selected: tab === 'messages' ? s.selected : null }) },
    set(x) { set(x) },
    undo() { const { past, project } = get(), p = past.at(-1); if (!p || !project) return; lastKey = ''; set(s => ({ project: p, past: past.slice(0, -1), future: [project, ...s.future], saved: 'dirty', selected: p.messages.some(m => m.id === s.selected) ? s.selected : null })); later() },
    redo() { const { future, project } = get(), p = future[0]; if (!p || !project) return; lastKey = ''; set(s => ({ project: p, future: future.slice(1), past: [...s.past, project], saved: 'dirty', selected: p.messages.some(m => m.id === s.selected) ? s.selected : null })); later() },
    async flush() {
      clearTimeout(timer)
      const p = get().project
      if (!p || get().saved === 'saved') return
      try { await putProject(p); if (get().project === p) set({ saved: 'saved' }); await refresh() } catch { set({ saved: 'error' }) }
    },
    async openProject(id) { await get().flush(); const p = await byId(id); if (p) { await show(p); set({ projectsOpen: false }) } },
    async newProject() { await get().adopt(emptyProject()) },
    async adopt(p) { await get().flush(); await putProject(p); await refresh(); await show(p); set({ projectsOpen: false }) },
    async rename(id, name) {
      const n = name.trim()
      if (!n) return
      if (get().project?.id === id) { get().edit(p => { p.name = n }); await get().flush(); return }
      const p = await byId(id); if (p) { await putProject({ ...p, name: n, updatedAt: Date.now() }); await refresh() }
    },
    async copyProject(id) {
      await get().flush()
      const p = await byId(id); if (!p) return
      const t = Date.now(); await putProject({ ...structuredClone(p), id: uid(), name: `${p.name} — копия`, createdAt: t, updatedAt: t }); await refresh()
    },
    async deleteProject(id) {
      if (get().project?.id === id) { clearTimeout(timer); set({ saved: 'saved' }) }
      await removeProject(id); await refresh()
      if (get().project?.id === id) { const next = (await allProjects())[0]; if (next) await show(next); else { const p = emptyProject(); await putProject(p); await refresh(); await show(p) } }
    },
  }
})
export const useProject = () => useStore(s => s.project)!
