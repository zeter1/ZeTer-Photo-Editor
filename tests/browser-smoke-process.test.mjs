import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter, once } from 'node:events';
import { spawn } from 'node:child_process';
import { mkdtemp, writeFile, readFile, rm, stat } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { stopBrowserProcess, cleanupBrowserProfile, withBrowserCleanup } from '../tools/browser-smoke-process.mjs';

class FakeBrowser extends EventEmitter {
  constructor({ ignoresTerm = false, ignoresKill = false, signalError = null } = {}) {
    super();
    Object.assign(this, { ignoresTerm, ignoresKill, signalError, exitCode: null,
      signalCode: null, killed: false, signals: [] });
  }
  kill(signal) {
    this.signals.push(signal);
    if (this.signalError) throw this.signalError;
    this.killed = true;
    if (signal === 'SIGTERM' ? !this.ignoresTerm : !this.ignoresKill) {
      this.signalCode = signal;
      this.emit('exit', null, signal);
    }
    return true;
  }
}

test('SIGTERM delivery is not exit: escalate and wait for confirmation', async () => {
  const child = new FakeBrowser({ ignoresTerm: true });
  await stopBrowserProcess(child, 5);
  assert.deepEqual(child.signals, ['SIGTERM', 'SIGKILL']);
  assert.equal(child.signalCode, 'SIGKILL');
  assert.equal(child.listenerCount('exit'), 0);
});

test('unconfirmed SIGKILL rejects rather than authorizing profile deletion', async () => {
  const child = new FakeBrowser({ ignoresTerm: true, ignoresKill: true });
  await assert.rejects(stopBrowserProcess(child, 5), /exit not confirmed/i);
  assert.deepEqual(child.signals, ['SIGTERM', 'SIGKILL']);
  assert.equal(child.listenerCount('exit'), 0);
  assert.equal(child.listenerCount('error'), 0);
});

test('graceful, already-signalled and already-exited children', async () => {
  const graceful = new FakeBrowser();
  const external = () => {};
  graceful.on('exit', external);
  await stopBrowserProcess(graceful, 5);
  assert.deepEqual(graceful.signals, ['SIGTERM']);
  assert.deepEqual(graceful.listeners('exit'), [external]);
  assert.equal(graceful.listenerCount('error'), 0);
  const signalled = new FakeBrowser({ ignoresTerm: true });
  signalled.killed = true;
  await stopBrowserProcess(signalled, 5);
  assert.deepEqual(signalled.signals, ['SIGKILL']);
  const exited = new FakeBrowser();
  exited.exitCode = 0;
  await stopBrowserProcess(exited, 5);
  assert.deepEqual(exited.signals, []);
});

test('confirmed synchronous SIGKILL clears the force timer', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const set = t.mock.method(globalThis, 'setTimeout');
  const clear = t.mock.method(globalThis, 'clearTimeout');
  const child = new FakeBrowser({ ignoresTerm: true });
  const shutdown = stopBrowserProcess(child, 5);
  t.mock.timers.tick(5);
  await shutdown;
  assert.equal(set.mock.calls.length, 2);
  assert.ok(clear.mock.calls.some(call => call.arguments[0] === set.mock.calls[1].result));
  t.mock.timers.tick(100);
  assert.deepEqual(child.signals, ['SIGTERM', 'SIGKILL']);
  assert.equal(child.listenerCount('exit'), 0);
  assert.equal(child.listenerCount('error'), 0);
});

test('thrown, emitted and false signal delivery failures retain their causes', async () => {
  const original = new Error('injected kill refusal');
  const emitted = new Error('injected child error');
  const child = new FakeBrowser({ ignoresTerm: true, ignoresKill: true });
  child.kill = signal => {
    child.signals.push(signal);
    if (signal === 'SIGTERM') throw original;
    child.emit('error', emitted);
    return false;
  };
  await assert.rejects(stopBrowserProcess(child, 5), error => {
    assert.match(error.message, /exit not confirmed/i);
    assert.deepEqual(error.cause.errors.slice(0, 2), [original, emitted]);
    assert.match(error.cause.errors[2].message, /SIGKILL.*false/);
    return true;
  });
  assert.equal(child.listenerCount('exit'), 0);
  assert.equal(child.listenerCount('error'), 0);
});

test('profile bytes survive unconfirmed exit, confirmed exit removes profile', async () => {
  const profile = await mkdtemp(path.join(os.tmpdir(), 'zpe-cleanup-test-'));
  const marker = path.join(profile, 'marker');
  const bytes = Buffer.from([0, 1, 255, 17]);
  try {
    await writeFile(marker, bytes);
    const child = new FakeBrowser({ ignoresTerm: true, ignoresKill: true });
    await assert.rejects(cleanupBrowserProfile(child, profile, 5), error => {
      assert.match(error.message, /profile retained/i);
      assert.match(error.cause.message, /exit not confirmed/i);
      return true;
    });
    assert.deepEqual(await readFile(marker), bytes);
    child.signalCode = 'SIGKILL';
    await cleanupBrowserProfile(child, profile, 5);
    await assert.rejects(stat(profile), { code: 'ENOENT' });
  } finally {
    await rm(profile, { recursive: true, force: true });
  }
});

test('primary and cleanup errors both survive, including primary alone', async () => {
  const primary = new Error('original smoke error');
  const cleanup = new Error('cleanup failure');
  const failPrimary = () => { throw primary; };
  const failCleanup = () => { throw cleanup; };
  await assert.rejects(withBrowserCleanup(failPrimary, failCleanup), error => {
    assert.equal(error.cause, primary);
    assert.deepEqual(error.errors, [primary, cleanup]);
    return true;
  });
  await assert.rejects(withBrowserCleanup(failPrimary, () => {}), error => error === primary);
  await assert.rejects(withBrowserCleanup(() => {}, failCleanup), error => error === cleanup);
  assert.equal(await withBrowserCleanup(() => 42, () => {}), 42);
});

test('real owned Node child exits before profile removal', { timeout: 15000 }, async () => {
  const profile = await mkdtemp(path.join(os.tmpdir(), 'zpe-cleanup-live-'));
  const child = spawn(process.execPath, ['-e',
    "process.on('SIGTERM', () => {}); console.log('ready'); setInterval(() => {}, 1000);"],
    { stdio: ['ignore', 'pipe', 'ignore'], windowsHide: true });
  try {
    const [ready] = await once(child.stdout, 'data', { signal: AbortSignal.timeout(8000) });
    assert.match(ready.toString(), /ready/);
    await cleanupBrowserProfile(child, profile, 100, 4000);
    assert.ok(child.exitCode != null || child.signalCode != null);
    if (process.platform !== 'win32') assert.equal(child.signalCode, 'SIGKILL');
    await assert.rejects(stat(profile), { code: 'ENOENT' });
  } finally {
    if (child.exitCode == null && child.signalCode == null) {
      const exited = once(child, 'exit', { signal: AbortSignal.timeout(4000) });
      child.kill('SIGKILL');
      await exited;
    }
    await rm(profile, { recursive: true, force: true });
  }
});

test('false signal result racing a confirmed exit is not a cleanup failure', async () => {
  const child = new FakeBrowser();
  child.kill = signal => {
    child.signals.push(signal);
    queueMicrotask(() => {
      child.exitCode = 0;
      child.emit('exit', 0, null);
    });
    return false;
  };
  await stopBrowserProcess(child, 5);
  assert.deepEqual(child.signals, ['SIGTERM']);
});

test('unconfirmed child releases only owned handles and retains profile', async () => {
  const profile = await mkdtemp(path.join(os.tmpdir(), 'zpe-cleanup-handles-'));
  const child = new FakeBrowser({ ignoresTerm: true, ignoresKill: true });
  const releases = [];
  child.stderr = { destroy() { releases.push('stderr'); } };
  child.unref = () => releases.push('child');
  try {
    await assert.rejects(cleanupBrowserProfile(child, profile, 5), /profile retained/i);
    assert.deepEqual(releases, ['stderr', 'child']);
    assert.ok((await stat(profile)).isDirectory());
  } finally {
    await rm(profile, { recursive: true, force: true });
  }
});
