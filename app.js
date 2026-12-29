import * as T from './ton.js'
const $ = s => document.querySelector(s), esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`)
const get = (k, d) => { try { return JSON.parse(localStorage.getItem('tf-' + k)) ?? d } catch { return d } }
const put = (k, v) => { try { localStorage.setItem('tf-' + k, JSON.stringify(v)); return true } catch { toast(t('На iPhone не хватает места', 'No space left on this iPhone')); return false } }
const [KNOWN, HEX] = await Promise.all(['collections.json', 'backdrops.json'].map(u => fetch(u).then(r => r.json())))
let lang = get('lang', navigator.language.startsWith('ru') ? 'ru' : 'en'), tab = 'find', blank = { collections: [], model: '', backdrop: '', symbol: '', from: '', to: '', max: '', sale: true }
// before 1.3 a filter had one collection
const norm = ({ collection, ...x }) => ({ ...blank, ...x, collections: (x.collections || [collection]).filter(k => KNOWN[k]) })
const MANY = 10, WALLETS = 1000
let f = norm(get('filter', {})), res, job, shown = 50, view = get('view', 'people'), owners = {}, deals = get('deals', {}), watches = get('watches', []).map(w => w.f.collections ? w : { ...w, f: norm(w.f), seen: w.seen && Object.fromEntries(Object.entries(w.seen).map(([n, p]) => [`${w.f.collection}-${n}`, p])) }), news = get('news', []), dealTab = 'talk'
const t = (ru, en) => lang === 'ru' ? ru : en, num = n => n == null ? '—' : n.toLocaleString('ru-RU', { maximumFractionDigits: 2 }), when = x => new Date(x).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
const nameOf = g => KNOWN[g.c]?.[0] || g.c, title = g => `${nameOf(g)} #${g.n}`, key = g => `${g.c}-${g.n}`, slug = g => nameOf(g).replace(/[^A-Za-z0-9]/g, '') + '-' + g.n, page = g => 'https://t.me/nft/' + slug(g)
const buy = g => g.k?.startsWith('getgems') || !g.k ? 'https://getgems.io/nft/' + T.friendly(g.a) : `https://fragment.com/gift/${g.c}-${g.n}`
const ST = () => ({ saved: t('сохранён', 'saved'), written: t('написал', 'written'), waiting: t('ждёт ответа', 'waiting'), declined: t('отказ', 'declined'), bought: t('куплен', 'bought'), sold: t('продан', 'sold') })
const fail = e => e.message === 'network' ? t('Нет связи с TON. Проверьте интернет.', 'TON is not reachable. Check the internet.') : e.message === 'storage' ? t('На iPhone не хватает места', 'No space left on this iPhone') : /^http/.test(e.message) ? t('TON временно не отвечает, попробуйте позже', 'TON is not answering, try later') : e.message
function toast(s) { const p = document.createElement('p'); p.textContent = s; $('#toast').append(p); setTimeout(() => p.remove(), 3500) }
const query = x => ({ ...x, from: +x.from || 0, to: +x.to || 0, max: +x.max || 0 })

// pieces
const opt = (o, v) => o.map(([k, n]) => `<option value="${esc(k)}"${String(k) === String(v) ? ' selected' : ''}>${esc(n)}</option>`).join('')
const dot = b => /^[0-9a-f]{6}$/i.test(HEX[b]) ? `<i class="dot" style="background:#${HEX[b]}"></i>` : ''
const attrs = g => `<div class="at">${[[t('Модель', 'Model'), g.m], [t('Фон', 'Backdrop'), g.b, dot(g.b)], [t('Узор', 'Symbol'), g.s]].map(([l, v, d]) => `<div><span>${l}</span>${d || ''}${esc(v || '—')}</div>`).join('')}</div>`
const list = () => Object.entries(KNOWN).map(([k, v]) => [k, v[0]]).sort((a, b) => a[1].localeCompare(b[1]))
const EVERY = () => [[5, t('каждые 5 минут', 'every 5 minutes')], [15, t('каждые 15 минут', 'every 15 minutes')], [60, t('каждый час', 'every hour')], [360, t('каждые 6 часов', 'every 6 hours')]]
const cols = c => !c.length ? '' : c.length === Object.keys(KNOWN).length ? t('Все коллекции', 'All collections') : c.length > 3 ? `${c.slice(0, 2).map(k => KNOWN[k][0]).join(', ')} ${t('и ещё', 'and')} ${c.length - 2}${t('', ' more')}` : c.map(k => KNOWN[k][0]).join(', ')
const desc = x => [cols(x.collections), x.model, x.backdrop, x.symbol, (x.from || x.to) && `#${x.from || 1}–${x.to || '…'}`, x.max && `${t('до', 'up to')} ${num(+x.max)} TON`].filter(Boolean).join(', ')

const tools = (g, o) => { const d = deals[key(g)]; return `<div class="row"><button class="star ${d ? 'on' : ''}" data-do="star" aria-label="${t('В избранное', 'Save')}" aria-pressed="${!!d}">${d ? '★' : '☆'}</button><button class="grow" data-do="look">${t('Осмотр', 'View')}</button><button class="grow" data-do="estimate">${t('Оценить', 'Estimate')}</button>${o?.names.length ? `<button class="grow pri" data-do="write">${t('Написать', 'Write')}</button>` : ''}${g.p != null ? `<a class="btn grow" href="${esc(buy(g))}" target="_blank" rel="noreferrer">${t('Купить', 'Buy')}</a>` : `<a class="btn grow" href="${esc(page(g))}" target="_blank" rel="noreferrer">${t('Открыть', 'Open')}</a>`}</div>` }
const head = g => { const d = deals[key(g)]; return `<div class="between"><a class="name" href="${esc(page(g))}" target="_blank" rel="noreferrer">${esc(title(g))}</a>${g.p != null ? `<span class="price">${num(g.p)} TON</span>` : `<span class="mut">${t('не продаётся', 'not for sale')}</span>`}</div>${d && d.status !== 'saved' ? `<p class="warn sm">${ST()[d.status]}</p>` : ''}${g.k?.includes('auction') ? `<p class="mut sm">${t('аукцион, текущая ставка', 'auction, current bid')}</p>` : ''}${attrs(g)}` }
const at = n => `<a href="https://t.me/${esc(n)}" target="_blank" rel="noreferrer">@${esc(n)}</a>`
function gift(g) {
  const o = owners[g.o], own = g.o === T.TELEGRAM ? `<span class="mut">${t('хранится в Telegram, владелец виден на странице подарка', 'kept in Telegram, the holder is shown on the gift page')}</span>` : !g.o ? 'Unknown' : !o ? `<button data-do="who" data-a="${esc(g.o)}">${t('Узнать username', 'Look up username')}</button>` : o.trader ? `<span class="mut">${t('торговец username, личный неизвестен', 'username trader, personal one unknown')}</span>` : o.names.length ? `<span>${o.names.slice(0, 3).map(at).join(', ')}${o.names.length > 3 ? ` <span class="mut">+${o.names.length - 3}</span>` : ''}</span>` : `<span class="mut">${o.total ? t('username продаются, личный неизвестен', 'usernames are for sale, personal one unknown') : t('username не найден', 'no username')}</span>`
  return `<article class="card" data-g="${esc(g.a)}">${head(g)}<div class="between"><span class="mut sm">${t('Владелец', 'Holder')}</span>${own}</div>${tools(g, o)}</article>`
}
/** One person with everything found on their wallet. */
function person([raw, list]) {
  const o = owners[raw], row = g => `<div class="item" data-g="${esc(g.a)}">${head(g)}${tools(g, o)}</div>`
  return `<article class="card"><div class="between"><h2>${o.names.slice(0, 3).map(at).join(', ')}${o.names.length > 3 ? ` <span class="mut">+${o.names.length - 3}</span>` : ''}</h2><span class="mut sm" style="white-space:nowrap">${t('подарков', 'gifts')}: ${num(list.length)}</span></div>${row(list[0])}${list.length > 1 ? `<details data-o="${esc(raw)}"><summary>${t('Ещё подарки', 'More gifts')}: ${num(list.length - 1)}</summary>${list.slice(1, 30).map(row).join('')}</details>` : ''}</article>`
}
const people = () => { const m = new Map(); for (const g of res.items) if (owners[g.o]?.names.length) m.has(g.o) ? m.get(g.o).push(g) : m.set(g.o, [g]); return [...m] }
const wallets = () => [...new Set(res.items.map(g => g.o))].filter(o => o && o !== T.TELEGRAM && !owners[o])
const field = (k, l, ph) => `<label>${l}<input name="${k}" id="f-${k}" list="l-${k}" placeholder="${ph}" autocomplete="off" autocorrect="off" value="${esc(f[k])}"></label><datalist id="l-${k}"></datalist>`
const number = (k, l) => `<label>${l}<input name="${k}" id="f-${k}" type="number" inputmode="decimal" min="0" step="any" value="${esc(f[k])}"></label>`
const VIEWS = {
  find: () => `<h1>${t('Найти NFT', 'Find an NFT')}</h1>${!standalone() && /iPhone|iPad/.test(navigator.userAgent) && !get('tip', false) ? `<div class="card"><h2>${t('Поставьте приложение на iPhone', 'Install on your iPhone')}</h2><ol><li>${t('Нажмите «Поделиться» в Safari.', 'Tap Share in Safari.')}</li><li>${t('Выберите «На экран “Домой”», затем «Добавить».', 'Choose Add to Home Screen, then Add.')}</li><li>${t('Открывайте программу со значка.', 'Open the program from its icon.')}</li></ol><button data-do="tip">${t('Понятно', 'Got it')}</button></div>` : ''}
  <form class="card" id="search"><label>${t('Коллекции', 'Collections')}<button type="button" id="f-cols" class="pickbtn" data-do="cols"><span>${esc(cols(f.collections) || t('Выберите', 'Choose'))}</span><span class="mut">›</span></button></label><div class="two">${field('model', t('Модель', 'Model'), t('Любая', 'Any'))}${field('backdrop', t('Фон', 'Backdrop'), t('Любой', 'Any'))}${field('symbol', t('Узор', 'Symbol'), t('Любой', 'Any'))}${number('max', t('Цена до, TON', 'Price up to, TON'))}${number('from', t('Номер от', 'Number from'))}${number('to', t('Номер до', 'Number to'))}</div>
  <label class="check"><input type="checkbox" name="sale" id="f-sale" ${f.sale ? 'checked' : ''}>${t('Только на продаже', 'For sale only')}</label><div class="row"><button class="pri grow" id="go">${t('Найти', 'Find')}</button><button type="button" class="grow" data-do="watch">${t('Отслеживать', 'Watch')}</button><button type="button" data-do="reset">${t('Сбросить', 'Reset')}</button></div><div id="state"></div></form><section id="results" style="display:grid;gap:12px"></section>`,
  watch: () => `<h1>${t('Отслеживаю', 'Watching')}</h1><p class="mut">${t('Проверка идёт, пока приложение открыто, и сразу при запуске.', 'Checks run while the app is open, and right after it starts.')}</p>${news.length ? `<div class="card"><div class="between"><h2>${t('Новое', 'New')}</h2><button data-do="news">${t('Очистить', 'Clear')}</button></div>${news.slice(0, 40).map(n => `<div class="between"><div><a class="name" href="${esc(page(n.g))}" target="_blank" rel="noreferrer">${esc(title(n.g))}</a><p class="mut sm">${esc(n.w)}, ${when(n.t)}</p></div><div style="text-align:right"><span class="price">${num(n.g.p)} TON</span>${n.was ? `<p class="ok sm">${t('было', 'was')} ${num(n.was)}</p>` : ''}</div></div>`).join('')}</div>` : ''}
  ${watches.length ? watches.map(w => `<article class="card" data-w="${w.id}"><div class="between"><h2>${esc(desc(w.f))}</h2><input type="checkbox" class="toggle" style="width:24px;height:24px" data-do="toggle" aria-label="${t('Включено', 'On')}" ${w.on ? 'checked' : ''}></div><p class="mut sm">${w.busy ? t('проверяю…', 'checking…') : w.at ? `${t('Проверено', 'Checked')} ${when(w.at)}, ${t('на продаже', 'for sale')}: ${num(w.found)}` : t('ещё не проверялось', 'not checked yet')}</p>${w.err ? `<p class="warn sm">${esc(w.err)}</p>` : ''}<label>${t('Проверять', 'Check')}<select data-do="every">${opt(EVERY(), w.min)}</select></label><div class="row"><button class="grow" data-do="open">${t('Открыть в поиске', 'Open in search')}</button><button class="grow" data-do="check" ${w.busy ? 'disabled' : ''}>${t('Проверить', 'Check now')}</button><button class="bad" data-do="unwatch">${t('Удалить', 'Delete')}</button></div></article>`).join('') : `<div class="card"><p>${t('Задайте параметры в поиске и нажмите «Отслеживать».', 'Set parameters in the search and press “Watch”.')}</p></div>`}`,
  deals: () => { const own = dealTab === 'own', all = Object.values(deals).sort((a, b) => b.t - a.t), has = d => ['bought', 'sold'].includes(d.status), x = all.filter(d => has(d) === own), b = all.filter(d => d.status === 'bought'), v = b.filter(d => d.value), p = v.filter(d => d.paid)
    return `<h1>${t('Сделки', 'Deals')}</h1><div class="row"><button class="grow ${own ? '' : 'pri'}" data-do="talk" aria-pressed="${!own}">${t('Переговоры', 'Negotiations')}</button><button class="grow ${own ? 'pri' : ''}" data-do="own" aria-pressed="${own}">${t('Мои подарки', 'My gifts')}</button></div>${own && v.length ? `<div class="card at"><div><span>${t('Подарков', 'Gifts')}</span>${b.length}</div><div><span>${t('Стоят примерно', 'Worth about')}</span>${num(v.reduce((a, d) => a + d.value, 0))} TON</div><div><span>${t('Разница', 'Change')}</span>${p.length ? num(p.reduce((a, d) => a + d.value - d.paid, 0)) + ' TON' : '—'}</div></div>` : ''}
    ${x.length ? x.map(d => `<article class="card" data-d="${esc(key(d.g))}"><div class="between"><a class="name" href="${esc(page(d.g))}" target="_blank" rel="noreferrer">${esc(title(d.g))}</a><span class="price">${d.g.p != null ? num(d.g.p) + ' TON' : ''}</span></div>${attrs(d.g)}${d.seller ? `<p><a href="https://t.me/${esc(d.seller)}" target="_blank" rel="noreferrer">@${esc(d.seller)}</a></p>` : ''}${own && d.value ? `<p>${t('Стоит примерно', 'Worth about')} ${num(d.value)} TON</p>` : ''}<label>${t('Статус', 'Status')}<select data-do="status">${opt(Object.entries(ST()), d.status)}</select></label>${own ? `<label>${t('Куплен за, TON', 'Paid, TON')}<input type="number" inputmode="decimal" min="0" step="any" data-do="paid" value="${esc(d.paid ?? '')}"></label>` : ''}<label>${t('Заметка', 'Note')}<input data-do="note" value="${esc(d.note || '')}"></label><div class="row"><button class="grow" data-do="look">${t('Осмотр', 'View')}</button><button class="grow" data-do="value">${t('Оценить', 'Estimate')}</button>${own ? '' : `<a class="btn grow" href="${esc(buy(d.g))}" target="_blank" rel="noreferrer">${t('Купить', 'Buy')}</a>`}<button class="bad" data-do="drop">${t('Удалить', 'Delete')}</button></div></article>`).join('') : `<div class="card"><p>${own ? t('Отметьте сделку как «куплен», и подарок появится здесь.', 'Mark a deal as “bought” and the gift appears here.') : t('Нажмите звезду у подарка в поиске, и он появится здесь.', 'Press the star beside a found gift and it appears here.')}</p></div>`}` },
  more: () => `<h1>${t('Ещё', 'More')}</h1><div class="card"><label>${t('Язык', 'Language')}<select data-do="lang">${opt([['ru', 'Русский'], ['en', 'English']], lang)}</select></label></div><div class="card"><h2>${t('Копия данных', 'Backup')}</h2><p class="mut">${t('Сделки и отслеживание хранятся только на этом iPhone. Если удалить значок, они пропадут.', 'Deals and watches are kept only on this iPhone. Removing the icon deletes them.')}</p><div class="row"><button class="grow" data-do="export">${t('Сохранить копию', 'Save a backup')}</button><button class="grow" data-do="import">${t('Загрузить копию', 'Load a backup')}</button></div><input type="file" id="file" accept="application/json,.json" hidden></div><div class="card"><button data-do="forget">${t('Очистить прочитанные коллекции', 'Clear saved collections')}</button><button class="bad" data-do="erase">${t('Удалить сделки и отслеживание', 'Delete deals and watches')}</button></div>
  <div class="card mut sm"><p>${t('Данные берутся из открытого блокчейна TON через Toncenter. Видны подарки, выведенные в TON. Подарки, которые продают внутри Telegram, есть только в программе для компьютера.', 'Data comes from the public TON blockchain through Toncenter. It covers gifts moved to TON. Gifts sold inside Telegram are available only in the computer program.')}</p><p>${t('Приложение не знает ваш аккаунт, никому не пишет и ничего не покупает само. Перед покупкой сверяйте подарок и цену на площадке.', 'The app does not know your account, writes to nobody and buys nothing by itself. Check the gift and the price on the market before buying.')}</p><p>Telegram Finder iPhone 1.3</p></div>`,
}
const ICON = { find: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>', watch: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>', deals: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9Z"/>', more: '<path d="M4 6h16M4 12h16M4 18h16"/>' }
const standalone = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches
function bar() { const unread = news.filter(n => !n.read).length, L = { find: t('Найти', 'Find'), watch: t('Отслеживаю', 'Watching'), deals: t('Сделки', 'Deals'), more: t('Ещё', 'More') }; $('#tabs').innerHTML = Object.keys(L).map(k => `<button data-tab="${k}"${tab === k ? ' aria-current="page"' : ''}><svg viewBox="0 0 24 24">${ICON[k]}</svg>${k === 'watch' && unread ? `<i>${unread}</i>` : ''}${L[k]}</button>`).join('') }
function draw(top) { document.documentElement.lang = lang; const y = $('#main').scrollTop; $('#main').innerHTML = VIEWS[tab](); if (tab === 'find') { state(); results() } if (tab === 'watch' && news.some(n => !n.read)) { news.forEach(n => n.read = true); put('news', news) } bar(); $('#main').scrollTop = top ? 0 : y }
function state() {
  const e = $('#state'); if (!e) return
  $('#go').disabled = !!job
  e.innerHTML = job ? `<div style="display:grid;gap:8px"><p>${job.step === 'names' ? t('Ищу username владельцев…', 'Looking up usernames…') : job.step === 'prices' ? t('Проверяю цены…', 'Checking prices…') : t('Читаю TON…', 'Reading TON…')}${job.count ? ` ${num(job.count)}` : ''}</p>${job.of > 1 && job.step !== 'names' ? `<p class="mut sm">${t('Коллекция', 'Collection')} ${job.i} ${t('из', 'of')} ${job.of}: ${esc(job.name)}</p>` : ''}<progress ${job.part == null ? '' : `value="${job.part}"`}></progress>${job.quick ? `<p class="mut sm">${t('Результаты появляются по ходу поиска. Не закрывайте приложение.', 'Results appear as the search goes on. Keep the app open.')}</p>` : job.long ? `<p class="mut sm">${t('Первый раз коллекция читается целиком, это до нескольких минут. Не закрывайте приложение: если прервать, оно продолжит с того же места.', 'The first time the whole collection is read, which can take minutes. Keep the app open: if interrupted, it continues from the same place.')}</p>` : ''}<button type="button" data-do="stop">${t('Остановить', 'Stop')}</button></div>` : res?.partial ? `<p class="warn">${res.quick ? t('Прочитаны самые свежие изменения каждой коллекции. Нажмите «Найти» ещё раз, чтобы прочитать следующую часть.', 'The freshest changes of every collection were read. Press “Find” again to read the next part.') : t('Прочитано не всё. Нажмите «Найти», чтобы продолжить.', 'Not everything was read. Press “Find” to continue.')}</p>` : ''
}
function results() {
  const e = $('#results'); if (!e) return
  for (const [k, v] of [['model', res?.models], ['backdrop', Object.keys(HEX).sort()], ['symbol', res?.symbols]]) $('#l-' + k).innerHTML = [...(v || [])].sort().map(x => `<option value="${esc(x)}">`).join('')
  if (!res) return void (e.innerHTML = '')
  const open = new Set([...e.querySelectorAll('details[open]')].map(d => d.dataset.o)), who = people(), left = wallets().length, all = view === 'people' ? who : res.items
  const none = view === 'people' && res.items.length ? (job || left ? '' : `<div class="card"><p>${t('Ни у кого из владельцев нет username в TON. Откройте «Все подарки»: купить можно и без переписки.', 'None of the holders has a username on TON. Open “All gifts”: you can buy without writing.')}</p></div>`) : res.partial || job ? '' : `<div class="card"><p>${t('Таких подарков в TON нет. Возможно, они внутри Telegram. Нажмите «Отслеживать», чтобы узнать, когда появятся.', 'No such gifts on TON. They may be inside Telegram. Press “Watch” to hear when one appears.')}</p></div>`
  e.innerHTML = `<div class="two"><button class="${view === 'people' ? 'pri' : ''}" data-do="people" aria-pressed="${view === 'people'}">${t('Люди', 'People')}: ${num(who.length)}</button><button class="${view === 'gifts' ? 'pri' : ''}" data-do="gifts" aria-pressed="${view === 'gifts'}">${t('Все подарки', 'All gifts')}: ${num(res.items.length)}</button></div>${view === 'people' ? `<p class="mut sm">${t('Владельцы, у которых есть username, сначала с дешёвыми подарками.', 'Holders with a username, the cheapest gifts first.')}</p>` : ''}`
    + (all.length ? all.slice(0, shown).map(view === 'people' ? person : gift).join('') + (all.length > shown ? `<button data-do="more">${t('Показать ещё', 'Show more')}</button>` : '') : none) + (!job && left ? `<button data-do="names">${t('Искать username дальше, осталось кошельков', 'Look up more usernames, wallets left')}: ${num(left)}</button>` : '')
  for (const d of e.querySelectorAll('details')) d.open = open.has(d.dataset.o)
}
const sheet = html => { const d = $('#sheet'); d.innerHTML = html; if (!d.open) d.showModal(); return d }

// actions
async function names(signal, on) {
  const todo = wallets().slice(0, WALLETS)
  for (let i = 0; i < todo.length; i += 50) { Object.assign(owners, await T.owners(todo.slice(i, i + 50), signal)); on(Math.min(1, (i + 50) / todo.length)) }
}
async function run(work) {
  const stop = new AbortController(); job = { stop, step: 'read' }; state(); results()
  let lock; try { lock = await navigator.wakeLock?.request('screen') } catch { /* the screen may turn off */ }
  const set = x => { Object.assign(job, x); state() }
  try { await work(stop.signal, set) } catch (e) { if (res) res.partial ||= job.step !== 'names'; if (!(e instanceof T.Stopped)) toast(fail(e)) }
  lock?.release?.().catch(() => 0); job = undefined; state(); results()
}
const lookup = (signal, set) => (set({ step: 'names', part: 0, count: 0 }), names(signal, part => { set({ part }); results() }))
function add(r) { res.items = [...res.items, ...r.items].sort(T.order); for (const k of ['models', 'symbols']) res[k] = [...new Set([...res[k], ...r[k]])] }
function search() {
  if (!f.collections.length || job) return !job && toast(t('Выберите коллекции', 'Choose collections'))
  const q = query(f), list = f.collections, quick = list.length > MANY
  res = { items: [], models: [], symbols: [], partial: false, quick }; shown = 50
  return run(async (signal, set) => {
    let failed = 0
    for (const [i, slug] of list.entries()) {
      set({ step: 'read', part: null, count: 0, i: i + 1, of: list.length, name: KNOWN[slug][0], quick, long: !(await T.coll(slug)).complete && !(q.to && q.to - (q.from || 1) < 2000) })
      let end
      try { res.partial = await T.update(slug, q, KNOWN[slug][1], (step, part, count) => set({ step, part, count }), signal, quick ? 1 : undefined) || res.partial; failed = 0 }
      catch (e) { end = e; res.partial = true }
      add(await T.find(slug, q)); results()
      if (end && (end instanceof T.Stopped || list.length === 1 || ++failed > 2)) throw end
      if (wallets().length >= 50) await lookup(signal, set)
    }
    await lookup(signal, set)
  })
}
function choose() {
  const on = new Set(f.collections), all = list()
  const d = sheet(`<div><h2>${t('Коллекции', 'Collections')}</h2><input type="search" id="c-find" placeholder="${t('Найти коллекцию', 'Find a collection')}" autocomplete="off" autocorrect="off"><div class="two"><button id="c-all">${t('Выбрать все', 'Select all')}</button><button id="c-none">${t('Снять все', 'Clear')}</button></div><div id="c-list">${all.map(([k, n]) => `<label class="check" data-n="${esc(n.toLowerCase())}"><input type="checkbox" value="${esc(k)}" ${on.has(k) ? 'checked' : ''}>${esc(n)}</label>`).join('')}</div><p class="mut sm" id="c-note"></p><button class="pri" id="c-ok"></button></div>`)
  const boxes = [...d.querySelectorAll('#c-list input')], note = () => { $('#c-ok').textContent = `${t('Готово, выбрано', 'Done, selected')}: ${on.size}`; $('#c-note').textContent = on.size > MANY ? t(`Больше ${MANY} коллекций: за один поиск читаются самые свежие изменения каждой, до 1000 подарков. Это примерно ${Math.ceil(on.size * .65)} МБ и ${Math.ceil(on.size / 20)}–${Math.ceil(on.size / 10)} мин. Лучше по Wi‑Fi.`, `More than ${MANY} collections: one search reads the freshest changes of each, up to 1000 gifts. That is about ${Math.ceil(on.size * .65)} MB and ${Math.ceil(on.size / 20)}–${Math.ceil(on.size / 10)} min. Wi‑Fi is better.`) : on.size > 1 ? t('Коллекции читаются по очереди, большие в первый раз по несколько минут.', 'Collections are read one after another, large ones take minutes the first time.') : '' }
  const mark = (b, v) => { b.checked = v; v ? on.add(b.value) : on.delete(b.value) }
  $('#c-list').onchange = e => { mark(e.target, e.target.checked); note() }
  $('#c-find').oninput = e => { const x = e.target.value.trim().toLowerCase(); for (const l of $('#c-list').children) l.hidden = !l.dataset.n.includes(x) }
  $('#c-all').onclick = () => { boxes.filter(b => !b.parentNode.hidden).forEach(b => mark(b, true)); note() }
  $('#c-none').onclick = () => { boxes.forEach(b => mark(b, false)); note() }
  $('#c-ok').onclick = () => { const next = all.map(x => x[0]).filter(k => on.has(k)); if (String(next) !== String(f.collections)) { f.collections = next; f.model = f.symbol = ''; put('filter', f); res = undefined } d.close(); draw() }
  note()
}
const saveDeal = (g, p = {}) => { const k = key(g); deals[k] = { note: '', ...deals[k], g: deals[k]?.g || { a: g.a, c: g.c, n: g.n, m: g.m, b: g.b, s: g.s, p: g.p, k: g.k }, t: Date.now(), status: 'saved', ...(deals[k] && { status: deals[k].status }), ...p }; put('deals', deals) }
const SC = () => ({ collection: t('Вся коллекция', 'Whole collection'), model: t('Та же модель', 'Same model'), backdrop: t('Тот же фон', 'Same backdrop'), both: t('Та же модель и фон', 'Same model and backdrop') })
async function estimate(g) {
  const e = await T.estimate(g), off = e.value && g.p ? Math.round((g.p / e.value - 1) * 100) : null
  sheet(`<div><h2>${esc(title(g))}</h2>${e.rows.map(r => `<div class="between"><div>${SC()[r.scope]}<p class="mut sm">${t('на продаже', 'for sale')} ${num(r.count)}</p></div><div style="text-align:right"><b>${num(r.price)} TON</b><p class="mut sm">#${r.number}</p></div></div>`).join('')}${e.value ? `<p>${t('Ориентир', 'Reference')}: <b>${num(e.value)} TON</b>${off == null ? '' : `. ${t('Этот подарок', 'This gift')}: <span class="${off > 5 ? 'warn' : off < -5 ? 'ok' : ''}">${off > 5 ? t(`дороже на ${off}%`, `${off}% above`) : off < -5 ? t(`дешевле на ${-off}%`, `${-off}% below`) : t('примерно по рынку', 'about the market')}</span>`}</p>` : `<p>${t('Свежих цен похожих подарков мало. Найдите эту коллекцию без ограничения цены и повторите.', 'Too few fresh prices of similar gifts. Search this collection without a price limit and try again.')}</p>`}<p class="mut sm">${t('Это самые низкие цены объявлений за последние 24 часа, а не цены сделок. Ориентир берётся из групп, где 10 подарков и больше.', 'These are the lowest asking prices of the last 24 hours, not prices of sales. The reference uses groups of 10 or more.')}</p><button data-do="close">${t('Закрыть', 'Close')}</button></div>`)
  return e.value
}
function look(x) {
  const inDeals = !!x.g, g = inDeals ? x.g : x, all = inDeals ? [g] : view === 'people' ? people().flatMap(x => x[1]) : res.items, i = all.indexOf(g)
  const d = sheet(`<div><div class="between"><h2>${esc(title(g))}</h2>${g.p != null ? `<span class="price">${num(g.p)} TON</span>` : ''}</div><div class="pic"><p class="mut">${t('Загружаю изображение…', 'Loading the picture…')}</p><img alt="${esc(title(g))}" referrerpolicy="no-referrer"></div>${attrs(g)}
  <div class="row">${all.length > 1 ? `<button data-do="prev" aria-label="${t('Предыдущий', 'Previous')}" ${i ? '' : 'disabled'}>‹</button>` : ''}<a class="btn grow" href="${esc(page(g))}" target="_blank" rel="noreferrer">${t('Анимация в Telegram', 'Animation in Telegram')}</a>${all.length > 1 ? `<button data-do="next" aria-label="${t('Следующий', 'Next')}" ${i < all.length - 1 ? '' : 'disabled'}>›</button>` : ''}</div><button data-do="close">${t('Закрыть', 'Close')}</button></div>`)
  const img = d.querySelector('img'), note = d.querySelector('.pic p')
  img.onload = () => { note.remove(); img.style.opacity = 1 }
  img.onerror = () => { img.remove(); note.textContent = t('Изображение не загрузилось. Откройте подарок в Telegram.', 'The picture did not load. Open the gift in Telegram.') }
  img.src = `https://nft.fragment.com/gift/${g.c}-${g.n}.webp`
  DO.prev = () => look(all[i - 1]); DO.next = () => look(all[i + 1])
}
function write(g, names) {
  const d = sheet(`<form><h2>${t('Написать владельцу', 'Write to the holder')}</h2>${names.length > 1 ? `<label>Username<select id="w-name">${opt(names.map(n => [n, '@' + n]))}</select></label>` : `<p>@${esc(names[0])}</p>`}<label>${t('Сообщение', 'Message')}<textarea id="w-text">${esc(t(`Здравствуйте! Хочу купить ваш подарок ${title(g)}. Продаёте?`, `Hello! I would like to buy your gift ${title(g)}. Is it for sale?`))}</textarea></label><p class="mut sm">${t('Откроется чат в Telegram. Отправите сообщение вы сами.', 'A Telegram chat opens. You send the message yourself.')} ${t('Username привязан к кошельку владельца, но TON не знает, включён ли он в Telegram. Если чат не открылся, выберите другой username или покупайте на площадке.', 'The username belongs to the holder’s wallet, but TON does not know if it is in use in Telegram. If no chat opens, choose another one or buy on the market.')}</p><div class="row"><button type="button" class="grow" data-do="close">${t('Отмена', 'Cancel')}</button><a class="btn pri grow" id="w-go" target="_blank" rel="noreferrer">${t('Открыть чат', 'Open chat')}</a></div></form>`)
  const name = () => $('#w-name')?.value || names[0], link = () => { $('#w-go').href = `https://t.me/${encodeURIComponent(name())}?text=${encodeURIComponent($('#w-text').value)}` }
  link(); d.querySelector('form').oninput = link; $('#w-go').onclick = () => { saveDeal(g, { status: 'written', seller: name() }); setTimeout(() => { d.close(); results() }, 50) }
}
const ask = (text, action, yes) => { sheet(`<div><h2>${esc(text)}</h2><div class="row"><button class="grow" data-do="close">${t('Отмена', 'Cancel')}</button><button class="grow bad" id="yes">${action}</button></div></div>`); $('#yes').onclick = () => { $('#sheet').close(); yes() } }

// watching
let checking = false
async function check(w) {
  w.busy = true; if (tab === 'watch') draw()
  try {
    const q = query({ ...w.f, sale: true }), items = [], old = w.seen
    for (const slug of w.f.collections) { if (await T.update(slug, q, KNOWN[slug][1], () => 0)) throw Error('http'); items.push(...(await T.find(slug, q)).items) }
    if (!watches.includes(w)) return
    if (old) for (const g of items) { const was = old[key(g)]; if (was === undefined || g.p < was * .98) news.unshift({ g: { a: g.a, c: g.c, n: g.n, p: g.p, k: g.k }, w: desc(w.f), t: Date.now(), was: was ?? null }) }
    w.seen = { ...old, ...Object.fromEntries(items.map(g => [key(g), g.p])) }; w.found = items.length; w.err = ''; news = news.slice(0, 200); put('news', news)
  } catch (e) { w.err = fail(e) }
  finally { w.busy = false; w.at = Date.now(); put('watches', watches.map(({ busy, ...x }) => x)); if (tab === 'watch') draw(); bar() }
}
async function tick() {
  if (checking || job || document.hidden) return
  checking = true
  try { for (const w of [...watches]) if (w.on && Date.now() - (w.at || 0) > w.min * 6e4 && !job) await check(w) } finally { checking = false }
}

const DO = {
  cols() { if (!job) choose() }, people() { view = 'people'; put('view', view); shown = 50; results() }, gifts() { view = 'gifts'; put('view', view); shown = 50; results() }, names() { if (!job) run(lookup) },
  tip() { put('tip', true); draw() }, stop() { job?.stop.abort() }, reset() { if (job) return; f = { ...blank }; put('filter', f); res = undefined; draw(true) }, more() { shown += 50; results() }, close() { $('#sheet').close() },
  who: async (g, b) => { b.disabled = true; b.textContent = t('Ищу…', 'Searching…'); try { Object.assign(owners, await T.owners([b.dataset.a])) } catch (e) { toast(fail(e)) } results() },
  star(g) { const d = deals[key(g)]; if (!d) saveDeal(g); else if (d.status === 'saved' && !d.note) { delete deals[key(g)]; put('deals', deals) } else return toast(t('Подарок в «Сделках»', 'The gift is in Deals')); results() },
  look, estimate, write(g) { write(g, owners[g.o].names) },
  watch() { if (!f.collections.length) return toast(t('Выберите коллекции', 'Choose collections')); if (f.collections.length > MANY) return toast(t(`Отслеживать можно до ${MANY} коллекций сразу`, `Up to ${MANY} collections can be watched at once`)); watches.push({ id: Date.now(), f: { ...f }, min: 15, on: true }); put('watches', watches); tab = 'watch'; draw(true); tick() },
  news() { news = []; put('news', news); draw() },
  toggle(w, e) { w.on = e.checked; put('watches', watches); tick() }, every(w, e) { w.min = +e.value; put('watches', watches) }, open(w) { if (job) return toast(t('Дождитесь конца поиска', 'Wait until the search ends')); f = norm(w.f); put('filter', f); res = undefined; tab = 'find'; draw(true) }, check(w) { if (!checking) { checking = true; check(w).finally(() => { checking = false }) } else toast(t('Идёт другая проверка', 'Another check is running')) },
  unwatch(w) { ask(t('Перестать отслеживать?', 'Stop watching?'), t('Удалить', 'Delete'), () => { watches = watches.filter(x => x !== w); put('watches', watches); draw() }) },
  talk() { dealTab = 'talk'; draw() }, own() { dealTab = 'own'; draw() }, status(d, e) { d.status = e.value; put('deals', deals); draw() }, paid(d, e) { d.paid = +e.value || null; put('deals', deals) }, note(d, e) { d.note = e.value.slice(0, 2000); put('deals', deals) },
  value: async d => { const v = await estimate(d.g); if (v) { d.value = v; put('deals', deals); draw() } }, drop(d) { ask(`${t('Удалить сделку', 'Delete the deal')} ${title(d.g)}?`, t('Удалить', 'Delete'), () => { delete deals[key(d.g)]; put('deals', deals); draw() }) },
  lang(_, e) { lang = e.value; put('lang', lang); draw() },
  export: async () => { const file = new File([JSON.stringify({ app: 'telegram-finder-iphone', deals, watches: watches.map(({ busy, ...x }) => x) })], 'telegram-finder-copy.json', { type: 'application/json' }); if (navigator.canShare?.({ files: [file] })) return navigator.share({ files: [file] }).catch(() => 0); const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: file.name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000) },
  import() { const i = $('#file'); i.onchange = async () => { try { const x = JSON.parse(await i.files[0].text()); if (x.app !== 'telegram-finder-iphone') throw 0; const okG = g => g && KNOWN[g.c] && Number.isInteger(g.n) && /^-?\d:[0-9A-F]{64}$/.test(g.a), okD = Object.values(x.deals || {}).filter(d => okG(d.g) && ST()[d.status] && (!d.seller || /^\w{4,32}$/.test(d.seller))), okW = (x.watches || []).filter(w => w.f && Number(w.id) && Number(w.min)).map(w => w.f.collections ? { ...w, f: norm(w.f) } : { ...w, f: norm(w.f), seen: undefined }).filter(w => w.f.collections.length); for (const d of okD) deals[key(d.g)] ??= d; for (const w of okW) if (!watches.some(y => y.id === w.id)) watches.push(w); put('deals', deals); put('watches', watches); toast(t('Копия загружена', 'Backup loaded')); draw() } catch { toast(t('Это не копия Telegram Finder', 'This is not a Telegram Finder backup')) } }; i.click() },
  forget() { ask(t('Очистить прочитанные коллекции? Следующий поиск прочитает их заново.', 'Clear saved collections? The next search reads them again.'), t('Очистить', 'Clear'), async () => { if (job || checking) return toast(t('Дождитесь конца поиска', 'Wait until the search ends')); await T.clear(); res = undefined; toast(t('Готово', 'Done')) }) },
  erase() { ask(t('Удалить все сделки и отслеживание?', 'Delete all deals and watches?'), t('Удалить', 'Delete'), () => { deals = {}; watches = []; news = []; put('deals', deals); put('watches', watches); put('news', news); draw() }) },
}
function act(e) {
  const b = e.target.closest('[data-do]'); if (!b) return
  const field = b.matches('select,input'); if (field !== (e.type === 'change')) return
  const x = b.closest('[data-g],[data-w],[data-d]')?.dataset || {}, on = x.g ? res?.items.find(g => g.a === x.g) : x.w ? watches.find(w => w.id === +x.w) : x.d ? deals[x.d] : undefined
  DO[b.dataset.do]?.(on, b)
}
document.addEventListener('click', act); document.addEventListener('change', act)
$('#tabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) { const same = tab === b.dataset.tab; tab = b.dataset.tab; same ? $('#main').scrollTo({ top: 0, behavior: 'smooth' }) : draw(true) } })
$('#main').addEventListener('input', e => { if (e.target.form?.id === 'search') { f[e.target.name] = e.target.type === 'checkbox' ? e.target.checked : e.target.value; put('filter', f) } })
document.addEventListener('submit', e => { e.preventDefault(); if (e.target.id === 'search') { document.activeElement?.blur(); search() } })
$('#sheet').addEventListener('click', e => { if (e.target.id === 'sheet') e.target.close() })
draw(true); if (f.collections.length) (async () => { const q = query(f), old = { items: [], models: [], symbols: [], partial: false }, keep = f.collections; for (const slug of keep) { const r = await T.find(slug, q); if (job || res || f.collections !== keep) return; old.items.push(...r.items); old.models.push(...r.models); old.symbols.push(...r.symbols) } if (old.items.length) { old.items.sort(T.order); res = old; results() } })().catch(() => 0)
setInterval(tick, 20000); document.addEventListener('visibilitychange', tick); setTimeout(tick, 1500)
navigator.storage?.persist?.().catch(() => 0); if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => 0)
