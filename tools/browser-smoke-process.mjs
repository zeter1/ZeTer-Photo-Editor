import { rm } from 'node:fs/promises';

// ChildProcess.killed reports signal delivery, not process exit.
export async function stopBrowserProcess(browser, graceMs = 2_000, forceMs = graceMs) {
  const hasExited = () => browser.exitCode != null || browser.signalCode != null;
  if (hasExited()) return;

  await new Promise((resolve, reject) => {
    let timer;
    let settled = false;
    const signalErrors = [];
    let hardSignalError = false;
    const finish = confirmed => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      browser.off('exit', onExit);
      browser.off('error', onError);
      if (!confirmed) {
        reject(new Error('Browser exit not confirmed after SIGKILL', {
          cause: signalErrors.length ? new AggregateError(signalErrors, 'Browser signal failures') : undefined,
        }));
      } else if (hardSignalError) {
        reject(new AggregateError(signalErrors, 'Browser exited with signal delivery errors'));
      } else {
        resolve();
      }
    };
    const onExit = () => finish(true);
    const onError = error => {
      hardSignalError = true;
      signalErrors.push(error);
    };
    const send = signal => {
      try {
        if (!browser.kill(signal) && !hasExited()) {
          signalErrors.push(new Error(`Browser ${signal} delivery returned false`));
        }
      } catch (error) {
        onError(error);
      }
      if (hasExited()) finish(true);
    };
    const escalate = () => {
      if (hasExited()) return finish(true);
      // Install the deadline before kill(): an exit may be observed synchronously.
      timer = setTimeout(() => finish(hasExited()), forceMs);
      send('SIGKILL');
    };

    browser.once('exit', onExit);
    browser.on('error', onError);
    if (hasExited()) return finish(true);
    timer = setTimeout(escalate, graceMs);
    if (!browser.killed) send('SIGTERM');
  });
}

// Never remove a profile while shutdown is unconfirmed.
export async function cleanupBrowserProfile(browser, profileDir, graceMs = 2_000, forceMs = graceMs) {
  try {
    await stopBrowserProcess(browser, graceMs, forceMs);
  } catch (cause) {
    // Do not let an unconfirmed child or its diagnostic pipe pin the smoke CLI.
    // This releases only our handles; it neither proves exit nor deletes the profile.
    const errors = [cause];
    for (const release of [() => browser.stderr?.destroy(), () => browser.unref?.()]) {
      try { release(); } catch (error) { errors.push(error); }
    }
    throw new Error(`Browser profile retained: ${profileDir}`, {
      cause: errors.length === 1 ? cause : new AggregateError(errors, 'Browser cleanup failures'),
    });
  }
  await rm(profileDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 150 });
}

// A cleanup failure must not replace the original smoke failure.
export async function withBrowserCleanup(run, cleanup) {
  let result;
  let primary;
  let failed = false;
  try {
    result = await run();
  } catch (error) {
    primary = error;
    failed = true;
  }
  try {
    await cleanup();
  } catch (error) {
    if (failed) throw new AggregateError([primary, error], 'Browser smoke and cleanup failed', { cause: primary });
    throw error;
  }
  if (failed) throw primary;
  return result;
}
