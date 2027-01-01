import { useId, useRef, useState, type ReactNode } from 'react'

const UI = {
  people: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M15.5 4.5a3.5 3.5 0 0 1 0 6.5M17.5 14.5c2.4.7 4 2.7 4 5.5',
  messages: 'M4 5h16v11H11l-4.5 4v-4H4z', media: 'M4 5h16v14H4zM4 16l4.5-4.5 4 4 2.5-2.5 5 5M15.5 9.5v.01',
  gifts: 'M3.5 8.5h17v4h-17zM5 12.5h14V20H5zM12 8.5V20M12 8.5C8 8.5 6.5 7 6.5 5.5 6.5 4 8 3.5 9 3.5c2 0 3 2.5 3 5zM12 8.5c4 0 5.5-1.5 5.5-3 0-1.5-1.5-2-2.5-2-2 0-3 2.5-3 5z',
  look: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5', export: 'M12 15V3.5M7.5 8 12 3.5 16.5 8M5 13v7h14v-7',
  up: 'M6 14.5 12 8.5l6 6', down: 'M6 9.5l6 6 6-6', copy: 'M9 9h11v11H9zM5 15H4V4h11v1', trash: 'M4.5 7h15M9 7V4.5h6V7M6.5 7l1 13h9l1-13', plus: 'M12 5v14M5 12h14',
  undo: 'M8 5 4 9l4 4M4 9h10a5.5 5.5 0 0 1 0 11h-3', redo: 'M16 5l4 4-4 4M20 9H10a5.5 5.5 0 0 0 0 11h3', close: 'M6 6l12 12M18 6 6 18', send: 'M12 19V5M6 11l6-6 6 6', folder: 'M3.5 6h6l2 2.5h9V19h-17z', edit: 'M4 20l1-4.5L16 4.5 19.5 8 8.5 19z',
  grip: 'M9 6v.01M15 6v.01M9 12v.01M15 12v.01M9 18v.01M15 18v.01', swap: 'M7 4 3.5 7.5 7 11M3.5 7.5H19M17 13l3.5 3.5L17 20M20.5 16.5H5', crop: 'M7 3v14h14M3 7h14v14', check: 'M5 12.5l4.5 4.5L19 7.5', file: 'M6 3.5h8l4 4v13H6zM14 3.5v4h4', back: 'M14.5 5l-7 7 7 7',
}
export type UiIcon = keyof typeof UI
export const Icon = ({ name, size = 20 }: { name: UiIcon; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={name === 'grip' ? 2.6 : 1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden className="shrink-0"><path d={UI[name]} /></svg>
)
export function IconButton({ icon, label, onClick, disabled, danger }: { icon: UiIcon; label: string; onClick: () => void; disabled?: boolean; danger?: boolean }) {
  return <button type="button" aria-label={label} title={label} onClick={onClick} disabled={disabled} className={`grid size-11 shrink-0 place-items-center rounded-xl transition-colors active:bg-raised ${danger ? 'text-[#ff7b72]' : 'text-dim hover:text-ink'}`}><Icon name={icon} /></button>
}
export function Button({ children, onClick, icon, primary, disabled, className = '' }: { children: ReactNode; onClick: () => void; icon?: UiIcon; primary?: boolean; disabled?: boolean; className?: string }) {
  return <button type="button" onClick={onClick} disabled={disabled} className={`flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 text-[15px] font-medium transition-[background,transform] active:scale-[.98] ${primary ? 'bg-ink text-[#111214] hover:bg-white' : 'bg-raised text-ink hover:bg-line'} ${className}`}>{icon && <Icon name={icon} size={18} />}{children}</button>
}
export function Segmented<T extends string | number>({ value, options, onChange, label }: { value: T; options: readonly (readonly [T, ReactNode])[]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex rounded-xl bg-raised p-1">
      {options.map(([v, text]) => <button key={v} type="button" role="radio" aria-checked={v === value} onClick={() => onChange(v)} className={`min-h-9 min-w-0 flex-1 truncate rounded-lg px-2 text-[14px] transition-colors ${v === value ? 'bg-[#3a3f46] font-medium text-ink' : 'text-dim'}`}>{text}</button>)}
    </div>
  )
}
export const Field = ({ label, children }: { label: string; children: ReactNode }) => <label className="block min-w-0"><span className="mb-1.5 block text-[13px] text-dim">{label}</span>{children}</label>
/** For groups of buttons, where a label element would press the first one. */
export const Group = ({ label, children }: { label: string; children: ReactNode }) => <div className="min-w-0"><div className="mb-1.5 text-[13px] text-dim">{label}</div>{children}</div>
const box = 'w-full min-w-0 rounded-xl bg-raised px-3 text-ink placeholder:text-[#6d737b] outline-none focus:ring-2 focus:ring-accent'
export const Input = (p: React.ComponentProps<'input'>) => <input autoComplete="off" {...p} className={`${box} h-11 ${p.className ?? ''}`} />
export const Area = (p: React.ComponentProps<'textarea'>) => <textarea {...p} className={`${box} block resize-none py-2.5 leading-snug ${p.className ?? ''}`} />
export const Select = <T extends string>({ value, options, onChange }: { value: T; options: readonly (readonly [T, string])[]; onChange: (v: T) => void }) => (
  <select value={value} onChange={e => onChange(e.target.value as T)} className={`${box} h-11`}>{options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
)
export function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={value} onClick={() => onChange(!value)} className="flex min-h-11 w-full items-center justify-between gap-3 text-left text-[15px]">
      {label}<span className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${value ? 'bg-accent' : 'bg-[#3a3f46]'}`}><span className={`absolute top-0.5 left-0.5 size-6 rounded-full bg-white transition-transform ${value ? 'translate-x-5' : ''}`} /></span>
    </button>
  )
}
export function Slider({ label, value, min, max, step = 1, unit = '', onChange }: { label: string; value: number; min: number; max: number; step?: number; unit?: string; onChange: (v: number) => void }) {
  return <label className="block"><span className="flex justify-between text-[13px] text-dim">{label}<span className="text-ink tabular-nums">{value}{unit}</span></span><input type="range" className="block w-full" min={min} max={max} step={step} value={value} onChange={e => onChange(Number(e.target.value))} /></label>
}
export function Color({ label, value, auto, onChange }: { label: string; value: string | null; auto: string; onChange: (v: string | null) => void }) {
  const id = useId()
  return (
    <div className="flex min-h-11 items-center justify-between gap-2 text-[15px]"><label htmlFor={id}>{label}</label>
      <span className="flex items-center gap-1">{value && <button type="button" onClick={() => onChange(null)} className="min-h-11 px-2 text-[14px] text-dim">Сбросить</button>}
        <input id={id} type="color" value={value ?? auto} onChange={e => onChange(e.target.value)} className="h-9 w-14 rounded-lg border border-line bg-transparent p-0.5" /></span>
    </div>
  )
}
export const Section = ({ title, children }: { title?: string; children: ReactNode }) => <section className="space-y-3 border-b border-line px-4 py-5 last:border-0">{title && <h2 className="text-[15px] font-semibold">{title}</h2>}{children}</section>
export const Problem = ({ text }: { text: string }) => (text ? <p role="alert" className="rise rounded-xl bg-[#3a1d1d] px-3 py-2.5 text-[14px] leading-snug text-[#ffb4ae]">{text}</p> : null)

/** Opens the picker of the device. Errors are shown by the caller next to the button. */
export function FileButton({ accept, multiple, onFiles, children, icon, primary, className = '' }: { accept: string; multiple?: boolean; onFiles: (f: File[]) => Promise<void> | void; children: ReactNode; icon?: UiIcon; primary?: boolean; className?: string }) {
  const ref = useRef<HTMLInputElement>(null), [busy, setBusy] = useState(false)
  return (
    <>
      <Button icon={icon} primary={primary} disabled={busy} className={className} onClick={() => ref.current?.click()}>{busy ? 'Загрузка…' : children}</Button>
      <input ref={ref} type="file" hidden accept={accept} multiple={multiple} onChange={async e => {
        const files = [...(e.target.files ?? [])]; e.target.value = ''
        if (!files.length) return
        setBusy(true); try { await onFiles(files) } finally { setBusy(false) }
      }} />
    </>
  )
}
export const reason = (e: unknown) => (e instanceof Error ? e.message : 'Что-то пошло не так')
