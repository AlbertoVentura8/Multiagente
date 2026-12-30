import { test } from 'node:test';
import A from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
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
