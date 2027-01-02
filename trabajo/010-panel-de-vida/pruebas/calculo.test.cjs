const { test } = require('node:test'), A = require('node:assert/strict');
globalThis.matchMedia = () => ({ matches: false }); for (const f of ['motor', 'vida', 'almanaque', 'hoy', 'demo', 'piezas', 'fondo']) require(`../web/${f}.js`);
const { Motor: M, Vida: V, Demo } = globalThis, Q = { f: '2026-12-30', h: '10:00' }, HOY = '2026-12-30';
const lee = t => V.linea(t, Q), pago = (t, i, c) => { const a = lee(t); A.equal(a?.k, 'pago', t); A.equal(a.i, i, t); if (c !== undefined) A.equal(a.c, c, t); return a; };

test('lee un pago de Apple Pay como lo escribe Atajos', () => {
  pago('2026-12-30 09:12 | 12,40 € | Mercadona', -12.4, 'Mercadona'); pago('30/12/2026, 9:12 | €12.40 | Mercadona', -12.4, 'Mercadona');
  pago('30 dic 2026, 9:12 | 1.204,50 € | Muebles Ruiz', -1204.5, 'Muebles Ruiz'); pago('12,40 € · Mercadona', -12.4, 'Mercadona'); pago('12.4 Mercadona', -12.4, 'Mercadona'); pago('8 € Bar La Plaza', -8, 'Bar La Plaza');
  const a = lee('30/12/2026 a las 9:05 | 3 € | Café'); A.deepEqual([a.f, a.h], ['2026-12-30', '09:05']);
  A.equal(lee('2026-12-30T21:07:33+01:00 | 3,00\u00a0€ | Café').h, '21:07');
});
test('lee avisos de banco de muchas formas', () => {
  pago('Banco Has pagado 12,40 € en MERCADONA con tu tarjeta *1234', -12.4, 'MERCADONA'); pago('Banco Compra de 35,00€ en AMAZON EU SARL el 30/12. Saldo disponible: 1.230,55 €', -35, 'AMAZON EU SARL');
  pago('Pago con tarjeta: 9,99 EUR en SPOTIFY. Disponible 300 EUR', -9.99, 'SPOTIFY'); pago('Bizum de 10 € a Ana García por cena', -10, 'Bizum Ana García');
  pago('Has recibido un Bizum de 15,50 € de Luis Pérez', 15.5, 'Bizum Luis Pérez'); pago('Has recibido una transferencia de 1.840,00 € de EMPRESA SL', 1840, 'EMPRESA SL');
  pago('Recibo de IBERDROLA por 48,21 €', -48.21, 'IBERDROLA'); pago('Saldo: 1.200,00 €. Compra de 4,10 € en Panadería Sol', -4.1, 'Panadería Sol'); pago('Devolución de 20 € en ZARA', 20, 'ZARA');
});
test('el nombre de la tienda no confunde', () => {
  pago('2026-12-30 09:12 | 54,60 € | Abono Transportes', -54.6, 'Abono Transportes'); pago('2026-12-30 09:12 | 9 € | Pin y Pon', -9, 'Pin y Pon'); pago('2026-12-30 09:12 | 9 € | Casa en Ruinas', -9, 'Casa en Ruinas'); pago('2026-12-30 09:12 | 9 € | Bar a las 5', -9, 'Bar a las 5'); pago('Bizum recibido: 10 € de Luis', 10); pago('2026-12-30 09:12 | 9 € | 100 Montaditos', -9, '100 Montaditos');
});
test('las claves y los pagos fallidos no se guardan', () => {
  for (const t of ['Tu código es 482910 para la compra de 35 €', 'Clave de firma: 1234, importe 20 €', 'Compra denegada: 35 € en Amazon', 'No se ha podido hacer el pago de 12 €', 'Hola', '', 'Tu token caduca en 5 min', '2026-12-30 10:00', '30 min corriendo']) A.equal(lee(t), null, t);
});
test('lee salud y sitios', () => {
  A.equal(lee('Sueño 7,2').sue, 7.2); A.equal(lee('Sueño 7 h 12 min').sue, 7.2); A.equal(lee('sueño: 432').sue, 7.2); A.equal(lee('Pasos 8.312').pas, 8312); A.equal(lee('Pasos 8312,5').pas, 8313); A.equal(lee('8.312 pasos').pas, 8312);
  const a = lee('Sueño 23:40-07:10 · Pasos 8312 · Pulso 58 · Entreno 45'); A.deepEqual([a.sue, a.de, a.a, a.pas, a.pul, a.ent], [7.5, '23:40', '07:10', 8312, 58, 45]);
  A.deepEqual({ ...lee('2026-12-30 08:52 | Llego a Trabajo') }, { k: 'sitio', f: HOY, h: '08:52', va: true, s: 'Trabajo' }); A.deepEqual([lee('Salgo del gimnasio').va, lee('Salgo del gimnasio').s], [false, 'Gimnasio']);
  A.equal(lee('Sueño 90000'), null); A.equal(lee('Sueño 25920').sue, 7.2);
});
test('mandar el mismo diario dos veces no duplica', () => {
  const t = '2026-12-30 09:12 | 2 € | Café\n2026-12-30 09:12 | 2 € | Café\n2026-12-30 11:40 | 2 € | Café\nhola', a = V.diario(t, Q); A.equal(a.apuntes.length, 3); A.deepEqual(a.mal, ['hola']);
  const b = V.juntar([], a.apuntes); A.equal(b.length, 2); A.equal(V.juntar(b, V.diario(t, Q).apuntes).length, 2);
});
test('el pago del iPhone y el del extracto cuentan una vez', () => {
  const movs = [{ f: '2026-12-01', i: -5, c: 'X' }, { f: '2026-12-11', i: -12.4, c: 'MERCADONA 0432 MADRID' }, { f: '2026-12-20', i: -1, c: 'Y' }], ap = [{ k: 'pago', f: '2026-12-10', h: '19:00', i: -12.4, c: 'Mercadona' }, { k: 'pago', f: '2026-12-22', h: '10:00', i: -3, c: 'Café' }, { k: 'pago', f: '2026-12-05', h: '10:00', i: -7, c: 'Otra tarjeta' }];
  const r = V.conciliar(movs, ap); A.equal(r.l.length, 5); A.equal(r.casados, 1); A.equal(r.sueltos, 1); A.equal(r.hastaBanco, '2026-12-20'); const m = r.l.find(x => x.i === -12.4); A.deepEqual([m.f, m.h, m.vivo], ['2026-12-10', '19:00', true]);
  A.equal(movs[1].f, '2026-12-11', 'no cambia el original');
});
test('Apple Pay y el aviso del banco del mismo pago cuentan una vez; dos cafés iguales, dos', () => {
  const p = (h, i, banco) => ({ k: 'pago', f: HOY, h, i, c: 'x', ...(banco && { banco }) });
  A.equal(V.conciliar([], [p('10:00', -2), p('10:01', -2, true)]).l.length, 1); A.equal(V.conciliar([], [p('10:00', -2), p('10:05', -2)]).l.length, 2);
  A.equal(V.conciliar([], [p('10:00', -2), p('10:01', -2, true), p('10:06', -2), p('10:07', -2, true)]).l.length, 2); A.equal(V.conciliar([], [p('10:00', -2), p('11:01', -2, true)]).l.length, 2);
});
const serie = (n, cada, i, c, fin = HOY) => Array.from({ length: n }, (_, k) => ({ f: M.mas(fin, -cada * (n - 1 - k)), i, c }));
test('una peluquería cada cinco semanas no es un recibo mensual', () => {
  const r = Array.from({ length: 6 }, (_, k) => ({ f: `2026-${String(k + 6).padStart(2, '0')}-05`, i: -20, c: 'DIGI' })), P = M.preparar([...serie(7, 34, -17, 'PELUQUERIA NURIA', '2026-11-05'), ...r].sort((a, b) => a.f < b.f ? -1 : 1), {});
  A.deepEqual(P.fijos.map(x => x.nombre), ['Digi']); const c = V.ciclos(P, [], HOY); A.equal(c.length, 1); A.deepEqual([c[0].cada, c[0].van], [34, 55]);
  A.equal(V.ciclos(P, [{ t: 'Peluquería Nuria', ini: '2027-01-04T17:00', fin: '2027-01-04T18:00' }], HOY).length, 0, 'si ya tienes cita no avisa');
});
test('ritmo del mes: hace falta historia y el cierre es un margen', () => {
  const l = []; for (let f = '2026-08-01'; f <= '2026-12-15'; f = M.mas(f, 1)) l.push({ f, i: f >= '2026-12-01' ? -20 : -10, c: 'BAR' });
  const r = V.ritmo(M.preparar(l, {}), '2026-12-15'); A.equal(r.meses, 4); A.equal(r.llevo, 300); A.equal(r.normal, 150); A.equal(r.dif, 150); A.ok(r.cierre[0] >= 450 && r.cierre[1] <= 461, r.cierre + '');
  A.equal(V.ritmo(M.preparar(l.filter(x => x.f > '2026-11-01'), {}), '2026-12-15').banda, null); A.equal(V.ritmo(M.preparar(l, {}), '2026-12-31').cierre, null);
});
test('los patrones no se inventan nada: con datos al azar casi nunca aparece uno', () => {
  let s = 3; const az = () => (s = s * 16807 % 2147483647) / 2147483647; let salen = 0, p05 = 0;
  for (let k = 0; k < 120; k++) { const l = Array.from({ length: 160 }, (_, i) => ({ w: i % 7, si: az() < .3, y0: (i % 7 > 4 ? 30 : 10) * -Math.log(az()) })); if (V.prueba(l, 300).p < .05) p05++; }
  A.ok(p05 <= 13, `falsos con p<0,05: ${p05} de 120`);
  for (let k = 0; k < 6; k++) { const t = Array.from({ length: 200 }, (_, i) => { const f = M.mas('2026-06-01', i), w = M.dia(f).getDay(); return { f, w, sue: 6 + az() * 2, pas: 4000 + az() * 6000, g: (w % 6 ? 15 : 30) * -Math.log(az()), fuera: 5 * az(), com: 0, occ: az() * 5, plan: az() < .3, entra: 0, llueve: az() < .3 }; }); salen += V.patrones(t).filter(x => x.ok).length; }
  A.ok(salen <= 1, `patrones falsos: ${salen}`);
});
test('los patrones encuentran lo que sí está, y no confunden el día de la semana', () => {
  let s = 5; const az = () => (s = s * 16807 % 2147483647) / 2147483647;
  const t = Array.from({ length: 200 }, (_, i) => { const f = M.mas('2026-06-01', i), w = M.dia(f).getDay(), sue = 5 + az() * 3; return { f, w, sue, pas: 5000 + az() * 5000, g: 10 + az() * 10 + (sue < 6 ? 12 : 0) + (w === 6 ? 60 : 0), fuera: 0, com: 0, plan: w === 6, entra: 0 }; }), r = V.patrones(t);
  A.ok(r.find(x => x.id === 'sue-g').ok); A.ok(!r.find(x => x.id === 'plan-g').ok, 'el plan solo es los sábados: no se puede separar');
});
test('sol y luna de Madrid', () => {
  if (new Date(2026, 6, 1).getTimezoneOffset() !== -120) return; const h = x => V.hm(x), cerca = (a, b) => A.ok(Math.abs(V.min(a) - V.min(b)) <= 3, `${a} ${b}`);
  let x = V.sol('2026-12-30', 40.42, -3.7); cerca(h(x.sale), '08:37'); cerca(h(x.pone), '17:57'); x = V.sol('2026-06-21', 40.42, -3.7); cerca(h(x.sale), '06:45'); cerca(h(x.pone), '21:48');
  A.equal(V.luna('2026-12-24').n, 'Luna llena'); A.equal(V.luna('2026-12-09').n, 'Luna nueva');
});
test('la contestación al pagar y el parte de la mañana', () => {
  const now = new Date(2026, 11, 30, 19, 0), e = Demo(now), t = V.aviso(e, [e.apuntes.filter(a => a.k === 'pago').at(-1)], HOY); A.match(t, /^31,45\s€, Mercadona\. Hoy llevas 48,65\s€\. Este mes vas \d+\s€ por encima de lo normal\.$/);
  const p = V.parte(e, HOY); A.match(p, /^Miércoles, 30 de diciembre\./); A.match(p, /Ayer gastaste 16\s€\./); A.ok(!/undefined|NaN|null/.test(p + t), p);
  A.equal(V.parte({}, HOY), 'Miércoles, 30 de diciembre.'); A.equal(V.aviso({}, [], HOY), 'Nada nuevo.');
});
test('nada se rompe sin datos o con un solo día', () => {
  for (const e of [{}, { movs: [{ f: HOY, i: -3, c: 'x' }] }, { apuntes: [{ k: 'salud', f: HOY, h: '07:00', sue: 7 }] }, { apuntes: [{ k: 'pago', f: HOY, h: '07:00', i: -3, c: 'x' }] }]) {
    const { P } = V.reune(e, HOY), ap = e.apuntes || [], t = V.tabla(P, ap, [], HOY); V.patrones(t); V.ciclos(P, [], HOY); V.anuario(P, t, '2026'); V.ritmo(P, HOY); V.unDia(P, ap, [], HOY, '12:00'); V.cobertura(P, ap, ''); V.parte(e, HOY); M.semana(P, M.lunes(HOY), HOY);
  }
});
const ICAL = require('../web/ical.js'), cita = (...l) => ['BEGIN:VEVENT', ...l, 'END:VEVENT'].join('\r\n'), cal = (...l) => ['BEGIN:VCALENDAR', 'PRODID:-//Google Inc//Google Calendar 70.9054//EN', 'VERSION:2.0', 'X-WR-TIMEZONE:Europe/Madrid', 'BEGIN:VTIMEZONE', 'TZID:Europe/Madrid', 'X-LIC-LOCATION:Europe/Madrid', 'BEGIN:DAYLIGHT', 'TZOFFSETFROM:+0100', 'TZOFFSETTO:+0200', 'TZNAME:GMT+2', 'DTSTART:19700329T020000', 'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU', 'END:DAYLIGHT', 'BEGIN:STANDARD', 'TZOFFSETFROM:+0200', 'TZOFFSETTO:+0100', 'TZNAME:GMT+1', 'DTSTART:19701025T030000', 'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU', 'END:STANDARD', 'END:VTIMEZONE', ...l, 'END:VCALENDAR', ''].join('\r\n');
test('calendario como el de Google: repeticiones, cambios, días enteros y zonas horarias', () => {
  const l = M.eventos(cal(
    cita('DTSTART;TZID=Europe/Madrid:20250106T093000', 'DTEND;TZID=Europe/Madrid:20250106T103000', 'RRULE:FREQ=WEEKLY;BYDAY=MO', 'EXDATE;TZID=Europe/Madrid:20261221T093000', 'DTSTAMP:20261230T100000Z', 'UID:a@google.com', 'SUMMARY:Reunión\\, equipo', 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Aviso', 'TRIGGER:-P0DT0H10M0S', 'END:VALARM'),
    cita('DTSTART;TZID=Europe/Madrid:20261229T160000', 'DTEND;TZID=Europe/Madrid:20261229T170000', 'UID:a@google.com', 'RECURRENCE-ID;TZID=Europe/Madrid:20261228T093000', 'SUMMARY:Reunión movida'),
    cita('DTSTART:20260701T180000Z', 'DTEND:20260701T190000Z', 'UID:b', 'SUMMARY:Verano', 'DESCRIPTION:una línea larga que Google parte\r\n  en dos y con <b>marcas</b>'), cita('DTSTART;VALUE=DATE:20270103', 'DTEND;VALUE=DATE:20270104', 'UID:c', 'SUMMARY:Cumple'), cita('DTSTART;VALUE=DATE:19900104', 'RRULE:FREQ=YEARLY', 'UID:d', 'SUMMARY:Santo'),
    cita('DTSTART:20120101T100000Z', 'DTEND:20120101T110000Z', 'UID:e', 'SUMMARY:Vieja'), cita('DTSTART:20261230T100000Z', 'DTEND:20261230T110000Z', 'UID:f', 'STATUS:CANCELLED', 'SUMMARY:Anulada')), ICAL, HOY), v = t => l.filter(x => x.t === t);
  A.equal(l.malas, 0); const r = v('Reunión, equipo'); A.ok(r.length > 50 && r.every(x => x.ini.endsWith('T09:30'))); A.ok(!r.some(x => /^2026-12-2[18]/.test(x.ini))); A.equal(v('Reunión movida')[0].ini, '2026-12-29T16:00'); A.equal(v('Verano')[0].ini, '2026-07-01T20:00'); A.deepEqual(v('Cumple')[0], { t: 'Cumple', ini: '2027-01-03', fin: '2027-01-04', dia: true }); A.equal(v('Santo').length, 2); A.equal(v('Vieja').length + v('Anulada').length, 0);
});
test('una cita rota no tira el calendario, y una página web no pasa por calendario', () => {
  const buena = cita('DTSTART:20261230T100000Z', 'DTEND:20261230T110000Z', 'UID:z', 'SUMMARY:Buena'), rotas = [cita('DTSTART:20261230T100000Z', 'UID:1', 'esto no es una propiedad'), cita('DTSTART:20261230T100000Z', 'RRULE:FREQ=NUNCA', 'UID:2'), cita('DTSTART:holaaaaaa', 'UID:3', 'SUMMARY:x'), cita('UID:4', 'SUMMARY:sin fecha'), cita('DTSTART:20261201T100000Z', 'RRULE:FREQ=MONTHLY;BYDAY=99XX', 'UID:5'), cita('DTSTART:20261201T100000Z', 'RRULE:FREQ=DAILY;UNTIL=ayer', 'UID:6')];
  for (const x of rotas) { const l = M.eventos(cal(x, buena), ICAL, HOY); A.ok(l.some(e => e.t === 'Buena'), x); A.ok(l.length <= 200); } const l = M.eventos(cal(...rotas, buena), ICAL, HOY); A.ok(l.malas >= 4, 'malas: ' + l.malas); A.equal(M.eventos(cal(), ICAL, HOY).length, 0);
  A.throws(() => M.eventos('<!doctype html><html>Inicia sesión</html>', ICAL, HOY), /no es un calendario/); A.throws(() => M.eventos(cal(rotas[0]), ICAL, HOY), /no entiendo las citas/);
});
test('fechas como las escribe el iPhone en inglés y en español', () => {
  for (const [t, f, h] of [['30 Dec 2026 at 18:31', '2026-12-30', '18:31'], ['30 Dec 2026, 18:31', '2026-12-30', '18:31'], ['Dec 30, 2026 at 6:31\u202fPM', '2026-12-30', '18:31'], ['January 2, 2027 at 12:05 AM', '2027-01-02', '00:05'], ['30 dic 2026, 18:31', '2026-12-30', '18:31'], ['2 de enero de 2027, 8:05', '2027-01-02', '08:05'], ['30/12/2026, 18:31', '2026-12-30', '18:31'], ['1 Aug 2026 at 7:00 p.m.', '2026-08-01', '19:00']]) { const a = V.linea(`${t} | €1.40 | Bar PM`); A.deepEqual([a?.f, a?.h, a?.i, a?.c], [f, h, -1.4, 'Bar PM'], t); }
});
test('una prueba sin pago se ignora; un pago sin importe se enseña', () => {
  const r = V.diario('30 Dec 2026 at 18:43| |\n30 Dec 2026 at 18:43|  | \n2026-12-30 18:44 | | \n | \n30 Dec 2026 at 19:46| 23,90 €| Tienda Grande\n30 Dec 2026 at 21:20| | Bar Sin Importe', {}); A.deepEqual(r.apuntes.map(a => [a.h, a.i, a.c]), [['19:46', -23.9, 'Tienda Grande']]); A.deepEqual(r.mal, ['30 Dec 2026 at 21:20| | Bar Sin Importe']);
});
test('la tabla CSV sale limpia y se vuelve a leer igual', () => {
  const e = { movs: [{ f: '2026-12-01', i: -650, c: 'ALQUILER; piso "A"' }, { f: '2026-12-02', i: 1800.5, c: 'NOMINA' }, { f: '2026-12-03', i: -3.2, c: '=HIPERVINCULO(1)' }], apuntes: V.diario('2026-12-30 19:46 | 23,90 € | Hipercor', {}).apuntes }, t = V.hojaCsv(e, HOY), l = t.slice(1).trimEnd().split('\r\n');
  A.equal(t[0], '\ufeff'); A.equal(l[0], 'fecha;hora;importe;comercio;categoria;tipo;origen;banco;texto_original;importe_neto'); A.equal(l.length, 5); A.match(l[4], /^2026-12-30;19:46;-23,90;Hipercor;Supermercado;Día a día;iPhone;;Hipercor;-23,90$/); A.ok(l[1].endsWith(';"ALQUILER; piso ""A""";-650,00'), l[1]); A.ok(l[3].endsWith(";'=HIPERVINCULO(1);-3,20"), l[3]); A.match(l[2], /;1800,50;.*;Ingreso;Banco;/);
  const v = M.csv(t); A.equal(v.length, 5); A.ok(v.every(x => x.length === 10)); A.equal(M.numero(v[4][2]), -23.9);
});
const REVOLUT = `Type,Product,Started Date,Completed Date,Description,Amount,Fee,Currency,State,Balance
TOPUP,Current,2026-11-02 09:00:00,2026-11-02 09:00:05,Payment from Persona Inventada,300.00,0.00,EUR,COMPLETED,300.00
TOPUP,Current,2026-11-03 09:00:00,2026-11-03 09:00:05,Top-Up by *1234,50.00,0.00,EUR,COMPLETED,350.00
CARD_PAYMENT,Current,2026-11-03 12:01:02,2026-11-04 08:00:00,Mercadona,-12.50,0.00,EUR,COMPLETED,337.50
CARD_PAYMENT,Current,2026-11-05 12:01:02,,Hotel Anulado,-90.00,0.00,EUR,REVERTED,337.50
CARD_PAYMENT,Current,2026-11-06 12:01:02,2026-11-06 12:01:02,Pub London,-8.00,0.00,GBP,COMPLETED,20.00
ATM,Current,2026-11-07 12:01:02,2026-11-07 12:01:02,Cash at Banco,-100.00,2.00,EUR,COMPLETED,235.50
TRANSFER,Current,2026-11-08 12:01:02,2026-11-08 12:01:02,To pocket EUR Viaje,-40.00,0.00,EUR,COMPLETED,195.50
`, TRADE = `"datetime","date","account_type","category","type","asset_class","name","symbol","shares","price","amount","fee","tax","currency","transaction_id"
"2026-11-01T10:00:00Z","2026-11-01","DEFAULT","CASH","INGRESO","","Persona Inventada","","","","500.00","","","EUR","a1"
"2026-11-04T10:00:00Z","2026-11-04","DEFAULT","CASH","CARD","","Farmacia Sol","","","","-7.250","","","EUR","a2"
"2026-11-05T10:00:00Z","2026-11-05","DEFAULT","TRADING","BUY","FUND","Fondo Mundial","XX00","1.5","100","-150.00","1.00","","EUR","a3"
`, SABADELL = [['Banco Sabadell', '', '', ''], ['Consulta de movimientos', '', '', ''], ['F. Operativa', 'Concepto', 'F. Valor', 'Importe', 'Saldo'], ['31/10/2026', 'TRANSFERENCIA A PERSONA INVENTADA', '31/10/2026', '-500,00', '1.000,00'], ['01/11/2026', 'TRANSFERENCIA A PERSONA INVENTADA', '01/11/2026', '-300,00', '700,00'], ['03/11/2026', 'REVOLUT**1234*', '03/11/2026', '-50,00', '650,00'], ['04/11/2026', 'COMPRA TARJ. CAFE SOL', '04/11/2026', '-3,20', '646,80'], ['05/11/2026', 'TRANSFERENCIA A CASERO', '05/11/2026', '-650,00', '0,00']];
test('Revolut, Trade Republic y Sabadell: cada formato, y su banco', () => {
  const r = M.movimientos(M.csv(REVOLUT), 'account-statement.csv'), t = M.movimientos(M.csv(TRADE), 'export.csv'), s = M.movimientos(SABADELL, 'mov.xls');
  A.deepEqual([r.banco, t.banco, s.banco], ['Revolut', 'Trade Republic', 'Sabadell']); A.deepEqual(r.movs.map(m => [m.f, m.i, m.c, !!m.x]), [['2026-11-02', 300, 'Payment from Persona Inventada', false], ['2026-11-03', 50, 'Top-Up by *1234', true], ['2026-11-03', -12.5, 'Mercadona', false], ['2026-11-07', -102, 'Cash at Banco', false], ['2026-11-08', -40, 'To pocket EUR Viaje', true]]); A.equal(r.saltadas, 1);
  A.deepEqual(t.movs.map(m => [m.f, m.i, m.c, !!m.x]), [['2026-11-01', 500, 'Persona Inventada', false], ['2026-11-04', -7.25, 'Farmacia Sol', false], ['2026-11-05', -150, 'Fondo Mundial', true]]); A.equal(s.movs.length, 5); A.equal(M.movimientos([['Fecha', 'Concepto', 'Importe'], ['01/11/2026', 'x', '-1,00']], 'imagin_nov.csv').banco, 'imagin'); A.equal(M.movimientos([['Fecha', 'Concepto', 'Importe'], ['01/11/2026', 'Revolut', '-1,00']], 'mov.csv').banco, '');
});
test('mover dinero entre tus bancos no es gastar', () => {
  const de = (r) => r.movs.map(m => ({ ...m, b: r.banco })), l = [M.movimientos(M.csv(REVOLUT)), M.movimientos(M.csv(TRADE)), M.movimientos(SABADELL)].map(de), todo = l.reduce((a, b) => M.unir(a, b), []), P = M.preparar(todo, {}), sale = P.l.filter(m => m.cat !== 'nada');
  A.deepEqual(sale.map(m => m.i).sort((a, b) => a - b), [-650, -102, -12.5, -7.25, -3.2]); A.equal(P.l.filter(m => m.entre).length, 8); A.equal(M.unir(todo, l[0]).length, todo.length);
  const uno = M.preparar([{ f: '2026-11-01', i: -20, c: 'Zapatería', b: 'imagin' }, { f: '2026-11-02', i: 20, c: 'Bizum de Ana', b: 'Sabadell' }, { f: '2026-11-03', i: -1200, c: 'Transferencia a casero', b: 'imagin' }, { f: '2026-11-04', i: 1200, c: 'Transferencia devuelta', b: 'imagin' }], {}); A.ok(uno.l.every(m => m.cat !== 'nada'));
  const mio = M.preparar(todo, { [M.clave({ c: 'TRANSFERENCIA A PERSONA INVENTADA' })]: 'casa' }); A.equal(mio.l.filter(m => m.cat === 'casa').length, 2);
  A.deepEqual(M.bancos(todo).map(x => [x.b, x.n]).sort(), [['Revolut', 5], ['Sabadell', 5], ['Trade Republic', 3]]);
});
test('dos bancos con el mismo cargo el mismo día: se quedan los dos; el extracto viejo sin banco no se duplica', () => {
  const c = b => ({ f: '2026-11-01', i: -2, c: 'Café', d: '', ...(b && { b }) }); A.equal(M.unir([c('imagin')], [c('Sabadell')]).length, 2); const l = M.unir([c()], [c('imagin')]); A.deepEqual(l, [c('imagin')]); A.equal(M.unir(l, [c('imagin'), c('imagin')]).length, 2);
});
require('../web/extracto-pdf.js');
const [mayor, menor] = process.versions.node.split('.').map(Number);
test('extracto en PDF de Trade Republic: todas las filas y el saldo cuadra', { skip: mayor < 22 || (mayor === 22 && menor < 13) }, async () => {
  const p = await ExtractoPdf.abrir(new Uint8Array(require('fs').readFileSync(__dirname + '/extracto-inventado.pdf')), require('url').pathToFileURL(__dirname + '/../web/').href), r = ExtractoPdf.leer(p); A.ok(Number.isFinite(r.saldo.s) && r.saldo.f === r.movs.map(m => m.f).sort().at(-1), 'el PDF también dice el saldo');
  A.equal(r.movs.length, 90); A.equal(r.cuadra, true); A.equal(r.banco, 'Trade Republic'); A.deepEqual(r.movs.slice(0, 2), [{ f: '2026-01-01', i: 500, c: 'Incoming transfer from Persona Inventada', d: 'Transferencia' }, { f: '2026-01-04', i: -3.2, c: 'CAFETERIA EL SOL', d: 'Transacción con tarjeta' }]);
  A.ok(r.movs[2].x); A.equal(r.movs[2].i, -150); A.equal(r.movs[4].i, 12.5); A.match(r.movs[4].c, /^Reembolso ZAPATERIA 12,50$/); A.equal(M.preparar(r.movs, {}).l[2].cat, 'nada');
  const iban = p.map(l => l.map(q => q.t.includes('Incoming transfer') ? { ...q, t: 'Ingreso aceptado: ES0000000000000000000000 a DE00000000000000000000' } : q)); A.equal(ExtractoPdf.leer(iban).movs[0].c, 'Ingreso aceptado');
  const falta = p.map(l => l.filter(q => Math.abs(q.y - p[0].find(z => z.t.includes('PANADERIA')).y) > 6 || l !== p[0])); A.equal(ExtractoPdf.leer(falta).cuadra, false); A.equal(ExtractoPdf.leer([[{ t: 'Otra cosa', x: 1, y: 1, w: 9, h: 8 }]]), null);
});
test('avisos de Revolut y Trade Republic, también en inglés', () => {
  const b = t => V.diario(`30 Dec 2026 at 21:05| Banco Revolut ${t}`), si = (t, i, c) => { const a = b(t).apuntes; A.deepEqual([a.length, a[0]?.i, a[0]?.c, a[0]?.b, a[0]?.h], [1, i, c, 'Revolut', '21:05'], t); }, no = t => { const r = b(t); A.deepEqual([r.apuntes.length, r.mal.length], [0, 0], t); };
  si('Revolut| Paid €12.50 at Mercadona', -12.5, 'Mercadona'); si('💳 Mercadona| Paid €1,250.00', -1250, 'Mercadona'); si('Mercadona\n-€12.50 · Balance: €340.10', -12.5, 'Mercadona'); si('Has pagado 12,50 € en Bar Ñ. Saldo: 340,10 €', -12.5, 'Bar Ñ'); si('Refund of €9.99 from Zara', 9.99, 'Zara'); si('| You spent €4.20 at Amazon.es. Balance: €1,336.10', -4.2, 'Amazon.es');
  si('You received €50.00 from Ana', 50, 'Transferencia de Ana'); si('Has enviado 20,00 € a Ana', -20, 'Transferencia a Ana');
  for (const t of ['Your code is 123456 for a payment of €20.00', 'Your payment of €20.00 at Zara was declined', 'Confirm your payment of €20.00 at Zara', 'You topped up €100.00', 'Get €20 when you invite a friend', 'Tu plan de inversión se ha ejecutado: 50,00 € en MSCI World', 'Your monthly budget: you have spent €320.00 of €500.00', '| ']) no(t);
  A.equal(b('Paid £10.00 at Pub').mal.length, 1); A.equal(b('3 new messages €').apuntes.length, 0);
});
test('un traspaso entre tus bancos visto por sus avisos no es gasto, y el pago con aviso doble cuenta una vez', () => {
  const l = V.diario('30 Dec 2026 at 10:00| Banco Trade Republic You sent €100.00 to Persona Inventada\n30 Dec 2026 at 10:01| Banco Revolut You received €100.00 from Persona Inventada\n30 Dec 2026 at 12:00| 12,50 €| Mercadona\n30 Dec 2026 at 12:01| Banco Revolut Paid €12.50 at MERCADONA MADRID\n30 Dec 2026 at 13:00| Banco Revolut Paid €30.00 at Zara.com').apuntes, r = V.conciliar([], l), P = M.preparar(r.l, {});
  A.deepEqual(P.l.filter(m => m.cat !== 'nada').map(m => [m.i, m.c]), [[-12.5, 'Mercadona'], [-30, 'Zara.com']]); A.equal(P.l.filter(m => m.entre).length, 2);
  const x = V.conciliar([{ f: '2026-12-31', i: -30, c: 'OTRA TIENDA', d: '', b: 'imagin' }], l); A.equal(x.casados, 0); A.equal(V.conciliar([{ f: '2026-12-31', i: -30, c: 'ZARA', d: '', b: 'Revolut' }], l).casados, 1);
});
test('un aviso pegado en el panel se lee como los que llegan solos', () => {
  const l = t => V.diario(V.pegado(t), Q).apuntes.map(a => [a.i, a.c]); A.deepEqual(l('Paid €12.50 at Mercadona'), [[-12.5, 'Mercadona']]); A.deepEqual(l('Mercadona\nPaid €12.50'), [[-12.5, 'Mercadona']]); A.deepEqual(l('Has pagado 3 € en Bar Sol\nHas pagado 4 € en Bar Luna'), [[-3, 'Bar Sol'], [-4, 'Bar Luna']]);
  A.deepEqual(l('12,40 € | Mercadona'), [[-12.4, 'Mercadona']]); A.deepEqual(l('Your payment of €20.00 at Zara was declined'), []); A.equal(V.pegado('Sueño 7,2'), 'Sueño 7,2'); A.deepEqual(l('Has pagado 3 € en Bar Sol\nTu código es 123456'), [[-3, 'Bar Sol']]); A.deepEqual(l('Tu código es 123456'), []);
});
test('lo normal con una cuenta de uso irregular no es cero, y un viaje no lo dispara', () => {
  const l = [{ f: '2026-01-10', i: -5, c: 'PRUEBA' }]; /* un pago suelto meses antes de empezar a usarla */
  for (let f = '2026-06-01', n = 0; f <= '2026-12-28'; f = M.mas(f, 7), n++) { l.push({ f: M.mas(f, 3), i: -10, c: 'BAR SOL' }, { f: M.mas(f, 5), i: -30, c: 'MERCADONA' }); if (n % 3 === 0) l.push({ f, i: -21, c: 'CAFE LUNA' }); }
  for (let d = 5; d <= 16; d++) l.push({ f: `2026-12-${String(d).padStart(2, '0')}`, i: -200, c: `MERPAGO*TIENDA${d}, 4.000,00 MXN, exchange rate: 0,05` });
  l.push({ f: '2026-09-02', i: -20, c: 'APP SUELTA, 22,00 $, exchange rate: 0,92' }); l.sort((a, b) => a.f < b.f ? -1 : 1);
  const P = M.preparar(l, {}); A.equal(P.activo, '2026-06-01'); A.equal(P.viaje.size, 12); A.ok(P.viaje.has('2026-12-14') && !P.viaje.has('2026-09-02'));
  const t = V.tabla(P, [], [], '2026-12-30'), c = V.costumbre(t, '2026-12-28'); A.deepEqual([c.n, c.con], [23, 7]); A.equal(Math.round(c.media * 100), Math.round(21 * 7 / 23 * 100)); A.equal(V.costumbre(t, '2026-06-20'), null);
  const S = M.semana(P, '2026-12-14', '2026-12-30'); A.ok(S.normal > 40 && S.normal < 62, S.normal); A.ok(S.cats.find(x => x.c === 'fuera').normal >= 10); const r = V.ritmo(P, '2026-12-30'); A.equal(r.meses, 6); A.ok(r.normal > 150 && r.normal < 230, r.normal);
  A.ok(V.anuario(P, t, '2026').racha.n < 20); A.equal(M.comun([0, 0, 0, 0, 0, 0, 0, 283]), 0); A.equal(M.comun([]), 0); A.equal(M.comun([10, 20, 30]), 20);
});
test('nombres con otra moneda o con la pasarela de pago delante', () => {
  const n = c => M.nombre(c); A.equal(n('MERPAGO*KIOSCO10INVENTADO, 1.234,00 MXN, exchange rate: 0,049, ECB rate: 0,048'), 'Kiosco10inventado'); A.equal(n('BACKBLAZE INC, 7,38 $, exchange rate: 0,92'), 'Backblaze Inc'); A.equal(n('PAYPAL *CABIFY'), 'Cabify'); A.equal(n('Revolut**9033*'), 'Revolut'); A.equal(n('PAYPAL'), 'Paypal');
  A.equal(M.categoria({ c: 'PAYPAL *CABIFY', d: '' }), 'transporte'); A.equal(M.clave({ c: 'MERPAGO*CAFE SOL, 1.234,00 MXN, exchange rate: 0,1' }), M.clave({ c: 'MERPAGO*CAFE SOL, 2.345,00 MXN, exchange rate: 0,2' }));
});
const CONSOLIDADO = (dia2 = '-12,50€') => `"Cuentas corrientes Resúmenes",,,,,,,,,,,
"Cuenta personal (EUR)",,,,,,,,,,,
"Saldo de apertura","100,00€",,,,,,,,,,
"Cuentas de Ahorro Transaction Statements",,,,,,,,,,,
"Fecha","Descripción","TAE","TIN","Interés bruto","Interés neto",,,,,,
"1/1/26","Interés neto pagado","1.15%","1.15%","0,01€","0,01€",,,,,,
"Cuentas corrientes Estado de transacciones",,,,,,,,,,,
"Cuenta personal (EUR)",,,,,,,,,,,
"Fecha","Descripción","Categoría","Entradas/salidas de dinero","Saldo","Impuestos retenidos","Otros impuestos","Comisiones",,,,
"2 ene 2026","Pago de PERSONA INVENTADA PRUEBA","Recargar","1.000,00€","1.100,00€","0,00€","0,00€","0,00€",,,,
"3 ene 2026","Mercadona","Comercio","${dia2}","1.087,50€","0,00€","0,00€","0,00€",,,,
"4 ene 2026","To Persona Inventada","Otras","-50,00€","1.037,50€","0,00€","0,00€","0,00€",,,,
"5 ene 2026","Bizum purchase at: AMAZON","Otras","-20,00€","1.017,50€","0,00€","0,00€","0,00€",,,,
"6 ene 2026","Bizum payment to: Otra P.P.","Otras","-7,00€","1.010,50€","0,00€","0,00€","0,00€",,,,
"7 ene 2026","Bizum payment to: Persona I.P.","Otras","-10,50€","1.000,00€","0,00€","0,00€","0,00€",,,,
"8 ene 2026","Dinero añadido a través de BIZUM","Recargar","8,00€","1.008,00€","0,00€","0,00€","0,00€",,,,
"9 ene 2026","Una recarga de Apple Pay con *1234","Recargar","92,00€","1.100,00€","0,00€","0,00€","0,00€",,,,
"10 ene 2026","To Cuenta\u00a0Remunerada","Otras","-100,00€","1.000,00€","0,00€","0,00€","0,00€",,,,
"11 ene 2026","Conversión a USD","Cambio","-10,00€","990,00€","0,00€","0,00€","0,00€",,,,
"12 feb 2026","Pago de PERSONA INVENTADA PRUEBA","Recargar","5,00€","995,00€","0,00€","0,00€","0,00€",,,,
"13 sept 2026","Pago de PERSONA INVENTADA PRUEBA","Recargar","5,00€","1.000,00€","0,00€","0,00€","0,00€",,,,
"14 sept 2026","To Persona Inventada","Otras","-50,00€","950,00€","0,00€","0,00€","0,00€",,,,
"15 dic 2026","To Persona Inventada Prueba","Otras","-50,00€","900,00€","0,00€","0,00€","0,00€",,,,
"16 dic 2026","Return: TIENDA SOL","Reembolso","3,00€","903,00€","0,00€","0,00€","0,00€",,,,
"Total",,,"803,00€",,"0,00€","0,00€","0,00€",,,,
"Glosario",,,,,,,,,,,
`;
test('Revolut, extracto consolidado: solo los movimientos, con el saldo comprobado y los traspasos aparte', () => {
  const r = M.movimientos(M.csv(CONSOLIDADO()), 'cualquiera.csv'); A.deepEqual([r.banco, r.movs.length, r.saltadas, r.cuadra, r.yo], ['Revolut', 15, 0, true, 'Persona Inventada Prueba']);
  A.deepEqual(r.movs.filter(m => !m.x).map(m => [m.f, m.i, m.c]), [['2026-01-03', -12.5, 'Mercadona'], ['2026-01-05', -20, 'AMAZON'], ['2026-01-06', -7, 'Bizum a Otra P.P.'], ['2026-01-08', 8, 'Bizum recibido'], ['2026-12-16', 3, 'TIENDA SOL']]);
  A.equal(r.movs.filter(m => m.y).length, 7); A.ok(r.movs.some(m => m.x && m.c === 'Recarga con Apple Pay')); const mal = M.movimientos(M.csv(CONSOLIDADO('-12,40€')), 'x.csv'); A.deepEqual([mal.cuadra, mal.malas], [false, 1]);
  const al = M.csv(CONSOLIDADO()), inv = [...al.slice(0, 9), ...al.slice(9, 24).reverse(), ...al.slice(24)]; A.equal(M.movimientos(inv, 'x.csv').cuadra, true);
  /* el mismo nombre en otro banco: también es el titular; otra persona, no */
  const P = M.preparar([...r.movs.map(({ y, ...m }) => ({ ...m, b: 'Revolut' })), { f: '2026-06-01', i: 77, c: 'Incoming transfer from PERSONA INVENTADA PRUEBA', d: '', b: 'Trade Republic' }, { f: '2026-06-02', i: 1500, c: 'NOMINA EMPRESA SOL', d: '', b: 'Sabadell' }, { f: '2026-06-03', i: -30, c: 'Transferencia a Persona Distinta', d: '', b: 'Sabadell' }], {});
  A.deepEqual(P.l.filter(m => m.b !== 'Revolut').map(m => m.cat === 'nada'), [true, false, false]);
  A.equal(M.fecha('30 dic 2026'), '2026-12-30'); A.equal(M.fecha('3 Jan 2026'), '2026-01-03'); A.equal(M.fecha('31 feb 2026'), null); A.equal(M.fecha('5 xyz 2026'), null);
});
test('dos personas que se mandan dinero alguna vez no son el titular', () => {
  const l = [['Tipo', 'Producto', 'Fecha de inicio', 'Descripción', 'Importe', 'Comisión', 'Divisa', 'Estado'], ...[[-41, 'Transferencia a Otra Persona'], [-42, 'Transferencia a Otra Persona'], [43, 'Transferencia de OTRA PERSONA'], [-5, 'Bar Sol']].map(([i, c], n) => ['Transferencia', 'Actual', `2026-07-0${n + 1} 10:00:00`, c, String(i), '0.00', 'EUR', 'COMPLETADO'])];
  const r = M.movimientos(l, 'x.csv'); A.equal(r.yo, null); A.equal(r.movs.length, 4); A.ok(!r.movs.some(m => m.x));
});
test('lo que te devuelven se resta del gasto y no cuenta como ingreso', () => {
  const p = l => M.preparar(l.map(([f, i, c, d = '']) => ({ f, i, c, d })), {}), q = P => P.l.map(m => m.q);
  /* cena de 80 y tres amigos: queda tu parte; la compra tuya, aunque sea más reciente, no se toca */
  let P = p([['2026-10-03', -80, 'BAR SOL'], ['2026-10-04', -95, 'ZARA'], ['2026-10-05', 20, 'Bizum recibido'], ['2026-10-05', 20, 'Bizum de Ana'], ['2026-10-06', 20, 'Bizum recibido']]); A.deepEqual(q(P), [-20, -95, 0, 0, 0]);
  const S = M.semana(P, '2026-09-28', '2026-10-30'); A.deepEqual([S.gasto, S.ingresos, S.devuelto], [115, 0, 60]); A.equal(S.cats.find(c => c.c === 'fuera').hoy, 20); A.equal(V.unDia(P, [], [], '2026-10-03', '').gasto, 20); A.equal(V.anuario(P, V.tabla(P, [], [], '2026-10-30'), '2026').dia, 115);
  /* si no cabe en uno, en varios; y lo que sobra sigue siendo ingreso. Nunca en negativo */
  P = p([['2026-10-03', -10, 'BAR SOL'], ['2026-10-04', -15, 'BAR LUNA'], ['2026-10-05', -.2, 'VENDING'], ['2026-10-06', 40, 'Bizum recibido']]); A.deepEqual(q(P), [0, 0, -.2, 15]);
  A.deepEqual(q(p([['2026-06-03', -50, 'BAR SOL'], ['2026-10-06', 40, 'Bizum recibido']])), [-50, 40]);
  /* devolución de una tienda: al mismo comercio, y mejor al importe exacto */
  P = p([['2026-10-01', -30, 'TIENDA SOL'], ['2026-10-02', -58, 'TIENDA SOL'], ['2026-10-03', -70, 'BAR SOL'], ['2026-10-09', 30, 'TIENDA SOL']]); A.deepEqual(q(P), [0, -58, -70, 0]);
  /* nómina, transferencias y fijos no se tocan; y con otra categoría un Bizum vuelve a ser ingreso */
  A.deepEqual(q(p([['2026-10-01', -800, 'ALQUILER PISO'], ['2026-10-02', -5, 'BAR SOL'], ['2026-10-03', 1500, 'NOMINA EMPRESA SOL'], ['2026-10-04', 3, 'Transferencia de Ana']])), [-800, -5, 1500, 3]);
  A.deepEqual(M.preparar([{ f: '2026-10-01', i: -50, c: 'BAR SOL', d: '' }, { f: '2026-10-02', i: 20, c: 'Bizum recibido', d: '' }], { 'bizum recibido': 'otros' }).l.map(m => m.q), [-50, 20]);
});

test('saldo en teoría: lo último que dijo cada banco y lo que ha pasado después', () => {
  const m = (f, i, c, b) => ({ f, i, c, d: '', b }), pago = (f, h, i, c, b) => ({ k: 'pago', f, h, i, c, ...(b && { b, banco: true }) }), HOY = '2026-10-20';
  const movs = [m('2026-10-01', 1000, 'NOMINA', 'Uno'), m('2026-10-10', -100, 'TRANSFERENCIA A OTRO', 'Uno'), m('2026-10-11', 100, 'INGRESO', 'Dos'), m('2026-10-12', -30, 'BAR SOL', 'Dos')];
  const s = (saldos, ap = []) => { const e = { movs, apuntes: ap, saldos }; return V.saldo(e, V.reune(e, HOY).P, HOY); };
  assertNull(s({})); assertNull(s(undefined));
  let r = s({ Uno: { f: '2026-10-10', s: 900 }, Dos: { f: '2026-10-12', s: 70 } }); A.equal(r.total, 970); A.deepEqual(r.bancos.map(x => [x.b, x.s]), [['Uno', 900], ['Dos', 70]]); A.deepEqual(r.falta, []);
  /* la serie de atrás: antes de la nómina no había nada, y mover dinero entre bancos no cambia el total */
  const en = f => r.serie.find(x => x.f === f)?.s; A.equal(en('2026-10-20'), 970); A.equal(en('2026-10-12'), 970); A.equal(en('2026-10-11'), 1000);
  /* un pago del iPhone posterior al extracto resta; el que ya está en el extracto, no; el anterior a todos los saldos, tampoco */
  r = s({ Uno: { f: '2026-10-10', s: 900 }, Dos: { f: '2026-10-12', s: 70 } }, [pago('2026-10-19', '13:00', -12.5, 'Bar Luna'), pago('2026-10-12', '21:00', -30, 'Bar Sol'), pago('2026-10-05', '10:00', -8, 'Otro banco')]); A.equal(r.total, 957.5); A.equal(r.aparte, -12.5); A.equal(r.serie.at(-2).s, 957.5); A.equal(r.serie.at(-3).s, 970);
  /* con el banco sabido, va a su banco; y una nómina recibida suma */
  r = s({ Uno: { f: '2026-10-10', s: 900 }, Dos: { f: '2026-10-12', s: 70 } }, [pago('2026-10-19', '13:00', -10, 'Bar Luna', 'Dos')]); A.equal(r.bancos.find(x => x.b === 'Dos').s, 60);
  /* pasar dinero a la hucha del mismo banco no lo hace desaparecer; una recarga sí cuenta */
  { const e = { movs: [{ ...m('2026-10-01', 50, 'Recarga con Apple Pay', 'Uno'), x: true }, { ...m('2026-10-02', -40, 'To Cuenta Remunerada', 'Uno'), x: true }, m('2026-10-03', -5, 'BAR SOL', 'Uno'), { ...m('2026-10-05', -10, 'To Cuenta Remunerada', 'Uno'), x: true }], apuntes: [], saldos: { Uno: { f: '2026-10-03', s: 45 } } }, q = V.saldo(e, V.reune(e, HOY).P, HOY); A.equal(q.total, 45); A.equal(q.serie[0].s, 50); A.equal(q.serie.find(x => x.f === '2026-10-02').s, 50); }
  /* saldo escrito a mano hoy a las 14:00: lo pagado por la mañana ya está dentro */
  r = s({ Uno: { f: HOY, s: 500, m: true, h: '14:00' } }, [pago(HOY, '09:00', -5, 'Café'), pago(HOY, '18:00', -7, 'Pan')]); A.equal(r.total, 493); A.deepEqual(r.falta, ['Dos']);
});
const assertNull = x => A.equal(x, null);

test('cada lector dice el último saldo, esté arriba o abajo', () => {
  const l = f => M.movimientos(f, 'banco.csv').saldo, C = ['Fecha', 'Concepto', 'Importe', 'Saldo'];
  A.deepEqual(l([C, ['01/10/2026', 'UNO', '-10,00', '90,00'], ['02/10/2026', 'DOS', '-20,00', '70,00']]), { f: '2026-10-02', s: 70 });
  A.deepEqual(l([C, ['02/10/2026', 'DOS', '-20,00', '70,00'], ['01/10/2026', 'UNO', '-10,00', '90,00']]), { f: '2026-10-02', s: 70 });
  A.deepEqual(l([C, ['02/10/2026', 'DOS', '-20,00', '70,00'], ['02/10/2026', 'UNO', '-10,00', '90,00']]), { f: '2026-10-02', s: 70 }, 'mismo día, lo nuevo arriba');
  A.deepEqual(l([C, ['02/10/2026', 'UNO', '-10,00', '90,00'], ['02/10/2026', 'DOS', '-20,00', '70,00']]), { f: '2026-10-02', s: 70 }, 'mismo día, lo nuevo abajo');
  A.equal(l([C.slice(0, 3), ['01/10/2026', 'UNO', '-10,00']]), undefined);
  const R = ['Type', 'Product', 'Started Date', 'Completed Date', 'Description', 'Amount', 'Fee', 'Currency', 'State', 'Balance'], fila = (p, f, i, s, e = 'COMPLETED') => ['Card Payment', p, `${f} 10:00:00`, `${f} 11:00:00`, 'Bar Sol', i, '0.00', 'EUR', e, s];
  A.deepEqual(l([R, fila('Current', '2026-10-01', '-10.00', '90.00'), fila('Current', '2026-10-02', '-20.00', '70.00'), fila('Savings', '2026-10-02', '5.00', '305.50'), fila('Current', '2026-10-03', '-9.00', '', 'PENDING')]), { f: '2026-10-02', s: 375.5 });
});

test('el tiempo por horas y las cuentas atrás', () => {
  const p = Array(24).fill(10), k = Array(24).fill(3); p[17] = 70; p[18] = 80; k[17] = k[18] = 61; A.deepEqual(V.lluvia({ p, k }), { a: 17, b: 19, p: 80, que: 'lluvia' }); A.equal(V.lluvia({ p, k }, 19), null); A.equal(V.lluvia({ p, k: Array(24).fill(3) }), null, 'nublado con probabilidad no es lluvia'); A.equal(V.lluvia({ max: 1 }), null); A.equal(V.lluvia(null), null);
  k[17] = 73; A.equal(V.lluvia({ p, k }).que, 'nieve');
  const ev = (t, f, dia = true) => ({ t, ini: dia ? f : `${f}T10:00`, fin: dia ? M.mas(f, 1) : `${f}T11:00`, dia }), l = V.cuentas([ev('Pádel', '2026-10-22', false), ev('Dentista', '2026-10-25', false), ev('Viaje a Roma', '2026-11-02'), ev('Viaje a Roma', '2026-11-03'), ev('Mañana', '2026-10-21'), ev('Lejos', '2027-03-01')], '2026-10-20'); A.deepEqual(l.map(x => [x.t, x.n]), [['Dentista', 5], ['Viaje a Roma', 13]]);
  const c = V.cuerpo([{ k: 'salud', f: '2026-10-19', h: '08:00', sue: 6, pas: 5000 }, { k: 'salud', f: '2026-10-20', h: '08:00', sue: 8 }], '2026-10-20'); A.equal(c.sue7, 6); A.equal(c.hoy.sue, 8); A.equal(c.ayer.pas, 5000); A.equal(c.sue28, null); A.equal(V.cuerpo([], '2026-10-20'), null);
});

test('almanaque: santos, festivos, Pascua y cambios de hora', () => {
  const Q = globalThis.Almanaque; A.equal(Q.santo('2026-03-19').t, 'San José'); A.equal(Q.santo('2026-12-30').t, 'San Raúl'); A.equal(Q.santo('2026-02-07'), null);
  A.deepEqual([2024, 2025, 2026, 2027, 2038].map(Q.pascua), ['2024-03-31', '2025-04-20', '2026-04-05', '2027-03-28', '2038-04-25']); A.equal(Q.festivo('2027-03-26'), 'Viernes Santo'); A.equal(Q.festivo('2026-10-12'), 'Fiesta Nacional'); A.equal(Q.festivo('2026-10-13'), '');
  A.deepEqual(Q.proxFestivo('2026-12-30'), { f: '2027-01-01', t: 'Año Nuevo', n: 2 });
  A.equal(Q.cambioHora('2026-10-24'), 'atrasa', 'la víspera, que es cuando sirve'); A.equal(Q.cambioHora('2026-10-25'), ''); A.equal(Q.cambioHora('2026-03-28'), 'adelanta');
  const g = Q.gente({ l: [{ c: 'Bizum a Raúl P.' }, { c: 'Bizum recibido' }] }, [{ t: 'Cena con Javier y Marta' }]); A.deepEqual(Q.felicita('2026-12-30', g), ['Raúl']); A.deepEqual(Q.felicita('2026-12-03', g), ['Javier']); A.deepEqual(Q.felicita('2026-02-07', g), []);
});

test('la portada elige lo que importa, y no siempre es el dinero', () => {
  const J = globalThis.Hoy, HOY = '2026-10-21', ev = (t, a, b, f = HOY) => ({ t, ini: `${f}T${a}`, fin: `${f}T${b}`, dia: false }), dia1 = (t, f = HOY) => ({ t, ini: f, fin: M.mas(f, 1), dia: true }), P0 = { l: [], fijos: [] }, lluvia = (a, b, k = 61) => ({ max: 15, min: 8, llu: 5, cod: k, p: Array.from({ length: 24 }, (_, h) => h >= a && h < b ? 80 : 5), k: Array.from({ length: 24 }, (_, h) => h >= a && h < b ? k : 3) });
  const p = o => J.portada({ hoy: HOY, h: '10:00', evs: [], t: null, P: P0, cu: null, gente: new Map(), ...o });
  A.equal(p({ evs: [ev('Dentista', '10:40', '11:30')], t: lluvia(11, 14) }).t, 'Dentista en 40 minutos'); A.match(p({ evs: [ev('Dentista', '10:40', '11:30')], t: lluvia(11, 14) }).s, /Lluvia desde las 11:00\./);
  A.equal(p({ evs: [ev('Cena', '21:00', '23:00')], t: lluvia(12, 14) }).t, 'Lluvia desde las 12:00: coge paraguas'); A.equal(p({ t: lluvia(8, 13) }).t, 'Lluvia hasta las 13:00'); A.equal(p({ t: lluvia(12, 14, 73) }).t, 'Nieve desde las 12:00');
  A.equal(p({ evs: [ev('Taller', '09:00', '12:00')] }).t, 'Taller, hasta las 12:00'); A.equal(p({ evs: [dia1('Cumpleaños de Ana'), ev('Cena', '21:00', '23:00')] }).t, 'Hoy, Cumpleaños de Ana');
  A.equal(p({ hoy: '2026-10-12' }).t, 'Hoy es festivo: Fiesta Nacional'); A.match(p({ hoy: '2026-10-24', h: '20:00' }).t, /Esta noche se atrasa una hora el reloj/);
  A.equal(p({ P: { l: [], fijos: [{ nombre: 'Alquiler', importe: 640, proximo: '2026-10-22' }] } }).t, 'Mañana te cobran Alquiler'); A.match(p({ cu: { hoy: { sue: 5 }, sue28: 7 } }).t, /Has dormido 5\u00a0h, 2\u00a0h menos de lo normal/);
  A.equal(p({ h: '19:30', evs: [ev('Médico', '09:15', '10:00', '2026-10-22')] }).t, 'Mañana, Médico a las 09:15'); A.equal(p({}).t, 'Hoy es Santa Úrsula'); A.equal(p({ hoy: '2026-10-22' }).t, 'Hoy es jueves');
});

test('el cielo de cada hora: de noche oscuro, de día claro, sin saltos, y con nubes más gris', () => {
  const Z = globalThis.Piezas, claro = c => c[0] * .3 + c[1] * .59 + c[2] * .11; for (const f of ['2026-01-15', '2026-03-29', '2026-06-21', '2026-10-25', '2026-12-25']) { const q = V.sol(f, 40.42, -3.7), s = { sale: q.sale / 60, pone: q.pone / 60 }, medio = (s.sale + s.pone) / 2, vivo = c => Math.max(...c) - Math.min(...c); A.ok(claro(Z.color(medio, s, 0)) > 140 && claro(Z.color((medio + 12) % 24, s, 0)) < 40, f); A.ok(vivo(Z.color(medio, s, 1)) < vivo(Z.color(medio, s, 0)), f); let a = Z.color(0, s, 0); for (let h = 0; h < 24; h += .1) { const c = Z.color(h, s, 0); A.ok(c.every(v => v >= 0 && v <= 255), `${f} ${h}`); A.ok(Math.max(...c.map((v, i) => Math.abs(v - a[i]))) < 26, `salto el ${f} a las ${h.toFixed(1)}`); a = c; } A.ok(Math.max(...Z.color(23.99, s, 0).map((v, i) => Math.abs(v - Z.color(0, s, 0)[i]))) < 12, `medianoche ${f}`); }
});

test('la franja: dos planes a la vez no se tapan, y nada sale a medias', () => {
  const Z = globalThis.Piezas, dia = o => ({ nombre: '', corto: 'Mié 30', sale: 8.6, pone: 17.9, nubes: () => .5, sabe: true, llueve: () => false, planes: [], pagos: [], sitios: [], ...o });
  A.deepEqual(Z.carriles([{ a: 9, b: 10, t: 'Uno' }, { a: 9.5, b: 11, t: 'Dos' }, { a: 9.6, b: 9.9, t: 'Tres' }, { a: 13, b: 14, t: 'Sola' }]).map(x => [x.t, x.k, x.mas]).sort(), [['Dos', 1, 1], ['Sola', -1, 0], ['Uno', 0, 0]]);
  const h = Z.franja({ ahora: 12, dias: [dia({ sueno: { a: -.5, b: 7, h: 7.2 } }), dia({ sueno: { a: 1, b: 8, h: 7 }, planes: [{ a: 20, b: 26, t: 'Cena <b>' }], pagos: [{ h: 9.5, t: 'Bar, 3,00 €' }], sitios: [{ a: 9, b: 18, t: 'Trabajo' }], llueve: x => x === 17 }), dia()] }); A.ok(!/NaN|undefined|null/.test(h), h.match(/.{30}(NaN|undefined|null).{10}/)?.[0]); A.ok(h.includes('Cena &#60;b&#62;') && !h.includes('Cena <b>')); A.equal(h.match(/class="sue"/g).length, 2); A.equal(h.match(/class="pago"/g).length, 1);
  A.deepEqual(Z.marcas(117), [0, 50, 100]); A.deepEqual(Z.marcas(4300, 1500), [2000, 3000, 4000]); A.deepEqual(Z.marcas(12), [0, 5, 10]); A.ok(Z.marcas(981.6, 977.6).every(x => x >= 977.6 && x <= 981.6)); A.equal(Z.dur(7.2), '7 h 12'); A.equal(Z.dur(8), '8 h'); A.equal(Z.dur(.2), '12 min'); A.equal(Z.hm(-.5), '23:30');
});

test('con quién hace que no quedas: la última vez, y la próxima si la hay', () => {
  const ev = (f, t) => ({ t, ini: `${f}T20:00`, fin: `${f}T22:00`, dia: false }), l = V.personas([ev('2026-11-13', 'Cena con Marta'), ev('2026-12-01', 'Café con Marta y Luis'), ev('2026-12-29', 'Comida con Ana'), ev('2027-01-02', 'Cena con Luis'), ev('2025-01-01', 'Cena con Eva'), ev('2027-01-09', 'Cine con Pablo'), ev('2026-12-20', 'Reunión con el equipo')], '2026-12-30');
  A.deepEqual(l.map(x => [x.n, x.van, x.veces, x.proximo]), [['Marta', 29, 2, ''], ['Luis', 29, 1, '2027-01-02'], ['Ana', 1, 1, '']]);
});

test('pasos de ayer se apuntan en ayer, y el sueño vale en horas y minutos', () => {
  const l = V.linea('30 Dec 2026 at 08:10| Pasos ayer 8.432 count'); A.deepEqual([l.f, l.pas], ['2026-12-29', 8432]); A.equal(V.linea('2026-12-30 08:10 | Pasos de ayer: 7120').f, '2026-12-29'); A.equal(V.linea('2026-12-30 08:10 | Pasos 500').f, '2026-12-30');
  A.equal(V.linea('2026-12-30 08:10 | Sueño 7:12:30').sue, 7.21); A.equal(V.linea('2026-12-30 08:10 | Sueño 23:40-07:10').sue, 7.5);
  for (const [t, n] of [['7 h 12 min', 7.2], ['7 hr, 12 min', 7.2], ['7 hours and 12 minutes', 7.2], ['7h 12', 7.2], ['7 h y 30', 7.5], ['432 min', 7.2], ['432', 7.2], ['25920', 7.2], ['25,920 sec', 7.2], ['7,2', 7.2], ['7.2 hr', 7.2], ['0:45:00 0:15:00 6:00:00', 7]]) A.equal(V.linea(`2026-12-30 08:10 | Sueño ${t}`)?.sue, n, t);
  for (const t of ['Sueño 7:15 8.312 pasos', 'Sueño 7 h 15 Pasos 8312', 'Sueño 7:15 · Pasos ayer: 8.312']) { const r = V.linea(`2026-12-30 08:10 | ${t}`); A.deepEqual([r.sue, r.pas], [7.25, 8312], t); }
  const j = V.linea('2026-12-30 08:10 | Sueño 7,25 · Pasos 8.312'); A.deepEqual([j.sue, j.pas], [7.25, 8312]); const k = V.linea('2026-12-30 08:10 | Sueño 7:15 Pasos 8312'); A.deepEqual([k.sue, k.pas], [7.25, 8312]);
  const d = V.diario('30 Dec 2026 at 08:10| Sueño 0:45:00\n1:15:00\n5:00:00\n30 Dec 2026 at 08:11| Pasos ayer 900\ncosa rara'); A.deepEqual(d.apuntes.map(x => x.sue ?? x.pas), [7, 900]); A.deepEqual(d.mal, ['cosa rara']);
});

test('Salud muchas veces al día: los pasos no acaban como pago, los días no se mezclan y el sueño de madrugada no cuenta', () => {
  const S = '31 Dec 2026 at 09:10', d = t => V.diario(`${S}| ${t}`), pas = t => d(t).apuntes.map(a => [a.k, a.f, a.pas]);
  for (const t of ['8432 count', '8,432 count', '8.432 recuentos', '8432 steps']) A.deepEqual(pas(t), [['salud', '2026-12-31', 8432]], t); A.deepEqual(d('8432,00 € | count').apuntes, []); A.deepEqual(d('3,50 € | Count Coffee').apuntes.map(a => a.c), ['Count Coffee']);
  for (const t of ['Pasos 7900 count\n120 count', '7900 count\n120 count', 'Pasos ayer 7900 count\n120 count']) { const r = V.diario(`${S}| ${t}\n${S}| 5,00 € | Bar`); A.deepEqual(r.apuntes.map(a => a.i), [-5], t); A.equal(r.mal.length, 1, t); }
  for (const t of ['Pasos ', 'Pasos ayer', 'Sueño ', 'Suen\u0303o', '']) A.deepEqual(d(t), { apuntes: [], mal: [] }, t);
  const a = (h, o, f = '2026-12-31') => ({ k: 'salud', f, h, ...o }), dia = l => V.salud(V.juntar([], l), '2026-12-31');
  A.deepEqual(dia([a('00:45', { sue: 6.4 }), a('07:40', { sue: 7.2 }), a('13:00', { sue: 7.2 }), a('20:30', { sue: 7.2 }), a('23:50', { sue: 6.9 })]), { sue: 7.2, visto: '07:40' }); A.deepEqual(dia([a('05:10', { sue: 4.9 }), a('08:00', { sue: 7.5 })]), { sue: 7.5, visto: '08:00' }); A.deepEqual(dia([a('00:45', { sue: 6.4 })]), {}); A.equal(dia([a('22:00', { sue: 7 })]).sue, 7);
  A.equal(dia([a('10:00', { pas: 900 }), a('23:10', { pas: 9100 }), a('08:00', { pas: 9800 })]).pas, 9800, 'vale el mayor');
  const mil = V.juntar([], Array.from({ length: 900 }, (_, i) => a(V.hm(300 + i), { pas: i * 9 })).concat(Array.from({ length: 900 }, (_, i) => a(V.hm(300 + i), { sue: 7.2 })))); A.ok(mil.length <= 3, `quedan ${mil.length}`); A.deepEqual(V.juntar(mil, mil), mil);
});

test('ficha de una cita: sitio, notas y enlaces, sin restos de Meet ni enlaces peligrosos', () => {
  const v = (...l) => M.eventos(cal(cita('DTSTART;TZID=Europe/Madrid:20261230T100000', 'DTEND;TZID=Europe/Madrid:20261230T110000', 'UID:z', 'SUMMARY:Cita', ...l)), ICAL, HOY)[0];
  const a = v('LOCATION:Calle Mayor 12\\, Madrid', 'DESCRIPTION:Traer <b>DNI</b><br>y las &amp; fotos\\n\\n-::~:~::~:~:~::~:~::-\\nUnirse con Google Meet: https://meet.google.com/abc-defg-hij\\n\\nNo edites esta sección.\\n-::~:~::~:~:~::~:~::-'); A.equal(a.l, 'Calle Mayor 12, Madrid'); A.match(a.n, /^Traer DNI\ny las & fotos/); A.doesNotMatch(a.n, /~|meet\.google/); A.equal(a.v, 'https://meet.google.com/abc-defg-hij');
  const b = v('URL:javascript:alert(1)', 'DESCRIPTION:<img src=x onerror=alert(1)>hola'); A.ok(!b.u && !b.v); A.equal(b.n, 'hola'); A.equal(v('X-GOOGLE-CONFERENCE:https://meet.google.com/zzz-yyyy-xxx').v, 'https://meet.google.com/zzz-yyyy-xxx'); const c = v(); A.ok(!('l' in c) && !('n' in c) && !('v' in c) && !('u' in c)); A.ok(v('DESCRIPTION:' + 'a'.repeat(3000)).n.length <= 601);
});

const F = globalThis.Fondo, mv = (f, i, c, x) => ({ f, i, c, d: '', ...x }), ev = (ini, fin, t, x) => ({ t, ini, fin, dia: !ini.includes('T'), ...x }), junta = (movs, apuntes = []) => V.reune({ movs, apuntes, reglas: {} }, HOY).P;

test('cada pago tiene un nombre que aguanta datos nuevos', () => {
  const l = [mv('2026-12-01', -5, 'BAR SOL'), mv('2026-12-01', -5, 'BAR SOL'), mv('2026-12-02', -7, 'BAR SOL')], P = junta(l), ids = P.l.map(m => F.idMov(P, m)); A.equal(new Set(ids).size, 3); ids.forEach((id, i) => A.equal(F.mov(P, id), P.l[i]));
  const P2 = junta([mv('2026-11-30', -9, 'OTRO'), ...l]); for (const id of ids) A.equal(F.idMov(P2, F.mov(P2, id)), id); A.equal(F.mov(P, '2020-01-01|-1|nada'), null); A.equal(F.mov(P, ''), null);
  const E = [ev('2026-12-30T10:00', '2026-12-30T11:00', 'A | B')]; A.equal(F.evento(E, F.idEv(E[0])), E[0]); A.equal(F.evento(E, '2026-12-30T12:00|A | B'), E[0], 'si cambia de hora el mismo día, sigue siendo ella'); A.equal(F.evento(E, '2026-12-29T10:00|A | B'), null);
});

test('lo que gastas en una cita: mientras dura y una hora después, y solo con pagos con hora', () => {
  const x = ev('2026-12-29T21:00', '2026-12-29T23:30', 'Cena'), P = junta([], [['20:59', -1], ['21:10', -20], ['23:59', -6]].map(([h, i]) => ({ k: 'pago', f: '2026-12-29', h, i, c: 'BAR SOL' })).concat({ k: 'pago', f: '2026-12-30', h: '00:20', i: -3, c: 'TAXI' }, { k: 'pago', f: '2026-12-30', h: '00:40', i: -9, c: 'TAXI' })); A.deepEqual(F.pagosEn(P, x).map(m => m.i), [-20, -6, -3]); A.deepEqual(F.pagosEn(P, ev('2026-12-29', '2026-12-30', 'Todo el día')), []);
});

test('ritmo, costumbre y meses de un sitio', () => {
  const sab = Array.from({ length: 10 }, (_, i) => M.mas('2026-10-17', i * 7)), P = junta(sab.map(f => mv(f, -10, 'BAR SOL'))), s = F.sitio(P, P.l[0].k, HOY); A.equal(s.dia, 'Casi siempre los sábados'); A.equal(s.cada, 7); A.equal(s.veces, 10); A.equal(s.total, 100); A.equal(s.media, 10); A.deepEqual(s.meses.map(x => x.v), [30, 40, 30]);
  const mitad = sab.flatMap(f => [f, M.mas(f, 4)]), Q2 = junta(mitad.map(f => mv(f, -10, 'BAR SOL'))); A.equal(F.sitio(Q2, Q2.l[0].k, HOY).dia, 'Sobre todo los miércoles y sábados'); const t = junta(Array.from({ length: 21 }, (_, i) => mv(M.mas('2026-12-05', i), -2, 'BAR SOL'))); A.equal(F.sitio(t, t.l[0].k, HOY).dia, '', 'todos los días no es una costumbre');
  A.equal(F.cada(['2026-01-01', '2026-01-02', '2026-03-01', '2026-03-02', '2026-07-01']), null); A.equal(F.sitio(P, 'no-existe', HOY), null); A.equal(F.otroMes('2026-01', -1), '2025-12'); A.equal(F.otroMes('2026-12', 1), '2027-01'); A.equal(F.finDe('2028-02'), '2028-02-29');
});

test('buscar: días, meses, importes, planes, sitios y gente', () => {
  const P = junta([mv('2026-12-01', -31.45, 'MERCADONA'), mv('2026-12-02', -31, 'BAR SOL')]), evs = [ev('2026-11-01T10:00', '2026-11-01T11:00', 'Dentista'), ev('2027-01-04T17:00', '2027-01-04T18:00', 'Dentista', { l: 'Clínica Sur' })], b = q => F.busca(q, { evs, P, gente: [{ n: 'Marta' }], hoy: HOY });
  A.deepEqual(b('15 de agosto').dias, [['dia', '2026-08-15']]); A.deepEqual(b('octubre 2025').dias, [['mes', '2025-10']]); A.deepEqual(b('mañana').dias, [['dia', '2026-12-31']]); A.deepEqual(b('31 de febrero').dias, []); A.deepEqual(b('31,45').movs.map(m => m.i), [-31.45]); A.equal(b('31').movs.length, 2); A.equal(b('DENTISTA').evs[0].x, evs[1], 'primero la que viene'); A.equal(b('clinica').evs.length, 1); A.equal(b('mercad').sitios[0].n, 'Mercadona'); A.equal(b('marta').gente.length, 1); A.equal(b('a').evs.length, 0); for (const q of ['', ' ', '((', '\\', '.*', '%']) A.doesNotThrow(() => b(q));
});

test('sueño por tramos con minutos y segundos', () => {
  const h = t => V.linea(`2026-12-30 08:00 | Sueño ${t}`, Q)?.sue; A.ok(Math.abs(h('12:30\n45:00\n4:02:00'.replace(/\n/g, ' + ')) - 4.99) < .02, String(h('12:30 + 45:00 + 4:02:00'))); A.ok(Math.abs(h('7:12:00') - 7.2) < .01);
});

/* Con «Fill Missing», el iPhone manda los pasos de hoy y, en otro renglón, un 0 por mañana. */
test('los pasos en dos renglones, con un cero debajo, son los de hoy', () => {
  const todo = t => V.diario(t, {}), pas = t => todo(t).apuntes.map(a => [a.f, a.h, a.pas]);
  A.deepEqual(pas('1 Jan 2027 at 22:13| Pasos 4321\n0\n2 Jan 2027 at 00:28| Pasos \n2 Jan 2027 at 00:55| Pasos 40\n0\n'), [['2027-01-01', '22:13', 4321], ['2027-01-02', '00:55', 40]]);
  A.deepEqual(pas('2 Jan 2027 at 10:10| Pasos 4.321 count\n0 count'), [['2027-01-02', '10:10', 4321]]);
  for (const t of ['2 Jan 2027 at 00:10| Pasos 5000\n0', '2 Jan 2027 at 10:10| Pasos 5000\n640', '2 Jan 2027 at 10:10| Pasos 0\n5000']) A.equal(todo(t).mal.length, 1, t);
});
