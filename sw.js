/* Speak Up! · service worker. Cambia VERSION en cada publicación: la app muestra "Nueva versión disponible". */
const VERSION = '1.0.1';
const CORE = `su-core-${VERSION}`, DATA = 'su-data', MEDIA = 'su-media';
const SHELL = ['./', 'index.html', 'app.css', 'app.js', 'manifest.json',
  'img/brand/logo.png', 'img/brand/icon-192.png', 'img/brand/icon-512.png',
  'data/level.json', 'data/u1/unit.json', 'data/u1/l01.json', 'data/u1/l02.json'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CORE).then(c => c.addAll(SHELL)));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('su-core-') && k !== CORE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('message', e => { if (e.data === 'skip') self.skipWaiting(); });

// Responde un pedido "Range" (audio en Safari) a partir de la respuesta completa guardada
async function ranged(req, res) {
  const m = /bytes=(\d*)-(\d*)/.exec(req.headers.get('range') || ''); if (!m) return res;
  const buf = await res.arrayBuffer(), size = buf.byteLength;
  const a = m[1] ? +m[1] : 0, b = m[2] ? Math.min(+m[2], size - 1) : size - 1;
  return new Response(buf.slice(a, b + 1), { status: 206, headers: { 'Content-Type': res.headers.get('Content-Type') || 'audio/mpeg', 'Content-Range': `bytes ${a}-${b}/${size}`, 'Content-Length': String(b - a + 1), 'Accept-Ranges': 'bytes' } });
}

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  const path = url.pathname;
  // Imágenes y audios: primero la copia guardada; si no está, la red (y se guarda)
  if (/\/(img|audio)\//.test(path)) {
    e.respondWith((async () => {
      const key = new Request(url.origin + path), c = await caches.open(MEDIA);
      let res = await c.match(key);
      if (!res) {
        try { res = await fetch(key); if (res.ok) c.put(key, res.clone()); }
        catch { return new Response('', { status: 504 }); }
      }
      return req.headers.has('range') ? ranged(req, res.clone()) : res;
    })());
    return;
  }
  // Datos de lecciones: primero la red (contenido al día) y, sin conexión, la copia
  if (/\/data\//.test(path)) {
    e.respondWith(fetch(req).then(res => { const cp = res.clone(); caches.open(DATA).then(c => c.put(req, cp)); return res; })
      .catch(async () => (await caches.match(req, { ignoreSearch: true })) || new Response('{}', { status: 503 })));
    return;
  }
  // Motor: la copia de esta versión
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(r => r || fetch(req).catch(() => caches.match('index.html'))));
});
