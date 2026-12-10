// Testes do build e da integridade do repositório (scripts/site.mjs,
// index.html, README e package.json). Runner nativo do Node: npm test
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {cp, mkdir, mkdtemp, readFile, readdir, rm, stat, writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {tmpdir} from 'node:os';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const run = promisify(execFile);
const repo = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const md5 = async (p) => createHash('md5').update(await readFile(p)).digest('hex');

async function tempCopy(withNodeModules) {
  // Cópia do repositório sem node_modules, dist/ e .git (o que o build precisa).
  const dir = await mkdtemp(join(tmpdir(), 'pomodoro-rpg-'));
  const {execSync} = await import('node:child_process');
  execSync(`cp -r "${repo}/." "${dir}/" && rm -rf "${dir}/node_modules" "${dir}/dist" "${dir}/.git"`,
    {stdio: 'pipe'});
  if (withNodeModules) await cp(join(repo, 'node_modules'), join(dir, 'node_modules'), {recursive: true});
  return dir;
}

test('build: gera dist/ completa, limpa restos e copia o React idêntico ao npm', async () => {
  const dir = await tempCopy(true);
  try {
    // Planta um resto de build antigo: o build precisa removê-lo.
    await mkdir(join(dir, 'dist'), {recursive: true});
    await writeFile(join(dir, 'dist', 'fantasma.txt'), 'velho');
    const {stdout} = await run('node', ['scripts/site.mjs', '--build'], {cwd: dir});
    assert.match(stdout, /Site estático gerado/);
    for (const f of ['index.html', 'style.css', 'farol.svg', 'LICENSE',
      'src/app.js', 'src/game.js', 'src/sea.js',
      'vendor/react.js', 'vendor/react-dom.js',
      'vendor/react-LICENSE.txt', 'vendor/react-dom-LICENSE.txt']) {
      await stat(join(dir, 'dist', f));
    }
    await assert.rejects(stat(join(dir, 'dist', 'fantasma.txt')));
    // dist/src é cópia fiel de src/ e o vendor é o build de produção do npm.
    assert.equal(await md5(join(dir, 'dist', 'src', 'game.js')), await md5(join(repo, 'src', 'game.js')));
    assert.equal(await md5(join(dir, 'dist', 'vendor', 'react.js')),
      await md5(join(repo, 'node_modules', 'react', 'umd', 'react.production.min.js')));
    assert.equal(await md5(join(dir, 'dist', 'vendor', 'react-dom.js')),
      await md5(join(repo, 'node_modules', 'react-dom', 'umd', 'react-dom.production.min.js')));
  } finally {
    await rm(dir, {recursive: true, force: true});
  }
});

test('build: sem node_modules falha com mensagem clara (não com stack ENOENT)', async () => {
  const dir = await tempCopy(false);
  try {
    await assert.rejects(
      run('node', ['scripts/site.mjs', '--build'], {cwd: dir}),
      (err) => {
        assert.match(err.stderr + err.stdout, /rode 'npm install' antes/);
        assert.doesNotMatch(err.stderr, /ENOENT/);
        return true;
      },
    );
  } finally {
    await rm(dir, {recursive: true, force: true});
  }
});

test('vendor/: arquivos do repositório são os builds de produção do npm', async () => {
  assert.equal(await md5(join(repo, 'vendor', 'react.js')), 'e91b2616629791b375867c298dc846cc');
  assert.equal(await md5(join(repo, 'vendor', 'react-dom.js')), '7d4842a904e5d5d1b19240075998b111');
  assert.equal(await md5(join(repo, 'vendor', 'react.js')),
    await md5(join(repo, 'node_modules', 'react', 'umd', 'react.production.min.js')));
  assert.equal(await md5(join(repo, 'vendor', 'react-dom.js')),
    await md5(join(repo, 'node_modules', 'react-dom', 'umd', 'react-dom.production.min.js')));
});

test('index.html: tudo que a página referencia existe no repositório', async () => {
  const html = await readFile(join(repo, 'index.html'), 'utf8');
  for (const ref of ['./farol.svg', './style.css', './vendor/react.js',
    './vendor/react-dom.js', './src/app.js']) {
    assert.ok(html.includes(ref), `index.html cita ${ref}`);
    await stat(join(repo, ref.slice(2)));
  }
  const app = await readFile(join(repo, 'src', 'app.js'), 'utf8');
  assert.ok(app.includes("'./farol.svg'"));
  const game = await readFile(join(repo, 'src', 'game.js'), 'utf8');
  assert.ok(game.includes("export"));
});

test('README: caminhos citados existem; versão e exemplo batem com o código', async () => {
  const readme = await readFile(join(repo, 'README.md'), 'utf8');
  for (const f of ['src/game.js', 'src/app.js', 'src/sea.js', 'scripts/site.mjs',
    'package.json', 'CHANGELOG.md', 'LICENSE', 'vendor/README.md']) {
    assert.ok(readme.includes(f), `README cita ${f}`);
    await stat(join(repo, f));
  }
  const pkg = JSON.parse(await readFile(join(repo, 'package.json'), 'utf8'));
  assert.equal(pkg.version, '1.1.0');
  assert.ok(readme.includes('1.1.0'), 'README menciona a versão 1.1.0');
  assert.ok(readme.includes('MIT'), 'README menciona a licença MIT');
  // O exemplo medido do README usa os números reais do jogo (foco de 15 min).
  assert.ok(readme.includes('+15 XP'));
  assert.ok(readme.includes('60 / 75') || readme.includes('60/75'));
});

test('package.json: scripts de dev/build/test/lint e só React como dependência', async () => {
  const pkg = JSON.parse(await readFile(join(repo, 'package.json'), 'utf8'));
  assert.equal(pkg.scripts.dev, 'node scripts/site.mjs');
  assert.equal(pkg.scripts.build, 'node scripts/site.mjs --build');
  assert.equal(pkg.scripts.test, 'node --test tests/*.test.mjs');
  assert.ok(pkg.scripts.lint.includes('node --check'));
  assert.deepEqual(Object.keys(pkg.dependencies).sort(), ['react', 'react-dom']);
  assert.equal(pkg.dependencies.react, '18.3.1');
  assert.equal(pkg.license, 'MIT');
  assert.ok(pkg.engines.node.includes('18'));
});

test('CHANGELOG.md e LICENSE existem e citam a versão nova', async () => {
  const changelog = await readFile(join(repo, 'CHANGELOG.md'), 'utf8');
  assert.ok(changelog.includes('## 1.1.0'));
  const license = await readFile(join(repo, 'LICENSE'), 'utf8');
  assert.match(license, /MIT License/);
  assert.ok(license.includes('allyxzs'));
  const top = await readdir(repo);
  assert.ok(top.includes('tests'));
});
