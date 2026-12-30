/* Lee el extracto en PDF de Trade Republic. El PDF solo trae letras con su posición: aquí se rehace la tabla.
   Cada fila trae el saldo que queda después, y con eso se comprueba que no falta ninguna. */
((raiz) => {
  const M = raiz.Motor, { plano, iso } = M;
  const MES = { ene: 1, jan: 1, gen: 1, feb: 2, mar: 3, mrz: 3, abr: 4, apr: 4, may: 5, mai: 5, mag: 5, jun: 6, giu: 6, jul: 7, lug: 7, ago: 8, aug: 8, sep: 9, set: 9, oct: 10, okt: 10, ott: 10, nov: 11, dic: 12, dec: 12, dez: 12 };
  const IMP = '[-+−]?\\s?(?:€\\s?[-+−]?\\d[\\d.,]*[.,]\\d\\d|\\d[\\d.,]*[.,]\\d\\d\\s?(?:€|EUR))', SOLO = RegExp(`^${IMP}$`), COLA = RegExp(`^(.*?)\\s*(${IMP})$`);
  const CAB = new Set('fecha tipo descripcion entrada salida de dinero balance saldo date type description money in out datum typ beschreibung zahlungseingang zahlungsausgang data descrizione entrata uscita'.split(' '));
  /* Los números de cuenta no hacen falta para nada y ocupan media pantalla. */
  const sinIban = t => t.replace(/:?\s*\b[A-Z]{2}\d{2}[A-Z0-9]{11,30}\b(\s+(a|to|an|nach)(?=\s+[A-Z]{2}\d{2}))?/g, '').trim();
  const cifra = t => { const s = t.replace(/[^\d.,]/g, ''), n = +(s.slice(0, -3).replace(/[.,]/g, '') + '.' + s.slice(-2)); return /[-−]/.test(t) ? -n : n; }, red = n => Math.round(n * 100) / 100;
  const dia = t => { const p = plano(t).replace(/\./g, ' '), a = p.match(/\b(\d{1,2})\s+([a-z]{3,10})\b/), y = p.match(/\b(20\d\d)\b/), m = a && MES[a[2].slice(0, 3)]; if (!m || !y) return null; const x = new Date(+y[1], m - 1, +a[1], 12); return x.getDate() === +a[1] ? iso(x) : null; };

  /* Trozos sueltos de una misma línea que en realidad son la misma frase. */
  const lineas = trozos => {
    const l = []; for (const q of trozos.filter(q => q.t.trim()).sort((a, b) => b.y - a.y || a.x - b.x)) { const u = l.at(-1); if (u && Math.abs(u.y - q.y) <= 2) u.q.push(q); else l.push({ y: q.y, q: [q] }); }
    for (const u of l) {
      const s = []; for (const q of u.q.sort((a, b) => a.x - b.x)) { const p = s.at(-1), h = q.h || 8, hueco = p ? q.x - p.x2 : 99; if (p && hueco <= h * .45) { p.t += (hueco > h * .08 && !/\s$/.test(p.t) ? ' ' : '') + q.t; p.x2 = q.x + q.w; } else s.push({ t: q.t, x: q.x, x2: q.x + q.w, h }); }
      /* Una descripción larga puede tocar el importe: se separan. */
      u.s = s.flatMap(p => { p.t = p.t.replace(/\s+/g, ' ').trim(); const sale = []; for (let m; !SOLO.test(p.t) && (m = p.t.match(COLA)) && m[1];) { const x = p.x2 - (p.x2 - p.x) * m[2].length / p.t.length; sale.unshift({ t: m[2], x, x2: p.x2, h: p.h }); p = { ...p, t: m[1], x2: x }; } return [p, ...sale]; });
      u.t = u.s.map(p => p.t).join(' ');
    }
    return l;
  };
  const en = (l, r) => { for (const u of l) for (const p of u.s) { const m = plano(p.t).match(r); if (m) return p.x + (p.x2 - p.x) * m.index / p.t.length; } return null; };

  const leer = paginas => {
    const movs = []; let col = null, saldo = null, final = null, malas = 0, saltadas = 0, fin = false, dentro = false;
    for (const pagina of paginas) {
      if (fin) break; let l = lineas(pagina);
      const cab = l.findIndex(u => /\b(tipo|type|typ)\b/.test(plano(u.t)) && /descripcion|description|beschreibung|descrizione/.test(plano(u.t)));
      if (!dentro) for (const u of l.slice(0, cab < 0 ? l.length : cab)) { const n = u.s.filter(p => SOLO.test(p.t)); if (n.length === 4 && saldo === null) { saldo = cifra(n[0].t); final = cifra(n[3].t); } }
      if (cab >= 0) {
        /* «Entrada de dinero» puede ir partida en dos líneas, una encima y otra debajo de las demás cabeceras. */
        const y = l[cab].y, c = l.filter(u => Math.abs(u.y - y) <= 30 && plano(u.t).split(/\s+/).every(p => CAB.has(p)));
        col = { tipo: en([l[cab]], /\b(tipo|type|typ)\b/), texto: en([l[cab]], /descripcion|description|beschreibung|descrizione/), entra: en(c, /entrada|money in|zahlungseingang|in entrata/), sale: en(c, /salida|money out|zahlungsausgang|in uscita/) };
        l = l.filter(u => u.y < y && !c.includes(u)); dentro = true;
      } else if (!dentro) continue;
      const f = l.findIndex(u => /^(resumen del balance|balance overview|cash summary|barmittelubersicht|panoramica del saldo|notas sobre el extracto|disclaimer|notes to account)/.test(plano(u.t))); if (f >= 0) { l = l.slice(0, f); fin = true; }
      const anclas = l.map((u, n) => ({ n, u, i: u.s.filter(p => SOLO.test(p.t)) })).filter(a => a.i.length >= 2);
      /* Entre un importe y el siguiente, la fila acaba en el hueco vertical más grande. */
      const corte = anclas.map((a, k) => { const b = anclas[k + 1]; if (b) { let c = a.n, mayor = 0; for (let n = a.n; n < b.n; n++) { const h = l[n].y - l[n + 1].y; if (h > mayor + .5) { mayor = h; c = n; } } return c; } let n = a.n; while (n + 1 < l.length && l[n].y - l[n + 1].y <= Math.max(14, (l[n].s[0].h || 8) * 1.7)) n++; return n; });
      anclas.forEach((a, k) => {
        const [mov, queda] = a.i.slice(-2), filas = l.slice(k ? corte[k - 1] + 1 : 0, corte[k] + 1), otros = filas.flatMap(u => u.s.filter(p => p !== mov && p !== queda)), junta = q => otros.filter(q).map(p => p.t).join(' ').replace(/\s+/g, ' ').trim();
        const fecha = dia(junta(p => p.x < col.tipo - 3)) || dia(junta(() => true)), tipo = junta(p => p.x >= col.tipo - 3 && p.x < col.texto - 3), texto = sinIban(junta(p => p.x >= col.texto - 3)), n = Math.abs(cifra(mov.t)), s = cifra(queda.t);
        const mas = saldo !== null && Math.abs(red(saldo + n) - s) < .006, menos = saldo !== null && Math.abs(red(saldo - n) - s) < .006, centro = (mov.x + mov.x2) / 2; let signo = mas ? 1 : menos ? -1 : 0;
        if (!signo) { malas++; signo = col.sale !== null && col.entra !== null && centro < col.sale - 2 ? 1 : -1; } saldo = s;
        if (!fecha) { saltadas++; return; } if (!n) return;
        movs.push({ f: fecha, i: red(signo * n), c: (texto || tipo || 'Sin concepto').slice(0, 140), d: tipo.slice(0, 140), ...(/^(comercio|trade|trading|handel|commercio)\b/.test(plano(tipo)) && { x: true }) });
      });
    }
    if (!movs.length) return null;
    return { movs, saltadas, banco: 'Trade Republic', cuadra: !malas && !saltadas && (final === null || Math.abs(final - saldo) < .006), malas, ...(saldo !== null && { saldo: { f: movs.map(m => m.f).sort().at(-1), s: red(saldo) } }) };
  };

  /* Las letras de cada página, con el lector de Mozilla. No se abre nada de fuera. */
  const abrir = async (bytes, base) => {
    const pdf = await import(base + 'pdf.js'); pdf.GlobalWorkerOptions.workerSrc = base + 'pdf-lector.js';
    const tarea = pdf.getDocument({ data: bytes, isEvalSupported: false, disableFontFace: true, useSystemFonts: false, verbosity: 0 });
    try { const doc = await tarea.promise, sale = []; for (let n = 1; n <= doc.numPages; n++) { const c = await (await doc.getPage(n)).getTextContent(); sale.push(c.items.filter(q => q.str).map(q => ({ t: q.str, x: q.transform[4], y: q.transform[5], w: q.width, h: q.height || Math.abs(q.transform[3]) }))); } return sale; }
    finally { tarea.destroy(); }
  };
  raiz.ExtractoPdf = { leer, abrir };
})(globalThis);
