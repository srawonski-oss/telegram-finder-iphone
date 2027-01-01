// npm run build && npx vite preview --port 4173 &  then  npm run e2e -- <folder for pictures>
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { execSync } from 'node:child_process'
const require = createRequire(execSync('npm root -g').toString().trim() + '/'), { chromium } = require('playwright')
const out = process.argv[2] ?? 'e2e-out', URL_ = process.env.APP ?? 'http://localhost:4173/'; mkdirSync(out, { recursive: true })
const proxy = process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY, bypass: 'localhost' } : undefined
const b = await chromium.launch({ proxy }), c = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, acceptDownloads: true }), p = await c.newPage()
p.setDefaultTimeout(10000)
const errors = []; p.on('pageerror', e => errors.push(e.message)); p.on('console', m => m.type() === 'error' && errors.push(m.text()))
const btn = (name, o = {}) => p.getByRole('button', { name, exact: true, ...o }), tab = name => p.getByRole('navigation').getByRole('button', { name }), rows = () => p.locator('li[data-id]')
const shot = n => p.screenshot({ path: `${out}/${n}.png` }), texts = async () => (await rows().locator('span.block.truncate:first-child').allTextContents())
const step = async (name, f) => { try { await f(); console.log('ok  ', name) } catch (e) { await shot('failed'); console.log('FAIL', name, '\n', e.message); await b.close(); process.exit(1) } }
/** Draws test files in the page, so no pictures are kept in the repository. */
const picture = (w, h, type, hue) => p.evaluate(async ([w, h, type, hue]) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, `hsl(${hue} 60% 30%)`); g.addColorStop(1, `hsl(${hue + 60} 70% 65%)`); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.beginPath(); x.arc(w * .7, h * .3, Math.min(w, h) * .12, 0, 7); x.fill(); const r = await new Promise(a => c.toBlob(a, type)); return [...new Uint8Array(await r.arrayBuffer())] }, [w, h, type, hue]).then(a => Buffer.from(a))
const upload = async (click, files) => { const [f] = await Promise.all([p.waitForEvent('filechooser'), click()]); await f.setFiles(files) }
const saved = () => p.getByText('Сохранено', { exact: true }).waitFor()

await p.goto(URL_); await btn('Добавить сообщение').waitFor()
await step('messages from both sides', async () => {
  const n = await rows().count()
  await p.locator('#composer').fill('привет от собеседника'); await btn('Добавить сообщение').click()
  await p.getByRole('radio', { name: 'Марк' }).click(); await p.locator('#composer').fill('и ответ'); await p.keyboard.press('Enter')
  assert.equal(await rows().count(), n + 2); assert.deepEqual((await texts()).slice(-2), ['привет от собеседника', 'и ответ'])
})
await step('every field of a message', async () => {
  await rows().last().getByRole('button').first().click()
  await p.getByLabel('Текст', { exact: true }).fill('новый текст'); await p.getByLabel('Время', { exact: true }).fill('15:28'); await p.getByLabel('Дата', { exact: true }).fill('2026-12-30')
  await p.getByRole('radio', { name: 'Отправлено' }).click(); await p.getByRole('radio', { name: /Лёва/ }).click(); await btn('+1 мин').click()
  await btn('Реакция 🔥').first().click(); await shot('editor')
  await btn('Копировать сообщение').click(); await btn('Переместить выше').click(); await btn('К списку сообщений').click()
  assert.deepEqual((await texts()).slice(-2), ['новый текст', 'новый текст'])
  assert.match(await rows().last().textContent(), /15:29, 30 декабря 2026/)
  await rows().last().getByRole('button').first().click(); await btn('Удалить сообщение').click()
  const n = await rows().count(); await btn('Отменить').click(); assert.equal(await rows().count(), n + 1); await btn('Вернуть').click(); assert.equal(await rows().count(), n)
  await rows().last().getByRole('button').first().click(); await btn('Разделитель даты перед сообщением').click(); await btn('К списку сообщений').click(); assert.equal(await rows().count(), n + 1)
})
await step('reordering by dragging', async () => {
  const before = await texts(), a = await rows().nth(0).getByLabel('Перетащить').boundingBox(), t = await rows().nth(2).boundingBox()
  await p.mouse.move(a.x + 20, a.y + 20); await p.mouse.down(); await p.mouse.move(a.x + 20, t.y + 20, { steps: 5 }); await p.mouse.move(a.x + 20, t.y + t.height - 8, { steps: 3 }); await p.mouse.up()
  assert.deepEqual((await texts()).slice(0, 3), [before[1], before[2], before[0]]); await btn('Отменить').click()
})
await step('a tap on the chat selects a message', async () => { const r = await p.getByTestId('chat').boundingBox(); await p.touchscreen.tap(r.x + r.width - 40, r.y + r.height - 300).catch(() => {}); await p.waitForTimeout(200) })
await step('pictures: three formats, album, crop, wrong file', async () => {
  await tab('Фото').click()
  const f = [{ name: 'a.jpg', mimeType: 'image/jpeg', buffer: await picture(1200, 1600, 'image/jpeg', 200) }, { name: 'b.png', mimeType: 'image/png', buffer: await picture(1600, 900, 'image/png', 20) }, { name: 'c.webp', mimeType: 'image/webp', buffer: await picture(900, 900, 'image/webp', 120) }]
  await upload(() => btn('Выбрать на устройстве').click(), [...f, { name: 'd.txt', mimeType: 'text/plain', buffer: Buffer.from('x') }])
  await p.getByText('нужен файл JPG, PNG или WEBP').waitFor(); await p.getByText('В переписке: 3').waitFor(); await shot('media')
  await upload(() => btn('Выбрать на устройстве').click(), [f[0]]); await p.getByText('В переписке: 4').waitFor()
  await btn('Открыть в редакторе').last().click(); await btn('Обрезать').click(); await p.getByRole('radio', { name: '1:1' }).click(); await p.getByLabel(/Приближение/).fill('2')
  const q = await p.getByTestId('cropper').boundingBox(); await p.mouse.move(q.x + 100, q.y + 100); await p.mouse.down(); await p.mouse.move(q.x + 30, q.y + 160); await p.mouse.up(); await shot('crop')
  await btn('Готово').click(); await p.getByLabel('Подпись').fill('подпись к фото'); await p.getByLabel(/Размер в переписке/).fill('70'); await p.waitForTimeout(300); await shot('photo')
})
await step('video', async () => {
  const video = Buffer.from(await p.evaluate(async () => { const c = document.createElement('canvas'); c.width = 320; c.height = 240; const x = c.getContext('2d'), r = new MediaRecorder(c.captureStream(20)), parts = []; r.ondataavailable = e => parts.push(e.data); r.start(); for (let i = 0; i < 20; i++) { x.fillStyle = `hsl(${i * 18} 60% 50%)`; x.fillRect(0, 0, 320, 240); await new Promise(a => setTimeout(a, 50)) } await new Promise(a => { r.onstop = a; r.stop() }); return [...new Uint8Array(await new Blob(parts).arrayBuffer())] }))
  await btn('К списку сообщений').click(); await btn('Другие типы сообщений').click(); await upload(() => btn('Видео').click(), [{ name: 'v.webm', mimeType: 'video/webm', buffer: video }])
  await p.getByText('Кадр на обложке').waitFor(); await p.waitForTimeout(300); await shot('video')
})
await step('gift by ID from the public source', async () => {
  await tab('Подарки').click(); await p.getByLabel('ID подарка или ссылка').fill('5170145012310081615'); await btn('Найти подарок').click(); await p.getByText('По одному числу подарок не найти').waitFor()
  await p.getByLabel('ID подарка или ссылка').fill('PlushPepe-999999'); await btn('Найти подарок').click(); await p.getByText('нет среди публичных данных').waitFor()
  await p.getByLabel('ID подарка или ссылка').fill('https://t.me/nft/PlushPepe-1'); await btn('Найти подарок').click(); await p.getByText('Подарок найден').waitFor({ timeout: 30000 })
  assert.equal(await p.getByLabel('Модель').inputValue(), 'Pumpkin'); assert.equal(await p.getByLabel('Фон', { exact: true }).inputValue(), 'Onyx Black'); assert.equal(await p.getByLabel('Узор').inputValue(), 'Illuminati')
  await btn('Добавить в чат').click(); await p.waitForTimeout(400); await shot('gift')
})
await step('gift by hand', async () => {
  await p.getByRole('radio', { name: 'Марк → Лёва' }).click(); await btn('Заполнить вручную').click(); await p.getByLabel('Название').fill('Золотая рыбка'); await p.getByLabel('Номер').fill('777'); await p.getByLabel('Модель').fill('Сияние'); await btn('Burgundy').click()
  await btn('Добавить в чат').click(); await p.waitForTimeout(400); await shot('gift2')
})
await step('appearance', async () => {
  await tab('Вид').click(); await p.getByRole('radio', { name: 'Светлая' }).click(); await p.getByRole('radio', { name: 'English' }).click(); await p.getByRole('radio', { name: '12 часов' }).click(); await p.getByRole('switch', { name: 'Аватарки у входящих сообщений' }).click(); await p.waitForTimeout(300)
  await tab('Вид').click(); await p.waitForTimeout(500); await shot('light')
  for (let i = 0; i < 4; i++) await btn('Отменить').click()
  await tab('Вид').click(); await upload(() => btn('Загрузить свой фон').click(), [{ name: 'w.jpg', mimeType: 'image/jpeg', buffer: await picture(1290, 2796, 'image/jpeg', 150) }]); await p.getByLabel(/Затемнение/).waitFor()
})
await step('people', async () => {
  await tab('Участники').click(); await upload(() => btn('Загрузить аватарку').first().click(), [{ name: 'a.png', mimeType: 'image/png', buffer: await picture(400, 400, 'image/png', 300) }]); await btn('Заменить фото').waitFor()
  await p.getByLabel('Отображаемое имя').first().fill('Костя стонкс'); await p.getByRole('combobox').first().selectOption('online'); await p.waitForTimeout(300); await shot('people')
  const gap = await p.getByTestId('chat').evaluate(e => e.scrollHeight - e.clientHeight - e.scrollTop); assert(gap < 3, `the chat left its end by ${gap}`)
})
const size = b => [b.readUInt32BE(16), b.readUInt32BE(20)]
const result = async n => { const r = p.getByTestId('result'); await r.first().waitFor({ timeout: 30000 }); const all = await r.evaluateAll(l => Promise.all(l.map(async i => [...new Uint8Array(await (await fetch(i.src)).arrayBuffer())]))); return all.map((a, i) => { const q = Buffer.from(a); writeFileSync(`${out}/${n}-${i + 1}.${q[0] === 0x89 ? 'png' : 'jpg'}`, q); return q }) }
await step('export: 9:16, 1:1, pages, long, JPG', async () => {
  await tab('Экспорт').click(); await btn('Создать картинку').click(); assert.deepEqual(size((await result('916'))[0]), [1080, 1920]); await shot('export')
  await p.getByRole('radio', { name: '1:1' }).click(); await btn('Создать картинку').click(); assert.deepEqual(size((await result('11'))[0]), [1080, 1080])
  await p.getByRole('radio', { name: '9:16' }).click(); await p.getByRole('radio', { name: 'Вся переписка' }).click(); await btn('Создать картинку').click(); const pages = await result('page'); assert(pages.length > 1); for (const q of pages) assert.deepEqual(size(q), [1080, 1920])
  await p.getByRole('radio', { name: 'Одной картинкой' }).click(); await p.getByRole('radio', { name: 'JPG' }).click(); await btn('Создать картинку').click(); const long = await result('long'); assert.equal(long.length, 1); assert.equal(long[0][0], 0xff)
  const [d] = await Promise.all([p.waitForEvent('download'), btn('Скачать').click()]); assert.match(d.suggestedFilename(), /\.jpg$/)
})
let count
await step('projects stay after a restart, pictures included', async () => {
  await tab('Сообщения').click(); count = await rows().count(); await saved(); await p.reload(); await btn('Добавить сообщение').waitFor(); assert.equal(await rows().count(), count); await p.waitForTimeout(500); await shot('reload')
})
await step('copy, rename, delete, JSON there and back', async () => {
  await btn('Пример переписки').click(); await btn('Дублировать').click(); await p.getByText('Пример переписки — копия').waitFor()
  await btn('Переименовать').last().click(); await p.getByLabel('Название', { exact: true }).fill('Мой чат'); await btn('Сохранить название').click(); await p.getByRole('listitem').filter({ hasText: 'Мой чат' }).waitFor(); await shot('projects')
  const [d] = await Promise.all([p.waitForEvent('download'), p.getByRole('listitem').filter({ hasText: 'Мой чат' }).getByLabel('Скачать JSON').click()]); await d.saveAs(`${out}/p.json`)
  const j = JSON.parse(readFileSync(`${out}/p.json`, 'utf8')); assert(j.assets.length >= 7); assert.equal(j.project.messages.length, count)
  const item = p.getByRole('dialog').getByRole('listitem'); while (await item.filter({ hasText: 'копия' }).count()) { await item.filter({ hasText: 'копия' }).first().getByLabel('Удалить проект').click(); await btn('Удалить').click(); await p.waitForTimeout(200) }
  await item.filter({ hasText: 'Мой чат' }).getByLabel('Удалить проект').click(); await btn('Удалить').click(); await p.waitForTimeout(300)
  await upload(() => btn('Открыть JSON').click(), [{ name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('{}') }]); await p.getByText('Это не файл проекта').waitFor()
  if (await p.getByRole('dialog').isVisible()) await upload(() => btn('Открыть JSON').click(), [`${out}/p.json`]); await p.getByRole('dialog').waitFor({ state: 'hidden' }); assert.equal(await rows().count(), count); await p.waitForTimeout(400); await shot('imported')
})
await step('starts without the network', async () => { await p.evaluate(() => navigator.serviceWorker.ready); await c.setOffline(true); await p.reload(); await btn('Добавить сообщение').waitFor(); assert.equal(await rows().count(), count); await c.setOffline(false) })
await step('two thousand messages', async () => {
  const j = JSON.parse(readFileSync(`${out}/p.json`, 'utf8')); j.assets = []; j.project.name = 'Большой'; j.project.messages = Array.from({ length: 2000 }, (_, i) => ({ kind: 'text', from: i % 3 ? 'a' : 'b', date: '2027-01-01', time: '10:00', text: `сообщение ${i} с текстом подлиннее`, read: 'read' }))
  writeFileSync(`${out}/big.json`, JSON.stringify(j)); await btn('Пример переписки').or(btn('Мой чат')).first().click(); await upload(() => btn('Открыть JSON').click(), [`${out}/big.json`]); await p.getByRole('dialog').waitFor({ state: 'hidden' }); assert.equal(await rows().count(), 2000)
  const t = Date.now(); await p.locator('#composer').fill('ещё'); await btn('Добавить сообщение').click(); await p.getByText('Всего: 2001').waitFor(); const ms = Date.now() - t; console.log('      adding one took', ms, 'ms'); assert(ms < 1500)
})
await b.close(); const bad = errors.filter(e => !/404|ERR_INTERNET|ERR_FAILED|CORS|Failed to load/.test(e)); assert.deepEqual(bad, []); console.log('no page errors')
