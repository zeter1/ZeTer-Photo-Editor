import test from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { publishBuildArtifacts } from '../tools/build-output-transaction.mjs';

async function fixture(t) {
  const root = await fs.mkdtemp(join(tmpdir(), 'zpe-build-output-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const files = ['src/app.bundle.js', 'index.html', 'version.json', 'src/core/tiled-inpaint-worker-source.js'];
  await fs.mkdir(join(root, 'src/core'), { recursive: true });
  const paths = files.map(file => join(root, file));
  for (const [i, path] of paths.entries()) await fs.writeFile(path, 'old-' + i);
  return { root, paths, artifacts: paths.map((path, i) => ({ path, content: 'new-' + i })) };
}
const assertContents = async (paths, prefix) => {
  assert.deepEqual(await Promise.all(paths.map(path => fs.readFile(path, 'utf8'))),
    paths.map((_, i) => prefix + '-' + i));
};
const assertClean = async root => {
  assert.equal((await fs.readdir(root, { recursive: true })).filter(name => name.includes('-build-')).length, 0);
};
const failure = () => Object.assign(new Error('injected filesystem refusal'), { code: 'EACCES' });

test('all four outputs publish successfully without staging residue', async t => {
  const { root, paths, artifacts } = await fixture(t);
  await publishBuildArtifacts(artifacts);
  await assertContents(paths, 'new');
  await assertClean(root);
});
for (const index of [0, 1, 2, 3]) {
  test('staging failure at output ' + index + ' leaves all previous bytes', async t => {
    const { root, paths, artifacts } = await fixture(t);
    const injected = { ...fs, writeFile: async (path, ...args) => {
      if (basename(dirname(path)).startsWith('.' + basename(paths[index]) + '-build-')) {
        await fs.writeFile(path, 'partial stage');
        throw failure();
      }
      return fs.writeFile(path, ...args);
    } };
    await assert.rejects(publishBuildArtifacts(artifacts, injected), { code: 'EACCES' });
    await assertContents(paths, 'old');
    await assertClean(root);
  });
  test('publish failure at output ' + index + ' restores all previous bytes', async t => {
    const { root, paths, artifacts } = await fixture(t);
    const injected = { ...fs, rename: async (from, to) => {
      if (to === paths[index] && basename(from) === 'next') throw failure();
      return fs.rename(from, to);
    } };
    await assert.rejects(publishBuildArtifacts(artifacts, injected), { code: 'EACCES' });
    await assertContents(paths, 'old');
    await assertClean(root);
  });
}

test('backup failure aborts before any publish', async t => {
  const { root, paths, artifacts } = await fixture(t);
  const injected = { ...fs, copyFile: async (from, to) => {
    if (from === paths[3]) throw failure();
    return fs.copyFile(from, to);
  } };
  await assert.rejects(publishBuildArtifacts(artifacts, injected), { code: 'EACCES' });
  await assertContents(paths, 'old');
  await assertClean(root);
});

test('rollback removes a newly created artifact and restores existing ones', async t => {
  const { root, paths, artifacts } = await fixture(t);
  await fs.unlink(paths[0]);
  const injected = { ...fs, rename: async (from, to) => {
    if (to === paths[3] && basename(from) === 'next') throw failure();
    return fs.rename(from, to);
  } };
  await assert.rejects(publishBuildArtifacts(artifacts, injected), { code: 'EACCES' });
  await assert.rejects(fs.stat(paths[0]), { code: 'ENOENT' });
  for (const i of [1, 2, 3]) assert.equal(await fs.readFile(paths[i], 'utf8'), 'old-' + i);
  await assertClean(root);
});

test('rollback failure retains the only backup and reports its location', async t => {
  const { paths, artifacts } = await fixture(t);
  const injected = { ...fs, rename: async (from, to) => {
    if (to === paths[3] && basename(from) === 'next') throw failure();
    if (to === paths[0] && basename(from) === 'previous') throw failure();
    return fs.rename(from, to);
  } };
  let message;
  await assert.rejects(publishBuildArtifacts(artifacts, injected), error => {
    assert.ok(error instanceof AggregateError);
    assert.equal(error.errors.length, 2);
    message = error.message;
    return true;
  });
  const kept = (await fs.readdir(dirname(paths[0]))).find(name => name.startsWith('.app.bundle.js-build-'));
  assert.ok(kept);
  const directory = join(dirname(paths[0]), kept);
  assert.ok(message.includes(directory));
  assert.equal(await fs.readFile(join(directory, 'previous'), 'utf8'), 'old-0');
  for (const i of [1, 2, 3]) assert.equal(await fs.readFile(paths[i], 'utf8'), 'old-' + i);
});

test('cleanup refusal after publication reports a coherent new set', async t => {
  const { root, paths, artifacts } = await fixture(t);
  const injected = { ...fs, rm: async (path, ...args) => {
    if (basename(path).startsWith('.app.bundle.js-build-')) throw failure();
    return fs.rm(path, ...args);
  } };
  await assert.rejects(publishBuildArtifacts(artifacts, injected), /published coherently/);
  await assertContents(paths, 'new');
  const remaining = (await fs.readdir(root, { recursive: true })).filter(name => name.includes('-build-'));
  assert.ok(remaining.length > 0);
  assert.ok(remaining.every(name => name.includes('.app.bundle.js-build-')));
});
