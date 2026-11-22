import {cp, mkdir, readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {dirname, resolve, sep, extname} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const output = resolve(root, 'dist');
await mkdir(resolve(output, 'vendor'), {recursive:true});
for (const file of ['src', 'index.html', 'style.css', 'farol.svg']) {
  await cp(resolve(root, file), resolve(output, file), {recursive:true});
}
for (const name of ['react', 'react-dom']) {
  await cp(resolve(root, 'node_modules', name, 'umd', name + '.production.min.js'),
    resolve(output, 'vendor', name + '.js'));
  await cp(resolve(root, 'node_modules', name, 'LICENSE'), resolve(output, 'vendor', name + '-LICENSE.txt'));
}
if (process.argv.includes('--build')) {
  console.log('Site estático gerado em dist/.');
} else {
  const mime = {'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml'};
  createServer(async (req,res) => {
    try {
      const url = new URL(req.url,'http://localhost');
      const rel = decodeURIComponent(url.pathname).replace(/^\/+/, '') || 'index.html';
      const path = resolve(output, rel);
      if (!path.startsWith(output + sep)) throw Error();
      const bytes = await readFile(path);
      res.writeHead(200, {'Content-Type': mime[extname(path)] || 'application/octet-stream','Cache-Control':'no-cache'});
      res.end(bytes);
    } catch { res.writeHead(404); res.end(); }
  }).listen(4173,'127.0.0.1',() => console.log('Jogo aberto em http://127.0.0.1:4173'));
}
