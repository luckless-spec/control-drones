// Guarda la app completa en el dispositivo para abrirla sin cobertura. Aquí no hay datos de la flota.
const V = '__VERSION__', FILES = __FILES__;
self.addEventListener('install', e => e.waitUntil(caches.open('uas-' + V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('uas-') && x !== 'uas-' + V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => { if (e.request.method === 'GET' && new URL(e.request.url).origin === location.origin) e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request))); });
