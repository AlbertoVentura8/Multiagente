import { test } from 'node:test';
import A from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import http from 'node:http';
const RAIZ = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), espera = async (f, ms = 15000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f()) return true; await new Promise(o => setTimeout(o, 100)); } return false; };
test('arranca en un ordenador, enseña la clave y guía hasta el iPhone', async () => {
  const casa = fs.mkdtempSync(path.join(os.tmpdir(), 'panel casa ')), bin = path.join(casa, 'bin'), puerto = String(18000 + process.pid % 2000), env = { HOME: casa, PATH: bin, PANEL_PUERTO: puerto, TZ: 'Europe/Madrid' }; fs.mkdirSync(bin);
  const lanza = () => { const p = spawn(process.execPath, [path.join(RAIZ, 'arrancar.mjs')], { env }), x = { p, t: '' }; p.stdout.on('data', d => x.t += d); p.stderr.on('data', d => x.t += d); return x; }, a = lanza();
  const falso = j => { fs.writeFileSync(path.join(bin, 'tailscale.tmp'), `#!/bin/sh\necho '${JSON.stringify(j)}'\n`, { mode: 0o755 }); fs.renameSync(path.join(bin, 'tailscale.tmp'), path.join(bin, 'tailscale')); };
  try {
    A.ok(await espera(() => /paso 1 de 3/.test(a.t)), a.t); const clave = fs.readFileSync(path.join(casa, 'panel-de-vida/datos/clave'), 'utf8'); A.match(clave, /^([a-z2-9]{4}-){3}[a-z2-9]{4}$/); A.ok(a.t.includes(`Tu clave: ${clave}`));
    A.match(await (await fetch(`http://127.0.0.1:${puerto}/diario`, { method: 'POST', headers: { Clave: clave }, body: '2 € | Café' })).text(), /^2\s€, Café/);
    falso({ BackendState: 'Stopped' }); A.ok(await espera(() => /paso 2 de 3/.test(a.t)), a.t); falso({ BackendState: 'Running', Self: { DNSName: 'nadie.invalid.' } }); A.ok(await espera(() => new RegExp(`paso 3 de 3[^]*tailscale serve --bg ${puerto}`).test(a.t)), a.t);
    const b = lanza(); A.ok(await espera(() => /ya está abierto/.test(b.t)), b.t); A.equal(await new Promise(o => b.p.exitCode === null ? b.p.on('exit', o) : o(b.p.exitCode)), 0);
  } finally { a.p.kill(); await new Promise(o => a.p.on('exit', o)); fs.rmSync(casa, { recursive: true, force: true }); }
});
test('una versión nueva releva a la que esté abierta, y si es antigua pide cerrarla y espera', async () => {
  const casa = fs.mkdtempSync(path.join(os.tmpdir(), 'panel casa ')), puerto = String(20100 + process.pid % 2000), env = { HOME: casa, PATH: casa, PANEL_PUERTO: puerto, TZ: 'Europe/Madrid' }, U = `http://127.0.0.1:${puerto}`, otra = path.join(casa, 'otra'), viva = async () => (await fetch(U).then(r => r.text()).catch(() => '')).match(/data-version="(\w+)"/)?.[1];
  const lanza = d => { const p = spawn(process.execPath, [path.join(d, 'arrancar.mjs')], { env }), x = { p, t: '', fin: new Promise(o => p.on('exit', o)) }; p.stdout.on('data', d => x.t += d); p.stderr.on('data', d => x.t += d); return x; }, hechos = []; let vieja;
  for (const f of ['arrancar.mjs', 'servidor.mjs', 'web']) fs.cpSync(path.join(RAIZ, f), path.join(otra, f), { recursive: true }); fs.appendFileSync(path.join(otra, 'web/estilo.css'), '\n/* otra */');
  try {
    const a = lanza(RAIZ); hechos.push(a); A.ok(await espera(() => /está en marcha/.test(a.t)), a.t); const v = await viva(), clave = fs.readFileSync(path.join(casa, 'panel-de-vida/datos/clave'), 'utf8'); A.ok(v);
    for (const h of [{}, { Clave: 'mala' }, { Clave: clave, 'X-Forwarded-Host': 'x.ts.net' }]) A.ok((await fetch(`${U}/api/releva`, { method: 'POST', headers: h })).status > 400); A.equal(await viva(), v);
    const b = lanza(otra); hechos.push(b); A.ok(await espera(() => /está en marcha/.test(b.t)), b.t); await a.fin; A.match(a.t, /Esta ventana ya se puede cerrar/); A.notEqual(await viva(), v); b.p.kill(); await b.fin;
    vieja = http.createServer((q, r) => { r.statusCode = q.method === 'GET' ? 200 : 405; r.end('<html data-casa="ordenador">'); }); await new Promise(o => vieja.listen(+puerto, '127.0.0.1', o)); const c = lanza(RAIZ); hechos.push(c); A.ok(await espera(() => /Cierra la otra ventana negra/.test(c.t)), c.t); A.doesNotMatch(c.t, /en marcha/); vieja.closeAllConnections?.(); await new Promise(o => vieja.close(o)); A.ok(await espera(() => /está en marcha/.test(c.t)), c.t); A.equal(await viva(), v);
  } finally { vieja?.close(); for (const x of hechos) { x.p.kill(); await x.fin; } fs.rmSync(casa, { recursive: true, force: true }); }
});
