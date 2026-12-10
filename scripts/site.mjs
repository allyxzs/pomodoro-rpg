import {access, cp, mkdir, readFile, rm} from 'node:fs/promises';
import {createServer} from 'node:http';
import {dirname, resolve, sep, extname} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const output = resolve(root, 'dist');
const buildOnly = process.argv.includes('--build');
// As bibliotecas React vêm do npm. Sem `npm install`, o erro antigo era um
// stack ENOENT cru — e o `dist/` ficava pela metade (vendor/ vazio).
for (const name of ['react', 'react-dom']) {
  try {
    await access(resolve(root, 'node_modules', name, 'umd', name + '.production.min.js'));
  } catch {
    console.error(`Dependência ausente: rode 'npm install' antes de 'npm run ${buildOnly ? 'build' : 'dev'}'.`);
    process.exit(1);
  }
}
// Limpar antes de copiar: sem isso, arquivos removidos do projeto (ou
// restos de um build interrompido) sobreviviam dentro de dist/.
await rm(output, {recursive:true, force:true});
await mkdir(resolve(output, 'vendor'), {recursive:true});
for (const file of ['src', 'index.html', 'style.css', 'farol.svg', 'LICENSE']) {
  await cp(resolve(root, file), resolve(output, file), {recursive:true});
}
for (const name of ['react', 'react-dom']) {
  await cp(resolve(root, 'node_modules', name, 'umd', name + '.production.min.js'),
    resolve(output, 'vendor', name + '.js'));
  await cp(resolve(root, 'node_modules', name, 'LICENSE'), resolve(output, 'vendor', name + '-LICENSE.txt'));
}
if (buildOnly) {
  console.log('Site estático gerado em dist/.');
} else {
  const mime = {'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.txt':'text/plain'};
  createServer(async (req,res) => {
    try {
      const url = new URL(req.url,'http://localhost');
      const rel = decodeURIComponent(url.pathname).replace(/^\/+/, '') || 'index.html';
      const path = resolve(output, rel);
      if (!path.startsWith(output + sep)) throw Error();
      const bytes = await readFile(path);
      const type = mime[extname(path)] || (rel === 'LICENSE' ? 'text/plain' : 'application/octet-stream');
      res.writeHead(200, {'Content-Type': type,'Cache-Control':'no-cache'});
      res.end(bytes);
    } catch { res.writeHead(404); res.end(); }
  }).listen(4173,'127.0.0.1',() => console.log('Jogo aberto em http://127.0.0.1:4173'));
}
