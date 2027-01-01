import { openDB, type DBSchema } from 'idb'
import type { Asset, Project } from '../types'

interface Schema extends DBSchema {
  projects: { key: string; value: Project }
  assets: { key: string; value: Asset }
  settings: { key: string; value: string }
}
const db = openDB<Schema>('chat-studio', 1, {
  upgrade(d) {
    d.createObjectStore('projects', { keyPath: 'id' })
    d.createObjectStore('assets', { keyPath: 'id' })
    d.createObjectStore('settings')
  },
})

export const allProjects = async () => (await (await db).getAll('projects')).sort((a, b) => b.updatedAt - a.updatedAt)
export const putProject = async (p: Project) => { await (await db).put('projects', p) }
export const removeProject = async (id: string) => { await (await db).delete('projects', id) }
export const getAsset = async (id: string) => (await db).get('assets', id)
export const putAsset = async (a: Asset) => { await (await db).put('assets', a) }
export const getSetting = async (k: string) => (await db).get('settings', k)
export const setSetting = async (k: string, v: string) => { await (await db).put('settings', v, k) }

/** Everything the project refers to, or only the pictures that are drawn. */
export function assetIds(p: Project, drawn = false): string[] {
  const ids = [p.participants.a.avatar, p.participants.b.avatar, p.appearance.wallpaper.type === 'asset' ? p.appearance.wallpaper.asset : null]
  for (const m of p.messages) {
    for (const x of m.media) ids.push(x.asset, drawn ? null : x.video?.asset ?? null)
    ids.push(m.gift?.image ?? null)
  }
  return [...new Set(ids.filter((x): x is string => !!x))]
}

/** Runs only at the start, when there is no undo history that could still need a picture. */
export async function collectGarbage(projects: Project[]) {
  const d = await db, used = new Set(projects.flatMap(p => assetIds(p)))
  for (const id of await d.getAllKeys('assets')) if (!used.has(id)) await d.delete('assets', id)
}
