/* El panel en casa. Recibe lo que manda el iPhone, lo guarda en archivos de texto y sirve la página.
   Sin dependencias: solo Node 18 o más nuevo. Escucha solo dentro del propio aparato (la Raspberry o un ordenador); Tailscale lo lleva al móvil cifrado. */
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import tls from 'node:tls';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

import PAGINA from './web/version.mjs';
const AQUI = path.dirname(fileURLToPath(import.meta.url)), WEB = path.join(AQUI, 'web'), DATOS = process.env.PANEL_DATOS || path.join(AQUI, 'datos'), PUERTO = +(process.env.PANEL_PUERTO ?? 8420), DONDE = process.env.PANEL_DONDE || '127.0.0.1';
const pide = createRequire(import.meta.url); pide('./web/motor.js'); pide('./web/vida.js'); const ICAL = pide('./web/ical.js'), { Motor: M, Vida: V } = globalThis;

fs.mkdirSync(DATOS, { recursive: true, mode: 0o700 });
const en = f => path.join(DATOS, f), escribe = (f, t) => { const tmp = en(`${f}.${process.pid}.tmp`); fs.writeFileSync(tmp, t, { mode: 0o600 }); fs.renameSync(tmp, en(f)); };
const lee = (f, si) => { try { return JSON.parse(fs.readFileSync(en(f), 'utf8')); } catch (e) { if (e.code !== 'ENOENT') { console.error(`No se puede leer ${f}: ${e.message}. Se aparta y se sigue.`); fs.renameSync(en(f), en(`${f}.roto-${Date.now()}`)); } return si; } };
if (!fs.existsSync(en('clave'))) escribe('clave', Array.from({ length: 19 }, (_, i) => i % 5 === 4 ? '-' : 'abcdefghjkmnpqrstuvwxyz23456789'[crypto.randomInt(31)]).join('')); /* fácil de teclear en el móvil: sin mayúsculas ni letras que se confundan */
const CLAVE = fs.readFileSync(en('clave'), 'utf8').trim(), firma = crypto.createHmac('sha256', CLAVE).update('panel').digest('base64url');

const APARATO = (() => { try { return /raspberry/i.test(fs.readFileSync('/proc/device-tree/model', 'utf8')) ? 'raspberry' : 'ordenador'; } catch { return 'ordenador'; } })();
const ahora = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return { f: M.iso(d), h: `${p(d.getHours())}:${p(d.getMinutes())}` }; };
const panel = { v: 1, movs: [], reglas: {}, dias: [], ciudad: '', calendarios: [], traido: '', quitados: [], saldos: {}, ...lee('panel.json', {}) }, dudas = lee('dudas.json', []).filter(x => V.diario(x, {}).mal.length); /* lo que esta versión ya entiende deja de ser una duda */
let apuntes = fs.existsSync(en('diario.txt')) ? V.juntar([], V.diario(fs.readFileSync(en('diario.txt'), 'utf8')).apuntes) : []; const sinQuitados = () => { const q = new Set(panel.quitados.map(V.huella)); if (q.size) apuntes = apuntes.filter(a => !q.has(V.huella(a))); }; sinQuitados();
let evs = lee('calendario.json', []), tiempo = lee('tiempo.json', {}), estado = lee('estado.json', {}), version = Date.now();
const cambia = () => { version = Math.max(version + 1, Date.now()); }, guardaPanel = () => { escribe('panel.json', JSON.stringify(panel)); cambia(); };
const todo = () => ({ saldos: panel.saldos, movs: panel.movs, reglas: panel.reglas, apuntes, evs, tiempo });

/* El iPhone manda el diario entero cada vez: si un día no hubo cobertura, el siguiente pago lo recupera. */
/* Un pago puede llegar por dos caminos, al momento y por el archivo de iCloud, con un minuto de diferencia o el nombre recortado: cuenta una vez. */
let delArchivo = new Set(); const minuto = a => Date.parse(`${a.f}T${a.h}Z`) / 6e4, tienda = a => /^(pago|sin nombre)$/i.test(a.c) ? '' : M.plano(a.c);
const mismo = (a, b) => a.k === 'pago' && b.k === 'pago' && a.h && b.h && a.i === b.i && !a.banco && !b.banco && Math.abs(minuto(a) - minuto(b)) <= 3 && (tienda(a).startsWith(tienda(b)) || tienda(b).startsWith(tienda(a)));
const apunta = (texto, sinVer = null) => { const archivo = sinVer !== null; /* en el archivo cada línea lleva su fecha: sin ella no vale, porque se lee muchas veces */
  const { apuntes: l, mal: m } = V.diario(texto, archivo ? {} : ahora()), mal = archivo ? V.diario(sinVer).mal : m, todos = [...apuntes, ...panel.quitados], ya = new Set(todos.map(V.huella)), suyas = new Set(l.map(V.huella)); if (archivo) delArchivo = suyas;
  const otros = todos.filter(a => archivo ? !suyas.has(V.huella(a)) : delArchivo.has(V.huella(a)));
  const vivos = new Set(V.ultimos(V.enOrden([...todos, ...l])).map(V.huella)); /* de Salud solo entra lo que cambia el día */
  const nuevos = l.filter(a => { const k = V.huella(a); if (ya.has(k) || !vivos.has(k)) return false; const n = otros.findIndex(b => mismo(a, b)); if (n >= 0) { otros.splice(n, 1); return false; } ya.add(k); return true; });
  if (nuevos.length) { fs.appendFileSync(en('diario.txt'), nuevos.map(renglon).join(''), { mode: 0o600 }); apuntes = V.juntar(apuntes, nuevos); estado.apunte = new Date().toISOString(); escribe('estado.json', JSON.stringify(estado)); cambia(); }
  const vacio = [...texto.matchAll(/^(.*)\|\s*sue(?:ñ|n\u0303)o\s*$/gim)].at(-1), sinSueno = vacio && V.sello(vacio[1])?.f; if (sinSueno && sinSueno > (estado.sinSueno || '')) { estado.sinSueno = sinSueno; escribe('estado.json', JSON.stringify(estado)); cambia(); }
  const forma = x => /\b(pasos|count|steps)\b|sue[ñn]/i.test(x) ? x.replace(/[\d.,:]+/g, '') : x, raros = [...new Map(mal.filter(x => !V.CALLA.test(x) && !dudas.includes(x.slice(0, 200))).map(x => [forma(x.slice(0, 200)), x])).values()]; if (raros.length) { /* lo mismo cada vez que se abre una app: basta la última */ for (let i = dudas.length; i--;) if (raros.some(x => forma(x.slice(0, 200)) === forma(dudas[i]))) dudas.splice(i, 1); dudas.push(...raros.slice(-10).map(x => x.slice(0, 200))); dudas.splice(0, dudas.length - 10); escribe('dudas.json', JSON.stringify(dudas)); cambia(); }
  return { nuevos, raros };
};
const dec = n => String(Math.abs(n).toFixed(2)).replace('.', ',');
const renglon = a => `${a.f}${a.h ? ` ${a.h}` : ''} | ${a.k === 'pago' ? `${a.banco ? `Banco ${a.b ? `${a.b}: ` : ''}` : ''}${a.i > 0 ? 'Has recibido ' : ''}${dec(a.i)} € | ${a.c}` : a.k === 'sitio' ? `${a.va ? 'Llego a' : 'Salgo de'} ${a.s}` : [a.de ? `Sueño ${a.de}-${a.a}` : a.sue ? `Sueño ${String(a.sue).replace('.', ',')}` : '', a.pas !== undefined ? `Pasos ${a.pas}` : '', a.pul ? `Pulso ${a.pul}` : '', a.ent ? `Entreno ${a.ent}` : ''].filter(Boolean).join(' · ')}\n`;

/* ── Fuera de casa solo se pide el calendario y el tiempo ── */
/* Muchos antivirus de Windows revisan la conexión con un certificado propio: Node solo se fía de él si se le dice que use los del sistema. */
try { tls.setDefaultCACertificates?.([...new Set([...tls.getCACertificates('default'), ...tls.getCACertificates('system')])]); } catch { /* Node antiguo: se queda con los suyos */ }
const trae = async (url, tope = 6e7) => { const r = await fetch(url, { signal: AbortSignal.timeout(20000), redirect: 'follow' }); if (!r.ok) throw Error(`respuesta ${r.status}`); const b = Buffer.from(await r.arrayBuffer()); if (b.length > tope) throw Error('demasiado grande'); return b.toString('utf8'); };
const porque = (e, h) => { const k = e.cause?.code || e.cause?.message || '';
  return /respuesta 4/.test(e.message) ? `${h} dice que esa dirección no existe (${e.message}). Copia la dirección secreta, no la pública.` : /respuesta/.test(e.message) ? `${h} ha fallado (${e.message}). Se vuelve a intentar solo.` : /no es un calendario/.test(e.message) ? 'Esa dirección abre una página web, no el calendario. Copia la que termina en basic.ics.'
    : e.name === 'TimeoutError' ? `${h} no ha contestado a tiempo. Se vuelve a intentar solo.` : /fetch failed|terminated/.test(e.message) ? `Este ordenador no ha podido conectar con ${h}${k ? ` (${String(k).slice(0, 60)})` : ''}. Mira la conexión y el antivirus.` : `El calendario llega, pero no lo entiendo (${e.message.slice(0, 120)}).`; };
/* Cada lectura baja el calendario entero. Si es igual que la anterior no se vuelve a procesar ni se avisa al móvil; la hora de descarga (DTSTAMP) no cuenta como cambio. */
const leidos = new Map(); let leido = 0, seguidos = 0, leyendo = null;
const leeCalendarios = async forzado => {
  if (!panel.calendarios.length) { if (evs.length) { evs = []; escribe('calendario.json', '[]'); cambia(); } return; }
  const sale = [], foto = () => JSON.stringify(panel.calendarios.map(c => [c.error, c.citas, c.malas, c.tardo])), antes = foto(), previa = leido; let faltan = 0, mal = 0; leido = Date.now();
  for (const c of [...panel.calendarios]) { const g = leidos.get(c.url); try {
    const t = await trae(c.url), m = crypto.createHash('sha1').update(ahora().f).update(t.replace(/^DTSTAMP[^\n]*\n/gm, '')).digest('hex');
    if (g?.m !== m) { const l = M.eventos(t, ICAL, ahora().f), u = [...t.matchAll(/^LAST-MODIFIED:(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)Z/gm)].map(x => `${x[1]}-${x[2]}-${x[3]}T${x[4]}:${x[5]}:${x[6]}Z`).sort().at(-1) || '';
      if (g?.u && u > g.u && Date.now() - previa < 4e5) c.tardo = Math.max(0, Math.round((Date.now() - Date.parse(u)) / 6e4)); /* desde que se cambió la cita hasta que ha llegado aquí */
      leidos.set(c.url, { m, l, u }); c.citas = l.length; c.malas = l.malas; }
    sale.push(...leidos.get(c.url).l); c.error = ''; c.fallos = 0;
  } catch (e) { mal++; c.fallos = (c.fallos || 0) + 1; if (g) sale.push(...g.l); else faltan++; if (forzado || !g || c.fallos >= 3) { const x = porque(e, new URL(c.url).hostname); if (x !== c.error) console.error(`Calendario: ${x}`); c.error = x; } } } /* un corte suelto no se enseña */
  seguidos = mal ? seguidos + 1 : 0; if (!mal) estado.calendario = new Date().toISOString();
  if (!(faltan && evs.length)) { const n = JSON.stringify(sale.sort((a, b) => a.ini < b.ini ? -1 : 1)); if (n !== JSON.stringify(evs)) { evs = JSON.parse(n); escribe('calendario.json', n); cambia(); } } /* si falla uno, se queda lo último bueno */
  if (foto() !== antes) cambia();
};
const calendarios = forzado => { if (leyendo && !forzado) return leyendo; const p = (leyendo || Promise.resolve()).catch(() => {}).then(() => leeCalendarios(forzado)).finally(() => { if (leyendo === p) leyendo = null; }); return leyendo = p; };
/* Con el panel abierto, cada minuto; al abrirlo, en el acto; si no lo mira nadie, cada cinco. Si falla, se espera cada vez más, hasta un cuarto de hora. */
const CADA = +(process.env.PANEL_CAL || 6e4), SOLO = !process.env.PANEL_PRUEBA || !!process.env.PANEL_CAL, AVISA = e => console.error(`calendario: ${e.message}`); let mirado = 0;
const toca = () => { const pasa = Date.now() - leido; if (SOLO && pasa >= (seguidos ? Math.min(15, 2 ** seguidos) : Date.now() - mirado < CADA * 1.5 ? 1 : 5) * CADA) calendarios().catch(AVISA); };
const miran = () => { const t = Date.now(), acaba = t - mirado > CADA * 1.5; mirado = t; if (SOLO && acaba && !seguidos && t - leido > CADA / 6) calendarios().catch(AVISA); };
/* Lo diario se guarda un año; lo de cada hora, solo de ayer en adelante, que es lo que enseña la franja. Si falta algún dato, se pinta lo que haya. */
const cielo = async () => {
  const c = V.CIUDADES[panel.ciudad]; if (!c) return; const sitio = `latitude=${c[0]}&longitude=${c[1]}&timezone=auto`, H = ahora().f, red = (n, d = 0) => n === null || n === undefined ? null : Math.round(n * 10 ** d) / 10 ** d;
  const pide = async mas => JSON.parse(await trae(`${process.env.PANEL_TIEMPO || 'https://api.open-meteo.com'}/v1/forecast?${sitio}&daily=temperature_2m_max,temperature_2m_min,precipitation_sum${mas}&past_days=${Object.keys(tiempo).length > 60 ? 7 : 92}&forecast_days=10`));
  const j = await pide(',weather_code,uv_index_max,wind_speed_10m_max&hourly=temperature_2m,precipitation_probability,weather_code').catch(e => { console.error(`Tiempo sin horas: ${e.message}`); return pide(''); }), d = j.daily, h = j.hourly || {}; /* si no quiere darlo todo, al menos lo del día */
  const mas = (k, o) => { const x = Object.fromEntries(Object.entries(o).filter(([, v]) => v !== null && v !== undefined)); if (tiempo[k]) Object.assign(tiempo[k], x); };
  d.time.forEach((f, i) => { if (d.temperature_2m_max[i] !== null) { tiempo[f] = { max: d.temperature_2m_max[i], min: d.temperature_2m_min[i], llu: d.precipitation_sum[i] ?? 0 }; mas(f, { cod: d.weather_code?.[i], uv: red(d.uv_index_max?.[i]), vie: red(d.wind_speed_10m_max?.[i]) }); } });
  const horas = (t, l, n) => { const r = {}; (t || []).forEach((x, i) => { const f = x.slice(0, 10); if (f >= M.mas(H, -1) && l?.[i] !== null && l?.[i] !== undefined) (r[f] ||= Array(24).fill(null))[+x.slice(11, 13)] = red(l[i], n); }); return r; };
  for (const [k, l, n] of [['t', h.temperature_2m, 1], ['p', h.precipitation_probability, 0], ['k', h.weather_code, 0]]) for (const [f, v] of Object.entries(horas(h.time, l, n))) if (v.filter(x => x !== null).length > 21) mas(f, { [k]: v.map((x, i) => x ?? v[i - 1] ?? v[i + 1]) }); /* el día del cambio de hora falta una */
  try { /* El aire y el polen vienen de otro servicio de los mismos: si falla, el resto sigue. */
    const a = JSON.parse(await trae(`${process.env.PANEL_TIEMPO || 'https://air-quality-api.open-meteo.com'}/v1/air-quality?${sitio}&hourly=european_aqi,olive_pollen,grass_pollen,birch_pollen,alder_pollen,mugwort_pollen,ragweed_pollen&forecast_days=3`)).hourly; if (!a?.time) throw Error('respuesta sin horas'); const tope = l => { const r = {}; for (const [f, v] of Object.entries(horas(a.time, l, 0))) r[f] = Math.max(...v.map(x => x ?? 0)); return r; };
    for (const [f, v] of Object.entries(tope(a.european_aqi))) mas(f, { aire: v });
    for (const [k, n] of [['olive', 'olivo'], ['grass', 'gramíneas'], ['birch', 'abedul'], ['alder', 'aliso'], ['mugwort', 'artemisa'], ['ragweed', 'ambrosía']]) for (const [f, v] of Object.entries(tope(a[`${k}_pollen`]))) if (v > 0 && tiempo[f]) (tiempo[f].pol ||= {})[n] = v;
  } catch (e) { console.error(`Sin datos del aire: ${e.message}`); }
  escribe('tiempo.json', JSON.stringify(tiempo)); estado.tiempo = new Date().toISOString(); cambia();
};
/* Una copia limpia en gastos.csv, para abrirla con Excel o Power BI. Si está abierta en otro programa, Windows no deja cambiarla: se intenta al minuto siguiente. */
let escrita = 0; const limpio = () => { if (escrita === version) return; const v = version; try { escribe('gastos.csv', V.hojaCsv(todo(), ahora().f)); escrita = v; } catch { fs.rmSync(en(`gastos.csv.${process.pid}.tmp`), { force: true }); } };
/* ── El archivo del iPhone en iCloud: guarda los pagos aunque este ordenador esté apagado. iCloud lo trae aquí y se mira cada minuto. ── */
const NUBES = process.env.PANEL_ICLOUD ? [process.env.PANEL_ICLOUD] : process.platform === 'win32' ? ['iCloudDrive', 'iCloud Drive'].map(n => path.join(os.homedir(), n)) : process.platform === 'darwin' ? [path.join(os.homedir(), 'Library', 'Mobile Documents')] : [];
const nube = { hay: false, carpeta: false, mirado: '', error: '' }, REBUSCA = process.env.PANEL_PRUEBA ? 100 : 3e5; let rutas = [], buscado = 0, marca = '', dicho = null, mirando = false; /* cada atajo puede guardar en una carpeta distinta, iCloud Drive o Shortcuts: se leen todos los diario.txt que haya */
/* En Windows, lo que trae iCloud sale como enlace, no como archivo ni carpeta: hay que preguntar qué es. Las carpetas de Atajos, primero. */
const esCosa = async (d, x) => { if (x.isFile()) return 'f'; if (x.isDirectory()) return 'd'; if (!x.isSymbolicLink()) return ''; try { const s = await fs.promises.stat(path.join(d, x.name)); return s.isFile() ? 'f' : s.isDirectory() ? 'd' : ''; } catch { return ''; } };
/* Por capas y con tope de carpetas: un iCloud con miles no puede dejar el panel esperando. */
const busca = async raiz => {
  const sale = [], va = x => /shortcuts|atajos|workflow/i.test(x.name) ? 0 : 1; let capa = [raiz], quedan = 400;
  for (let hondo = 0; hondo < 4 && capa.length; hondo++) { const baja = [];
    for (const d of capa) { if (!quedan--) return sale; let l; try { l = await fs.promises.readdir(d, { withFileTypes: true }); } catch { continue; }
      for (const x of l) if (/^diario( \d+)?\.txt$/i.test(x.name) && await esCosa(d, x) === 'f') sale.push(path.join(d, x.name));
      if (hondo < 3) for (const x of l) if ((x.isDirectory() || (x.isSymbolicLink() && !/\.[a-z0-9]{2,5}$/i.test(x.name))) && baja.length < 400 + !va(x) && await esCosa(d, x) === 'd') baja.push([va(x), path.join(d, x.name)]); }
    capa = baja.sort((a, b) => a[0] - b[0]).map(x => x[1]); }
  return sale;
};
const corta = x => { const b = NUBES.find(d => x.startsWith(d + path.sep)); return (b ? path.relative(b, x) : x).split(path.sep).join('/').replace(/^iCloud~is~workflow~my~workflows(\/Documents)?/, 'Shortcuts'); };
const archivo = async () => {
  if (mirando || !NUBES.length) return; mirando = true;
  try {
    const antes = JSON.stringify([nube.hay, nube.carpeta, nube.error, nube.archivos]); nube.carpeta = NUBES.some(d => fs.existsSync(d));
    if (!rutas.length || Date.now() - buscado > REBUSCA || !rutas.every(x => fs.existsSync(x))) { rutas = [...new Set((await Promise.all(NUBES.map(d => busca(d)))).flat())].sort(); buscado = Date.now(); } nube.hay = rutas.length > 0;
    const vistas = rutas.map(corta).join(', '); if (vistas !== dicho) { dicho = vistas; console.log(vistas ? `iCloud: leo ${vistas}` : 'iCloud: no encuentro diario.txt.'); }
    if (rutas.length) try {
      const pesos = await Promise.all(rutas.map(x => fs.promises.stat(x))), m = pesos.map((s, i) => `${rutas[i]}-${s.size}-${s.mtimeMs}`).join(); if (pesos.some(s => s.size > 2e7)) throw Error('es demasiado grande');
      if (m !== marca) {
        let fallo = null; const textos = await Promise.all(rutas.map(x => fs.promises.readFile(x, 'utf8').then(t => t.replace(/^\ufeff/, ''), e => { fallo = e; return null; }))), lineas = {}, sinVer = textos.map((t, i) => { if (t === null) { if (estado.miradas?.[rutas[i]]) lineas[rutas[i]] = estado.miradas[rutas[i]]; return ''; } const l = t.split(/\r?\n/), n = l.length - 1, v = typeof estado.miradas === 'object' ? estado.miradas[rutas[i]] || 0 : estado.miradas || 0; lineas[rutas[i]] = n; return l.slice(v > n ? 0 : v).join('\n'); }).join('\n');
        const { nuevos, raros } = apunta(textos.filter(t => t !== null).join('\n'), sinVer); marca = fallo ? '' : m; nube.archivos = rutas.map((x, i) => ({ n: corta(x), u: textos[i] === null ? null : textos[i].split(/\r?\n/).reduce((a, l) => { const k = V.sello(l.split('|')[0]); return k?.f ? `${k.f}T${k.h || '00:00'}` : a; }, '') })); if (JSON.stringify(lineas) !== JSON.stringify(estado.miradas)) { estado.miradas = lineas; escribe('estado.json', JSON.stringify(estado)); } if (nuevos.length) console.log(`iCloud: ${nuevos.length} ${nuevos.length === 1 ? 'apunte nuevo' : 'apuntes nuevos'}.`); if (raros.length) console.log('iCloud: hay líneas que no entiendo. Están en el panel, en Conexiones.'); if (fallo) throw fallo; }
      nube.error = ''; nube.mirado = new Date().toISOString();
    } catch (e) { nube.error = `No se ha podido leer (${String(e.code || e.message).slice(0, 60)}). ${process.platform === 'win32' ? 'Mira que la app de iCloud esté abierta. ' : ''}Se vuelve a intentar solo.`; if (!antes.includes(nube.error)) console.log(`iCloud: ${nube.error}`); }
    if (JSON.stringify([nube.hay, nube.carpeta, nube.error, nube.archivos]) !== antes) cambia();
  } finally { mirando = false; }
};
const copia = () => { const d = en('copias'), n = `panel-${ahora().f}.json`; fs.mkdirSync(d, { recursive: true, mode: 0o700 }); if (fs.existsSync(path.join(d, n))) return; fs.writeFileSync(path.join(d, n), JSON.stringify({ ...panel, calendarios: [], diario: apuntes.map(renglon).join('') }), { mode: 0o600 }); fs.readdirSync(d).filter(x => /^panel-.*\.json$/.test(x)).sort().slice(0, -30).forEach(x => fs.rmSync(path.join(d, x))); };
let alDia = false; /* un panel recién actualizado puede tener guardado un tiempo sin horas */
const ronda = async (conCal = true) => { for (const [n, f] of [...(conCal ? [['calendario', () => calendarios(true)]] : []), ['tiempo', cielo], ['copia', copia]]) try { if (n !== 'tiempo' || !estado.tiempo || (!alDia && !tiempo[ahora().f]?.t && (alDia = true)) || Date.now() - Date.parse(estado.tiempo) > 3 * 36e5) await f(); } catch (e) { console.error(`${n}: ${e.message}`); } };

/* ── La puerta ── */
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const SEGURO = { 'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'", 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'X-Frame-Options': 'DENY' };
const igual = (a, b) => { const x = crypto.createHash('sha256').update(String(a)).digest(), y = crypto.createHash('sha256').update(String(b)).digest(); return crypto.timingSafeEqual(x, y); };
let fallos = []; const pasa = q => {
  if (igual((q.headers.cookie || '').match(/(?:^|;\s*)panel=([\w-]+)/)?.[1] || '', firma)) return true;
  const c = q.headers.clave || (q.headers.authorization || '').replace(/^Bearer\s+/i, ''); if (!c) return false; fallos = fallos.filter(t => Date.now() - t < 6e4); if (fallos.length >= 20) return false; if (igual(c, CLAVE)) return true; fallos.push(Date.now()); return false;
};
const cuerpo = (q, tope = 12e6) => new Promise((ok, no) => { const l = []; let n = 0; q.on('data', d => { n += d.length; if (n > tope) { no(Object.assign(Error('demasiado grande'), { cod: 413 })); q.destroy(); } else l.push(d); }); q.on('end', () => ok(Buffer.concat(l).toString('utf8'))); q.on('error', no); });
const manda = (r, cod, t, tipo = 'text/plain; charset=utf-8', mas = {}) => { r.writeHead(cod, { ...SEGURO, 'Content-Type': tipo, 'Cache-Control': 'no-store', ...mas }); r.end(t); }, json = (r, x, mas) => manda(r, 200, JSON.stringify(x), 'application/json; charset=utf-8', mas);
/* «1.234,50 €» o «€1,234.50», según el idioma del iPhone. Tres cifras tras la coma son miles: los euros no tienen milésimas. */
const cifra = s => { const n = M.numero(/^\D*\d{1,3}(,\d{3})+\D*$/.test(s) ? s.replace(/,/g, '') : s); return n === null ? s : `${n.toFixed(2).replace('.', ',')} €`; };
const junta = l => { /* el corrector en inglés cambia «importe» por «import». Campos sueltos: «importe» y «comercio» forman un pago; lo demás, una línea por campo */
  const v = n => l.find(([k]) => n.test(k))?.[1], i = v(/^(importe?|cantidad|amount)$/i), c = v(/^(comm?erci?[oe]|tienda|merchant)$/i), una = x => String(x).replace(/\s+/g, ' ').trim();
  return i !== undefined && c !== undefined ? !una(i) && !una(c) ? '' : `${cifra(una(i)) || 'sin importe'} | ${una(c) || 'Sin nombre'}` : l.map(([, x]) => x).filter(x => typeof x === 'string' && x.trim()).join('\n');
};
const texto = (q, t) => { /* Atajos puede mandar el texto tal cual, un JSON o un formulario. */
  const c = q.headers['content-type'] || '', limite = c.match(/boundary="?([^";]+)/)?.[1];
  if (limite) return junta(t.split(`--${limite}`).map(p => { const [cab, ...x] = p.split(/\r?\n\r?\n/); return [cab.match(/\bname="([^"]*)"/i)?.[1] || '', x.join('\n\n').trim()]; }).filter(([n]) => n));
  if (/json/.test(c) || /^\s*[{[]/.test(t)) try { const j = JSON.parse(t); return typeof j === 'string' ? j : junta(Object.entries(j)); } catch { /* era texto */ }
  if (/urlencoded/.test(c)) return junta([...new URLSearchParams(t)]) || t; return t;
};
const FECHA = /^\d{4}-\d\d-\d\d$/, malo = t => Object.assign(Error(t), { cod: 400 });
const cambiaPanel = j => {
  if (j.movs !== undefined) { if (!Array.isArray(j.movs) || j.movs.length > 60000 || !j.movs.every(m => m && FECHA.test(m.f) && Number.isFinite(m.i) && typeof m.c === 'string')) throw malo('Movimientos mal escritos.'); panel.movs = j.movs.map(({ f, i, c, d, b, x }) => ({ f, i, c: c.slice(0, 200), d: String(d || '').slice(0, 200), ...(b && { b: String(b).slice(0, 30) }), ...(x === true && { x }) })); panel.traido = ahora().f; }
  if (j.saldos !== undefined) { const l = Object.entries(j.saldos || {}); if (l.length > 30 || !l.every(([b, x]) => b && b.length <= 30 && b !== '__proto__' && x && FECHA.test(x.f) && Number.isFinite(x.s) && Math.abs(x.s) < 1e9)) throw malo('Saldos mal escritos.'); panel.saldos = Object.fromEntries(l.map(([b, { f, s, m, h }]) => [b, { f, s, ...(m === true && { m }), ...(/^\d\d:\d\d$/.test(h) && { h }) }])); }
  if (j.reglas !== undefined) { if (!j.reglas || typeof j.reglas !== 'object') throw malo('Reglas mal escritas.'); panel.reglas = Object.fromEntries(Object.entries(j.reglas).filter(([k, c]) => k.length < 200 && Object.hasOwn(M.CATS, c))); }
  if (j.ciudad !== undefined) { if (j.ciudad && !Object.hasOwn(V.CIUDADES, j.ciudad)) throw malo('No conozco esa ciudad.'); if (panel.ciudad !== j.ciudad) { panel.ciudad = j.ciudad; tiempo = {}; estado.tiempo = ''; escribe('tiempo.json', '{}'); } }
  if (j.masCalendario !== undefined) { let u; try { u = new URL(String(j.masCalendario).trim().replace(/^webcal:/i, 'https:')); } catch { throw malo('Eso no es una dirección.'); } if (u.protocol !== 'https:' && !process.env.PANEL_PRUEBA) throw malo('La dirección tiene que empezar por https.'); if (u.hostname === 'calendar.google.com' && !/\.ics$/.test(u.pathname)) throw malo('Esa es la página del calendario, no su dirección secreta. La buena termina en basic.ics.'); if (!panel.calendarios.some(c => c.url === u.href)) panel.calendarios.push({ url: u.href }); }
  if (j.menosCalendario !== undefined) panel.calendarios.splice(+j.menosCalendario, 1);
  if (j.sinDudas) { dudas.length = 0; escribe('dudas.json', '[]'); }
  if (j.quita !== undefined) { const a = apuntes.find(x => x.k === 'pago' && V.huella(x) === j.quita); if (!a) throw malo('Ese pago ya no está.'); panel.quitados.push(a); sinQuitados(); } /* sigue en el diario, pero no cuenta ni vuelve a entrar */
  if (j.repon !== undefined) { const n = panel.quitados.findIndex(x => V.huella(x) === j.repon); if (n < 0) throw malo('Ese pago ya no está.'); apuntes = V.juntar(apuntes, panel.quitados.splice(n, 1)); }
  if (j.dia && FECHA.test(j.dia) && !panel.dias.includes(j.dia)) panel.dias.push(j.dia);
  guardaPanel(); if (j.ciudad !== undefined || j.masCalendario !== undefined || j.menosCalendario !== undefined || j.otraVez) return ronda();
};
const vista = () => ({ ...todo(), v: 1, version, dias: panel.dias, ciudad: panel.ciudad, traido: panel.traido, dudas, estado, nube: NUBES.length ? nube : null, direccion: estado.direccion || '', calendarios: panel.calendarios.map(c => ({ n: new URL(c.url).hostname, error: c.error || '', citas: c.citas, malas: c.malas || 0, ...(c.tardo !== undefined && { tardo: c.tardo }) })) });

const atiende = async (q, r) => {
  const u = new URL(q.url, 'http://x'), p = u.pathname, met = q.method;
  if (met !== 'GET' && met !== 'HEAD' && q.headers['sec-fetch-site'] && !/^(same-origin|none)$/.test(q.headers['sec-fetch-site'])) return manda(r, 403, 'No.');
  if (p === '/entrar' && met === 'POST') { const c = (await cuerpo(q, 1e4)).trim(); q.headers.clave = c; q.headers.cookie = ''; if (!c || !pasa(q)) return manda(r, 401, 'Esa no es la clave.'); return manda(r, 200, 'Dentro.', undefined, { 'Set-Cookie': `panel=${firma}; HttpOnly; SameSite=Strict; Path=/; Max-Age=34560000${q.headers['x-forwarded-proto'] === 'https' ? '; Secure' : ''}` }); }
  if (/^\/(api\/|diario$|resumen$)/.test(p)) {
    if (!pasa(q)) return manda(r, 401, 'Falta la clave o no es esa.');
    const h = String(q.headers['x-forwarded-host'] || q.headers.host || ''); if (/^[\w-]+(\.[\w-]+)*\.ts\.net$/i.test(h) && estado.direccion !== `https://${h}`) { estado.direccion = `https://${h}`; escribe('estado.json', JSON.stringify(estado)); cambia(); }
    if (p === '/diario' && met === 'POST') { const t = texto(q, await cuerpo(q)); if (!t.trim()) return manda(r, 200, 'Prueba recibida. No hay ningún pago, así que no apunto nada.'); const { nuevos, raros } = apunta(t); return manda(r, 200, !nuevos.length && raros.length ? `No lo entiendo: ${raros.at(-1).slice(0, 80)}` : V.aviso(todo(), nuevos, ahora().f)); }
    if (p === '/resumen' && met === 'GET') { if (SOLO && Date.now() - leido > CADA) await Promise.race([calendarios().catch(AVISA), new Promise(o => setTimeout(o, 6000))]); return manda(r, 200, V.parte(todo(), ahora().f)); }
    if (p === '/api/datos' && met === 'GET') { miran(); return u.searchParams.get('v') === String(version) ? manda(r, 204, undefined, undefined, { Leido: estado.calendario || '', Pagina: PAGINA }) : json(r, vista(), { Pagina: PAGINA }); }
    if (p === '/api/datos' && met === 'PUT') { let j; try { j = JSON.parse(await cuerpo(q)); } catch (e) { throw e.cod ? e : malo('No es JSON.'); } if (!j || typeof j !== 'object') throw malo('No es JSON.'); await cambiaPanel(j); return json(r, vista()); }
    if (p === '/api/clave' && met === 'GET') return manda(r, 200, CLAVE);
    /* Una versión nueva, abierta en este mismo ordenador, releva a esta. */
    if (p === '/api/releva' && met === 'POST') { if (!process.env.PANEL_GUIA || q.headers['x-forwarded-host'] || !igual(q.headers.clave || '', CLAVE)) return manda(r, 403, 'No.'); manda(r, 200, 'Te dejo el sitio.'); console.log('Se ha abierto otra versión del panel. Esta ventana ya se puede cerrar.'); s.close(); s.closeIdleConnections?.(); setTimeout(() => process.exit(0), 400); return; }
    if (p === '/api/gastos.csv' && met === 'GET') return manda(r, 200, V.hojaCsv(todo(), ahora().f), 'text/csv; charset=utf-8');
    if (p === '/api/copia' && met === 'GET') return json(r, { ...panel, calendarios: [], diario: apuntes.map(renglon).join('') });
    return manda(r, 404, 'No existe.');
  }
  if (met !== 'GET' && met !== 'HEAD') return manda(r, 405, 'No se puede.');
  let f; try { f = path.join(WEB, p === '/' ? 'index.html' : path.normalize(decodeURIComponent(p))); } catch { return manda(r, 404, 'No existe.'); }
  if (!f.startsWith(WEB + path.sep) || !TIPOS[path.extname(f)]) return manda(r, 404, 'No existe.');
  let b; try { b = fs.readFileSync(f); } catch { return manda(r, 404, 'No existe.'); }
  if (p === '/') b = Buffer.from(b.toString('utf8').replace('<html lang="es"', `<html lang="es" data-casa="${APARATO}" data-version="${PAGINA}"`).replace('<link rel="stylesheet"', '<link rel="manifest" href="panel.webmanifest"><link rel="stylesheet"')); const et = `"${crypto.createHash('sha1').update(b).digest('base64url')}"`;
  if (q.headers['if-none-match'] === et) { r.writeHead(304, { ETag: et, 'Cache-Control': 'no-cache' }); return r.end(); } manda(r, 200, met === 'HEAD' ? '' : b, TIPOS[path.extname(f)], { ETag: et, 'Cache-Control': 'no-cache' });
};
const s = http.createServer((q, r) => atiende(q, r).catch(e => { if (!e.cod) console.error(e); if (!r.headersSent) manda(r, e.cod || 500, e.cod ? e.message : 'Algo ha fallado en el panel. Mira su registro.'); }));
s.on('error', e => { console.error(e.code === 'EADDRINUSE' ? `El puerto ${PUERTO} ya está ocupado. Puede que el panel ya esté abierto en otra ventana.` : e.message); process.exit(1); });
s.listen(PUERTO, DONDE, () => { if (!process.env.PANEL_GUIA) console.log(`Panel en http://${DONDE}:${s.address().port}\nTu clave está en ${en('clave')}`); if (!process.env.PANEL_PRUEBA) { ronda(); setInterval(() => ronda(false), 15 * 6e4); } if (SOLO) setInterval(toca, CADA / 4); const minutero = () => archivo().catch(e => console.error(`iCloud: ${e.message}`)).then(limpio); minutero(); setInterval(minutero, +(process.env.PANEL_CADA || 6e4)); });
for (const x of ['SIGTERM', 'SIGINT']) process.on(x, () => { s.close(() => process.exit(0)); setTimeout(() => process.exit(0), 1500).unref(); });
