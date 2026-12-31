/* La huella de este programa: cambia si cambia algún archivo. Sirve para saber si lo que está abierto es lo último. */
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { fileURLToPath } from 'node:url';
const web = path.dirname(fileURLToPath(import.meta.url)), h = crypto.createHash('sha1');
for (const f of [...fs.readdirSync(web).filter(x => /\.(js|css|html|svg)$/.test(x)).sort().map(x => path.join(web, x)), path.join(web, '..', 'servidor.mjs')]) h.update(path.basename(f)).update(fs.readFileSync(f));
export default h.digest('hex').slice(0, 12);
