// Keeps the program itself for a start without a network. Answers of TON are never kept here.
const V = 'tf-5', FILES = ['./', 'app.js', 'ton.js', 'style.css', 'collections.json', 'backdrops.json', 'icon-180.png', 'manifest.webmanifest']
addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES)).then(() => skipWaiting())))
addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('tf-') && x !== V).map(x => caches.delete(x)))).then(() => clients.claim())))
addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const x = r.clone(); caches.open(V).then(c => c.put(e.request, x)) } return r }).catch(() => caches.match(e.request, { ignoreSearch: true })))
})
