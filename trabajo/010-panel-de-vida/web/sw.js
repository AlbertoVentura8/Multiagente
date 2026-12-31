/* Deja abrir el panel sin cobertura: primero la Raspberry y, si no contesta, la última copia de la página. Los datos no pasan por aquí. */
const C = 'panel-7';
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(['./', 'estilo.css', 'motor.js', 'vida.js', 'almanaque.js', 'hoy.js', 'demo.js', 'piezas.js', 'fondo.js', 'detalle.js', 'app.js', 'letras/inter.woff2']))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k !== C).map(k => caches.delete(k)))).then(() => clients.claim())));
self.addEventListener('fetch', e => { const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || /^\/(api\/|resumen|diario)/.test(u.pathname)) return;
  e.respondWith(fetch(e.request, { signal: AbortSignal.timeout(6000) }).then(r => { if (r.ok) { const k = r.clone(); caches.open(C).then(c => c.put(e.request, k)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || Response.error()))); });
