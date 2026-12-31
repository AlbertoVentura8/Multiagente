/* Lo que hay detrás de cada cosa: una cita, un pago, un sitio, una categoría, un mes, una persona. Sin pantalla y sin red. */
(raiz => {
  const M = raiz.Motor, V = raiz.Vida, { mas, entre, dia, iso, mediana, plano } = M, { min, media } = V, p2 = n => String(n).padStart(2, '0'), red = n => Math.round(n * 100) / 100 || 0;
  const gasto = m => m.i < 0 && m.cat !== 'nada', diario = m => gasto(m) && !m.fijo, suma = l => red(-l.reduce((a, m) => a + m.q, 0));

  /* Cada cosa tiene un nombre que aguanta que lleguen datos nuevos con su ficha abierta. */
  const idEv = x => `${x.ini}|${x.t}`, nombres = new WeakMap();
  const ids = P => { let r = nombres.get(P); if (!r) { r = { de: new Map(), a: new Map() }; const v = new Map(); for (const m of P.l) { const b = `${m.f}|${m.i}|${m.k}`, n = (v.get(b) || 0) + 1, k = n > 1 ? `${b}|${n}` : b; v.set(b, n); r.de.set(m, k); r.a.set(k, m); } nombres.set(P, r); } return r; };
  const idMov = (P, m) => ids(P).de.get(m), mov = (P, id) => { const r = ids(P).a.get(id); if (r) return r; const [f, i] = String(id).split('|'), l = P.l.filter(m => m.f === f && String(m.i) === i); return l.length === 1 ? l[0] : null; };
  const evento = (evs, id) => { const [ini, ...t] = String(id).split('|'), n = t.join('|'), l = evs.filter(x => x.t === n); return l.find(x => x.ini === ini) || l.find(x => x.ini.slice(0, 10) === ini.slice(0, 10)) || null; };

  /* Cada cuánto pasa algo, si de verdad lleva un ritmo. */
  const cada = fechas => { const d = [...new Set(fechas)].sort(), v = d.slice(1).map((f, i) => entre(d[i], f)); if (v.length < 3) return null; const n = mediana(v); return n >= 1 && mediana(v.map(x => Math.abs(x - n))) <= Math.max(1, n * .35) ? Math.round(n) : null; };

  /* La misma cita, otras veces. «Costó» es lo pagado mientras duraba y hasta una hora después, solo en días de los que se sabe la hora de los pagos. */
  const pagosEn = (P, x) => x.dia ? [] : P.l.filter(m => { if (!diario(m) || !m.h) return false; const t = `${m.f}T${m.h}`; if (t < x.ini) return false; const d = new Date(`${x.fin}:00`); d.setHours(d.getHours() + 1); return t <= `${iso(d)}T${p2(d.getHours())}:${p2(d.getMinutes())}`; });
  const veces = (evs, x, P, ahora, noche) => {
    const k = plano(x.t), l = evs.filter(y => plano(y.t) === k), antes = l.filter(y => y.ini < x.ini).reverse(), luego = l.filter(y => y.ini > x.ini), ya = l.filter(y => (y.dia ? y.ini : y.fin) <= ahora), h0 = P.l.find(m => m.h)?.f, con = h0 ? ya.filter(y => !y.dia && y.ini.slice(0, 10) >= h0) : [], g = con.map(y => suma(pagosEn(P, y)));
    const tarde = noche ? ya.filter(y => !y.dia && y.fin.slice(11) >= '21:00').map(y => noche(mas(y.fin.slice(0, 10), y.fin.slice(11) < '06:00' ? 0 : 1))).filter(n => n !== undefined && n !== null) : [];
    return { antes, luego, ya: ya.length, desde: l[0].ini.slice(0, 10), cada: cada(l.map(y => y.ini.slice(0, 10))), gasto: g.length >= 3 && g.filter(Boolean).length >= 2 ? { n: g.length, media: media(g) } : null, sueno: tarde.length >= 3 ? { n: tarde.length, media: media(tarde) } : null };
  };
  const alLado = (evs, x) => { if (x.dia) return {}; const f = x.ini.slice(0, 10), l = evs.filter(y => !y.dia && y !== x && idEv(y) !== idEv(x)); return { antes: l.filter(y => y.fin <= x.ini && y.fin.slice(0, 10) === f).sort((a, b) => a.fin < b.fin ? 1 : -1)[0], luego: l.filter(y => y.ini >= x.fin && y.ini.slice(0, 10) === f).sort((a, b) => a.ini < b.ini ? -1 : 1)[0], choca: l.filter(y => y.ini < x.fin && y.fin > x.ini) }; };

  /* Los últimos meses de una lista de movimientos, también los que se quedan a cero. */
  const mesDe = f => f.slice(0, 7), otroMes = (m, n) => iso(new Date(+m.slice(0, 4), +m.slice(5) - 1 + n, 1, 12)).slice(0, 7), finDe = m => `${m}-${p2(new Date(+m.slice(0, 4), +m.slice(5), 0).getDate())}`;
  const meses = (l, P, hoy, n = 12) => { const g = new Map(); for (const m of l) g.set(mesDe(m.f), (g.get(mesDe(m.f)) || 0) - m.q); const d0 = mesDe(P.desde || hoy); return Array.from({ length: n }, (_, i) => otroMes(mesDe(hoy), i - n + 1)).filter(m => m >= d0).map(m => ({ m, v: red(g.get(m) || 0) })); };

  const SEM = ['domingos', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábados'];
  const sitio = (P, k, hoy) => {
    const todo = P.l.filter(m => m.k === k); if (!todo.length) return null; const l = todo.filter(m => m.i < 0), fijo = P.fijos.find(x => x.k === k) || null, u = todo.at(-1), v = l.map(m => -m.i), dias = [...new Set(l.map(m => m.f))], w = [0, 0, 0, 0, 0, 0, 0], hs = l.filter(m => m.h).map(m => min(m.h)), a1 = mas(hoy, -364); for (const f of dias) w[dia(f).getDay()]++;
    const top = w.indexOf(Math.max(...w)), seg = w.map((v, i) => [v, i]).filter(x => x[1] !== top).sort((a, b) => b[0] - a[0])[0][1], sube = []; if (fijo) for (const m of l.filter(m => m.f >= fijo.desde)) if (!sube.length || Math.abs(sube.at(-1).v + m.i) > .005) sube.push({ f: m.f, v: -m.i });
    return { k, n: M.nombre(u.c), cat: u.cat, l: todo, veces: l.length, total: suma(l.filter(m => m.cat !== 'nada')), anio: suma(l.filter(m => m.f >= a1 && m.cat !== 'nada')), nAnio: l.filter(m => m.f >= a1).length, media: v.length ? media(v) : 0, max: Math.max(0, ...v), cada: cada(dias), van: dias.length ? entre(dias.at(-1), hoy) : null, primero: todo[0].f, ultimo: u.f, dia: dias.length < 8 ? '' : w[top] / dias.length >= .7 ? `Casi siempre los ${SEM[top]}` : (w[top] + w[seg]) / dias.length >= .75 ? `Sobre todo los ${SEM[Math.min(top || 7, seg || 7) % 7]} y ${SEM[Math.max(top || 7, seg || 7) % 7]}` : '', hora: hs.length >= 5 ? Math.round(mediana(hs) / 15) * 15 : null, fijo, sube: sube.length > 1 ? sube : [], meses: meses(l.filter(gasto), P, hoy), entra: red(todo.filter(m => m.i > 0).reduce((a, m) => a + m.i, 0)) };
  };
  const sitios = l => { const g = new Map(); for (const m of l) { const x = g.get(m.k) || { k: m.k, n: M.nombre(m.c), v: 0, t: 0 }; x.v++; x.t = red(x.t - m.q); g.set(m.k, x); } return [...g.values()].sort((a, b) => b.t - a.t || b.v - a.v); };
  const categorias = l => { const g = {}; for (const m of l) g[m.cat] = (g[m.cat] || 0) - m.q; return Object.entries(g).map(([c, v]) => ({ c, v: red(v) })).filter(x => x.v >= .5).sort((a, b) => b.v - a.v); };
  const cat = (P, c, desde, hasta, hoy) => { const todo = P.l.filter(m => m.cat === c && m.i < 0), l = todo.filter(m => m.f >= desde && m.f <= hasta); return { l, total: suma(l), sitios: sitios(l), meses: meses(todo, P, hoy) }; };

  /* Un pago al lado de los demás de su sitio. */
  const pago = (P, evs, m, hoy, sitiosDe) => {
    const l = P.l.filter(x => x.k === m.k && x.i < 0), otros = l.filter(x => x !== m), v = otros.map(x => -x.i), t = m.h && `${m.f}T${m.h}`, en = t ? evs.filter(x => !x.dia && x.ini <= t && x.fin >= t).sort((a, b) => a.ini < b.ini ? 1 : -1)[0] : null, hace = t && !en ? evs.filter(x => !x.dia && x.fin < t && x.fin.slice(0, 10) === m.f && min(m.h) - min(x.fin.slice(11)) <= 60).at(-1) : null;
    return { l, puesto: m.i < 0 ? 1 + v.filter(x => x > -m.i).length : null, media: v.length >= 3 ? media(v) : null, en, hace, sitio: m.h && sitiosDe?.(m.f).find(x => x.a <= min(m.h) && x.b >= min(m.h)), dia: P.l.filter(x => x.f === m.f && x !== m && x.cat !== 'nada') };
  };

  const mes = (P, T, evs, m, hoy) => {
    const a = `${m}-01`, z = finDe(m), dias = Array.from({ length: +z.slice(8) }, (_, i) => mas(a, i)), t = T.filter(x => x.f >= a && x.f <= z), l = P.l.filter(x => x.f >= a && x.f <= z && x.cat !== 'nada'), dd = l.filter(diario), hasta = z < hoy ? z : hoy;
    const ev = evs.filter(x => x.ini.slice(0, 10) >= a && x.ini.slice(0, 10) <= z), n = new Map(); for (const x of ev) n.set(plano(x.t), { t: x.t, v: (n.get(plano(x.t))?.v || 0) + 1 }); const extremo = (k, s) => t.filter(x => x[k] !== undefined && x.f < hoy).sort((x, y) => s * (x[k] - y[k]))[0], de = k => t.filter(x => x[k] !== undefined && (k !== 'pas' || x.f < hoy)).map(x => x[k]);
    return { m, dias, t, ritmo: P.desde && P.desde <= z && a <= hoy ? V.ritmo(P, hasta) : null, dia: suma(dd), fijo: red(-l.filter(x => x.i < 0 && x.fijo).reduce((s, x) => s + x.i, 0)), entra: red(l.filter(x => x.i > 0).reduce((s, x) => s + x.q, 0)), cats: categorias(dd), sitios: sitios(dd.filter(x => !['bizum', 'efectivo'].includes(x.cat))), pagos: dd.length, evs: ev, repes: [...n.values()].sort((x, y) => y.v - x.v), sue: de('sue'), pas: de('pas'), masSue: extremo('sue', -1), menosSue: extremo('sue', 1), masPas: extremo('pas', -1), menosPas: extremo('pas', 1), caro: extremo('g', -1), sin: t.filter(x => x.g !== undefined && !x.n && !x.antes && x.f < hoy).length };
  };

  const quienes = t => { const p = t.match(/\bcon\s+([A-ZÁÉÍÓÚÑ][a-záéíóúñü]+)(?:\s+y\s+([A-ZÁÉÍÓÚÑ][a-záéíóúñü]+))?/); return p ? [p[1], p[2]].filter(Boolean) : []; };
  const DE = n => new RegExp(`(^|[^a-zñ])${plano(n)}([^a-zñ]|$)`), persona = (evs, P, n, hoy) => {
    const r = DE(n), l = evs.filter(x => r.test(plano(x.t))), con = l.filter(x => !/cumple|aniversario/i.test(x.t)), ya = con.filter(x => x.ini.slice(0, 10) <= hoy), bi = P.l.filter(m => m.cat === 'bizum' && r.test(plano(m.c))), m = new Map(); for (const x of ya) m.set(mesDe(x.ini), (m.get(mesDe(x.ini)) || 0) + 1); const d0 = ya[0] && mesDe(ya[0].ini);
    return { l, ya: [...ya].reverse(), luego: con.filter(x => x.ini.slice(0, 10) > hoy), cumple: l.find(x => /cumple/i.test(x.t) && x.ini.slice(0, 10) >= hoy), cada: cada(ya.map(x => x.ini.slice(0, 10))), van: ya.length ? entre(ya.at(-1).ini.slice(0, 10), hoy) : null, bizum: bi, da: red(-bi.filter(x => x.i < 0).reduce((s, x) => s + x.i, 0)), recibe: red(bi.filter(x => x.i > 0).reduce((s, x) => s + x.i, 0)), meses: Array.from({ length: 12 }, (_, i) => otroMes(mesDe(hoy), i - 11)).filter(x => d0 && x >= d0).map(x => ({ m: x, v: m.get(x) || 0 })) };
  };

  /* Buscar en todo a la vez: planes, sitios, gente, importes, días y meses. */
  const busca = (texto, { evs, P, gente = [], hoy }) => {
    const q = plano(texto).trim(), pal = q.split(/[^a-z0-9ñ,.]+/).filter(Boolean), vale = t => { const x = ` ${plano(t)}`; return pal.every(w => x.includes(w)); }, r = { dias: [], evs: [], sitios: [], movs: [], cats: [], gente: [] }; if (!pal.length || q.length < 2) return r;
    const MES = V.MES.map(plano), im = MES.findIndex(m => pal.some(w => w.length > 2 && m.startsWith(w))), an = +(pal.find(w => /^20\d\d$/.test(w)) || 0), nd = +(pal.find(w => /^\d{1,2}$/.test(w)) || 0), fija = { hoy, ayer: mas(hoy, -1), manana: mas(hoy, 1) }[q];
    if (fija) r.dias.push(['dia', fija]); if (im >= 0 && pal.every(w => w === 'de' || w === 'del' || MES[im].startsWith(w) || +w === nd || +w === an)) { const y = an || +hoy.slice(0, 4) - (`${p2(im + 1)}` > hoy.slice(5, 7) ? 1 : 0), m = `${y}-${p2(im + 1)}`; if (!nd) r.dias.push(['mes', m]); else if (nd <= +finDe(m).slice(8)) r.dias.push(['dia', `${m}-${p2(nd)}`]); }
    const g = new Map(); for (const x of evs) if (vale(`${x.t} ${x.l || ''}`)) { const k = plano(x.t), y = g.get(k) || { n: 0 }, f = x.ini.slice(0, 10); y.n++; if (f >= hoy ? !y.x || y.x.ini.slice(0, 10) < hoy : true) if (!(y.x && y.x.ini.slice(0, 10) >= hoy)) y.x = x; g.set(k, y); }
    r.evs = [...g.values()].sort((a, b) => { const A = a.x.ini.slice(0, 10), B = b.x.ini.slice(0, 10), fa = A >= hoy, fb = B >= hoy; return fa !== fb ? fb - fa : fa ? (A < B ? -1 : 1) : (A > B ? -1 : 1); }).slice(0, 8);
    r.sitios = sitios(P.l.filter(m => m.i < 0 && vale(M.nombre(m.c)))).sort((a, b) => b.v - a.v).slice(0, 8); r.cats = Object.keys(M.CATS).filter(c => vale(M.CATS[c]) && P.l.some(m => m.cat === c && m.i < 0)); r.gente = gente.filter(x => vale(x.n)).slice(0, 5);
    const n = /^\d+([.,]\d{1,2})?$/.test(q) ? M.numero(q) : null; if (n) r.movs = P.l.filter(m => Math.abs(m.i) === n || (!/[.,]/.test(q) && Math.trunc(Math.abs(m.i)) === n)).reverse().slice(0, 12); return r;
  };

  raiz.Fondo = { idEv, idMov, mov, evento, cada, pagosEn, veces, alLado, otroMes, finDe, meses, sitio, sitios, categorias, cat, pago, mes, persona, quienes, busca };
})(globalThis);
