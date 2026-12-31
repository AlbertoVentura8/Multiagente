/* Para usar el panel en un ordenador (Windows, Mac o Linux) sin instalar nada más que Node.
   Arranca el servidor, abre el panel, enseña la clave y va diciendo qué falta para que llegue el iPhone. Dura lo que dure la ventana. */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const di = (...l) => console.log(l.join('\n') + '\n'), PUERTO = process.env.PANEL_PUERTO ||= '8420', LOCAL = `http://127.0.0.1:${PUERTO}`, AQUI = path.dirname(fileURLToPath(import.meta.url)), SO = process.platform;
if (+process.versions.node.split('.')[0] < 18) { di('Tu Node es antiguo. Instala la versión LTS desde https://nodejs.org y repite.'); process.exit(1); }

/* Los datos van a la carpeta de usuario, para que bajar una versión nueva del programa no los deje atrás. */
const datos = process.env.PANEL_DATOS ||= path.join(os.homedir(), 'panel-de-vida', 'datos'), viejos = path.join(AQUI, 'datos');
if (!fs.existsSync(datos) && fs.existsSync(path.join(viejos, 'clave'))) fs.cpSync(viejos, datos, { recursive: true });

const abre = () => { const [c, ...a] = SO === 'win32' ? ['cmd', '/c', 'start', '', LOCAL] : [SO === 'darwin' ? 'open' : 'xdg-open', LOCAL]; const p = spawn(c, a, { stdio: 'ignore', detached: true }); p.on('error', () => {}); p.unref(); };
const vive = (u, ms = 8000) => fetch(u, { signal: AbortSignal.timeout(ms) }).then(async r => (await r.text()).includes('data-casa="')).catch(() => false);
const espera = ms => new Promise(o => setTimeout(o, ms)), libre = async n => { for (; n-- > 0; await espera(400)) if (!await vive(LOCAL, 1500)) return true; return false; };
/* Si hay otra versión abierta, se le pide el sitio. Las de antes del 31-12-2026 no saben cederlo: hay que cerrarlas a mano. */
const hay = await fetch(LOCAL, { signal: AbortSignal.timeout(1500) }).then(r => r.text()).then(t => t.includes('data-casa="') && (t.match(/data-version="(\w+)"/)?.[1] || 'antigua')).catch(() => ''), mia = (await import('./web/version.mjs')).default;
if (hay && hay !== mia) {
  let clave = ''; try { clave = fs.readFileSync(path.join(datos, 'clave'), 'utf8').trim(); } catch { /* aún no hay */ }
  const cede = await fetch(`${LOCAL}/api/releva`, { method: 'POST', headers: { Clave: clave }, signal: AbortSignal.timeout(3000) }).then(r => r.ok).catch(() => false);
  if (!cede || !await libre(12)) { di('', 'HAY UNA VERSIÓN ANTERIOR DEL PANEL ABIERTA', 'Cierra la otra ventana negra. Esta arrancará sola en cuanto la cierres.'); await libre(Infinity); }
}
if (hay && hay === mia) { di('El panel ya está abierto en otra ventana.', LOCAL); abre(); setTimeout(() => process.exit(0), 500); } else {
  process.env.PANEL_GUIA = '1'; await import('./servidor.mjs'); for (let i = 0; i < 40 && !await vive(LOCAL, 1000); i++) await new Promise(o => setTimeout(o, 250));
  di('', `El panel está en marcha: ${LOCAL}`, `Tu clave: ${fs.readFileSync(path.join(datos, 'clave'), 'utf8').trim()}`, `Tus datos están en ${datos}`, '', 'No cierres esta ventana: si la cierras, el panel se para. Para pararlo tú, pulsa Control + C.', SO === 'darwin' ? 'Con el Mac enchufado y la tapa abierta, no se suspenderá mientras tanto.' : 'Si el ordenador se suspende, los pagos no llegan hasta que despierte.');
  if (SO === 'darwin') spawn('caffeinate', ['-s', '-w', String(process.pid)], { stdio: 'ignore' }).on('error', () => {});
  abre(); guia();
}

/* ── Lo que falta para el iPhone. Solo mira; lo que cambia algo en Tailscale lo ejecuta la persona. ── */
function guia() {
  const sitios = ['tailscale', ...(SO === 'win32' ? ['C:\\Program Files\\Tailscale\\tailscale.exe'] : SO === 'darwin' ? ['/usr/local/bin/tailscale', '/Applications/Tailscale.app/Contents/MacOS/Tailscale'] : [])]; let dicho = '';
  const pide = c => new Promise(o => execFile(c, ['status', '--json'], { timeout: 8000, maxBuffer: 2e7, windowsHide: true, env: { ...process.env, TAILSCALE_BE_CLI: '1' } }, (e, t) => { try { o(JSON.parse(t)); } catch { o(e?.code === 'ENOENT' ? null : { BackendState: 'NeedsLogin' }); } }));
  const una = (k, ...l) => { if (dicho !== k) { dicho = k; di(...l); } };
  const mira = async () => {
    let j = null, cual = ''; for (const c of sitios) if (j = await pide(c)) { cual = c; break; }
    if (!j) una('falta', 'PARA EL IPHONE, paso 1 de 3', 'Instala Tailscale en este ordenador y en el iPhone, con la misma cuenta: https://tailscale.com/download', 'Esta ventana se dará cuenta sola.');
    else if (j.BackendState !== 'Running' || !j.Self?.DNSName) una('entra', 'PARA EL IPHONE, paso 2 de 3', 'Tailscale está instalado, pero no conectado. Ábrelo y entra con tu cuenta.');
    else {
      const url = `https://${j.Self.DNSName.replace(/\.$/, '')}`; if (await vive(url)) { una('listo', 'LISTO PARA EL IPHONE', `Abre esta dirección en Safari, en el iPhone: ${url}`, 'Escribe la clave y entra en Conexiones, «Cada pago con Apple Pay».'); return setTimeout(mira, 6e4); }
      una('sirve', 'PARA EL IPHONE, paso 3 de 3', SO === 'win32' ? 'Abre otra ventana de terminal como administrador y ejecuta:' : 'Abre otra ventana de terminal y ejecuta:', '', `    ${cual.includes(' ') ? `& "${cual}"` : cual} serve --bg ${PUERTO}`, '', 'Si da un enlace, ábrelo y acepta activar HTTPS. La primera vez puede tardar un minuto.');
    }
    setTimeout(mira, 6000);
  };
  mira();
}
