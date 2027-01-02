/* Deja abrir el panel sin cobertura: primero la Raspberry y, si no contesta, la última copia de la página.
   Un aparato apagado no falla, se queda callado: por eso la página espera dos segundos y, si no llega, todo lo demás sale ya de la copia. Los datos no pasan por aquí. */
const C = 'panel-10';
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(['./', 'estilo.css', 'motor.js', 'vida.js', 'almanaque.js', 'hoy.js', 'demo.js', 'piezas.js', 'fondo.js', 'detalle.js', 'app.js', 'letras/inter.woff2']))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k !== C).map(k => caches.delete(k)))).then(() => clients.claim())));
const red = (q, ms) => fetch(q, { signal: AbortSignal.timeout(ms) }).then(r => { if (r.ok) { const k = r.clone(); caches.open(C).then(c => c.put(q, k)); } return r; }), copia = q => caches.match(q, { ignoreSearch: true }); let callado = 0;
self.addEventListener('fetch', e => { const q = e.request, u = new URL(q.url), abre = q.mode === 'navigate'; if (q.method !== 'GET' || u.origin !== location.origin || /^\/(api\/|resumen|diario)/.test(u.pathname)) return;
  e.respondWith(copia(q).then(k => !abre && k && Date.now() - callado < 15000 ? k : red(q, k ? abre ? 2000 : 6000 : 20000).catch(() => { if (abre) callado = Date.now(); return k || Response.error(); }))); });
