/* Datos inventados para ver el panel funcionando. Nada de esto es de nadie. */
(raiz => {
  const { iso, dia, mas, lunes } = raiz.Motor, p2 = n => String(n).padStart(2, '0');
  raiz.Demo = ahora => {
    const hoy = iso(ahora), hm = `${p2(ahora.getHours())}:${p2(ahora.getMinutes())}`; let s = 11; const az = () => (s = s * 16807 % 2147483647) / 2147483647, entre = (a, b) => a + az() * (b - a), red = n => Math.round(n * 100) / 100;
    const banco = mas(hoy, -6), ini = mas(hoy, -430), movs = [], apuntes = [], evs = [], tiempo = {}, hora = (a, b) => { const m = Math.round(entre(a, b) * 60); return `${p2(Math.floor(m / 60))}:${p2(m % 60)}`; };
    const pon = (f, h, c, i, solo) => { if (f > hoy || (f === hoy && h > hm)) return; i = red(i); if (f <= banco) movs.push({ f, i, c: c.toUpperCase(), d: '' }); if (!solo && (f > mas(hoy, -45))) apuntes.push({ k: 'pago', f, h, i, c }); };
    const cita = (f, a, b, t, mas) => evs.push({ t, ini: `${f}T${a}`, fin: `${f}T${b}`, dia: false, ...mas });
    const cada = (c, h, n, van, i, t, pre) => { for (let f = mas(hoy, -van); f >= ini; f = mas(f, -Math.round(n + entre(-3, 3)))) { if (c) pon(f, h, c, -(i + entre(-2, 2))); if (t) cita(f, h, `${p2(+h.slice(0, 2) + 2)}${h.slice(2)}`, t); } };
    for (let f = ini; f <= mas(hoy, 14); f = mas(f, 1)) {
      const d = dia(f), w = d.getDay(), m = d.getMonth(), fin = w === 0 || w === 6, viaje = m === 7 && d.getDate() >= 8 && d.getDate() <= 19;
      const llu = az() < [.3, .28, .3, .32, .26, .14, .05, .06, .18, .3, .34, .32][m] ? red(entre(1.5, 18)) : 0, max = Math.round([10, 12, 16, 18, 23, 29, 33, 33, 27, 21, 14, 11][m] + entre(-3, 3));
      tiempo[f] = { max, min: max - Math.round(entre(7, 12)), llu };
      if (!fin && !viaje) { if (w === 1 || w === 4) cita(f, '09:30', '10:30', 'Reunión de equipo', { v: 'https://meet.google.com/abc-defg-hij', n: 'Orden del día:\n1. Qué quedó de la semana pasada\n2. Bloqueos\n3. Reparto' }); if (w === 3) cita(f, '12:00', '13:30', 'Revisión de datos'); }
      if (w === 2 && !viaje) cita(f, '19:30', '21:00', 'Pádel', { l: 'Polideportivo Norte, pista 3' });
      if (f > hoy) continue;
      const quieto = f >= mas(hoy, -1); /* hoy y ayer van aparte, para que siempre haya algo que ver */
      const cerca = f > mas(hoy, -200), sue = red(Math.max(4.4, Math.min(9, entre(5.4, 8.1) + (fin ? .7 : 0)))), poco = sue < 6.2, desp = fin ? hora(8.6, 9.8) : hora(6.9, 7.4);
      const m0 = (+desp.slice(0, 2) * 60 + +desp.slice(3) - Math.round(sue * 60) + 1440) % 1440;
      if (cerca && (f < hoy || desp <= hm)) apuntes.push({ k: 'salud', f, h: desp, sue, de: `${p2(Math.floor(m0 / 60))}:${p2(m0 % 60)}`, a: desp, ...(f < hoy && { pas: Math.round(Math.max(1800, (fin ? 7200 : 8400) - llu * 160 + entre(-3600, 4200))) }) });
      if (f === hoy && hm > '08:00') apuntes.push({ k: 'salud', f, h: `${hm.slice(0, 2)}:00`, pas: (+hm.slice(0, 2) - 7) * 523 });
      if (cerca && !fin && !viaje && (az() < .9 || f >= mas(hoy, -1))) for (const [h, va] of [[hora(8.7, 9.2), true], [hora(17.6, 18.6), false]]) if (f < hoy || h <= hm) apuntes.push({ k: 'sitio', f, h, va, s: 'Trabajo' });
      if (quieto) continue;
      if (viaje) { pon(f, hora(13.5, 15), 'Restaurante El Puerto', -entre(24, 58)); pon(f, hora(18, 20), 'Chiringuito La Ola', -entre(8, 26)); if (d.getDate() === 8) pon(f, '11:20', 'Hotel Mirador', -486, true); continue; }
      if (!fin && az() < .62) pon(f, hora(9.1, 10.4), 'Cafetería Alba', -entre(1.6, 3.4));
      if (!fin && az() < .5) pon(f, hora(8.2, 8.6), 'Metro', -1.5);
      if (w === 6 || w === 3) pon(f, hora(18.7, 20), 'Mercadona', -entre(24, 52));
      if (w === 5 || (w === 6 && az() < .55)) pon(f, hora(21, 22.9), 'Bar La Plaza', -entre(13, 34));
      if (az() < (poco ? .62 : .16)) pon(f, hora(13.8, 15), poco && az() < .5 ? 'Glovo' : 'Bar Casa Lola', -entre(11, 19));
      if (az() < .09) pon(f, hora(16, 23), 'Amazon', -entre(12, 46), true);
      if (az() < .04) pon(f, hora(11, 19), 'Farmacia Central', -entre(5, 14));
      if (az() < .05) pon(f, hora(12, 20), 'Bizum Luis', -entre(8, 25), true);
    }
    cada('Peluquería Nuria', '17:40', 35, 52, 17); cada('Repsol', '19:10', 21, 9, 52); cada('Clínica Dental Sur', '16:30', 92, 61, 45);
    cada('', '20:30', 24, 47, 0, 'Cena con Marta'); cada('', '18:00', 17, 6, 0, 'Café con Luis');
    cita(mas(hoy, 1), '20:30', '23:00', 'Cena con Ana', { l: 'Taberna El Olivo, Calle Mayor 12', n: 'Mesa para dos a nombre de Ana.' }); cita(mas(hoy, 3), '13:30', '16:00', 'Comida familiar', { l: 'Casa de los abuelos' }); cita(mas(hoy, 5), '17:00', '17:45', 'Dentista', { l: 'Clínica Dental Sur' }); evs.push({ t: 'Cumpleaños de Luis', ini: mas(hoy, 4), fin: mas(hoy, 5), dia: true });
    for (const [n, h, c, i, solo] of [[1, '09:12', 'Cafetería Alba', -2.6], [1, '14:20', 'Bar Casa Lola', -13.5], [0, '08:24', 'Metro', -1.5], [0, '09:31', 'Cafetería Alba', -2.9], [0, '14:12', 'Bar Casa Lola', -12.8], [0, '18:52', 'Mercadona', -31.45], [3, '18:15', 'Librería Prólogo', -42.9], [4, '12:40', 'Zapatería Rus', -79.95], [8, '19:05', 'El Corte Inglés', -64.5]]) pon(mas(hoy, -n), h, c, i, solo);
    const mes = (c, i, d, sube = 0, varia = 0) => { const x = dia(hoy); for (let n = 0; n < 15; n++) { const y = new Date(x.getFullYear(), x.getMonth() - n, d, 12), f = iso(y); if (f >= ini && f <= banco) movs.push({ f, i: red(i < 0 ? i - (n < 2 ? sube : 0) - az() * varia : i), c, d: '' }); } };
    mes('NOMINA EMPRESA', 1840, 27); mes('ALQUILER PISO', -640, 2); mes('IBERDROLA', -38, 12, 0, 22); mes('DIGI', -20, 5); mes('GIMNASIO CENTRO', -29.9, 3); mes('NETFLIX', -12.99, 18, 2); mes('SPOTIFY', -11.99, 21);
    for (const m of movs) m.b = 'Banco de ejemplo'; movs.sort((a, b) => a.f < b.f ? -1 : 1); apuntes.sort((a, b) => a.f + a.h < b.f + b.h ? -1 : 1); evs.sort((a, b) => a.ini < b.ini ? -1 : 1);
    /* El tiempo de los próximos días, por horas: hoy cae algo por la tarde, para que se vea cómo avisa. */
    for (let n = -1; n < 8; n++) {
      const t = tiempo[mas(hoy, n)]; if (!t) continue; const frio = t.max <= 3, moja = n === 0 || t.llu >= 1; if (n === 0) t.llu = 4.2; const a = n === 0 ? 17 : 9, b = a + 5;
      t.t = Array.from({ length: 24 }, (_, h) => Math.round((t.min + (t.max - t.min) * Math.max(0, Math.sin((h - 7) / 16 * Math.PI)) ** 1.2) * 10) / 10); t.p = t.t.map((_, h) => !moja ? Math.round(entre(0, 12)) : h >= a && h < b ? Math.round(entre(58, 86)) : Math.abs(h - a) < 3 || Math.abs(h - b) < 3 ? Math.round(entre(20, 42)) : Math.round(entre(2, 14)));
      t.k = t.p.map((p, h) => p >= 50 ? frio ? 73 : 61 : moja ? h > a - 4 && h < b + 3 ? 3 : 2 : h < 10 ? 1 : 0); t.cod = moja ? 61 : 1; t.uv = Math.round([2, 3, 4, 6, 8, 9, 10, 9, 7, 4, 2, 1][dia(mas(hoy, n)).getMonth()] * (moja ? .6 : 1)); t.vie = Math.round(entre(9, 24)); t.aire = Math.round(entre(18, 38));
    }
    return { movs, apuntes, evs, tiempo, reglas: {}, ciudad: 'Madrid', saldos: { 'Banco de ejemplo': { f: banco, s: 2310.45 } } };
  };
})(globalThis);
