import test from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve, join } from 'node:path';
import { spawnSync } from 'node:child_process';

const root = resolve(import.meta.dirname, '..');
const outputs = ['src/app.bundle.js', 'index.html', 'version.json', 'src/core/tiled-inpaint-worker-source.js'];
const fault = `
import fs from 'node:fs/promises';
import { syncBuiltinESMExports } from 'node:module';
import { resolve } from 'node:path';
const target = resolve('src/core/tiled-inpaint-worker-source.js');
const writeFile = fs.writeFile;
const rename = fs.rename;
const fail = () => { throw Object.assign(new Error('injected worker publication failure'), { code: 'EACCES' }); };
fs.writeFile = async (path, ...args) => {
  if (path === target) fail();
  return writeFile(path, ...args);
};
fs.rename = async (from, to, ...args) => {
  if (to === target && String(from).endsWith('next')) fail();
  return rename(from, to, ...args);
};
syncBuiltinESMExports();
`;

test('failed Worker publication preserves all four preceding build artifacts', async t => {
  const temp = await fs.mkdtemp(join(tmpdir(), 'zpe-build-integration-'));
  t.after(() => fs.rm(temp, { recursive: true, force: true }));
  for (const dir of ['src', 'tools']) await fs.cp(join(root, dir), join(temp, dir), { recursive: true });
  for (const file of ['index.html', 'package.json', 'version.json']) await fs.copyFile(join(root, file), join(temp, file));
  await fs.appendFile(join(temp, outputs[0]), '\n// previous bundle\n');
  await fs.appendFile(join(temp, outputs[1]), '\n<!-- previous HTML -->\n');
  await fs.appendFile(join(temp, outputs[2]), '\n');
  await fs.appendFile(join(temp, outputs[3]), '\n// previous worker\n');
  const before = await Promise.all(outputs.map(file => fs.readFile(join(temp, file))));
  await fs.writeFile(join(temp, 'fault.mjs'), fault);
  const result = spawnSync(process.execPath, ['--import', './fault.mjs', 'tools/build-bundle.mjs'], { cwd: temp, encoding: 'utf8', timeout: 60000 });
  assert.ifError(result.error);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /injected worker publication failure/);
  const after = await Promise.all(outputs.map(file => fs.readFile(join(temp, file))));
  assert.deepEqual(after.map((bytes, i) => bytes.equals(before[i])), [true, true, true, true], 'all four preceding outputs must survive');
});
