// Public records of the TON blockchain through Toncenter, asked straight from this device.
const API = 'https://toncenter.com/api/v3/'
export const TELEGRAM = '0:158136239ADB15DD59DF90C641F9EFD312CFEB8664F218F4C3E5FCE9D95E6C07' // shared wallet: only Telegram knows the holder
const PAGE = 1000, SMALLEST = 125, BATCH = 100, MAX_RANGE = 2000
export const cfg = { delay: 1100 }
export class Stopped extends Error {}
const sleep = ms => new Promise(r => setTimeout(r, ms))

let queue = Promise.resolve(), last = 0 // one request a second for the whole program
export function call(path, params, signal) {
  const run = async () => {
    for (let n = 0; ; n++) {
      await sleep(Math.max(0, last + cfg.delay * (1 + n * 2) - Date.now()))
      if (signal?.aborted) throw new Stopped()
      last = Date.now()
      const q = new URLSearchParams(); for (const [k, v] of Object.entries(params)) for (const x of [].concat(v)) q.append(k, x)
      let r
      const limit = new AbortController(), t = setTimeout(() => limit.abort(), 40000), stop = () => limit.abort(); signal?.addEventListener('abort', stop)
      try { r = await fetch(API + path + '?' + q, { signal: limit.signal }); if (r.status === 429 && n < 4) continue; if (!r.ok) throw Error('http ' + r.status); return await r.json() }
      catch (e) { if (signal?.aborted) throw new Stopped(); if (e instanceof TypeError || e.name === 'AbortError') throw Error('network'); throw e }
      finally { clearTimeout(t); signal?.removeEventListener('abort', stop) }
    }
  }
  const p = queue.then(run, run); queue = p.catch(() => 0); return p
}

// storage: gifts of the collections that were searched
let db
const req = r => new Promise((a, b) => { r.onsuccess = () => a(r.result); r.onerror = () => b(r.error) })
async function open() { if (!db) { const r = indexedDB.open('telegram-finder', 1); r.onupgradeneeded = () => { r.result.createObjectStore('gifts', { keyPath: 'a' }).createIndex('c', 'c'); r.result.createObjectStore('coll', { keyPath: 'slug' }) }; db = await req(r) } return db }
async function save(rows, coll) {
  const x = (await open()).transaction(['gifts', 'coll'], 'readwrite'), done = new Promise((a, b) => { x.oncomplete = a; x.onabort = x.onerror = () => b(Error('storage')) })
  for (const g of rows) x.objectStore('gifts').put(g)
  if (coll) x.objectStore('coll').put(coll)
  await done
}
export const coll = async slug => await req((await open()).transaction('coll').objectStore('coll').get(slug)) || { slug, newest: 0, depth: 0, complete: false }
export const gifts = async slug => req((await open()).transaction('gifts').objectStore('gifts').index('c').getAll(slug))
export async function clear() { const x = (await open()).transaction(['gifts', 'coll'], 'readwrite'); x.objectStore('gifts').clear(); x.objectStore('coll').clear(); await new Promise((a, b) => { x.oncomplete = a; x.onerror = b }) }

const digest = async s => BigInt('0x' + [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('')).toString()
const URI = /^https:\/\/nft\.fragment\.com\/gift\/([a-z0-9]+)-(\d+)\.json$/
/** Anyone can create a collection that copies the links, so the address and the index are checked. */
export async function read(d, slug, address) {
  const out = []
  for (const x of d.nft_items || []) {
    const m = URI.exec(x.content?.uri || '')
    if (!m || m[1] !== slug || x.collection_address !== address || String(x.index) !== await digest(`${slug}-${+m[2]}`)) continue
    const at = Object.fromEntries((d.metadata?.[x.address]?.token_info?.[0]?.extra?.attributes || []).map(a => [a.trait_type, String(a.value)])), o = x.real_owner || x.owner_address
    out.push({ a: x.address, c: slug, n: +m[2], m: at.Model || '', b: at.Backdrop || '', s: at.Symbol || '', o: o || '', sale: x.sale_contract_address || (x.on_sale && x.owner_address !== o ? x.owner_address : '') || '', p: null, k: '', t: Date.now() })
  }
  return out
}

export const match = (f, prices = true) => g => {
  const has = (v, w) => !w || v.toLowerCase().includes(w.trim().toLowerCase())
  return has(g.m, f.model) && has(g.b, f.backdrop) && has(g.s, f.symbol) && (!f.from || g.n >= f.from) && (!f.to || g.n <= f.to) && (!prices || (!f.sale && !f.max || g.p != null) && (!f.max || g.p <= f.max))
}
async function pages(slug, address, offset, stop, on, signal) {
  let size = PAGE, first = 0
  for (;;) {
    let d
    try { d = await call('nft/items', { collection_address: address, sort_by_last_transaction_lt: 'true', limit: size, offset }, signal) }
    catch (e) { if (e instanceof Stopped || size <= SMALLEST) throw e; size >>= 1; continue } // deep pages time out on the server: ask for less
    const got = d.nft_items || [], lt = got.map(x => +x.last_transaction_lt)
    first ||= Math.max(0, ...lt); offset += got.length
    const reached = stop && lt.some(x => x <= stop), end = got.length < size
    await on(await read(d, slug, address), offset, first, end)
    if (end || reached) return first
  }
}
/** Brings one collection and the prices of matching gifts up to date. Interrupted reading continues from the same place. */
export async function update(f, address, on, signal) {
  const slug = f.collection; let c = await coll(slug), partial = false, seen = 0
  if (!c.complete && f.to && f.to - (f.from || 1) < MAX_RANGE) {
    const nums = []; for (let n = f.from || 1; n <= f.to; n++) nums.push(n)
    for (let i = 0; i < nums.length; i += BATCH) {
      const index = await Promise.all(nums.slice(i, i + BATCH).map(n => digest(`${slug}-${n}`)))
      await save(await read(await call('nft/items', { collection_address: address, index, limit: PAGE }, signal), slug, address)); on('read', Math.min(1, (i + BATCH) / nums.length))
    }
  } else try {
    if (c.newest) { const top = await pages(slug, address, 0, c.newest, async rows => { await save(rows); on('read', null) }, signal); c = { ...c, newest: Math.max(c.newest, top) }; await save([], c) }
    if (!c.complete) await pages(slug, address, c.depth, 0, async (rows, depth, first, end) => { seen += rows.length; c = { ...c, newest: c.newest || first, depth, complete: end }; await save(rows, c); on('read', null, depth) }, signal)
  } catch (e) { if (e instanceof Stopped || !(await gifts(slug)).length) throw e; partial = true }
  const todo = (await gifts(slug)).filter(g => g.sale && match(f, false)(g))
  for (let i = 0; i < todo.length; i += 100) {
    const part = todo.slice(i, i + 100), live = new Map((await call('nft/sales', { address: part.map(g => g.sale) }, signal)).nft_sales.filter(x => !x.details?.is_complete).map(x => [x.nft_address, x]))
    for (const g of part) { const x = live.get(g.a), nano = ['full_price', 'last_bid', 'min_bid'].map(k => +(x?.details?.[k] || 0)).find(v => v > 0); g.p = nano ? nano / 1e9 : null; g.k = nano ? x.type : ''; g.t = Date.now() }
    await save(part); on('prices', (i + part.length) / todo.length)
  }
  return partial
}
export async function find(f) {
  const all = await gifts(f.collection), top = k => [...new Set(all.map(g => g[k]).filter(Boolean))].sort()
  return { items: all.filter(match(f)).sort((a, b) => (a.p == null) - (b.p == null) || a.p - b.p || (a.o === TELEGRAM) - (b.o === TELEGRAM) || a.n - b.n), models: top('m'), backdrops: top('b'), symbols: top('s') }
}
/** Lowest asking prices of similar gifts. The reference uses groups of 10 and more: a few expensive listings prove nothing. */
export async function estimate(g) {
  const all = (await gifts(g.c)).filter(x => x.p != null && x.n !== g.n && !x.k.includes('auction') && Date.now() - x.t < 864e5), rows = []
  for (const [scope, ok] of [['collection', () => true], ['model', x => g.m && x.m === g.m], ['backdrop', x => g.b && x.b === g.b], ['both', x => g.m && g.b && x.m === g.m && x.b === g.b]]) { const s = all.filter(ok).sort((a, b) => a.p - b.p); if (s.length) rows.push({ scope, price: s[0].p, number: s[0].n, count: s.length }) }
  const solid = rows.filter(r => r.count >= 10).map(r => r.price)
  return { rows, value: solid.length ? Math.max(...solid) : null }
}
const MANY = 10
/** Usernames a person may really use. TON does not tell which username is switched on in Telegram, so goods and traders' stocks are left out. */
export function contacts(records) {
  const all = records.map(r => [/^(\w{4,32})\.t\.me$/.exec(r.domain || '')?.[1], r.on_sale || r.auction]).filter(x => x[0]), trader = all.length > MANY
  return { names: trader ? [] : all.filter(x => !x[1]).map(x => x[0]), total: all.length, trader }
}
export const owner = async raw => contacts((await call('dns/records', { owner: raw, limit: 100 })).records)
/** 0:… address in the form wallets and markets use. */
export function friendly(raw) {
  const [w, h] = raw.split(':'), b = [0x11, +w & 255, ...h.match(/../g).map(x => parseInt(x, 16))]; let c = 0
  for (const x of b) { c ^= x << 8; for (let i = 0; i < 8; i++) c = (c & 0x8000 ? c << 1 ^ 0x1021 : c << 1) & 0xffff }
  return btoa(String.fromCharCode(...b, c >> 8, c & 255)).replace(/\+/g, '-').replace(/\//g, '_')
}
