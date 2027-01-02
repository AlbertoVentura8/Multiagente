/* Lo que convierte apuntes sueltos en un día, un mes, un año y unos patrones. Sin pantalla y sin red. */
(raiz => {
  const M = raiz.Motor, { plano, iso, dia, mas, entre, numero, mediana } = M;
  const red = (n, d = 2) => Math.round(n * 10 ** d) / 10 ** d, media = l => l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0;
  const cuantil = (l, q) => { if (!l.length) return 0; const o = [...l].sort((a, b) => a - b), p = (o.length - 1) * q, i = Math.floor(p); return o[i] + ((o[i + 1] ?? o[i]) - o[i]) * (p - i); };
  const p2 = n => String(n).padStart(2, '0'), min = h => +h.slice(0, 2) * 60 + +h.slice(3, 5), hm = m => `${p2(Math.floor(m / 60) % 24)}:${p2(Math.round(m) % 60)}`;

  /* ── El diario: una línea por cosa que pasa, escrita por el iPhone ── */
  const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const INGLES = { jan: 1, apr: 4, aug: 8, dec: 12 }, mesDe = t => { const k = plano(t).slice(0, 3); return MESES.indexOf(k) + 1 || INGLES[k] || 0; };
  const HORA = String.raw`(?:[,T\s]*(?:a las|a la|at|,)?\s*(\d{1,2})[:.](\d{2})(?::\d{2})?(?:\s?([ap])\.?\s?m\b\.?)?)?`;
  const sello = t => {
    let r, f, h;
    if ((r = t.match(new RegExp(`^\\s*(\\d{4})-(\\d{1,2})-(\\d{1,2})${HORA}(?:[+-]\\d\\d:?\\d\\d|Z)?`)))) [f, h] = [[r[1], r[2], r[3]], r];
    else if ((r = t.match(new RegExp(`^\\s*(\\d{1,2})[/-](\\d{1,2})[/-](\\d{4}|\\d{2})${HORA}`)))) [f, h] = [[r[3], r[2], r[1]], r];
    else if ((r = t.match(new RegExp(`^\\s*(\\d{1,2})(?: de)? ([a-zñ]{3,10})\\.?(?: de)? (\\d{4})${HORA}`, 'i')))) { const m = mesDe(r[2]); if (!m) return null; [f, h] = [[r[3], m, r[1]], r]; }
    else if ((r = t.match(new RegExp(`^\\s*([a-z]{3,9})\\.? (\\d{1,2}),? (\\d{4})${HORA}`, 'i')))) { const m = mesDe(r[1]); if (!m) return null; [f, h] = [[r[3], m, r[2]], r]; }
    else return null;
    const ff = M.fecha(`${+f[0] < 100 ? 2000 + +f[0] : f[0]}-${f[1]}-${f[2]}`); if (!ff) return null;
    const hh = h[6] ? +h[4] % 12 + (/p/i.test(h[6]) ? 12 : 0) : +h[4];
    return { f: ff, h: h[4] && hh < 24 && +h[5] < 60 ? `${p2(hh)}:${h[5]}` : '', resto: t.slice(r[0].length).replace(/^\s*[|·;,–-]\s*/, '') };
  };
  const NUM = String.raw`\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?|\d+(?:[.,]\d{1,2})?`, DIN = new RegExp(String.raw`([-−]\s?)?(?:(?:€\s?|\beur\s)(${NUM})|(${NUM})\s?(?:€|euros?\b|eur\b))`, 'gi');
  const MILES = /€\s?([1-9]\d{0,2}(?:,\d{3})+)(\.\d{1,2})?(?![\d.,]*\d)|(?<![\d.,])([1-9]\d{0,2}(?:,\d{3})+)(\.\d{1,2})?\s?€/g; /* miles escritos a la inglesa */
  const CALLA = /c[oó]digo|\bclave|contrase|\bpin\b|\botp\b|token|\bcode\b|pass(code|word)|verification/i, FALLO = /rechazad|denegad|cancelad|anulad|no se ha podido|no autorizad|fallid|insuficiente|declined|rejected|unsuccessful|cancell?ed|(did ?n.t|could ?n.t|not) (go through|enough)|insufficient|\bfailed\b/i;
  const ENTRA = /has recibido|recibido|te ha(n)? (enviado|hecho|pagado|devuelto)|ingreso|abono|devoluci|reembols|n[oó]mina|has ganado|\breceived\b|sent you|\brefund|you.{0,4} earned|interest|salary/i;
  /* Avisos de la app del banco que hablan de dinero sin que se haya gastado: confirmaciones, límites, anuncios, inversiones y dinero que solo cambia de sitio. */
  const PIDE = /\bconfirm (your|this|the|it|a)\b|\bconfirma (el|la|tu|este|que|si)\b|\b(approve|authori[sz]e|verify)\b|aprueba|autoriza (el|la|tu|este)\b|verifica|budget|presupuesto|\b(weekly|monthly|daily) spend|gasto (semanal|mensual|diario)|\blimite? (de gasto|semanal|mensual)|spending limit/;
  const HECHO = /\b(you(.ve)? )?(paid|spent) (€|eur|\d)|has (pagado|gastado) (€|\d)|(pagaste|gastaste) (€|\d)|(compra|pago) (de|por) (€|\d)/;
  const APARTE = /upcoming|proxim[oa]s? (pago|cargo|recibo)|will be (charged|taken|debited)|se (te )?(cobrara|cargara)|scheduled|programad|reminder|recordatorio|tomorrow|\bmanana\b|\binvit[ea]|\brefer\b|\bget (up to )?€|\bwin\b|\bgana (hasta )?(€|\d)|consigue|sorteo|\boffer|\boferta|discount|descuento|savings plan|plan de (inversion|ahorro)|\b(buy|sell|limit|market) order|order to (buy|sell)|orden de (compra|venta)|executed|ejecutad|round.?up|redondeo|saveback|topped up|top-?up|recargad|recarga (de|con)|exchanged|cambiado|requested|te (ha )?pid(e|io|ido)|solicita|price alert|alerta de precio/;
  const callado = t => { const p = plano(t); return CALLA.test(t) || FALLO.test(t) || PIDE.test(p) || (!HECHO.test(p) && APARTE.test(p)); };
  const VACIO = /^(revolut|trade republic|nuev[oa]s? (movimiento|pago|compra|cargo)|new (transaction|payment)|movimiento|transaccion|transaction|tarjeta|card|dinero|money|transferencia|transfer|saldo.*|balance.*|your .*|tu .*)?$/;
  const deBanco = (t, a, b) => {
    const pule = s => titulo(s.replace(/[\p{Extended_Pictographic}\ufe0f]/gu, ' ').replace(/(\.\s|\.$|[;|·]).*/, '').replace(/\s+(con (tu|la|el)|with|using|desde|el d[ií]a|el \d+|a las|on \d|mediante|tarjeta|saldo|disponible|balance|your|was|has been|completed|completad[oa]|tu saldo)\b.*/i, ''));
    const verbos = s => s.replace(/\b(you.ve|you|has|have|been|paid|spent|sent( you)?|received|te ha(n)? (enviado|hecho|pagado)|enviad[oa]|recibid[oa]|pagaste|gastaste|pagado|gastado|un |una |pago( con tarjeta)?|compra|card payment|payment|direct debit|cargo|of|for|a|de|por)\b/gi, ' ');
    const r = t.slice(b).match(/^\s*(?:paid|spent|sent|received|pagad\w*|gastad\w*|enviad\w*|recibid\w*)?\s*(?:en|a|de|para|at|to|from|in|by|por)\s+(.+)/i); let n = r ? pule(r[1]) : '';
    for (const s of [...t.slice(0, a).split(/[|·]/), ...t.slice(b).split(/[|·]/)]) { if (n && !VACIO.test(plano(n))) break; n = pule(verbos(s)); }
    return VACIO.test(plano(n)) ? '' : n;
  };
  const SUYO = new RegExp(String.raw`^(?:banco\s+)?(?:has recibido\s+)?[-−]?\s?(?:€\s?)?(?:${NUM})\s?(?:€|euros?|eur)?\s*[|·]`, 'i');
  const titulo = s => s.replace(/\s+/g, ' ').replace(/^[\s·|:,.;–-]+|[\s·|:,.;–-]+$/g, '').slice(0, 80);
  const comercio = (t, a, b) => {
    const tras = t.slice(b), ante = t.slice(0, a); let r; if (/^\s*[|·]/.test(tras)) return titulo(tras);
    if ((r = t.match(/bizum\s+(?:de\s+[\d.,]+\s*(?:€|eur\w*)\s+)?(?:a|de|para)\s+(?!\d)([^.,;|·]+)/i))) return titulo(`Bizum ${r[1].replace(/\s+(por|con|de)\s+.*/i, '')}`);
    if ((r = tras.match(/^\s*(?:en|a|de|para)\s+(.+)/i) || t.match(/\ben\s+(?!tu\b|la\b|el\b)([^\d].*)/i) || t.match(/recibo\s+(?:de\s+)?([^\d].*)/i))) return titulo(r[1].replace(/\s+(con (tu|la|el)|desde|el d[ií]a|el \d+|a las|por (un )?importe|por valor|por \d+|mediante|tarjeta|saldo|disponible)\b.*/i, '').replace(/[.;|·].*/, ''));
    const libre = titulo(tras.replace(/^\s*(eur\w*|€)/i, '')) || titulo(ante.replace(/(compra|pago|cargo|importe|de|por|un|una)\s*$/gi, ''));
    return libre.split(/\s[|·]\s|\bsaldo\b/i)[0].trim();
  };
  /* «Banco Revolut: …» es un aviso de esa app; «Banco …», el de una sin decir cuál. */
  const prefijo = t => { if (!/^banco\b/i.test(t)) return { t, banco: false, b: '' }; t = t.replace(/^banco\b[\s:|·-]*/i, ''); const b = Object.keys(M.BANCOS).find(k => plano(t).startsWith(plano(k)) && !/^[a-z0-9]/.test(plano(t).slice(k.length))) || ''; return { t: b ? t.slice(b.length).replace(/^[\s:|·-]+/, '') : t, banco: true, b }; };
  /* Devuelve un apunte, o null si no se entiende. Los avisos con claves no se guardan nunca. */
  const linea = (texto, cuando = {}) => {
    let t = String(texto ?? '').replace(/[\u00a0\u202f]/g, ' ').replace(MILES, (x, a, b, c, d) => (a || c).replace(/,/g, '') + (b || d || '').replace('.', ',') + ' €').trim(); if (!t) return null;
    const s = sello(t), f = s?.f || cuando.f, h = s?.h || cuando.h || ''; if (s) t = s.resto; if (!f || !t) return null;
    const q = prefijo(t), { banco, b } = q; t = q.t; if (!t) return null;
    if (!banco) { const n = plano(t).match(/^[|\s]*(\d[\d.,]*)\s*(€?)[\s|]*(?:count|steps|recuentos?)((?: \+ [\d.,]+ *[a-z]*)*)$/); if (n?.[2]) return null; if (n) t = `Pasos ${n[1]}${n[3]}`; } /* «8.432 count» son los pasos de Salud sin su palabra delante, nunca un pago */
    const suyo = SUYO.test(t); if (!suyo && (banco ? callado(t) : CALLA.test(t))) return null; /* «12,40 € | Pin y Pon» es una tienda, no un PIN */
    let r; const p = plano(t);
    if ((r = p.match(/^(llego|he llegado|llegada|entro|entrada)\s+(?:a|al|en)\s+(?:la |el )?(.+)/)) || (r = p.match(/^(salgo|he salido|salida|me voy)\s+(?:de|del)\s+(?:la |el )?(.+)/))) { const n = t.slice(-r[2].length).trim(); return h ? { k: 'sitio', f, h, va: /^(llego|he ll|llegada|entr)/.test(r[1]), s: n[0].toUpperCase() + n.slice(1, 40) } : null; }
    DIN.lastIndex = 0; let d; while ((d = DIN.exec(t))) if (!/(saldo|disponible|l[ií]mite|balance|available|remaining)[^.€]{0,25}$/i.test(t.slice(0, d.index))) break;
    if (!d && banco && !suyo) return null; /* un aviso sin euros no es un pago: «3 mensajes nuevos» */
    if (!d) {
      const v = {}; let x;
      if ((x = p.match(/(?:sueno|dormid\w*)[^\d]{0,4}(\d{1,2}):(\d\d)\s*(?:-|–|a)\s*(\d{1,2}):(\d\d)/))) { const a = +x[1] * 60 + +x[2], b = +x[3] * 60 + +x[4], n = (b - a + 1440) % 1440; if (n) { v.sue = red(n / 60); v.de = hm(a); v.a = hm(b); } }
      else if ((x = p.match(/(?:sueno|dormid\w*)[^\d]{0,4}(\d.*?)(?=pasos|pulso|latidos|entreno|ejercicio|·|$)/))) v.sue = red(dura(/pasos(?!\D{0,8}\d)/.test(p) ? x[1].replace(/\s\d[\d.,]*\s*$/, '') : x[1]));
      /* Con «Fill Missing», el iPhone manda hoy y, debajo, un 0 por mañana, que aún no ha llegado: vale el primero, si da tiempo a haberlo andado. Con dos números de verdad no se sabe cuál es cuál. */
      const q = p.match(/pasos[^\d+]{0,4}(\d[\d.,]*)[^\d+]*((?:\+\s*[\d.,]+[^\d+]*)+)$/), andado0 = q && +q[1].replace(/[.,]/g, '');
      if (/pasos[^+]*\d[^+]*\+/.test(p) && !(q && !/pasos (de )?ayer/.test(p) && /^(?:\+\s*0(?:[.,]0+)?[^\d+]*)+$/.test(q[2]) && (!h || andado0 <= (min(h) + 1) * 180))) return null;
      const ayer = /pasos (de )?ayer/.test(p); if ((x = p.replace(/pasos (de )?ayer/, 'pasos').match(/pasos[^\d]{0,4}(\d[\d.,]*)/)) || (x = p.match(/(\d[\d.,]*)\s*pasos/))) v.pas = Math.round(/^\d+[.,]\d{1,2}$|^\d{4,}[.,]/.test(x[1]) ? numero(x[1]) : +x[1].replace(/[.,]/g, ''));
      if ((x = p.match(/(?:pulso|latidos)[^\d]{0,4}(\d{2,3})/))) v.pul = +x[1];
      if ((x = p.match(/(?:entreno|ejercicio)[^\d]{0,4}(\d{1,3})/))) v.ent = +x[1];
      if (v.sue > 16 || v.sue <= 0) delete v.sue; if (!(v.pas >= 0 && v.pas < 120000)) delete v.pas;
      if (Object.keys(v).length) return { k: 'salud', f: ayer ? mas(f, -1) : f, h, ...v };
      if ((d = t.match(new RegExp(`^([-−]\\s?)?(${NUM})[\\s·|:,;-]+(?=\\D)(.+)`))) && !/^\s*(h|min|km|kg|%|º)/i.test(d[3])) { const n = numero(d[2]); return n > 0 && n < 100000 ? { k: 'pago', f, h, i: -n, c: titulo(d[3]) || 'Pago', ...(banco && { banco }) } : null; }
      return null;
    }
    if (!suyo && FALLO.test(t)) return null;
    const n = numero(d[2] || d[3]); if (!(n > 0 && n < 100000)) return null;
    const fin = d.index + d[0].length, i = ENTRA.test(t.slice(0, d.index)) || /^\s*(recibid|devuelt|de devoluci|received|refunded)/i.test(t.slice(fin)) ? n : -n; let c;
    if (banco && !suyo && !/bizum/.test(p)) { c = deBanco(t, d.index, fin); if (/\b(sent|received|enviad[oa]|recibid[oa]|transfer)/.test(p) && !/refund|reembols|devoluci|interest|interes|nomina|salary/.test(p)) c = `Transferencia ${i > 0 ? 'de' : 'a'} ${c || 'otra cuenta'}`; else if (!c && !HECHO.test(p)) return null; } else c = comercio(t, d.index, fin);
    return { k: 'pago', f, h, i, c: c || 'Pago', ...(banco && { banco }), ...(b && { b }) };
  };
  /* El sueño llega como lo escriba Atajos: «7:12:30», «7 h 12 min», «7 hr, 12 min», «432 min», «25920» segundos, o un trozo por fase, que se suman. Entre varios trozos, «12:30» son minutos y segundos. */
  const dura = t => { let h = 0, suelto = 0, traH = false; const enMin = /\+/.test(t) && !/[a-z]/.test(plano(t)) && (/\d:\d\d:\d\d/.test(t) || [...t.matchAll(/(\d{1,2}):\d\d/g)].reduce((a, x) => a + +x[1], 0) > 16); for (const x of plano(t).matchAll(/(\d{1,2}):(\d\d)(?::(\d\d))?|(\d+(?:[.,]\d+)*)\s*(h(?:oras?|rs?|ours?)?\b|m(?:in(?:utos?|utes?|s)?)?\b|s(?:eg(?:undos?)?|ec(?:onds?|s)?)?\b)?/g)) { if (x[1]) { h += x[3] || !enMin ? +x[1] + x[2] / 60 + (x[3] || 0) / 3600 : x[1] / 60 + x[2] / 3600; continue; } const mil = /^\d{2,3}[.,]\d{3}$/.test(x[4]) && x[5]?.[0] !== 'h', n = mil ? +x[4].replace(/\D/g, '') : numero(x[4]) || 0, u = x[5]?.[0] || (traH && n < 60 ? 'm' : ''); h += u === 'h' ? n : u === 'm' ? n / 60 : u === 's' ? n / 3600 : 0; if (!u) suelto += n; traH = u === 'h'; } return h + (suelto > 1440 ? suelto / 3600 : suelto > 24 ? suelto / 60 : suelto); };
  const huella = a => [a.k, a.f, a.h, a.i ?? '', a.c ?? a.s ?? '', a.va ?? '', a.sue ?? '', a.pas ?? ''].join('|');
  const vacia = l => { const t = l.replace(/[\u00a0\u202f]/g, ' '); return !/[^\s|·;,:]/.test(plano(prefijo(sello(t)?.resto ?? t).t).replace(/^[\s|]*(pasos( de)?( ayer)?|sueno)[\s:]*$/, '')); }; /* solo la fecha y las barras: el atajo probado a mano, sin pago, o Salud sin datos */
  /* El archivo del iPhone se relee entero cada vez que crece: lo que ya se entendió no se vuelve a analizar. */
  const sabidas = new Map(), fechada = l => sabidas.has(l) || sello(l), entiende = (l, cuando) => { const y = sabidas.get(l); if (y) return y.a && { ...y.a }; const a = linea(l, cuando); if (sello(l)?.h) { if (sabidas.size > 2e5) sabidas.clear(); sabidas.set(l, { a: a && { ...a } }); } return a; };
  /* El aviso de un banco puede traer varias líneas: la fecha solo va en la primera. */
  const diario = (texto, cuando) => { const sale = [], mal = [], DE = /[|]\s*banco\b/i, FASE = /[|]\s*(?:sue(?:ñ|n\u0303?)o\b|pasos\b|\d[\d.,]*\s*(?:count|steps|recuentos?)\s*$)/i; for (const l of String(texto).split(/\r?\n/).reduce((l, x) => { const u = l.at(-1); if (u && x.trim() && DE.test(u) && !fechada(x) && fechada(u)) l[l.length - 1] += ` | ${x.trim()}`; else if (u && FASE.test(u) && !fechada(x) && fechada(u) && /^\s*\d[\d:.,\s]*[a-z]*[\d\s,a-z]*$/i.test(x)) l[l.length - 1] += ` + ${x.trim()}`; else l.push(x); return l; }, [])) { if (vacia(l)) continue; const a = entiende(l, cuando); if (a) sale.push(a); else if (!/^\s*banco\b/i.test(sello(l)?.resto ?? l) || !callado(l)) mal.push(l.trim()); } return { apuntes: sale, mal }; };
  /* Un aviso pegado a mano se lee igual que si llegara de la app del banco. */
  const pegado = t => { const l = String(t).split(/\r?\n/).filter(x => x.trim() && (/€|\beur/i.test(x) || !CALLA.test(x))), eu = x => /€|\beur/i.test(x), raro = x => sello(x) || /\||^\s*banco\b/i.test(x); return l.some(raro) || !l.some(eu) ? t : l.filter(eu).length === 1 ? `Banco ${l.map(x => x.trim()).join(' | ')}` : l.map(x => eu(x) ? `Banco ${x.trim()}` : x).join('\n'); };
  /* El atajo de Salud puede mandar lo mismo muchas veces al día. Los pasos solo suben: vale el mayor. El sueño mira 24 horas atrás, así que de madrugada cuenta la noche anterior y a última hora pierde el principio de esta: vale lo último de entre las 4 y las 21. */
  const dormido = l => { const v = l.filter(a => a.sue !== undefined && (a.de || !a.h || a.h >= '04:00')), d = v.filter(a => a.de || a.h < '21:00'), c = d.length ? d : v, u = c.at(-1); return u && { u, uno: c.find(a => Math.abs(a.sue - u.sue) < .02) }; };
  const andado = l => l.reduce((m, a) => a.pas !== undefined && a.pas >= (m?.pas ?? -1) ? a : m, undefined);
  const ultimos = l => { const dias = new Map(), vale = new Set(); for (const a of l) if (a.k === 'salud') dias.has(a.f) ? dias.get(a.f).push(a) : dias.set(a.f, [a]); for (const d of dias.values()) { const s = dormido(d); for (const a of [s?.u, s?.uno, andado(d), d.findLast(a => a.pul !== undefined), d.findLast(a => a.ent !== undefined)]) if (a) vale.add(a); } return l.filter(a => a.k !== 'salud' || vale.has(a)); };
  const enOrden = l => l.sort((x, y) => x.f + x.h < y.f + y.h ? -1 : 1);
  const juntar = (a, b) => { const v = new Set(a.map(huella)); return ultimos(enOrden([...a, ...b.filter(x => !v.has(huella(x)) && v.add(huella(x)))])); };

  /* ── Pagos al momento y extracto: el mismo gasto no cuenta dos veces ── */
  const conciliar = (movs, apuntes) => {
    let vivos = apuntes.filter(a => a.k === 'pago');
    const sinBanco = vivos.filter(a => !a.banco), usados = new Set();
    vivos = vivos.filter(a => { if (!a.banco || !a.h) return true; const x = sinBanco.find(b => !usados.has(b) && b.i === a.i && b.f === a.f && b.h && Math.abs(min(b.h) - min(a.h)) <= 15); if (x) usados.add(x); return !x; });
    const l = movs.map(m => ({ ...m })), por = new Map(), hasta = movs.at(-1)?.f || '', desde = movs[0]?.f || '';
    for (const m of l) { const k = Math.abs(m.i).toFixed(2) + (m.i < 0); por.set(k, [...(por.get(k) || []), m]); }
    let casados = 0, sueltos = 0;
    for (const a of vivos) {
      const c = (por.get(Math.abs(a.i).toFixed(2) + (a.i < 0)) || []).filter(m => !m.vivo && !(a.b && m.b && a.b !== m.b) && entre(a.f, m.f) >= -1 && entre(a.f, m.f) <= 5).sort((x, y) => Math.abs(entre(a.f, x.f)) - Math.abs(entre(a.f, y.f)))[0];
      if (c) { c.vivo = true; c.h = a.h; c.f = a.f; c.banco = c.c; casados++; }
      else { if (desde && a.f >= desde && a.f <= mas(hasta, -5)) sueltos++; l.push({ f: a.f, h: a.h, i: a.i, c: a.c, d: '', vivo: true, solo: true, id: huella(a), ...(a.b && { b: a.b }) }); }
    }
    return { l: l.sort((a, b) => a.f + (a.h || '') < b.f + (b.h || '') ? -1 : 1), hastaBanco: hasta, casados, sueltos, vivos: vivos.length };
  };
  /* Qué parte de lo que gastas en el día a día ve el iPhone, medido donde hay las dos fuentes. */
  const cobertura = (P, apuntes, hastaBanco) => {
    const v = apuntes.filter(a => a.k === 'pago'); if (!v.length || !hastaBanco) return null;
    const d = P.l.filter(m => m.f >= v[0].f && m.f <= mas(hastaBanco, -3) && m.i < 0 && !m.fijo && m.cat !== 'nada'), t = d.reduce((a, m) => a - m.i, 0);
    return d.length >= 15 && t ? Math.round(d.filter(m => m.vivo).reduce((a, m) => a - m.i, 0) / t * 100) : null;
  };

  /* ── Saldo en teoría ──
     El último saldo que dijo cada banco, más lo que ha pasado después. Lo que nadie ha visto, como una nómina posterior al extracto, no está. */
  const saldo = (e, P, hoy) => {
    const a = Object.entries(e.saldos || {}).filter(([, x]) => x && x.f <= hoy && Number.isFinite(x.s)); if (!a.length) return null;
    const con = Object.fromEntries(a), antes = a.map(([, x]) => x.f).sort()[0], tras = (m, x) => m.f > x.f || (m.f === x.f && (!x.h || (m.h || '') > x.h)), solos = P.l.filter(m => m.solo && m.f <= hoy);
    const suyos = b => [...(e.movs || []).filter(m => m.b === b && !M.hucha(m) && m.f > con[b].f && m.f <= hoy), ...solos.filter(m => m.b === b && tras(m, con[b]))], sueltos = solos.filter(m => !m.b && a.some(([, x]) => tras(m, x))), suma = l => red(l.reduce((t, m) => t + m.i, 0));
    const bancos = a.map(([b, x]) => { const d = suma(suyos(b)); return { b, f: x.f, base: x.s, mano: !!x.m, despues: d, s: red(x.s + d) }; }).sort((x, y) => y.s - x.s), aparte = suma(sueltos), total = red(bancos.reduce((t, x) => t + x.s, 0) + aparte);
    const fin = `${hoy.slice(0, 7)}-${p2(finMes(hoy))}`, quedan = P.fijos.filter(x => x.proximo > antes && x.proximo <= fin), pend = red(quedan.reduce((t, x) => t + x.importe, 0));
    /* Hacia atrás: se le quita a hoy lo que pasó después de cada día. Solo hasta donde hay movimientos de todos los bancos. */
    const conM = bancos.filter(x => (e.movs || []).some(m => m.b === x.b)), serie = []; if (conM.length) {
      const desde = [mas(hoy, -179), ...conM.map(x => e.movs.filter(m => m.b === x.b).map(m => m.f).sort()[0])].sort().at(-1), dia1 = new Map(), anota = (f, i) => dia1.set(f, (dia1.get(f) || 0) + i);
      for (const m of e.movs) if (con[m.b] && !M.hucha(m) && m.f <= hoy && m.f > desde) anota(m.f, m.i); for (const m of solos) if ((con[m.b] && tras(m, con[m.b])) || sueltos.includes(m)) anota(m.f, m.i);
      let v = total; for (let f = hoy; f >= desde; f = mas(f, -1)) { serie.push({ f, s: red(v) }); v -= dia1.get(f) || 0; } serie.reverse();
    }
    return { total, bancos, aparte, sueltos: sueltos.length, antes, pend, quedan, libre: red(total - pend), serie, falta: M.bancos(e.movs || []).filter(x => x.b && !con[x.b]).map(x => x.b) };
  };

  /* ── El tiempo, hora a hora ── */
  const NUBE = { 0: ['despejado', 0], 1: ['casi despejado', 1], 2: ['con nubes y claros', 2], 3: ['nublado', 3], 45: ['con niebla', 'n'], 48: ['con niebla', 'n'], 51: ['con llovizna', 'l'], 53: ['con llovizna', 'l'], 55: ['con llovizna', 'l'], 56: ['con llovizna helada', 'l'], 57: ['con llovizna helada', 'l'], 61: ['con lluvia débil', 'l'], 63: ['con lluvia', 'l'], 65: ['con lluvia fuerte', 'l'], 66: ['con lluvia helada', 'l'], 67: ['con lluvia helada', 'l'], 71: ['con nieve débil', 's'], 73: ['con nieve', 's'], 75: ['con mucha nieve', 's'], 77: ['con nieve', 's'], 80: ['con chubascos', 'l'], 81: ['con chubascos', 'l'], 82: ['con chubascos fuertes', 'l'], 85: ['con nieve', 's'], 86: ['con nieve', 's'], 95: ['con tormenta', 't'], 96: ['con tormenta y granizo', 't'], 99: ['con tormenta y granizo', 't'] };
  const nube = k => NUBE[k] || null;
  /* A qué hora empieza a llover, a partir de una. Hace falta una probabilidad de más de la mitad y que el parte diga lluvia. */
  const moja = (t, h) => !!t?.p && t.p[h] >= 50 && ['l', 's', 't'].includes(nube(t.k?.[h])?.[1] ?? 'l');
  const lluvia = (t, desde = 0) => { if (!t?.p) return null; let a = desde; while (a < 24 && !moja(t, a)) a++; if (a > 23) return null; let b = a; while (b < 24 && moja(t, b)) b++; return { a, b, p: Math.max(...t.p.slice(a, b)), que: nube(t.k?.[a])?.[1] === 's' ? 'nieve' : 'lluvia' }; };

  /* ── El cuerpo: anoche, la semana y si se nota ── */
  const cuerpo = (apuntes, hoy) => {
    const l = Array.from({ length: 28 }, (_, i) => { const f = mas(hoy, i - 27); return { f, ...salud(apuntes, f) }; }), con = k => l.filter(x => x[k] !== undefined && x.f < hoy); if (!l.some(x => x.sue !== undefined || x.pas !== undefined)) return null;
    const m7 = k => { const d = l.slice(-8, -1).filter(x => x[k] !== undefined).map(x => x[k]); return d.length ? media(d) : null; }, m28 = k => con(k).length >= 7 ? media(con(k).map(x => x[k])) : null;
    return { dias: l.slice(-7), hoy: l.at(-1), ayer: l.at(-2), sue7: m7('sue'), pas7: m7('pas'), sue28: m28('sue'), pas28: m28('pas'), sue: l.some(x => x.sue !== undefined), pas: l.some(x => x.pas !== undefined) };
  };

  /* ── Lo que falta para lo que importa: cumpleaños, viajes, médicos y días enteros de la agenda ── */
  const cuentas = (evs, hoy, n = 45) => { const vistos = new Set(), sale = []; for (const x of evs) { const f = x.ini.slice(0, 10), k = plano(x.t); if (f <= mas(hoy, 1) || f > mas(hoy, n) || vistos.has(k)) continue; const repe = evs.filter(y => plano(y.t) === k && y.ini.slice(0, 10) > mas(hoy, -60) && y.ini.slice(0, 10) < mas(hoy, 60)).length > 2; if (repe || !(x.dia || /cumple|boda|viaje|vuelo|tren|hotel|dentista|medic|examen|entrevista|concierto|itv|vacacion|revision/.test(k))) continue; vistos.add(k); sale.push({ t: x.t, f, n: entre(hoy, f) }); } return sale.slice(0, 4); };

  /* ── Un día ── */
  const deDia = l => { const r = {}, s = dormido(l), p = andado(l); for (const a of l) for (const k of ['pul', 'ent']) if (a[k] !== undefined) r[k] = a[k]; if (p) r.pas = p.pas; if (s) { r.sue = s.u.sue; r.visto = s.uno.h; if (s.u.de) { r.de = s.u.de; r.a = s.u.a; } } return r; };
  const salud = (apuntes, f) => deDia(apuntes.filter(a => a.k === 'salud' && a.f === f));
  const estancias = (apuntes, f, ahora) => {
    const sale = [], ab = new Map();
    for (const a of apuntes) if (a.k === 'sitio' && a.f === f) { if (a.va) ab.set(a.s, a.h); else if (ab.has(a.s)) { sale.push({ s: a.s, a: min(ab.get(a.s)), b: min(a.h) }); ab.delete(a.s); } }
    if (ahora) for (const [s, h] of ab) if (min(ahora) > min(h)) sale.push({ s, a: min(h), b: min(ahora), abierta: true });
    return sale.filter(x => x.b > x.a);
  };
  const citas = (evs, f) => M.enDia(evs, f).filter(e => !e.dia).map(e => ({ t: e.t, x: `${e.ini}|${e.t}`, a: e.ini.slice(0, 10) === f ? min(e.ini.slice(11)) : 0, b: e.fin.slice(0, 10) === f ? min(e.fin.slice(11)) : 1440 })).filter(e => e.b > e.a);
  const unDia = (P, apuntes, evs, f, ahora) => {
    const s = salud(apuntes, f), pagos = P.l.filter(m => m.f === f && m.cat !== 'nada');
    let sueno = null; if (s.de) { const a = min(s.de), b = min(s.a); sueno = { a: a > b ? 0 : a, b }; } else if (s.sue && s.visto && min(s.visto) < 780) sueno = { a: Math.max(0, min(s.visto) - s.sue * 60), b: min(s.visto), aprox: true };
    return { f, ...s, sueno, sitios: estancias(apuntes, f, ahora), citas: citas(evs, f), todoDia: M.enDia(evs, f).filter(e => e.dia).map(e => e.t), pagos, gasto: red(-pagos.filter(m => m.i < 0 && !m.fijo).reduce((a, m) => a + m.q, 0)) || 0, devuelto: red(pagos.filter(m => m.i < 0).reduce((a, m) => a + m.q - m.i, 0)), fijo: red(-pagos.filter(m => m.i < 0 && m.fijo).reduce((a, m) => a + m.i, 0)) || 0 };
  };

  /* ── El mes: ritmo frente a los meses anteriores y a cuánto apunta ── */
  const finMes = f => new Date(+f.slice(0, 4), +f.slice(5, 7), 0).getDate(), mesMenos = (m, n) => { const d = new Date(+m.slice(0, 4), +m.slice(5, 7) - 1 - n, 1, 12); return iso(d).slice(0, 7); };
  const acumula = (l, m, sin) => { const n = finMes(m + '-01'), v = Array(n).fill(0); for (const x of l) if (x.f.startsWith(m) && x.i < 0 && !x.fijo && x.cat !== 'nada' && !sin?.has(x.f)) v[+x.f.slice(8) - 1] -= x.q; let a = 0; return v.map(x => red(a += x)); };
  const ritmo = (P, hoy) => {
    const m = hoy.slice(0, 7), d = +hoy.slice(8), n = finMes(hoy), va = acumula(P.l, m).slice(0, d), ant = [];
    for (let i = 1; i <= 12; i++) { const x = mesMenos(m, i); if (!P.desde || P.activo > x + '-04') break; if ([...P.viaje].filter(f => f.startsWith(x)).length > 6) continue; ant.push(acumula(P.l, x, P.viaje)); }
    const en = (a, i) => a[Math.min(i, a.length) - 1], llevo = va[d - 1] || 0;
    if (ant.length < 3) return { m, d, n, va, llevo, meses: ant.length, banda: null };
    const banda = Array.from({ length: n }, (_, i) => { const l = ant.map(a => i + 1 === n ? a.at(-1) : en(a, i + 1)); return { lo: cuantil(l, .2), md: mediana(l), hi: cuantil(l, .8) }; });
    const queda = ant.map(a => a.at(-1) - en(a, d));
    return { m, d, n, va, llevo, meses: ant.length, banda, normal: banda[d - 1].md, dif: red(llevo - banda[d - 1].md), cierre: d >= n ? null : [red(llevo + cuantil(queda, .2)), red(llevo + cuantil(queda, .8))] };
  };

  /* ── Una fila por día, para comparar unas cosas con otras ── */
  const tabla = (P, apuntes, evs, hoy, tiempo = {}, tope = 550) => {
    const cS = new Map(), pagos = new Map(), t = [], conS = apuntes.filter(a => a.k === 'salud'), a0 = [P.desde, conS[0]?.f].filter(Boolean).sort()[0]; if (!a0) return [];
    for (const a of conS) cS.has(a.f) ? cS.get(a.f).push(a) : cS.set(a.f, [a]);
    for (const m of P.l) if (m.cat !== 'nada') { const p = pagos.get(m.f) || { g: 0, fuera: 0, com: 0, fijo: 0, n: 0, entra: 0 }; if (m.i > 0) p.entra += m.q; else if (m.fijo) p.fijo -= m.i; else { p.g -= m.q; p.n++; if (m.cat === 'fuera') p.fuera -= m.q; if (m.cat === 'compras') p.com -= m.q; if (m.h && m.h > (p.ult || '')) p.ult = m.h; } pagos.set(m.f, p); }
    const ev0 = evs[0]?.ini.slice(0, 10), ini = a0 > mas(hoy, -tope) ? a0 : mas(hoy, -tope);
    for (let f = ini; f <= hoy; f = mas(f, 1)) {
      const s = deDia(cS.get(f) || []), p = pagos.get(f), hay = P.desde && f >= P.desde && f <= P.hasta, w = dia(f).getDay();
      t.push({ f, w, ...(hay && f < P.activo && { antes: true }), ...(P.viaje.has(f) && { viaje: true }), finde: w === 0 || w === 6, sue: s.sue, pas: s.pas, g: hay ? p?.g || 0 : undefined, fuera: hay ? p?.fuera || 0 : undefined, com: hay ? p?.com || 0 : undefined, fijo: hay ? p?.fijo || 0 : undefined, entra: p?.entra || 0, n: p?.n || 0, ult: p?.ult, occ: ev0 && f >= ev0 ? M.horas(evs, f) : undefined, plan: ev0 && f >= ev0 ? !M.tardeLibre(evs, f) : undefined, llueve: tiempo[f] ? tiempo[f].llu >= 1 : undefined });
    }
    return t;
  };

  /* Lo que suele costar un lunes: la media, y cuántos lunes se gasta algo. */
  const costumbre = (t, d) => { const w = dia(d).getDay(), l = t.filter(x => x.w === w && x.f < d && x.f >= mas(d, -180) && x.g !== undefined && !x.antes && !x.viaje); return l.length >= 5 ? { n: l.length, con: l.filter(x => x.n).length, media: M.comun(l.map(x => x.g)) } : null; };

  /* ── Patrones: ¿pasa de verdad o es casualidad? ──
     Compara la media de dos grupos de días y baraja los días 2.000 veces, siempre lunes con lunes, martes con martes…,
     para saber cada cuánto saldría una diferencia así por azar. Corrige por hacer varias preguntas a la vez (Benjamini-Hochberg). */
  const azar = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const prueba = (filas, veces = 2000) => {
    const g = [0, 1, 2, 3, 4, 5, 6].map(w => filas.filter(x => x.w === w)).filter(l => l.length), dif = q => { let a = 0, na = 0, b = 0, nb = 0; for (const l of g) for (let i = 0; i < l.length; i++) if (q ? q.get(l)[i] : l[i].si) { a += l[i].y; na++; } else { b += l[i].y; nb++; } return a / na - b / nb; };
    /* A cada día se le resta lo normal de ese día de la semana, para no confundir «sábado» con «dormí poco». */
    for (const l of g) { const m = media(l.map(x => x.y0)); for (const x of l) x.y = x.y0 - m; }
    const real = dif(), rnd = azar(7), marcas = new Map(g.map(l => [l, l.map(x => x.si)])); let peor = 1;
    for (let v = 0; v < veces; v++) { for (const m of marcas.values()) for (let i = m.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [m[i], m[j]] = [m[j], m[i]]; } if (Math.abs(dif(marcas)) >= Math.abs(real) - 1e-9) peor++; }
    return { p: peor / (veces + 1), dif: real };
  };
  const eur0 = n => M.eur(n), horas = n => `${String(red(n, 1)).replace('.', ',')} h`, pasos = n => `${Math.round(n / 100) * 100}`.replace(/\B(?=(\d{3})+$)/g, '.') + ' pasos';
  const PREGUNTAS = [
    ['sue', 'g', 'bajo', .5, 'Gasto del día', eur0, x => `Duermes menos de ${horas(x)}`, 'Duermes más'],
    ['sue', 'fuera', 'bajo', .5, 'Gasto en comer fuera', eur0, x => `Duermes menos de ${horas(x)}`, 'Duermes más'],
    ['sue', 'pas', 'bajo', .5, 'Pasos del día', pasos, x => `Duermes menos de ${horas(x)}`, 'Duermes más'],
    ['occ', 'g', 'alto', 1, 'Gasto del día', eur0, x => `Más de ${horas(x)} de agenda`, 'Día más libre'],
    ['occ', 'pas', 'alto', 1, 'Pasos del día', pasos, x => `Más de ${horas(x)} de agenda`, 'Día más libre'],
    ['plan', 'g', 'si', 0, 'Gasto del día', eur0, () => 'Con plan por la tarde', 'Sin plan'],
    ['pas', 'g', 'alto', 1000, 'Gasto del día', eur0, x => `Más de ${pasos(x)}`, 'Andas menos'],
    ['pas', 'sueD', 'alto', 1000, 'Sueño de esa noche', horas, x => `Más de ${pasos(x)}`, 'Andas menos'],
    ['cobro', 'g', 'si', 0, 'Gasto del día', eur0, () => 'Los cinco días tras cobrar', 'El resto del mes'],
    ['llueve', 'g', 'si', 0, 'Gasto del día', eur0, () => 'Llueve', 'No llueve'],
    ['llueve', 'pas', 'si', 0, 'Pasos del día', pasos, () => 'Llueve', 'No llueve'],
    ['tarde', 'sueD', 'si', 0, 'Sueño de esa noche', horas, () => 'Último pago después de las 22:00', 'Antes'],
  ];
  const patrones = t => {
    const f = t.slice(0, -1).map((x, i) => ({ ...x, ...((x.antes || x.viaje) && { g: undefined, fuera: undefined, com: undefined }), sueD: t[i + 1].sue, tarde: x.ult ? x.ult >= '22:00' : undefined })), cob = f.map(x => x.entra), gr = cuantil(cob.filter(Boolean), .75);
    const dias = f.map((x, i) => gr >= 300 && cob[i] >= gr * .8 ? i : -1).filter(i => i >= 0); if (dias.length >= 3) f.forEach((x, i) => { if (x.g !== undefined && i >= dias[0]) x.cobro = dias.some(d => i - d >= 0 && i - d < 5); });
    const r = [];
    for (const [cx, cy, modo, paso, que, fmt, si, no] of PREGUNTAS) {
      const l = f.filter(x => x[cx] !== undefined && x[cy] !== undefined).map(x => ({ f: x.f, w: x.w, x: x[cx], y0: x[cy] })); let c = 0;
      if (l.length < 40) continue;
      if (modo === 'si') for (const x of l) x.si = !!x.x; else { c = cuantil(l.map(x => x.x), modo === 'bajo' ? 1 / 3 : 2 / 3); c = Math.round(c / paso) * paso; for (const x of l) x.si = modo === 'bajo' ? x.x < c : x.x > c; }
      const A = l.filter(x => x.si), B = l.filter(x => !x.si); if (A.length < 12 || B.length < 12) continue;
      const q = prueba(l), ref = media(l.map(x => x.y0)), ma = media(A.map(x => x.y0)), mb = media(B.map(x => x.y0));
      r.push({ id: `${cx}-${cy}`, cx, cy, que, fmt, si: si(c), no, a: A.map(x => x.y0), b: B.map(x => x.y0), ma, mb, p: q.p, dif: q.dif, grande: Math.abs(q.dif) >= ref * .1 && Math.sign(q.dif) === Math.sign(ma - mb), dias: l.length });
    }
    const o = [...r].sort((a, b) => a.p - b.p); let k = -1; o.forEach((x, i) => { if (x.p <= .05 * (i + 1) / o.length) k = i; }); o.forEach((x, i) => { x.ok = i <= k && x.grande; });
    return o.sort((a, b) => b.ok - a.ok || a.p - b.p);
  };

  /* ── Lo que vuelve cada cierto tiempo: peluquería, dentista, gasolina, Marta ── */
  const ciclos = (P, evs, hoy) => {
    const g = new Map(), pon = (k, n, f, tipo) => { const x = g.get(k) || { n, tipo, d: new Set(), ...(tipo === 'sitio' && { k: k.slice(1) }) }; x.d.add(f); g.set(k, x); };
    const kf = new Set(P.fijos.map(x => x.k));
    for (const m of P.l) if (m.i < 0 && !m.fijo && !kf.has(m.k) && !['nada', 'bizum', 'efectivo', 'subs', 'casa'].includes(m.cat)) pon('m' + m.k, M.nombre(m.c), m.f, 'sitio');
    for (const e of evs) { const f = e.ini.slice(0, 10); if (f > hoy) continue; const p = e.t.match(/\bcon\s+([A-ZÁÉÍÓÚÑ][a-záéíóúñü]+)(?:\s+y\s+([A-ZÁÉÍÓÚÑ][a-záéíóúñü]+))?/); if (p) for (const n of [p[1], p[2]]) if (n) pon('p' + plano(n), n, f, 'persona'); if (!p && !e.dia) pon('e' + plano(e.t), e.t, f, 'cita'); }
    const futuro = new Set(evs.filter(e => e.ini.slice(0, 10) > hoy).flatMap(e => plano(e.t).split(/[^a-zñ]+/)));
    const r = [];
    for (const [, x] of g) {
      const d = [...x.d].sort(), v = d.slice(1).map((f, i) => entre(d[i], f)), n = mediana(v), va = entre(d.at(-1), hoy); if (d.length < 4 || n < 12) continue;
      if (mediana(v.map(y => Math.abs(y - n))) > n * .3 || va < n * 1.2 || va > n * 4 || va < n + 5) continue;
      if (futuro.has(plano(x.n).split(/\s+/)[0])) continue;
      r.push({ ...x, d: undefined, veces: d.length, cada: Math.round(n), van: va, ultimo: d.at(-1), peso: va / n });
    }
    const vistos = new Set(); return r.sort((a, b) => b.peso - a.peso).filter(x => { const k = plano(x.n); return !vistos.has(k) && vistos.add(k); }).slice(0, 5);
  };

  /* Con quién quedas, según los títulos de la agenda: «Cena con Marta». Cuántos días hace de la última vez y cuándo es la próxima. */
  const personas = (evs, hoy) => {
    const g = new Map(); for (const e of evs) { const f = e.ini.slice(0, 10), p = e.t.match(/\bcon\s+([A-ZÁÉÍÓÚÑ][a-záéíóúñü]+)(?:\s+y\s+([A-ZÁÉÍÓÚÑ][a-záéíóúñü]+))?/); if (p && f >= mas(hoy, -365)) for (const n of [p[1], p[2]]) if (n) { const x = g.get(plano(n)) || { n, veces: 0, ultimo: '', proximo: '' }; if (f <= hoy) { x.veces++; if (f > x.ultimo) x.ultimo = f; } else if (!x.proximo || f < x.proximo) x.proximo = f; g.set(plano(n), x); } }
    return [...g.values()].filter(x => x.ultimo).map(x => ({ ...x, van: entre(x.ultimo, hoy) })).sort((a, b) => b.van - a.van || b.veces - a.veces);
  };

  /* ── El año ── */
  const anuario = (P, t, a) => {
    const l = P.l.filter(m => m.f.startsWith(a) && m.cat !== 'nada'), sal = l.filter(m => m.i < 0), dd = sal.filter(m => !m.fijo), dias = t.filter(x => x.f.startsWith(a)), con = dias.filter(x => x.g !== undefined);
    const mes = Array.from({ length: 12 }, (_, i) => { const m = `${a}-${p2(i + 1)}`; return { m, dia: red(-dd.filter(x => x.f.startsWith(m)).reduce((s, x) => s + x.q, 0)) || 0, fijo: red(-sal.filter(x => x.fijo && x.f.startsWith(m)).reduce((s, x) => s + x.i, 0)) || 0 }; });
    const g = new Map(); for (const m of dd) if (!['bizum', 'efectivo'].includes(m.cat)) { const x = g.get(m.k) || { k: m.k, n: M.nombre(m.c), v: 0, t: 0 }; x.v++; x.t -= m.q; g.set(m.k, x); }
    let racha = 0, mejor = { n: 0 }; const vale = con.filter(x => !x.antes); for (const x of vale) { racha = x.n ? 0 : racha + 1; if (racha > mejor.n) mejor = { n: racha, f: x.f }; }
    const caro = [...con].sort((x, y) => y.g - x.g)[0], sue = dias.filter(x => x.sue !== undefined), pas = dias.filter(x => x.pas !== undefined);
    const top = caro ? dd.filter(m => m.f === caro.f).sort((x, y) => x.q - y.q)[0] : null;
    const sem = [1, 2, 3, 4, 5, 6, 0].map(w => M.comun(vale.filter(x => x.w === w && !x.viaje).map(x => x.g)));
    return { mes, media: vale.length ? vale.reduce((s, x) => s + x.g, 0) / vale.length : 0, dia: red(-dd.reduce((s, m) => s + m.q, 0)) || 0, devuelto: red(dd.reduce((s, m) => s + m.q - m.i, 0)), fijo: red(-sal.filter(m => m.fijo).reduce((s, m) => s + m.i, 0)) || 0, entra: red(l.filter(m => m.i > 0).reduce((s, m) => s + m.q, 0)), pagos: dd.length, dias: con.length, caro, top, sitio: [...g.values()].sort((x, y) => y.v - x.v)[0], racha: mejor, sem, sue: sue.length >= 14 ? media(sue.map(x => x.sue)) : null, pas: pas.length >= 14 ? media(pas.map(x => x.pas)) : null, mejorPas: [...pas].sort((x, y) => y.pas - x.pas)[0] };
  };

  const CIUDADES = { 'A Coruña': [43.36, -8.41], Albacete: [38.99, -1.86], Alicante: [38.35, -.48], Almería: [36.84, -2.46], Badajoz: [38.88, -6.97], Barcelona: [41.39, 2.17], Bilbao: [43.26, -2.93], Burgos: [42.34, -3.7], Cádiz: [36.53, -6.29], Córdoba: [37.88, -4.78], Gijón: [43.53, -5.66], Granada: [37.18, -3.6], Huelva: [37.26, -6.95], 'Las Palmas': [28.12, -15.43], León: [42.6, -5.57], Logroño: [42.47, -2.45], Madrid: [40.42, -3.7], Málaga: [36.72, -4.42], Murcia: [37.99, -1.13], Oviedo: [43.36, -5.85], Palma: [39.57, 2.65], Pamplona: [42.81, -1.65], Salamanca: [40.97, -5.66], 'San Sebastián': [43.32, -1.98], 'Santa Cruz de Tenerife': [28.46, -16.25], Santander: [43.46, -3.81], Sevilla: [37.39, -5.98], Toledo: [39.86, -4.03], Valencia: [39.47, -.38], Valladolid: [41.65, -4.72], Vigo: [42.24, -8.72], Vitoria: [42.85, -2.67], Zaragoza: [41.65, -.88] };

  /* ── Sol y luna, como en los calendarios de pared ── */
  const RAD = Math.PI / 180;
  const sol = (f, lat, lon) => {
    const J = dia(f).getTime() / 864e5 + 2440587.5, n = Math.round(J - 2451545 + .0008), Js = n - lon / 360, Mm = (357.5291 + .98560028 * Js) % 360, C = 1.9148 * Math.sin(Mm * RAD) + .02 * Math.sin(2 * Mm * RAD) + .0003 * Math.sin(3 * Mm * RAD), L = (Mm + C + 282.9372) % 360;
    const Jt = 2451545 + Js + .0053 * Math.sin(Mm * RAD) - .0069 * Math.sin(2 * L * RAD), d = Math.asin(Math.sin(L * RAD) * Math.sin(23.4397 * RAD)), w = Math.acos((Math.sin(-.833 * RAD) - Math.sin(lat * RAD) * Math.sin(d)) / (Math.cos(lat * RAD) * Math.cos(d))) / RAD;
    const h = j => { const x = new Date((j - 2440587.5) * 864e5); return x.getHours() * 60 + x.getMinutes() + x.getSeconds() / 60; }; return { sale: h(Jt - w / 360), pone: h(Jt + w / 360) };
  };
  const luna = f => { const e = (((dia(f).getTime() - Date.UTC(2000, 0, 6, 18, 14)) / 864e5 / 29.530588853) % 1 + 1) % 1, n = ['Luna nueva', 'Luna creciente', 'Cuarto creciente', 'Luna casi llena', 'Luna llena', 'Luna menguante', 'Cuarto menguante', 'Luna menguante']; return { e, n: n[Math.floor(e * 8 + .5) % 8] }; };

  /* ── Lo que contesta la Raspberry: al pagar y por la mañana ── */
  const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'], MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const eurC = n => M.eur(n, Number.isInteger(n) ? 0 : 2), frase = r => !r.banda ? '' : Math.abs(r.dif) < Math.max(10, r.normal * .05) ? 'Este mes vas como siempre.' : `Este mes vas ${M.eur(Math.abs(r.dif))} por ${r.dif > 0 ? 'encima' : 'debajo'} de lo normal.`;
  const reune = (e, hoy) => { const c = conciliar(e.movs || [], e.apuntes || []), P = M.preparar(c.l, e.reglas || {}); return { ...c, P, hoy }; };
  /* Para llevárselo a Excel, Power BI o una base de datos: una fila por movimiento, ya limpio y sin repetidos. Punto y coma y coma decimal, como lo espera un Excel en español. */
  const hojaCsv = (e, hoy) => {
    const q = x => { const s = String(x ?? '').replace(/[\r\n]+/g, ' '), t = /^[=+@\t]|^-(?!\d)/.test(s) ? `'${s}` : s; return /[;"]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
    const filas = reune(e, hoy).P.l.map(m => [m.f, m.h || '', m.i.toFixed(2).replace('.', ','), M.nombre(m.c), M.CATS[m.cat] || m.cat, m.entre ? 'Entre tus cuentas' : m.i > 0 ? 'Ingreso' : m.fijo ? 'Fijo' : 'Día a día', m.solo ? 'iPhone' : m.vivo ? 'iPhone y banco' : 'Banco', m.b || '', m.vivo && !m.solo ? m.banco : m.c, (m.entre ? 0 : m.q).toFixed(2).replace('.', ',')]);
    return '\ufeff' + [['fecha', 'hora', 'importe', 'comercio', 'categoria', 'tipo', 'origen', 'banco', 'texto_original', 'importe_neto'], ...filas].map(l => l.map(q).join(';') + '\r\n').join('');
  };
  const aviso = (e, nuevos, hoy) => {
    const pagos = nuevos.filter(a => a.k === 'pago'); if (!pagos.length) return nuevos.length ? 'Apuntado.' : 'Nada nuevo.';
    const { P } = reune(e, hoy), g = -P.l.filter(m => m.f === hoy && m.i < 0 && !m.fijo && m.cat !== 'nada').reduce((a, m) => a + m.q, 0), u = pagos.at(-1);
    return [`${pagos.length > 1 ? `${pagos.length} apuntes. El último, ` : ''}${u.i > 0 ? 'Entran ' : ''}${eurC(Math.abs(u.i))}, ${u.c}.`, g ? `Hoy llevas ${eurC(red(g))}.` : '', frase(ritmo(P, hoy))].filter(Boolean).join(' ');
  };
  const cielo = t => { const l = lluvia(t); return !t ? '' : `${l ? `${l.que === 'nieve' ? 'Nieve' : 'Lluvia'} de ${l.a} a ${l.b}` : t.llu >= 1 ? 'Lluvia' : 'Sin lluvia'}, entre ${Math.round(t.min)} y ${Math.round(t.max)} grados.`; };
  const parte = (e, hoy) => {
    const { P } = reune(e, hoy), sal = saldo(e, P, hoy), s = salud(e.apuntes || [], hoy).sue, d = dia(hoy), ay = mas(hoy, -1), evs = e.evs || [], l = M.enDia(evs, hoy), r = ritmo(P, hoy), g = -P.l.filter(m => m.f === ay && m.i < 0 && !m.fijo && m.cat !== 'nada').reduce((a, m) => a + m.q, 0);
    const c = P.fijos.filter(x => x.proximo === hoy || x.proximo === mas(hoy, 1)), y = ciclos(P, evs, hoy)[0];
    return [`${DIAS[d.getDay()][0].toUpperCase()}${DIAS[d.getDay()].slice(1)}, ${d.getDate()} de ${MES[d.getMonth()]}.`, cielo(e.tiempo?.[hoy]),
      l.length ? `Hoy tienes ${l.map(x => x.dia ? x.t : `${x.t} a las ${x.ini.slice(0, 10) < hoy ? '00:00' : x.ini.slice(11)}`).join('; ')}.` : evs.length ? 'Hoy no tienes nada en la agenda.' : '',
      s ? `Has dormido ${horas(s).replace(' h', ' horas')}.` : '', P.hasta >= ay ? g > 0 ? `Ayer gastaste ${M.eur(g)}.` : 'Ayer no gastaste nada.' : '', sal ? `En el banco tienes, en teoría, ${M.eur(sal.total)}.` : '', frase(r), ...c.map(x => `${x.proximo === hoy ? 'Hoy' : 'Mañana'} te cobran ${x.nombre}, ${eurC(x.importe)}.`),
      y ? y.tipo === 'persona' ? `Hace ${y.van} días que no ves a ${y.n}.` : `Quizá toque ${y.n}: sueles ir cada ${y.cada} días y han pasado ${y.van}.` : ''].filter(Boolean).join(' ');
  };

  raiz.Vida = { CALLA, sello, linea, diario, pegado, juntar, ultimos, enOrden, huella, conciliar, cobertura, unDia, ritmo, tabla, costumbre, patrones, prueba, ciclos, anuario, sol, luna, CIUDADES, saldo, nube, lluvia, moja, personas, cuerpo, cuentas, salud, reune, hojaCsv, aviso, parte, DIAS, MES, cuantil, media, red, min, hm, horas, pasos };
})(globalThis);
