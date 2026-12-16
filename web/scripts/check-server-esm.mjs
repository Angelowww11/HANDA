import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { transformWithEsbuild } from 'vite';

// Match the function's unbundled ES modules. TSX and Vite resolve missing extensions differently.
const root = fileURLToPath(new URL('../', import.meta.url));
await mkdir(path.join(root, '.vercel'), { recursive: true });
const output = await mkdtemp(path.join(root, '.vercel', 'esm-check-'));
for (const directory of ['api', 'server', 'src/domain']) {
  await mkdir(path.join(output, directory), { recursive: true });
  for (const file of await readdir(path.join(root, directory))) {
    if (!file.endsWith('.ts')) continue;
    const source = await readFile(path.join(root, directory, file), 'utf8');
    const compiled = await transformWithEsbuild(source, file, {
      loader: 'ts', target: 'es2022', format: 'esm',
    });
    await writeFile(path.join(output, directory, file.replace(/\.ts$/, '.js')), compiled.code);
  }
}
const { default: handler } = await import(pathToFileURL(path.join(output, 'api/handa.js')).href);
for (const [method, expected] of [['GET', 405], ['POST', 401]]) {
  let status, body;
  const response = {
    setHeader() { return this; },
    status(value) { status = value; return this; },
    json(value) { body = value; return this; },
  };
  await handler({ method, headers: {} }, response);
  assert.equal(status, expected);
  assert.equal(typeof body.error, 'string');
}
console.log('Native ES module imports and unauthenticated function responses pass.');
