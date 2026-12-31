/* La frase del día: elige lo que importa. Devuelve texto; quien pinta es app.js. */
(raiz => {
  const M = raiz.Motor, V = raiz.Vida, Q = raiz.Almanaque, { mas, eur, plano } = M, { min, hm } = V;
  const May = s => s[0].toUpperCase() + s.slice(1), r1 = n => Math.round(n * 10) / 10, horas = n => `${String(r1(n)).replace('.', ',')}\u00a0h`;

  const queHace = t => t?.cod !== undefined ? V.nube(t.cod) : t ? t.llu >= 1 ? ['con lluvia', 'l'] : null : null;

  /* ── La frase del día: candidatas con su peso. La primera es el titular; las tres siguientes, el resto. ── */
  const falta = n => n < 60 ? `${n} ${n === 1 ? 'minuto' : 'minutos'}` : n < 105 ? 'una hora' : `${Math.round(n / 60)} horas`;
  const portada = c => {
    const { hoy, h, evs, t, P, cu, gente } = c, l = [], a = min(h), H = Math.floor(a / 60), pon = (w, titulo, frase = `${titulo}.`, ir) => l.push({ w, t: titulo, s: frase, ir }), ev = e => ['evento', `${e.ini}|${e.t}`], ma = mas(hoy, 1), hoyEv = M.enDia(evs, hoy), hora = x => x.slice(11);
    const citas = hoyEv.filter(e => !e.dia && (e.fin.slice(0, 10) > hoy || hora(e.fin) > h)), ya = citas.find(e => e.ini.slice(0, 10) < hoy || hora(e.ini) <= h), luego = citas.filter(e => e !== ya && hora(e.ini) > h).sort((x, y) => x.ini < y.ini ? -1 : 1);
    if (ya) pon(96, `${ya.t}, hasta las ${ya.fin.slice(0, 10) > hoy ? '24:00' : hora(ya.fin)}`, `Ahora, ${ya.t}, hasta las ${ya.fin.slice(0, 10) > hoy ? '24:00' : hora(ya.fin)}.`, ev(ya));
    luego.slice(0, 2).forEach((e, i) => { const n = min(hora(e.ini)) - a; n <= 90 && !i ? pon(100, `${e.t} en ${falta(n)}`, undefined, ev(e)) : pon(72 - i, `${e.t} a las ${hora(e.ini)}`, undefined, ev(e)); }); if (luego.length > 2) pon(69, `${luego.length} cosas en lo que queda de día`, `Y ${luego.length - 2 === 1 ? 'una cosa' : `${luego.length - 2} cosas`} más hoy.`, ['dia', hoy]);
    for (const e of hoyEv.filter(e => e.dia).slice(0, 2)) pon(/cumple|boda|viaje|aniversario/.test(plano(e.t)) ? 88 : 64, `Hoy, ${e.t}`, undefined, ev(e));
    const fi = Q.festivo(hoy); if (fi) pon(86, `Hoy es festivo: ${fi}`, undefined, ['dia', hoy]); const ch = Q.cambioHora(hoy); if (ch) pon(66, `Esta noche se ${ch} una hora el reloj`);
    const ll = V.lluvia(t, H); if (ll) { const q = May(ll.que); ll.a <= H ? pon(90, `${q} hasta las ${ll.b}:00`, `${q} hasta las ${ll.b}:00.`, ['tiempo', hoy]) : pon(ll.a - H <= 4 ? 90 : 58, `${q} desde las ${ll.a}:00${ll.que === 'lluvia' ? ': coge paraguas' : ''}`, `${q} desde las ${ll.a}:00.`, ['tiempo', hoy]); } else if (t && !t.p && t.llu >= 1) pon(58, 'Hoy toca lluvia', undefined, ['tiempo', hoy]);
    for (const x of P.fijos) if (x.proximo === hoy || x.proximo === mas(hoy, 1)) pon(x.importe >= 100 ? 62 : 38, `${x.proximo === hoy ? 'Hoy' : 'Mañana'} te cobran ${x.nombre}`, `${x.proximo === hoy ? 'Hoy' : 'Mañana'} te cobran ${x.nombre}, ${eur(x.importe, Number.isInteger(x.importe) ? 0 : 2)}.`, ['sitio', x.k]);
    const s = cu?.hoy.sue; if (s && a < 1080) { const d = cu.sue28 ? s - cu.sue28 : 0; if (Math.abs(d) >= 1.2) pon(60, `Has dormido ${horas(s)}, ${horas(Math.abs(d))} ${d < 0 ? 'menos' : 'más'} de lo normal`, undefined, ['sueno', hoy]); }
    if (H >= 18) { const m = M.enDia(evs, mas(hoy, 1)).filter(e => !e.dia && e.ini.slice(0, 10) === mas(hoy, 1)).sort((x, y) => x.ini < y.ini ? -1 : 1)[0]; if (m) pon(56, `Mañana, ${m.t} a las ${hora(m.ini)}`, undefined, ev(m)); }
    const fe = Q.felicita(hoy, gente); if (fe.length) pon(54, `Felicita a ${fe.join(' y ')}: hoy es ${Q.santo(hoy).t}`, undefined, ['persona', fe[0]]);
    if (evs.length && H < 19 && M.tardeLibre(evs, hoy)) pon(luego.length || ya ? 28 : 48, 'Tienes la tarde libre', undefined, ['dia', hoy]);
    const q = queHace(t); if (t && !ll && t.llu < 1) pon(20, `Día ${q ? q[0] : 'sin lluvia'}, entre ${Math.round(t.min)}° y ${Math.round(t.max)}°`, undefined, ['tiempo', hoy]); if (evs.length && !hoyEv.length && !l.some(x => /tarde libre/.test(x.t))) pon(26, 'Hoy no tienes nada en la agenda', undefined, ['dia', ma]);
    if (!l.length) { const x = Q.santo(hoy); pon(1, x ? `Hoy es ${x.t}` : `Hoy es ${V.DIAS[M.dia(hoy).getDay()]}`); }
    l.sort((x, y) => y.w - x.w); return { t: l[0].t, ir: l[0].ir, s: l.slice(1, 4).map(x => x.s).join(' ') };
  };

  /* Un día que ya pasó, contado con lo que hay. */
  const junta = l => l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} y ${l.at(-1)}`;

  /* Hace un año, y el sitio al que más vas: sale de tus movimientos y tu agenda. */
  const recuerdo = (P, evs, f) => { const a = `${+f.slice(0, 4) - 1}${f.slice(4) === '-02-29' ? '-02-28' : f.slice(4)}`, s = [...new Set([...M.enDia(evs, a).map(e => e.t), ...P.l.filter(m => m.f === a && m.i < 0 && !m.fijo && !['nada', 'bizum', 'efectivo', 'subs', 'casa'].includes(m.cat)).map(m => M.nombre(m.c))])]; return s.length ? { f: a, l: s.slice(0, 3) } : null; };

  raiz.Hoy = { queHace, portada, recuerdo, junta, falta };
})(globalThis);
