/* Todo lo que lee y calcula. No toca la pantalla ni la red. */
(raiz => {
  const plano = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  const p2 = n => String(n).padStart(2, '0');
  const iso = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
  const dia = f => { const [a, m, d] = f.split('-').map(Number); return new Date(a, m - 1, d, 12); };
  const mas = (f, n) => { const d = dia(f); d.setDate(d.getDate() + n); return iso(d); };
  const entre = (a, b) => Math.round((dia(b) - dia(a)) / 864e5);
  const lunes = f => mas(f, -((dia(f).getDay() + 6) % 7));
  const mediana = l => { if (!l.length) return 0; const o = [...l].sort((a, b) => a - b), m = o.length >> 1; return o.length % 2 ? o[m] : (o[m - 1] + o[m]) / 2; };
  const suma = l => Math.round(l.reduce((a, b) => a + b, 0) * 100) / 100;

  /* ── Leer números y fechas como los escriben los bancos ── */
  const numero = v => {
    if (typeof v === 'number') return Number.isFinite(v) ? v : null;
    let s = String(v ?? '').replace(/[\s\u00a0€]|eur/gi, '').replace(/[−–]/g, '-');
    if (!s || !/^[-+(]?[\d.,']+[-)]?$/.test(s) || !/\d/.test(s)) return null;
    const neg = /^[-(]|-$/.test(s); s = s.replace(/[-+()']/g, '');
    const c = s.lastIndexOf(','), p = s.lastIndexOf('.');
    if (c >= 0 && p >= 0) s = c > p ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
    else if (c >= 0) s = /^\d{1,3}(,\d{3}){2,}$/.test(s) ? s.replace(/,/g, '') : s.replace(',', '.');
    else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
    const n = Number(s); return Number.isFinite(n) ? (neg ? -n : n) : null;
  };
  const MESES = { ene: 1, jan: 1, feb: 2, mar: 3, abr: 4, apr: 4, may: 5, jun: 6, jul: 7, ago: 8, aug: 8, sep: 9, oct: 10, nov: 11, dic: 12, dec: 12 };
  const fecha = v => {
    let a, m, d;
    if (typeof v === 'number') {
      if (v < 30000 || v > 80000) return null;
      const u = new Date(Math.round((Math.floor(v) - 25569) * 864e5)); [a, m, d] = [u.getUTCFullYear(), u.getUTCMonth() + 1, u.getUTCDate()];
    } else {
      const s = String(v ?? '').trim(); let r;
      if ((r = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/))) [a, m, d] = [+r[1], +r[2], +r[3]];
      else if ((r = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4}|\d{2})(?!\d)/))) [d, m, a] = [+r[1], +r[2], +r[3]];
      else if ((r = s.match(/^(\d{1,2}) (?:de )?([a-z]{3})[a-z]*\.?,? (?:de )?(\d{4})(?!\d)/i)) && MESES[r[2].toLowerCase()]) [d, m, a] = [+r[1], MESES[r[2].toLowerCase()], +r[3]];
      else return null;
      if (a < 100) a += 2000;
    }
    const x = new Date(a, m - 1, d, 12);
    return x.getMonth() === m - 1 && x.getDate() === d && a > 1990 && a < 2100 ? iso(x) : null;
  };

  const decodificar = b => { try { return new TextDecoder('utf-8', { fatal: true }).decode(b); } catch { return new TextDecoder('windows-1252').decode(b); } };
  const csv = t => {
    t = t.replace(/^\ufeff/, '');
    const cab = t.split(/\r?\n/).slice(0, 40), sep = [';', '\t', ','].map(s => [s, cab.filter(l => l.split(s).length > 2).length]).sort((a, b) => b[1] - a[1])[0][0];
    const filas = []; let f = [], c = '', q = false;
    for (let i = 0; i < t.length; i++) {
      const x = t[i];
      if (q) { if (x === '"') { if (t[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += x; }
      else if (x === '"' && !c) q = true;
      else if (x === sep) { f.push(c); c = ''; }
      else if (x === '\n' || x === '\r') { if (x === '\r' && t[i + 1] === '\n') i++; f.push(c); filas.push(f); f = []; c = ''; }
      else c += x;
    }
    if (c || f.length) { f.push(c); filas.push(f); }
    return filas;
  };

  /* ── Encontrar las columnas ── */
  const columnas = fila => {
    const h = Array.from(fila, plano), uno = r => h.findIndex(x => r.test(x)), todas = r => h.map((x, i) => r.test(x) ? i : -1).filter(i => i >= 0);
    let f = uno(/^(f\.?|fecha).*oper/); if (f < 0) f = uno(/^(f\.|fecha)|\bdate\b/);
    const importe = uno(/importe|cantidad|\bamount\b/), cargo = uno(/^(cargos?|debe|gastos?|adeudos?)\b/), abono = uno(/^(abonos?|haber|ingresos?)\b/);
    const texto = todas(/concepto|descripcion|description|comercio|beneficiario|movimiento|detalle|observaciones|mas datos|comentario/).filter(i => i !== f && i !== importe).slice(0, 4);
    return f >= 0 && texto.length && (importe >= 0 || cargo >= 0) ? { f, texto, importe, cargo, abono, saldo: uno(/^(saldo|balance)\b/) } : null;
  };
  /* De qué banco es: por las columnas, por el nombre del archivo o por lo que pone encima de la tabla. */
  const BANCOS = { 'Trade Republic': /trade ?republic/, Revolut: /revolut/, Sabadell: /sabadell/, imagin: /imagin/, CaixaBank: /caixa ?bank|la ?caixa/, BBVA: /bbva/, Santander: /santander/, Openbank: /openbank/, ING: /\bing\b/, Bankinter: /bankinter/, Unicaja: /unicaja/, Kutxabank: /kutxabank/, Abanca: /abanca/, Ibercaja: /ibercaja/, MyInvestor: /myinvestor/, N26: /\bn26\b/, Wise: /\bwise\b/ };
  const cualBanco = t => { const p = plano(t).replace(/[_\-.]+/g, ' '); return Object.keys(BANCOS).find(b => BANCOS[b].test(p)) || ''; };
  /* Revolut y Trade Republic traen, además de pagos, cambios de divisa, recargas, compras de acciones y operaciones anuladas. */
  const especial = fila => {
    const h = Array.from(fila, plano), en = r => h.findIndex(x => r.test(x)), importe = en(/^(amount|importe|cantidad)$/); if (importe < 0) return null;
    if (h.includes('account_type') && h.includes('transaction_id')) return { b: 'Trade Republic', f: en(/^date$/), importe, divisa: en(/^currency$/), texto: [/counterparty.*name|merchant/, /^name$/, /^description$/, /^type$/].map(en).filter(k => k >= 0), aparte: r => ['symbol', 'shares'].some(k => String(r[h.indexOf(k)] ?? '').trim()) || /trad|securit|corporate/.test(plano(r[h.indexOf('category')])) };
    const estado = en(/^(state|estado)$/), prod = en(/^(product|producto)$/), tipo = en(/^(type|tipo)$/), texto = en(/^(description|descripcion)$/); if (estado < 0 || prod < 0 || texto < 0) return null;
    return { b: 'Revolut', prod, saldo: en(/^(balance|saldo)$/), f: en(/started|inicio/) >= 0 ? en(/started|inicio/) : en(/date|fecha/), importe, comision: en(/^(fee|comision|tarifa)$/), divisa: en(/^(currency|divisa|moneda)$/), texto: [texto], mal: r => /revert|declin|fail|pend|cancel|rechaz|fallid|devuelt/.test(plano(r[estado])),
      aparte: r => /exchange|cambio/.test(plano(r[tipo])) || /saving|ahorro|deposit|invest|inversion|pocket|hucha/.test(plano(r[prod])) || APARTE.test(plano(deRevolut(String(r[texto] ?? '')))) };
  };
  /* Revolut escribe lo mismo de varias formas; aquí queda el comercio o la persona. */
  const deRevolut = t => t.replace(/^bizum purchase at:?\s+|^(return|refund|devoluci[oó]n):\s*/i, '').replace(/^bizum payment to:?\s+/i, 'Bizum a ').replace(/^bizum payment from:?\s+/i, 'Bizum de ').replace(/^(dinero añadido|money added) .*\bbizum\b.*/i, 'Bizum recibido').replace(/^una recarga de (apple|google) pay\b.*/i, (_, q) => `Recarga con ${q} Pay`);
  const APARTE = /top-?up by|recarga (de|con|mediante)|^(dinero añadido|money added) |^(to|from|a|de) (pocket|hucha|ahorros|savings)|^pocket|cuenta remunerada|(exchanged|conversion) (to|a)\b|cambiado a|investment account|cuenta de inversion|flexible cash/;
  /* Pasar dinero a la hucha del mismo banco no cambia lo que se tiene: el saldo que se guarda ya las suma. */
  const HUCHA = /^(to|from|a|de) (pocket|hucha|ahorros|savings)|^pocket|cuenta remunerada/, hucha = m => !!m.x && HUCHA.test(plano(m.c));
  /* El titular: el nombre que varias veces manda dinero a la cuenta y varias lo recibe de ella. Se pregunta antes de guardar. */
  const PERSONA = [/^(?:pago|payment|transferencia|transfer) (?:de|from) (\S+ \S.*)/, /^(?:to|a|transferencia a|transfer to) (\S+ \S.*)/];
  const persona = (m, r = PERSONA[m.i > 0 ? 0 : 1]) => plano(m.c).match(r)?.[1] || '';
  const dueno = movs => {
    const g = []; for (const m of movs) { const n = m.x ? '' : persona(m); if (!n) continue; let x = g.find(q => `${q.n} `.startsWith(`${n} `) || `${n} `.startsWith(`${q.n} `)); if (!x) g.push(x = { n, l: [] }); if (n.length > x.n.length) x.n = n; x.l.push(m); }
    const x = g.filter(q => [1, -1].every(s => q.l.filter(m => m.i * s > 0).length >= 3)).sort((a, b) => b.l.length - a.l.length)[0]; if (!x) return null;
    const [p, ...q] = x.n.split(' '), bizum = `${p} ${q.map(w => w[0]).join('')}`;
    for (const m of movs) if (!m.x && (x.l.includes(m) || plano(m.c).replace(/^bizum (a|de) /, '').replace(/\./g, '') === bizum)) m.y = m.x = true;
    return nombre(x.n.toUpperCase());
  };
  /* El último saldo que dice el banco. Unos ponen lo más nuevo arriba y otros abajo: lo dicen las fechas o, si son iguales, las sumas. [fecha, saldo, importe] */
  const ultimoSaldo = l => {
    l = l.filter(x => x[1] !== null); if (!l.length) return null; const a = l[0], z = l.at(-1), casa = (x, y, i) => Math.abs(x[1] + i - y[1]) < .006; let arriba = a[0] > z[0];
    if (a[0] === z[0]) arriba = l.filter((x, k) => k && casa(x, l[k - 1], l[k - 1][2])).length > l.filter((x, k) => k && casa(l[k - 1], x, x[2])).length;
    const u = arriba ? a : z; return { f: u[0], s: Math.round(u[1] * 100) / 100 };
  };
  const sumaSaldos = l => { l = l.filter(Boolean); return l.length ? { saldo: { f: l.map(x => x.f).sort().at(-1), s: Math.round(l.reduce((a, x) => a + x.s, 0) * 100) / 100 } } : {}; };
  /* El «extracto consolidado» de Revolut: muchas tablas en un archivo. Solo cuentan las de movimientos, y su saldo dice si falta alguno. */
  const consolidado = filas => {
    const tablas = [], movs = [], cierres = []; let col = null, ahorro = false, t = null, moneda = '', saltadas = 0, malas = 0;
    for (const r of filas) {
      const h = Array.from(r || [], plano), en = x => h.findIndex(y => x.test(y)), todas = x => h.map((y, i) => x.test(y) ? i : -1).filter(i => i >= 0), f = en(/^(fecha|date)$/);
      if (f >= 0) { const c = { f, c: en(/^(descripcion|description)$/), k: en(/^(categoria|category)$/), i: todas(/^(entradas\/salidas|money in|in\/out)/), s: todas(/^(saldo|balance)$/) }; col = c.c >= 0 && c.k >= 0 && c.i.length && c.s.length ? c : null; if (col) tablas.push(t = []); continue; }
      const z = h.find(Boolean); if (!z) continue; if (/resumenes$|summar(y|ies)$/.test(z)) ahorro = /ahorro|saving/.test(z); const cie = h.findIndex(x => /^(saldo de cierre|closing balance)$/.test(x)); if (ahorro && cie >= 0) { const v = r.slice(cie + 1).find(x => /€/.test(x)); if (v) cierres.push(numero(v)); } moneda = z.match(/\(([a-z]{3})\)$/)?.[1] || moneda; if (!col) continue;
      const d = fecha(r[col.f]); if (!d) { col = null; continue; }
      const euros = l => { const v = l.map(k => r[k]).find(x => typeof x === 'number' ? moneda === 'eur' : /€|eur/i.test(x)); return v === undefined ? null : numero(v); }, n = euros(col.i), s = euros(col.s); if (n === null) { saltadas++; continue; }
      const c = deRevolut(String(r[col.c] ?? '').replace(/\s+/g, ' ').trim()) || 'Sin concepto'; t.push([n, s, d]);
      if (n) movs.push({ f: d, i: n, c: c.slice(0, 140), d: '', ...((/^(cambio|exchange)/.test(h[col.k]) || APARTE.test(plano(c))) && { x: true }) });
    }
    if (!tablas.length) return null;
    const falla = (l, a, b) => l.filter((x, i) => i && x[1] !== null && l[i - 1][1] !== null && Math.abs(l[i - 1][1] + l[i - a][0] * b - x[1]) > .006).length;
    for (const l of tablas) malas += Math.min(falla(l, 0, 1), falla(l, 1, -1));
    return { movs, saltadas, banco: 'Revolut', cuadra: !malas, malas, yo: dueno(movs), ...sumaSaldos([...tablas.map(l => ultimoSaldo(l.map(([n, s, d]) => [d, s, n]))), ...cierres.map(s => ({ f: movs.map(m => m.f).sort().at(-1) || '', s }))]) };
  };
  const decimal = v => typeof v === 'number' ? v : /^[-+]?\d+(\.\d+)?$/.test(String(v ?? '').trim()) ? +v : numero(v);
  const movimientos = (filas, archivo = '') => {
    const todo = consolidado(filas); if (todo?.movs.length) return todo; let col, i = 0;
    for (; i < Math.min(filas.length, 60) && !col; i++) col = especial(filas[i] || []) || columnas(filas[i] || []);
    if (!col) return null;
    const banco = col.b || cualBanco(archivo) || cualBanco(filas.slice(0, i - 1).flat().join(' '));
    if (col.b) {
      const movs = [], sal = new Map(); let saltadas = 0;
      for (const r of filas.slice(i)) {
        if (!r || !r.some(x => String(x ?? '').trim())) continue; if (col.mal?.(r)) continue;
        const f = fecha(String(r[col.f] ?? '').slice(0, 10)) || fecha(r[col.f]), n = decimal(r[col.importe]), q = col.comision >= 0 ? Math.abs(decimal(r[col.comision]) || 0) : 0, t = [...new Set(col.texto.map(k => String(r[k] ?? '').replace(/\s+/g, ' ').trim()).filter(Boolean))], total = Math.round((n - q) * 100) / 100;
        if (!f || n === null || (col.divisa >= 0 && !/^(eur|€|)$/i.test(String(r[col.divisa] ?? '').trim()))) { saltadas++; continue; }
        if (col.saldo >= 0) { const s = decimal(r[col.saldo]), k = r[col.prod]; if (s !== null && !/invest|inversion/.test(plano(k))) sal.set(k, [...(sal.get(k) || []), [f, s, total]]); }
        if (!total) continue;
        movs.push({ f, i: total, c: ((col.b === 'Revolut' ? deRevolut(t[0] || '') : t[0]) || 'Sin concepto').slice(0, 140), d: t.slice(1).join(' ').slice(0, 140), ...(col.aparte(r) && { x: true }) });
      }
      return { movs, saltadas, banco, ...(col.b === 'Revolut' && { yo: dueno(movs) }), ...sumaSaldos([...sal.values()].map(ultimoSaldo)) };
    }
    const movs = [], sal = []; let saltadas = 0;
    for (const r of filas.slice(i)) {
      if (!r || !r.some(x => String(x ?? '').trim())) continue;
      const f = fecha(r[col.f]);
      let n = col.importe >= 0 ? numero(r[col.importe]) : null;
      if (col.importe < 0) { const g = numero(r[col.cargo]), a = col.abono >= 0 ? numero(r[col.abono]) : null; n = g ? -Math.abs(g) : a ? Math.abs(a) : null; }
      if (!f || !n) { saltadas++; continue; }
      const t = [...new Set(col.texto.map(k => String(r[k] ?? '').replace(/\s+/g, ' ').trim()).filter(Boolean))];
      movs.push({ f, i: Math.round(n * 100) / 100, c: (t[0] || 'Sin concepto').slice(0, 140), d: t.slice(1).join(' ').slice(0, 140) });
      const s = col.saldo >= 0 ? numero(r[col.saldo]) : null; if (s !== null) sal.push([f, Math.round(s * 100) / 100, movs.at(-1).i]);
    }
    return { movs, saltadas, banco, ...sumaSaldos([ultimoSaldo(sal)]) };
  };

  /* Mismo extracto dos veces: no duplica. Dos cafés iguales el mismo día: se quedan los dos. */
  const unir = (viejos, nuevos) => {
    const k = m => `${m.f}|${m.i}|${plano(m.c)}`, hay = new Map(), sale = viejos.map(m => ({ ...m }));
    for (const m of sale) hay.set(k(m), [...(hay.get(k(m)) || []), m]);
    for (const m of nuevos) { const l = hay.get(k(m)) || [], n = l.findIndex(v => !v.b || !m.b || v.b === m.b); if (n >= 0) { if (m.b) l[n].b = m.b; if (m.x) l[n].x = true; l.splice(n, 1); } else sale.push(m); }
    return sale.sort((a, b) => a.f < b.f ? -1 : a.f > b.f ? 1 : 0);
  };

  /* ── A qué se va el dinero ── */
  const CATS = { super: 'Supermercado', fuera: 'Comer fuera', transporte: 'Transporte', compras: 'Compras', ocio: 'Ocio', salud: 'Salud y cuidado', casa: 'Casa y recibos', subs: 'Suscripciones', bizum: 'Bizum y transferencias', efectivo: 'Efectivo', otros: 'Otros', nada: 'No contar' };
  const REGLAS = [
    ['nada', /traspaso|entre (mis )?cuentas|liquidacion.*tarjeta/],
    ['subs', /netflix|spotify|\bhbo|disney|dazn|filmin|icloud|apple\.com|google (one|play|storage)|youtube|openai|chatgpt|claude\.ai|anthropic|prime video|amazon prime|audible|playstation|xbox|nintendo|patreon|dropbox|notion|adobe/],
    ['fuera', /glovo|uber ?\*? ?eats|just ?eat|deliveroo|restaur|\bbar\b|cafe|cervec|pizz|burger|mcdonald|telepizza|kebab|sushi|taberna|asador|panader|pasteler|starbucks|100 montaditos|sandwich|parrilla|empanad|burrito|\btaco|\bkfc\b|five guys|rodilla|foster.?s|tagliatella|\bginos\b|domino.?s|honest greens|santa gloria|cantina|\bkitchen\b|gastro|bodega|padaria|\bselecta\b|vending|\bvips\b|goiko|heladeri|churreri/],
    ['super', /mercadona|\blidl|carrefour|\baldi\b|consum\b|eroski|alcampo|ahorramas|gadis|froiz|\bdia\b|supermerc|7.?eleven|hipercor|bonpreu|caprabo|mercado|fruteri|carniceri|\bbm\b|condis|\bspar\b/],
    ['transporte', /renfe|ouigo|iryo|\buber\b|cabify|\bbolt\b|freenow|\btaxi|repsol|cepsa|moeve|\bbp\b|shell|galp|plenoil|ballenoil|gasolin|metro|\bemt\b|\btmb\b|autobus|\balsa\b|parking|aparcam|estacionam|easypark|telpark|\bfree2move|\bzity\b|wible|transportes|motorway|\bbrisa\b|via verde|\bora\b|licencia \d|peaje|autopista|vueling|ryanair|iberia|blablacar/],
    ['casa', /alquiler|hipoteca|comunidad (de )?prop|endesa|iberdrola|naturgy|holaluz|octopus|totalenergies|\bagua|canal de isabel|movistar|vodafone|orange|\bdigi\b|masmovil|pepephone|yoigo|\bo2\b|seguro|mapfre|\bibi\b/],
    ['salud', /farmacia|peluquer|barber|clinica|dentist|dental|sanitas|adeslas|asisa|fisio|optica|hospital|gimnasio|\bgym|basic.?fit|mcfit/],
    ['ocio', /cine|teatro|discoteca|karaoke|\bsala\b|eventim|\beventos\b|\bfever\b|camping|parques? de|ticketmaster|entradas|\bsteam|fnac|booking|airbnb|hotel|museo|concierto|libreri|casa del libro/],
    ['compras', /amazon|\bzara|\bikea|corte ingles|decathlon|primark|\bh&m|mango|leroy|aliexpress|shein|temu|vinted|media ?markt|pccomponentes|pull ?& ?bear|bershka|apple store|\bbazar\b|souvenir|\bstore\b/],
    ['efectivo', /cajero|reintegro|efectivo|retirada/],
    ['bizum', /bizum|transferencia|transf\b/],
  ];
  /* Trade Republic añade el importe en la otra moneda y el cambio; las pasarelas de pago, su nombre delante. */
  const CAMBIO = /,?\s*-?[\d.,]+\s*(?:[A-Z]{3}|[$£¥])\s*,\s*(?:exchange rate|tipo de cambio|wechselkurs).*$/i, PASARELA = /^(merpago|mercado ?pago|paypal|sumup|sq|zettle|izettle|iz|stripe|payu|dlo|sp)\s*\*+\s*(?=\S)/i;
  const limpio = c => String(c).replace(CAMBIO, '').replace(PASARELA, '').replace(/^(compra( en| con tarjeta)?|pago (en|con tarjeta( en)?|movil en)|recibo( de)?|cargo( por)?|adeudo( de)?|tarjeta)\s*:?\s+/i, '')
    .replace(/,?\s*(tarj(eta)?\.?\s*:?\s*[\d*x]+.*|n[ºo°]\s*recibo.*|ref\.?.*|mandato.*)$/i, '').replace(/[*#]?\s*\b\d{4,}\b.*/, '').replace(/[\s,.;:*-]+$/, '').trim() || String(c);
  /* «MERCADONA» se lee peor que «Mercadona»: los bancos gritan. */
  const nombre = c => { const t = limpio(c); return /[a-záéíóúñ]/.test(t) ? t : t.toLowerCase().replace(/(^|[\s.&/(-])([a-záéíóúñ])/g, (_, a, b) => a + b.toUpperCase()).replace(/ (De|Del|La|Las|El|Los|Y|En) (?=\S)/g, x => x.toLowerCase()); };
  const clave = m => plano(limpio(m.c)).replace(/\d+/g, '').replace(/[^a-z&.ñ ]/g, ' ').replace(/\s+/g, ' ').trim() || plano(m.c);
  const categoria = (m, reglas = {}) => {
    const k = clave(m); if (Object.hasOwn(reglas, k)) return reglas[k]; if (m.x || (!/revolut|trade/i.test(m.b || '') && /\brevolut\b|trade republic/.test(plano(m.c)))) return 'nada'; /* mover dinero a otra cuenta tuya no es gastarlo */
    for (const t of [plano(m.c), plano(m.d)]) if (t) for (const [c, r] of REGLAS) if (r.test(t)) return c;
    return 'otros';
  };

  /* Cargos que vuelven cada mes: tres o más, separados entre 26 y 35 días y siempre hacia el mismo día del mes.
     Lo del día separa un recibo de una peluquería a la que se va cada cinco semanas. */
  const mesSiguiente = f => { const d = dia(f), n = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + 1); d.setDate(Math.min(n, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); return iso(d); };
  const fijos = lista => {
    const g = new Map(), sale = [];
    for (const m of lista) if (m.i < 0 && m.cat !== 'nada') g.set(m.k, [...(g.get(m.k) || []), m]);
    for (const [k, l] of g) {
      let n = l.length - 1; while (n > 0 && (d => d >= 26 && d <= 35)(entre(l[n - 1].f, l[n].f))) n--;
      const s = l.slice(n); if (s.length < 3) continue;
      const dm = s.map(m => +m.f.slice(8)), ref = dm.at(-1); if (dm.some(d => { const x = Math.abs(d - ref); return Math.min(x, 30.4 - x) > 5; })) continue;
      const v = s.map(m => -m.i); if (Math.max(...v) > 2 * Math.min(...v)) continue;
      const u = s.at(-1); sale.push({ k, nombre: nombre(u.c), importe: -u.i, antes: -s.at(-2).i, ultimo: u.f, proximo: mesSiguiente(u.f), cat: u.cat, desde: s[0].f });
    }
    return sale.sort((a, b) => b.importe - a.importe);
  };

  /* Lo que sale de un banco y entra en otro: mismo importe, bancos distintos, cuatro días como mucho y con pinta de transferencia. */
  const TRASPASO = /transf|traspas|top-?up|payment from|pago de|inbound|deposit|ingreso|recarga|aportac|\babono/;
  const entreCuentas = (l, reglas = {}) => {
    const pista = m => { const t = plano(`${m.c} ${m.d || ''}`); return !/bizum/.test(t) && (TRASPASO.test(t) || Object.values(BANCOS).some(r => r.test(t))); }, libre = m => m.b && !Object.hasOwn(reglas, m.k), sale = new Map(), usados = new Set();
    for (const m of l) if (m.i < 0 && libre(m)) { const k = (-m.i).toFixed(2); sale.set(k, [...(sale.get(k) || []), m]); }
    for (const p of l) if (p.i > 0 && libre(p)) {
      const c = (sale.get(p.i.toFixed(2)) || []).filter(n => n.b !== p.b && !usados.has(n) && Math.abs(entre(n.f, p.f)) <= 4 && (pista(n) || (pista(p) && p.i >= 50))).sort((a, b) => Math.abs(entre(a.f, p.f)) - Math.abs(entre(b.f, p.f)))[0];
      if (c) { usados.add(c); c.cat = p.cat = 'nada'; c.entre = p.entre = true; }
    }
    /* Si ya se sabe cómo se llama el titular, su nombre en otro banco también es él. */
    const yo = [...new Set(l.filter(m => m.x).map(m => persona(m)).filter(Boolean))];
    if (yo.length) for (const m of l) if (!Object.hasOwn(reglas, m.k) && m.cat !== 'nada' && yo.some(n => ` ${plano(`${m.c} ${m.d || ''}`)} `.replace(/[^a-z0-9ñ]+/g, ' ').includes(` ${n} `))) m.cat = 'nada';
    for (const m of l) if (m.x || (m.cat === 'nada' && !Object.hasOwn(reglas, m.k))) m.entre = true;
    return l;
  };
  const bancos = movs => { const r = new Map(); for (const m of movs) { const k = m.b || ''; const x = r.get(k) || { b: k, n: 0, desde: m.f, hasta: m.f }; x.n++; if (m.f < x.desde) x.desde = m.f; if (m.f > x.hasta) x.hasta = m.f; r.set(k, x); } return [...r.values()].sort((a, b) => b.n - a.n); };

  /* Días de viaje: pagos en otra moneda casi seguidos. Una suscripción suelta en dólares no es un viaje. */
  const viajes = l => {
    const f = l.filter(m => m.i < 0 && !m.fijo && m.cat !== 'nada' && CAMBIO.test(m.c)).map(m => m.f), sale = new Set(); let a = 0;
    for (let n = 1; n <= f.length; n++) if (n === f.length || entre(f[n - 1], f[n]) > 4) { if (n - a >= 4 && f[a] !== f[n - 1]) for (let d = f[a]; d <= f[n - 1]; d = mas(d, 1)) sale.add(d); a = n; }
    return sale;
  };
  /* Desde cuándo se usa la cuenta para gastar: los meses de antes, casi vacíos, hundirían cualquier media. */
  const empieza = l => { const f = l.filter(m => m.i < 0 && !m.fijo && m.cat !== 'nada').map(m => m.f), n = f.findIndex((d, i) => f[i + 3] && entre(d, f[i + 3]) <= 28); return n < 0 ? l[0]?.f : f[n]; };
  /* La media de siempre, pero con los días más caros recortados al siguiente: uno excepcional no la dispara. */
  const comun = l => { if (!l.length) return 0; const o = [...l].sort((a, b) => a - b), k = o.length >= 4 ? Math.max(1, Math.round(o.length * .1)) : 0, tope = o[o.length - 1 - k]; return suma(o.map(x => Math.min(x, tope))) / o.length; };

  /* Lo que te devuelven no es un ingreso: se resta de lo que pagaste. «q» es lo que cuenta de cada movimiento; «i», lo que se movió.
     Una devolución, del mismo comercio. Un Bizum, del pago reciente en el que cabe (mejor algo que se comparte) y, si no cabe en ninguno, de los más cercanos.
     Lo que no encuentra gasto del que restarse sigue siendo un ingreso. */
  const SOLO_TUYO = ['compras', 'salud', 'bizum', 'efectivo'];
  const descuenta = l => {
    for (const m of l) m.q = m.i;
    const c2 = n => Math.round(n * 100) / 100, gasto = m => m.i <= -1 && !m.fijo && m.cat !== 'nada' && m.q < 0;
    const quita = (p, m) => { const v = c2(Math.min(p.q, -m.q)); if (v <= 0) return; p.q = c2(p.q - v); m.q = c2(m.q + v) || 0; (p.de ||= []).push({ n: m.n, v }); };
    const cerca = (n, dias, luego = 0) => { const r = []; for (let j = n - 1; j >= 0 && entre(l[j].f, l[n].f) <= dias; j--) r.push(l[j]); for (let j = n + 1; j < l.length && entre(l[n].f, l[j].f) <= luego; j++) (l[j].f === l[n].f ? r.unshift(l[j]) : r.push(l[j])); return r.filter(gasto); };
    const bizum = m => m.cat === 'bizum' && /bizum/.test(plano(`${m.c} ${m.d || ''}`));
    l.forEach((p, n) => { if (p.i <= 0 || p.x || ['nada', 'bizum', 'casa', 'efectivo'].includes(p.cat)) return; const k = cerca(n, 120).filter(m => m.k === p.k), m = k.find(m => m.q === -p.i) || k.find(m => -m.q >= p.i); for (const x of m ? [m] : k) quita(p, x); });
    l.forEach((p, n) => { if (p.i <= 0 || !bizum(p)) return; const k = cerca(n, 14), m = k.find(m => -m.q >= p.q && !SOLO_TUYO.includes(m.cat)) || k.find(m => -m.q >= p.q); for (const x of m ? [m] : cerca(n, 45, 7)) if (p.q > 0) quita(p, x); });
    return l;
  };

  const preparar = (movs, reglas) => {
    const l = entreCuentas(movs.map((m, n) => ({ ...m, n, k: clave(m), cat: categoria(m, reglas) })), reglas), fs = fijos(l), kf = new Map(fs.map(x => [x.k, x]));
    for (const m of l) m.fijo = m.i < 0 && (m.cat === 'casa' || m.cat === 'subs' || (kf.has(m.k) && m.f >= kf.get(m.k).desde));
    descuenta(l);
    return { l, fijos: fs, desde: l[0]?.f, activo: empieza(l), viaje: viajes(l), hasta: l.at(-1)?.f };
  };
  const porCat = l => { const r = {}; for (const m of l) r[m.cat] = (r[m.cat] || 0) - m.q; for (const k in r) r[k] = Math.round(r[k] * 100) / 100; return r; };

  const completa = (p, lun, hoy) => { const dom = mas(lun, 6); return !!p.hasta && (p.hasta >= dom || (hoy > dom && p.hasta >= mas(dom, -2))); };
  const semana = (p, lun, hoy) => {
    const dom = mas(lun, 6), de = (a, b) => p.l.filter(m => m.f >= a && m.f <= b && m.cat !== 'nada');
    const todo = p.l.filter(m => m.f >= lun && m.f <= dom), cuenta = todo.filter(m => m.cat !== 'nada'), dd = cuenta.filter(m => m.i < 0 && !m.fijo);
    const previas = [];
    for (let i = 1; i <= 20 && previas.length < 8; i++) { const a = mas(lun, -7 * i); if (!p.desde || mas(a, 3) < p.activo) break; if ([0, 1, 2, 3, 4, 5, 6].some(d => p.viaje.has(mas(a, d)))) continue; previas.push(de(a, mas(a, 6)).filter(m => m.i < 0 && !m.fijo)); }
    const gasto = -suma(dd.map(m => m.q)) || 0, hay = previas.length >= 3, cats = porCat(dd), pc = previas.map(porCat);
    const normal = hay ? comun(previas.map(l => -suma(l.map(m => m.q)))) : null, filas = [];
    for (const c of new Set([...Object.keys(cats), ...pc.flatMap(Object.keys)])) { const n = hay ? comun(pc.map(x => x[c] || 0)) : null; if (cats[c] || n) filas.push({ c, hoy: cats[c] || 0, normal: n }); }
    return { lun, dom, todo, gasto, normal, semanas: previas.length, cats: filas.sort((a, b) => b.hoy - a.hoy), fijo: -suma(cuenta.filter(m => m.i < 0 && m.fijo).map(m => m.i)) || 0, ingresos: suma(cuenta.filter(m => m.i > 0).map(m => m.q)), devuelto: suma(dd.map(m => m.q - m.i)),
      dias: Array.from({ length: 7 }, (_, i) => { const f = mas(lun, i); return { f, v: -suma(dd.filter(m => m.f === f).map(m => m.q)) || 0 }; }), completa: completa(p, lun, hoy) };
  };

  const eur = (n, d = 0) => { const [e, c] = Math.abs(n).toFixed(d).split('.'); return `${n < 0 && +n.toFixed(d) ? '−' : ''}${e.replace(/\B(?=(\d{3})+$)/g, '.')}${c ? ',' + c : ''}\u00a0€`; };
  const nom = c => CATS[c].toLowerCase().replace('bizum', 'Bizum');
  const titular = s => {
    if (s.normal === null) return `${eur(s.gasto)} en el día a día`;
    const d = s.gasto - s.normal;
    if (Math.abs(d) < Math.max(10, s.normal * .1)) return `Semana normal: ${eur(s.gasto)}`;
    const e = s.cats.map(x => ({ c: x.c, d: x.hoy - x.normal })).sort((a, b) => d > 0 ? b.d - a.d : a.d - b.d)[0];
    return `${eur(Math.abs(d))} ${d > 0 ? 'más' : 'menos'} de lo normal${e && e.d * Math.sign(d) >= Math.abs(d) * .4 ? `, sobre todo en ${nom(e.c)}` : ''}`;
  };
  const avisos = (p, s) => {
    const r = [], g = new Map();
    for (const m of s.todo) if (m.i <= -5 && !['nada', 'transporte', 'bizum', 'efectivo'].includes(m.cat)) { const k = `${m.f}|${m.i}|${m.k}`; g.set(k, [...(g.get(k) || []), m]); }
    for (const l of g.values()) if (l.length > 1) r.push({ peso: 100, t: `${l.length} cargos iguales de ${nombre(l[0].c)}`, s: `${eur(-l[0].i, 2)} cada uno, el mismo día. Mira si te han cobrado de más.` });
    for (const f of p.fijos) if (f.ultimo >= s.lun && f.ultimo <= s.dom && f.importe - f.antes > Math.max(.3, f.antes * .02)) r.push({ peso: 90, t: `${f.nombre} ha subido`, s: `De ${eur(f.antes, 2)} a ${eur(f.importe, 2)}. Son ${eur((f.importe - f.antes) * 12)} más al año.` });
    if (p.desde && entre(p.desde, s.lun) >= 60) for (const m of s.todo) if (m.cat === 'subs' && m.i < 0 && p.l.find(x => x.k === m.k) === m) r.push({ peso: 80, t: `Suscripción nueva: ${nombre(m.c)}`, s: `${eur(-m.i, 2)}. Es la primera vez que aparece.` });
    if (s.normal !== null) for (const c of s.cats) { const d = c.hoy - c.normal; if (d > 15 && d > c.normal * .3) r.push({ peso: Math.min(79, d), t: `${CATS[c.c]}: ${eur(c.hoy)}`, s: c.normal >= 1 ? `De media son ${eur(c.normal)} a la semana.` : 'No sueles gastar en esto.' }); }
    return r.sort((a, b) => b.peso - a.peso).slice(0, 5);
  };

  /* ── Calendario ── */
  const local = d => `${iso(d)}T${p2(d.getHours())}:${p2(d.getMinutes())}`;
  /* Lo que lleva dentro una cita: dónde, notas y videollamada. Google mete en las notas un bloque suyo con la llamada: se quita y se queda el enlace. Solo pasan enlaces http. */
  const VIDEO = /https:\/\/(?:meet\.google\.com|(?:[\w-]+\.)*zoom\.us|teams\.microsoft\.com|teams\.live\.com|(?:[\w-]+\.)*webex\.com|whereby\.com|meet\.jit\.si)\/[^\s<>"'\\]+/i, HTTP = /^https?:\/\/[^\s<>"'\\]+$/i, SIGNOS = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
  const llano = t => String(t || '').replace(/<\s*(br|\/p|\/div|\/li)\b[^>]*>/gi, '\n').replace(/<\/?[a-z][^>]*>/gi, '').replace(/&(#\d{1,6}|\w{2,6});/g, (x, k) => k[0] === '#' ? String.fromCodePoint(Math.min(+k.slice(1), 0x10ffff)) : SIGNOS[k.toLowerCase()] ?? x).replace(/\r/g, '');
  const ficha = c => {
    const de = k => { const v = c.getFirstPropertyValue(k); return v === null || v === undefined ? '' : String(v); }, n0 = llano(de('description')), l = llano(de('location')).replace(/\s*\n\s*/g, ', ').trim(), u = de('url').trim(), v = [de('x-google-conference'), l, u, n0].map(t => t.match(VIDEO)?.[0]).find(Boolean) || '';
    const n = n0.replace(/^-::~[~:]*-?[^]*?(?:^-::~[~:]*-?\s*$|$(?![^]))/gm, '').replace(/[ \t]+/g, ' ').replace(/\n\s*\n\s*\n+/g, '\n\n').trim();
    return { ...(l && !HTTP.test(l) && { l: l.slice(0, 160) }), ...(v && { v: v.slice(0, 400) }), ...((HTTP.test(u) || HTTP.test(l)) && (HTTP.test(u) ? u : l) !== v && { u: (HTTP.test(u) ? u : l).slice(0, 400) }), ...(n && n !== v && { n: n.length > 600 ? `${n.slice(0, 600).trimEnd()}…` : n }) };
  };
  /* Cita a cita: si una viene mal escrita se salta y se cuenta en «malas», en vez de perder el calendario entero. */
  const eventos = (texto, ICAL, hoy) => {
    if (!/BEGIN:VCALENDAR/i.test(texto)) throw Error('no es un calendario');
    const a = mas(hoy, -400), b = mas(hoy, 180), viejo = mas(a, -60).replace(/-/g, ''), sale = [], sueltas = [], base = new Map(); let malas = 0, primera = '';
    const mal = x => { malas++; primera ||= String(x?.message || x).slice(0, 80); }, lee = (t, n) => new ICAL.Component(ICAL.parse(`BEGIN:VCALENDAR\r\n${t}\r\nEND:VCALENDAR`)).getFirstSubcomponent(n);
    for (const t of texto.match(/^BEGIN:VTIMEZONE[^]*?^END:VTIMEZONE/gm) || []) try { const z = new ICAL.Timezone(lee(t, 'vtimezone')); if (!ICAL.TimezoneService.has(z.tzid)) ICAL.TimezoneService.register(z.tzid, z); } catch { /* sin ella se toma la hora tal cual */ }
    for (const t of texto.match(/^BEGIN:VEVENT[^]*?^END:VEVENT/gm) || []) {
      if (/^STATUS:CANCELLED/m.test(t) || (!/^(RRULE|RDATE|RECURRENCE-ID)/m.test(t) && (t.match(/^DTSTART[^:\n]*:(\d{8})/m)?.[1] || '9') < viejo)) continue;
      try { const e = new ICAL.Event(lee(t, 'vevent')); if (!e.startDate) throw Error('sin fecha'); if (e.isRecurrenceException()) sueltas.push(e); else base.set(e.uid || `x${base.size}`, e); } catch (x) { mal(x); }
    }
    const fichas = new Map(), suya = x => { const c = x.component; if (!fichas.has(c)) { let r = {}; try { r = ficha(c); } catch { /* una nota rara no tira la cita */ } fichas.set(c, r); } return fichas.get(c); };
    const mete = (x, i, f) => { const t = x.summary, todoDia = i.isDate, ini = todoDia ? i.toString().slice(0, 10) : local(i.toJSDate()), fin = todoDia ? f.toString().slice(0, 10) : local(f.toJSDate()); if (/NaN/.test(ini + fin)) throw Error('fecha imposible'); if (ini.slice(0, 10) <= b && fin.slice(0, 10) >= a) sale.push({ t: String(t || 'Sin título').slice(0, 120), ini, fin, dia: todoDia, ...suya(x) }); };
    const solas = sueltas.filter(e => { try { if (!base.has(e.uid)) return true; base.get(e.uid).relateException(e); } catch (x) { mal(x); } return false; });
    for (const e of [...base.values(), ...solas]) try {
      if (!e.isRecurring()) { mete(e, e.startDate, e.endDate); continue; }
      const it = e.iterator(); let n, v = 0;
      while ((n = it.next()) && v++ < 20000) { const f = iso(n.toJSDate()); if (f > b) break; if (f < viejo.replace(/(....)(..)/, '$1-$2-')) continue; const o = e.getOccurrenceDetails(n); mete(o.item, o.startDate, o.endDate); }
    } catch (x) { mal(x); }
    if (malas && !sale.length) throw Error(`no entiendo las citas: ${primera}`);
    sale.sort((x, y) => x.ini < y.ini ? -1 : 1); sale.malas = malas; return sale;
  };
  const enDia = (evs, f) => evs.filter(e => e.dia ? e.ini <= f && (e.fin > f || e.ini === f) : e.ini.slice(0, 10) <= f && e.fin > `${f}T00:00`);
  const horas = (evs, f) => {
    const min = (t, tope) => t.slice(0, 10) === f ? +t.slice(11, 13) * 60 + +t.slice(14, 16) : tope;
    const l = enDia(evs, f).filter(e => !e.dia).map(e => [min(e.ini, 0), min(e.fin, 1440)]).sort((a, b) => a[0] - b[0]); let t = 0, h = 0;
    for (const [a, b] of l) if (b > h) { t += b - Math.max(a, h); h = b; }
    return t / 60;
  };
  const tardeLibre = (evs, f) => !enDia(evs, f).some(e => !e.dia && e.fin > `${f}T19:00` && e.ini < `${f}T23:00`);

  raiz.Motor = { plano, iso, dia, mas, entre, lunes, mediana, numero, fecha, decodificar, csv, movimientos, unir, bancos, hucha, BANCOS, CATS, limpio, nombre, clave, categoria, fijos, preparar, comun, completa, semana, eur, titular, avisos, eventos, enDia, horas, tardeLibre };
})(globalThis);
