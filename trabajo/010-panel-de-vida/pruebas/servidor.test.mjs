import { test, before, after } from 'node:test';
import A from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import http from 'node:http';
import '../web/motor.js'; import '../web/vida.js'; const V = globalThis.Vida;
const RAIZ = path.resolve(import.meta.dirname ?? path.dirname(new URL(import.meta.url).pathname), '..'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'panel-')), nubes = path.join(dir, 'iCloudDrive'); let p, base, CLAVE, fuera, pedidos = [], viejo = false, sinAire = false;
const hoy = () => { const d = new Date(), q = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${q(d.getMonth() + 1)}-${q(d.getDate())}`; };
const arranca = () => new Promise((ok, no) => { p = spawn(process.execPath, [path.join(RAIZ, 'servidor.mjs')], { env: { ...process.env, PANEL_DATOS: dir, PANEL_PUERTO: '0', PANEL_PRUEBA: '1', PANEL_ICLOUD: nubes, PANEL_CADA: '60', PANEL_TIEMPO: `http://127.0.0.1:${fuera.address().port}` } }); p.stdout.on('data', d => { const m = String(d).match(/http:\S+/); if (m) { base = m[0]; ok(); } }); p.stderr.on('data', d => console.error(String(d))); p.on('exit', c => c && no(Error('salió ' + c))); });
const para = () => new Promise(ok => { p.on('exit', ok); p.kill(); });
const pide = (r, o = {}) => fetch(base + r, { ...o, headers: { ...(o.sin ? {} : { Clave: CLAVE }), ...o.headers } }), diario = (t, h) => pide('/diario', { method: 'POST', body: t, headers: h }).then(r => r.text()), pon = j => pide('/api/datos', { method: 'PUT', body: JSON.stringify(j) }), datos = () => pide('/api/datos').then(r => r.json());
before(async () => {
  fuera = http.createServer((q, r) => { pedidos.push(q.url); if (q.url.startsWith('/v1/air')) { if (sinAire) { r.statusCode = 500; return r.end(); } const h = hoy(), t = Array.from({ length: 24 }, (_, i) => `${h}T${String(i).padStart(2, '0')}:00`); return r.end(JSON.stringify({ hourly: { time: t, european_aqi: t.map((_, i) => 20 + i), olive_pollen: t.map(() => 0), grass_pollen: t.map((_, i) => i === 12 ? 61.4 : null) } })); } if (q.url.startsWith('/v1')) { if (viejo && q.url.includes('hourly=')) { r.statusCode = 400; return r.end('{"error":true}'); } const h = hoy(), t = Array.from({ length: 24 }, (_, i) => `${h}T${String(i).padStart(2, '0')}:00`); return r.end(JSON.stringify({ ...(q.url.includes('hourly=') && !viejo && { hourly: { time: t, temperature_2m: t.map((_, i) => i / 2), precipitation_probability: t.map((_, i) => i === 2 ? null : i), weather_code: t.map(() => 61) } }), daily: { ...(!viejo && { weather_code: [61], uv_index_max: [2.35], wind_speed_10m_max: [14.6] }), time: [h], temperature_2m_max: [11.4], temperature_2m_min: [2.6], precipitation_sum: [3.2] } })); } if (q.url === '/mal.ics') { r.statusCode = 404; return r.end(); } if (q.url === '/web.ics') return r.end('<!doctype html><title>Inicia sesión</title>'); const f = hoy().replaceAll('-', ''); r.end(`BEGIN:VCALENDAR\r\nVERSION:2.0\r\nBEGIN:VEVENT\r\nUID:1\r\nDTSTART:${f}T093000\r\nDTEND:${f}T103000\r\nSUMMARY:Reunión\r\nEND:VEVENT\r\nEND:VCALENDAR`); });
  await new Promise(ok => fuera.listen(0, '127.0.0.1', ok)); await arranca(); CLAVE = fs.readFileSync(path.join(dir, 'clave'), 'utf8');
});
after(async () => { await para(); fuera.close(); fs.rmSync(dir, { recursive: true, force: true }); });

test('sin clave no se lee ni se escribe nada', async () => {
  for (const [r, o] of [['/api/datos', {}], ['/resumen', {}], ['/api/clave', {}], ['/api/copia', {}], ['/diario', { method: 'POST', body: '3 € | x' }], ['/api/datos', { method: 'PUT', body: '{}' }]]) { A.equal((await pide(r, { ...o, sin: true })).status, 401, r); A.equal((await pide(r, { ...o, sin: true, headers: { Clave: 'mala' } })).status, 401, r); }
  A.ok(CLAVE.length >= 16); A.equal(fs.statSync(path.join(dir, 'clave')).mode & 0o77, 0);
});
test('un pago entra y contesta al momento; repetir el diario no duplica', async () => {
  const l = `${hoy()} 00:01 | 12,40 € | Mercadona`; A.match(await diario(l), /^12,40\s€, Mercadona\. Hoy llevas 12,40\s€\./); A.equal(await diario(l), 'Nada nuevo.');
  A.match(await diario(`${l}\n${hoy()} 00:02 | 2 € | Café\n`), /^2\s€, Café\. Hoy llevas 14,40\s€\./); A.equal((await datos()).apuntes.length, 2);
});
test('entiende lo que mande Atajos: JSON, formulario y archivo', async () => {
  A.match(await diario(JSON.stringify({ texto: `${hoy()} 00:03 | 3 € | A` }), { 'Content-Type': 'application/json' }), /^3\s€, A\./);
  const f = new FormData(); f.append('archivo', new Blob([`${hoy()} 00:04 | 4 € | B\n`]), 'diario.txt'); A.match(await pide('/diario', { method: 'POST', body: f }).then(r => r.text()), /^4\s€, B\./);
  A.match(await pide('/diario', { method: 'POST', body: new URLSearchParams({ texto: `${hoy()} 00:05 | 5 € | C` }) }).then(r => r.text()), /^5\s€, C\./);
});
test('la prueba rápida del iPhone: importe y comercio en un formulario', async () => {
  const dos = (i, c, F = URLSearchParams) => { const f = new F(); f.append('importe', i); f.append('comercio', c); return pide('/diario', { method: 'POST', body: f }).then(r => r.text()); }, n = (await datos()).apuntes.length;
  A.match(await dos('6,10 €', 'Panadería Sol'), /^6,10\s€, Panadería Sol\./); A.match(await dos('€7.20', 'Bar\nLa Esquina', FormData), /^7,20\s€, Bar La Esquina\./); A.match(await dos('8,30', 'Kiosco', FormData), /^8,30\s€, Kiosco\./);
  A.match(await diario(JSON.stringify({ comercio: 'Cine', importe: 9.4 }), { 'Content-Type': 'application/json' }), /^9,40\s€, Cine\./); A.equal(await dos('', 'Nada', FormData), 'No lo entiendo: sin importe | Nada'); await pon({ sinDudas: true }); A.equal((await datos()).apuntes.length, n + 4);
});
test('entiende el importe con el iPhone en español o en inglés', async () => {
  const antes = (await datos()).apuntes.length, casos = [['1,41 €', '1,41'], ['€1.42', '1,42'], ['€1,43', '1,43'], ['€1,234.50', '1.234,50'], ['1.235,50 €', '1.235,50'], ['€1,236', '1.236'], ['EUR 3.20', '3,20'], ['3,21\u00a0€', '3,21']];
  for (const [i, x] of casos) { const f = new FormData(); f.append(i.includes('EUR') ? 'Import' : 'importe', i); f.append(i.includes('EUR') ? 'commercio' : 'comercio', 'Idioma'); const t = await pide('/diario', { method: 'POST', body: f }).then(r => r.text()); A.ok(t.startsWith(`${x}\u00a0€, Idioma.`), `${i} → ${t}`); } A.equal((await datos()).apuntes.length, antes + casos.length);
});
test('con el ordenador apagado no se pierde nada: el diario llega entero después', async () => {
  const l = ['2026-11-02 09:10 | €1.45 | Quiosco Uno', '2026-11-02 21:30 | €1,234.50 | Muebles', '2026-11-03 08:05 | 2.234,50 € | Taller', '2026-11-03 09:00 | 12,40 € | Bar 1,234'], manda = n => pide('/diario', { method: 'POST', body: l.slice(0, n).join('\n') + '\n', headers: { 'Content-Type': 'text/plain' } }).then(r => r.text());
  await manda(1); await para(); await arranca(); await manda(4); A.equal(await manda(4), 'Nada nuevo.'); A.deepEqual((await datos()).apuntes.filter(a => a.f.startsWith('2026-11')).map(a => [a.f, a.h, a.i, a.c]), [['2026-11-02', '09:10', -1.45, 'Quiosco Uno'], ['2026-11-02', '21:30', -1234.5, 'Muebles'], ['2026-11-03', '08:05', -2234.5, 'Taller'], ['2026-11-03', '09:00', -12.4, 'Bar 1,234']]);
});
test('recoge los pagos del archivo de iCloud y no cuenta dos veces los que ya llegaron', async () => {
  const espera = async (c, q) => { for (let i = 0; i < 60; i++) { const d = await datos(); if (c(d)) return d; await new Promise(o => setTimeout(o, 50)); } A.fail(q); }, son = (d, c) => d.apuntes.filter(a => a.k === 'pago' && a.c.startsWith(c)), carpeta = path.join(nubes, 'iCloud~is~workflow~my~workflows'), f = path.join(carpeta, 'diario.txt'), pon1 = t => fs.appendFileSync(f, t);
  A.equal((await datos()).nube.carpeta, false); fs.mkdirSync(carpeta, { recursive: true }); await espera(d => d.nube.carpeta && !d.nube.hay, 'no ve la carpeta');
  const x = new FormData(); x.append('importe', '€3.33'); x.append('comercio', 'Café Nube'); await pide('/diario', { method: 'POST', body: x }); const h = son(await datos(), 'Café Nube')[0].h, [H, m] = h.split(':').map(Number), antes = `${String(H).padStart(2, '0')}:${String(Math.max(0, m - 1)).padStart(2, '0')}`;
  pon1(`${hoy()} ${antes} | €3.33 | Café Nube\n4 Dec 2026 at 9:05 | €8.10 | Ordenador Apagado\n5 Dec 2026 at 21:07 | €8.20 | Ordenador Apagado\n5 Dec 2026 at 21:09 | €8.20 | Ordenador Apagado\nesto no es nada\n`);
  let d = await espera(d => son(d, 'Ordenador Apagado').length === 3, 'no llegan'); A.equal(son(d, 'Café Nube').length, 1); A.deepEqual(son(d, 'Ordenador Apagado').map(a => [a.f, a.h, a.i]), [['2026-12-04', '09:05', -8.1], ['2026-12-05', '21:07', -8.2], ['2026-12-05', '21:09', -8.2]]); A.ok(d.dudas.includes('esto no es nada'));
  await pon({ sinDudas: true }); pon1('6 Dec 2026 at 10:00 | €9.10 | Otro Día\n'); d = await espera(d => son(d, 'Otro Día').length === 1, 'no sigue leyendo'); A.deepEqual(d.dudas, []); const n = d.apuntes.length; await para(); await arranca(); await new Promise(o => setTimeout(o, 200)); d = await datos(); A.equal(d.apuntes.length, n); A.deepEqual(d.dudas, []); A.equal(d.nube.hay, true);
});
test('Salud por iCloud al abrir WhatsApp: se guarda lo que cambia, y unos pasos ya apuntados como pago desaparecen', async () => {
  const f = path.join(nubes, 'iCloud~is~workflow~my~workflows', 'diario.txt'), D = '8 Dec 2026', H = '2026-12-08', S = d => V.salud(d.apuntes, H), espera = async (c, q) => { for (let i = 0; i < 60; i++) { const d = await datos(); if (c(d)) return d; await new Promise(o => setTimeout(o, 50)); } A.fail(q); };
  await para(); fs.appendFileSync(path.join(dir, 'diario.txt'), `${H} 00:45 | 8432,00 € | count\n`); await arranca(); let d = await datos(); A.equal(d.apuntes.some(a => a.i === -8432), false);
  let t = `${D} at 00:45| 7900 count\n120 count\n${D} at 00:46| Sueño 6:10:00\n`; for (let i = 0; i < 300; i++) t += `${D} at ${V.hm(480 + i * 2)}| Pasos ${100 + i * 10} count\n${D} at ${V.hm(480 + i * 2)}| Sueño 0:12:00\n7:00:00\n`; for (let i = 0; i < 9; i++) t += `9 Dec 2026 at 10:0${i}| Pasos ${i}00 count\n4${i} count\n9 Dec 2026 at 10:0${i}| Sueño \n`;
  fs.appendFileSync(f, t); d = await espera(d => S(d).pas === 3090, 'no llegan los pasos'); A.deepEqual(S(d), { pas: 3090, sue: 7.2, visto: '08:00' }); A.ok(d.apuntes.filter(a => a.k === 'salud' && a.f === H).length <= 4); A.equal(d.estado.sinSueno, '2026-12-09'); A.equal(d.dudas.filter(x => /pasos|count/i.test(x)).length <= 2, true, JSON.stringify(d.dudas)); await pon({ sinDudas: true });
  const v = d.version; fs.appendFileSync(f, `${D} at 07:00| Pasos 15 count\n`); await new Promise(o => setTimeout(o, 250)); d = await datos(); A.equal(S(d).pas, 3090); A.equal(d.version >= v, true); await para(); await arranca(); A.deepEqual(S(await datos()), { pas: 3090, sue: 7.2, visto: '08:00' });
  await para(); const g = path.join(dir, 'diario.txt'); fs.writeFileSync(g, fs.readFileSync(g, 'utf8').replace(/^.*count\n/m, '')); await arranca();
});
test('los pagos en iCloud Drive y los pasos en Shortcuts: se leen los dos archivos', async () => {
  const uno = path.join(nubes, 'diario.txt'), dos = path.join(nubes, 'Shortcuts', 'diario.txt'), son = async () => (await datos()).apuntes.filter(a => a.f === '2026-12-11').map(a => a.c || a.pas), espera = async n => { for (let i = 0; i < 60; i++) { if ((await son()).length === n) return; await new Promise(o => setTimeout(o, 50)); } A.fail(`hay ${JSON.stringify(await son())} y no ${n}`); };
  fs.writeFileSync(uno, '11 Dec 2026 at 09:00| 2,10 €| Bar Uno\n'); await espera(1); fs.mkdirSync(path.dirname(dos), { recursive: true }); fs.writeFileSync(dos, '11 Dec 2026 at 10:00| Pasos 3.000 count\n'); await espera(2); fs.appendFileSync(uno, '11 Dec 2026 at 11:00| 2,20 €| Bar Dos\nalgo raro en el primero\n'); await espera(3); fs.appendFileSync(dos, '11 Dec 2026 at 12:00| 2,30 €| Bar Tres\n'); await espera(4);
  await para(); fs.appendFileSync(uno, '11 Dec 2026 at 13:00| 2,40 €| Bar Cuatro\n'); await arranca(); await espera(5); A.deepEqual((await son()).sort(), ['Bar Cuatro', 'Bar Dos', 'Bar Tres', 'Bar Uno', 3000].sort()); A.deepEqual((await datos()).dudas, ['algo raro en el primero']); await pon({ sinDudas: true }); fs.rmSync(uno); fs.appendFileSync(dos, '11 Dec 2026 at 14:00| 2,50 €| Bar Cinco\n'); await espera(6); A.deepEqual((await datos()).dudas, []); A.equal((await datos()).nube.error, '');
});
test('un pago quitado no vuelve, ni desde iCloud ni al reiniciar, y se puede deshacer', async () => {
  const f = path.join(nubes, 'iCloud~is~workflow~my~workflows', 'diario.txt'), son = async () => (await datos()).apuntes.filter(a => a.c === 'Repetido Mal'), pausa = () => new Promise(o => setTimeout(o, 250)), id = `pago|${hoy()}|00:50|-7.77|Repetido Mal|||`;
  await diario(`${hoy()} 00:50 | 7,77 € | Repetido Mal`); fs.appendFileSync(f, `${hoy()} 00:51 | €7.77 | Repetido Mal\n`); await pausa(); A.equal((await son()).length, 1); A.equal((await pon({ quita: id })).status, 200); A.equal((await son()).length, 0);
  fs.appendFileSync(f, `${hoy()} 00:55 | €5.55 | Sigue\n`); await pausa(); A.equal((await son()).length, 0); await para(); await arranca(); await pausa(); A.equal((await son()).length, 0); A.equal((await datos()).apuntes.filter(a => a.c === 'Sigue').length, 1); A.equal(await diario(`${hoy()} 00:50 | 7,77 € | Repetido Mal`), 'Nada nuevo.');
  A.equal((await pon({ quita: id })).status, 400); await pon({ repon: id }); A.equal((await son()).length, 1); await pausa(); A.equal((await son()).length, 1); await para(); await arranca(); A.equal((await son()).length, 1);
});
test('el atajo probado a mano no apunta nada, y gastos.csv está siempre al día', async () => {
  const f = new FormData(); f.append('importe', ''); f.append('comercio', ''); const n = (await datos()).apuntes.length; A.match(await pide('/diario', { method: 'POST', body: f }).then(r => r.text()), /^Prueba recibida/); const d = await datos(); A.equal(d.apuntes.length, n); A.deepEqual(d.dudas, []);
  await diario(`${hoy()} 00:40 | 6,66 € | Tabla`); await new Promise(o => setTimeout(o, 250)); const t = fs.readFileSync(path.join(dir, 'gastos.csv'), 'utf8'); A.match(t, /;00:40;-6,66;Tabla;/); A.equal((await pide('/api/gastos.csv', { sin: true })).status, 401); const r = await pide('/api/gastos.csv'); A.match(r.headers.get('content-type'), /csv/); A.equal(Buffer.from(await r.arrayBuffer()).toString('utf8'), t);
});
test('aprende su dirección cuando entran por Tailscale, y solo entonces', async () => {
  const con = (h, sin) => pide('/resumen', { sin, headers: { 'X-Forwarded-Host': h } }); await con('casa.tail1.ts.net', true); await con('malo.example.com'); await con('x.ts.net.example.com'); A.equal((await datos()).direccion, ''); await con('casa.tail1.ts.net'); A.equal((await datos()).direccion, 'https://casa.tail1.ts.net');
});
test('lo guardado se vuelve a leer igual al reiniciar', async () => {
  await diario([`${hoy()} 01:00 | Banco Has recibido un Bizum de 15,50 € de Luis Pérez`, `${hoy()} 01:01 | 54,60 € | Abono Transportes`, `${hoy()} 01:02 | Sueño 23:40-07:10 · Pasos 8.312`, `${hoy()} 01:03 | Llego a Trabajo`, `${hoy()} 01:04 | Banco Compra de 9 € en Casa en Ruinas`, `${hoy()} 01:05 | Sueño 7,25`, `${hoy()} 01:06 | Banco Revolut 💸 Paid €8.25 at Pin y Pon`, `${hoy()} 01:07 | Banco Trade Republic You received €70.00 from Ana`].join('\n'));
  const a = (await datos()).apuntes; await para(); await arranca(); A.deepEqual((await datos()).apuntes, a); A.equal(await diario(fs.readFileSync(path.join(dir, 'diario.txt'), 'utf8')), 'Nada nuevo.');
});
test('no guarda claves; lo que no entiende lo enseña', async () => {
  await diario(`Tu código es 482910\nCosa rara\n${hoy()} 02:00 | Banco Revolut Your code is 482910 to pay €20.00 at Zara\n${hoy()} 02:01 | Banco Revolut Your payment of €20.00 was declined`); const d = await datos(); A.deepEqual(d.dudas, ['Cosa rara']); for (const f of fs.readdirSync(dir)) if (fs.statSync(path.join(dir, f)).isFile()) A.ok(!fs.readFileSync(path.join(dir, f), 'utf8').includes('482910'), f);
  await pon({ sinDudas: true }); A.deepEqual((await datos()).dudas, []);
});
test('guarda extracto y reglas, y rechaza lo que no lo es', async () => {
  A.equal((await pon({ movs: [{ f: '2026-01-02', i: -5, c: 'X', d: '', raro: 1 }], reglas: { x: 'ocio', y: 'inventada' } })).status, 200); const d = await datos(); A.deepEqual(d.movs, [{ f: '2026-01-02', i: -5, c: 'X', d: '' }]); A.deepEqual(d.reglas, { x: 'ocio' });
  for (const j of [{ movs: [{ f: 'ayer', i: 1, c: '' }] }, { movs: 3 }, { ciudad: 'Narnia' }, { masCalendario: 'hola' }]) A.equal((await pon(j)).status, 400, JSON.stringify(j)); A.equal((await pide('/api/datos', { method: 'PUT', body: 'x' })).status, 400); A.equal((await datos()).movs.length, 1);
});
test('trae calendario y tiempo; si algo falla se queda lo último bueno', async () => {
  const b = `http://127.0.0.1:${fuera.address().port}`; await pon({ masCalendario: `${b}/mio.ics?secreto=1`, ciudad: 'Madrid' }); let d = await datos(); A.equal(d.evs[0].t, 'Reunión'); A.equal(d.evs[0].ini, `${hoy()}T09:30`); const T = d.tiempo[hoy()]; A.deepEqual([T.max, T.min, T.llu, T.cod, T.uv, T.vie, T.aire], [11.4, 2.6, 3.2, 61, 2, 15, 43]); A.deepEqual(T.pol, { gramíneas: 61 }); A.deepEqual([T.t.length, T.p.length, T.k.length, T.t[23], T.p[2]], [24, 24, 24, 11.5, 1], 'por horas, y el hueco se rellena con lo de al lado'); A.ok(!JSON.stringify(d.calendarios).includes('secreto'), 'la dirección secreta no sale');
  A.match(await pide('/resumen').then(r => r.text()), /Lluvia, entre 3 y 11 grados\. Hoy tienes Reunión a las 09:30\./); A.ok(pedidos.some(x => x.includes('latitude=40.42')));
  await pon({ masCalendario: `${b}/mal.ics` }); d = await datos(); A.equal(d.evs.length, 1); A.match(d.calendarios[1].error, /secreta, no la pública/); await pon({ menosCalendario: 1 }); A.equal((await datos()).calendarios.length, 1);
});
test('el calendario se mira solo y a menudo: un cambio llega sin tocar nada y se dice cuánto tardó', async () => {
  const D2 = fs.mkdtempSync(path.join(os.tmpdir(), 'panel-cal-')), hace = min => new Date(Date.now() - min * 6e4).toISOString().replace(/[-:]|\.\d+/g, ''); let t = 'Dentista', cambio = hace(90), roto = false, veces = 0;
  const g = http.createServer((q, r) => { veces++; if (roto) { r.statusCode = 500; return r.end(); } const f = hoy().replaceAll('-', ''); r.end(`BEGIN:VCALENDAR\r\nVERSION:2.0\r\nBEGIN:VEVENT\r\nUID:9\r\nDTSTAMP:20261230T0000${String(veces % 60).padStart(2, '0')}Z\r\nLAST-MODIFIED:${cambio}\r\nDTSTART:${f}T170000\r\nDTEND:${f}T180000\r\nSUMMARY:${t}\r\nEND:VEVENT\r\nEND:VCALENDAR`); }); await new Promise(ok => g.listen(0, '127.0.0.1', ok));
  const x = spawn(process.execPath, [path.join(RAIZ, 'servidor.mjs')], { env: { ...process.env, PANEL_DATOS: D2, PANEL_PUERTO: '0', PANEL_PRUEBA: '1', PANEL_CAL: '200', PANEL_ICLOUD: path.join(D2, 'nada') } }), b = await new Promise(ok => x.stdout.on('data', d => { const m = String(d).match(/http:\S+/); if (m) ok(m[0]); })), H = { Clave: fs.readFileSync(path.join(D2, 'clave'), 'utf8') }, da = v => fetch(`${b}/api/datos${v ? `?v=${v}` : ''}`, { headers: H }), pausa = ms => new Promise(o => setTimeout(o, ms));
  try {
    let d = await (await fetch(`${b}/api/datos`, { method: 'PUT', headers: H, body: JSON.stringify({ masCalendario: `http://127.0.0.1:${g.address().port}/v.ics` }) })).json(); A.equal(d.evs[0].t, 'Dentista'); const n = veces, l1 = d.estado.calendario;
    let r; for (let i = 0; i < 8; i++) { await pausa(80); r = await da(d.version); A.equal(r.status, 204, 'leer otra vez lo mismo no es un cambio'); } A.ok(veces >= n + 2, `con el panel abierto se mira a menudo: ${veces - n}`); A.ok(r.headers.get('leido') > l1, 'dice cuándo se miró por última vez');
    t = 'Dentista, cambiado'; cambio = hace(2); for (let i = 0; i < 30 && r.status === 204; i++) { await pausa(80); r = await da(d.version); } d = await r.json(); A.equal(d.evs[0].t, t); A.equal(d.calendarios[0].tardo, 2);
    roto = true; const m = veces; while (veces === m) { await pausa(60); await da(d.version); } await pausa(60); d = await (await da()).json(); A.equal(d.calendarios[0].error, '', 'un corte suelto no se enseña'); A.equal(d.evs.length, 1); roto = false; const k = veces; await pausa(700); await da(); await pausa(300); A.ok(veces > k, 'y se vuelve a intentar solo');
    await pausa(1300); const q = veces; await (await da()).json(); await pausa(120); A.ok(veces > q, 'al abrir el panel se mira en el acto');
  } finally { const ya = new Promise(o => x.on('exit', o)); x.kill(); await ya; g.close(); fs.rmSync(D2, { recursive: true, force: true }); }
});
test('si el servicio del tiempo da menos datos, o el del aire falla, lo básico sigue', async () => {
  viejo = sinAire = true; await pon({ ciudad: 'Sevilla' }); A.deepEqual((await datos()).tiempo[hoy()], { max: 11.4, min: 2.6, llu: 3.2 }); viejo = false; await pon({ ciudad: 'Madrid' }); let T = (await datos()).tiempo[hoy()]; A.equal(T.t.length, 24); A.equal(T.aire, undefined); sinAire = false;
});
test('guarda los saldos y rechaza los mal escritos', async () => {
  const s = { Uno: { f: '2026-10-10', s: 900.5, sobra: 'x' }, Dos: { f: '2026-10-12', s: -7, m: true, h: '14:05' } }; A.equal((await pon({ saldos: s })).status, 200); A.deepEqual((await datos()).saldos, { Uno: { f: '2026-10-10', s: 900.5 }, Dos: s.Dos });
  for (const x of [{ Uno: { f: 'ayer', s: 1 } }, { Uno: { f: '2026-10-10', s: '1' } }, { Uno: null }, { ['x'.repeat(40)]: { f: '2026-10-10', s: 1 } }]) A.equal((await pon({ saldos: x })).status, 400); A.equal((await datos()).saldos.Uno.s, 900.5); A.equal((await pon({ saldos: {} })).status, 200);
});
test('dice por qué falla un calendario y rechaza la página de Google', async () => {
  const b = `http://127.0.0.1:${fuera.address().port}`, r = await pon({ masCalendario: 'https://calendar.google.com/calendar/u/0?cid=abc' }); A.equal(r.status, 400); A.match(await r.text(), /termina en basic\.ics/); const n = (await datos()).calendarios.length;
  for (const [u, m] of [[`${b}/web.ics`, /página web/], ['http://127.0.0.1:1/x.ics', /no ha podido conectar con 127\.0\.0\.1/]]) { await pon({ masCalendario: u }); const c = (await datos()).calendarios; A.match(c.at(-1).error, m); A.equal(c.at(-1).n, '127.0.0.1'); A.equal((await pon({ otraVez: true })).status, 200); await pon({ menosCalendario: n }); } A.equal((await datos()).calendarios[0].citas, 1);
});
test('entrar desde el móvil deja una galleta que no se puede leer ni usar desde otra web', async () => {
  A.equal((await pide('/entrar', { method: 'POST', body: 'mala', sin: true })).status, 401); const r = await pide('/entrar', { method: 'POST', body: `${CLAVE}\n`, sin: true, headers: { 'X-Forwarded-Proto': 'https' } }), g = r.headers.get('set-cookie'); A.equal(r.status, 200); for (const x of ['HttpOnly', 'SameSite=Strict', 'Secure']) A.ok(g.includes(x)); A.ok(!g.includes(CLAVE));
  const c = g.split(';')[0]; A.equal((await pide('/api/datos', { sin: true, headers: { Cookie: c } })).status, 200); A.equal((await pide('/api/datos', { sin: true, method: 'PUT', body: '{}', headers: { Cookie: c, 'Sec-Fetch-Site': 'cross-site' } })).status, 403);
});
test('sirve la página y nada más', async () => {
  const r = await pide('/', { sin: true }), t = await r.text(); A.equal(r.status, 200); A.match(t, /data-casa="(ordenador|raspberry)"/); A.match(t, /rel="manifest"/); A.match(r.headers.get('content-security-policy'), /script-src 'self'/); const v = await pide('/', { sin: true, headers: { 'If-None-Match': r.headers.get('etag') } }); A.equal(v.status, 304); A.equal(v.headers.get('content-type'), null);
  for (const x of ['/../servidor.mjs', '/%2e%2e/datos/clave', '/..%2fdatos%2fclave', '/%2e%2e%2fservidor.mjs', '/datos/clave', '/clave', '/motor', '/%00.js', '/%E0%A4%A']) { const q = await new Promise(ok => { const u = new URL(base); http.get({ host: u.hostname, port: u.port, path: x }, y => { let b = ''; y.on('data', d => b += d); y.on('end', () => ok([y.statusCode, b])); }); }); A.ok(q[0] >= 400 && !q[1].includes(CLAVE), `${x} ${q[0]}`); }
  A.equal((await pide('/motor.js', { sin: true })).status, 200); A.equal((await pide('/', { sin: true, method: 'DELETE' })).status, 405);
});
test('muchas claves malas seguidas frenan, pero el móvil que ya entró sigue', async () => {
  const c = (await pide('/entrar', { method: 'POST', body: CLAVE, sin: true })).headers.get('set-cookie').split(';')[0]; for (let i = 0; i < 25; i++) await pide('/api/datos', { sin: true, headers: { Clave: 'x' + i } });
  A.equal((await pide('/api/datos')).status, 401); A.equal((await pide('/api/datos', { sin: true, headers: { Cookie: c } })).status, 200);
});

/* En Windows, Node ve como enlace todo lo que trae iCloud, carpetas incluidas. Aquí se imita con enlaces de verdad. */
test('lo que iCloud deja en Windows también se lee, aunque parezca un enlace', async () => {
  const D = fs.mkdtempSync(path.join(os.tmpdir(), 'panel-nube-')), real = path.join(D, 'real'), ic = path.join(D, 'iCloudDrive'); fs.mkdirSync(path.join(real, 'Shortcuts'), { recursive: true }); fs.mkdirSync(path.join(real, 'sh')); fs.mkdirSync(ic);
  fs.writeFileSync(path.join(real, 'pagos.txt'), '11 Dec 2026 at 10:00| 5,00 €| Bar Enlace\n'); fs.writeFileSync(path.join(real, 'pasos.txt'), '11 Dec 2026 at 00:28| Pasos \n11 Dec 2026 at 00:55| Pasos 40\n0\n11 Dec 2026 at 11:00| Pasos 777\n0\n');
  fs.symlinkSync(path.join(real, 'pagos.txt'), path.join(ic, 'diario.txt')); fs.symlinkSync(path.join(real, 'pasos.txt'), path.join(real, 'sh', 'diario.txt')); fs.symlinkSync(path.join(real, 'sh'), path.join(ic, 'Shortcuts')); fs.symlinkSync(ic, path.join(ic, 'bucle')); fs.symlinkSync(path.join(D, 'roto'), path.join(ic, 'roto')); for (let i = 0; i < 600; i++) fs.mkdirSync(path.join(ic, `a${i}`));
  const x = spawn(process.execPath, [path.join(RAIZ, 'servidor.mjs')], { env: { ...process.env, PANEL_DATOS: path.join(D, 'd'), PANEL_PUERTO: '0', PANEL_PRUEBA: '1', PANEL_CADA: '60', PANEL_ICLOUD: ic, PANEL_TIEMPO: 'http://127.0.0.1:9' } }); let dicho = '';
  try { const b = await new Promise(ok => x.stdout.on('data', d => { dicho += d; const m = dicho.match(/http:\S+/); if (m) ok(m[0]); })), c = fs.readFileSync(path.join(D, 'd', 'clave'), 'utf8').trim(), lee = async () => (await fetch(`${b}/api/datos`, { headers: { Clave: c } })).json(); let d; for (let i = 0; i < 80; i++) { d = await lee(); if (d.apuntes.length === 2) break; await new Promise(o => setTimeout(o, 50)); }
    A.deepEqual(d.apuntes.map(a => a.c || a.pas), ['Bar Enlace', 777]); A.equal(d.nube.error, ''); A.deepEqual(d.nube.archivos.filter(y => !y.n.startsWith('bucle')), [{ n: 'Shortcuts/diario.txt', u: '2026-12-11T11:00' }, { n: 'diario.txt', u: '2026-12-11T10:00' }]); A.match(dicho, /iCloud: leo .*Shortcuts\/diario\.txt/);
  } finally { x.kill(); fs.rmSync(D, { recursive: true, force: true }); }
});
