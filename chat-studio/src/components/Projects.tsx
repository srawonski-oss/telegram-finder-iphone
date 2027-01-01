import { useEffect, useState } from 'react'
import { download } from '../lib/files'
import { allProjects } from '../lib/db'
import { exportProject, importProject } from '../lib/projectIO'
import { useStore, type ProjectInfo } from '../store'
import { Button, FileButton, IconButton, Input, Problem, reason } from './ui'

function Item({ x, current, onError }: { x: ProjectInfo; current: boolean; onError: (s: string) => void }) {
  const s = useStore.getState(), [mode, setMode] = useState<'' | 'name' | 'delete'>(''), [name, setName] = useState(x.name)
  const save = async () => { await s.rename(x.id, name); setMode('') }
  const json = async () => { try { await s.flush(); const p = (await allProjects()).find(q => q.id === x.id)!; await download([new File([await exportProject(p)], `${p.name.replace(/[\\/:*?"<>|]+/g, ' ')}.json`, { type: 'application/json' })]) } catch (e) { onError(reason(e)) } }
  return (
    <li className="border-b border-line py-2">
      {mode === 'name'
        ? <form className="flex gap-2 py-1" onSubmit={e => { e.preventDefault(); void save() }}><Input autoFocus aria-label="Название" value={name} onChange={e => setName(e.target.value)} /><IconButton icon="check" label="Сохранить название" onClick={() => void save()} /></form>
        : <button type="button" onClick={() => void s.openProject(x.id)} className="block min-h-12 w-full text-left"><span className="block truncate text-[16px] font-medium">{x.name}{current && <span className="ml-2 text-[13px] font-normal text-accent">открыт</span>}</span><span className="text-[13px] text-dim">Сообщений: {x.count}, изменён {new Date(x.updatedAt).toLocaleString('ru', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span></button>}
      {mode === 'delete'
        ? <div className="rise flex items-center gap-2 py-1"><span className="mr-auto text-[14px]">Удалить безвозвратно?</span><Button onClick={() => setMode('')}>Нет</Button><Button className="text-[#ff7b72]!" onClick={() => void s.deleteProject(x.id)}>Удалить</Button></div>
        : <div className="-ml-3 flex"><IconButton icon="edit" label="Переименовать" onClick={() => { setName(x.name); setMode('name') }} /><IconButton icon="copy" label="Дублировать" onClick={() => void s.copyProject(x.id)} /><IconButton icon="file" label="Скачать JSON" onClick={() => void json()} /><IconButton icon="trash" danger label="Удалить проект" onClick={() => setMode('delete')} /></div>}
    </li>
  )
}
export function Projects() {
  const projects = useStore(s => s.projects), id = useStore(s => s.project?.id), { set, newProject, adopt } = useStore.getState(), [error, setError] = useState('')
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.key === 'Escape') set({ projectsOpen: false }) }; addEventListener('keydown', f); return () => removeEventListener('keydown', f) }, [set])
  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/60 md:items-center" onClick={e => { if (e.target === e.currentTarget) set({ projectsOpen: false }) }}>
      <div role="dialog" aria-modal="true" aria-label="Проекты" className="rise flex max-h-[85%] w-full flex-col rounded-t-3xl bg-panel md:max-w-lg md:rounded-3xl">
        <div className="flex items-center justify-between py-2 pr-2 pl-5"><h1 className="text-[17px] font-semibold">Проекты</h1><IconButton icon="close" label="Закрыть" onClick={() => set({ projectsOpen: false })} /></div>
        <ul className="scroll min-h-0 flex-1 px-5">{projects.map(x => <Item key={x.id} x={x} current={x.id === id} onError={setError} />)}</ul>
        <div className="space-y-2 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]"><Problem text={error} />
          <div className="grid grid-cols-2 gap-2"><FileButton accept=".json,application/json" icon="file" onFiles={async ([f]) => { setError(''); try { await adopt(await importProject(f!)) } catch (e) { setError(reason(e)) } }}>Открыть JSON</FileButton><Button primary icon="plus" onClick={() => void newProject()}>Новая</Button></div></div>
      </div>
    </div>
  )
}
