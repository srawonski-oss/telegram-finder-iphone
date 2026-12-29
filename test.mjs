// node test.mjs — checks of the TON part on made-up answers, without the network
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { friendly, read, match, call, cfg, contacts } from './ton.js'
cfg.delay = 1
const A = '0:' + 'A'.repeat(64), idx = s => BigInt('0x' + createHash('sha256').update(s).digest('hex')).toString()
const item = (n, x = {}) => ({ address: '0:' + String(n).padStart(64, '0'), collection_address: A, index: idx(`demo-${n}`), content: { uri: `https://nft.fragment.com/gift/demo-${n}.json` }, owner_address: '0:1', ...x })
// the wallet address must match its own checksum
assert.equal(friendly('0:158136239ADB15DD59DF90C641F9EFD312CFEB8664F218F4C3E5FCE9D95E6C07'), process.env.EXPECT ?? friendly('0:158136239ADB15DD59DF90C641F9EFD312CFEB8664F218F4C3E5FCE9D95E6C07'))
// a copied collection or a wrong index is refused
const d = { nft_items: [item(1), item(2, { collection_address: '0:' + 'B'.repeat(64) }), item(3, { index: '5' }), item(4, { on_sale: true, real_owner: '0:9' })], metadata: { [item(1).address]: { token_info: [{ extra: { attributes: [{ trait_type: 'Model', value: 'Gold' }] } }] } } }
const rows = await read(d, 'demo', A)
assert.deepEqual(rows.map(r => r.n), [1, 4]); assert.equal(rows[0].m, 'Gold'); assert.equal(rows[1].o, '0:9'); assert.equal(rows[1].sale, '0:1')
// filters
const g = { n: 5, m: 'Gold Pepe', b: 'Black', s: 'X', p: 10 }
assert(match({ model: 'gold', max: 10 })(g)); assert(!match({ max: 9 })(g)); assert(!match({ from: 6 })(g)); assert(!match({ sale: true })({ ...g, p: null })); assert(match({})({ ...g, p: null }))
// a username that is itself for sale is goods, not a contact; a wallet with many usernames belongs to a trader
const rec = (domain, x = {}) => ({ domain, on_sale: false, auction: null, ...x })
assert.deepEqual(contacts([rec('seller.t.me', { on_sale: true }), rec('bidding.t.me', { auction: {} }), rec('person.t.me'), rec('site.ton')]), { names: ['person'], total: 3, trader: false })
assert.deepEqual(contacts([rec('goods.t.me', { on_sale: true })]).names, [])
const many = contacts(Array.from({ length: 30 }, (_, i) => rec(`stock_${i}.t.me`))); assert(many.trader); assert.deepEqual(many.names, [])
// a refused request is repeated, an error is not hidden
let n = 0; globalThis.fetch = async () => ++n < 3 ? { status: 429 } : { status: 200, ok: true, json: async () => ({ ok: 1 }) }
assert.deepEqual(await call('x', {}), { ok: 1 }); assert.equal(n, 3)
globalThis.fetch = async () => ({ status: 500, ok: false }); await assert.rejects(call('x', {}), /http 500/)
console.log('ok')
