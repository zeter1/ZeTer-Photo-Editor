import * as filesystem from 'node:fs/promises';
import { basename, dirname, join } from 'node:path';

// Adapted from PR #117. Single build writer; not crash-atomic across files.
// Stage and back up every output before replacing any tracked artifact.
export async function publishBuildArtifacts(artifacts, fs = filesystem) {
  const stages = [];
  const published = [];
  const retained = new Set();
  let primaryError;
  try {
    for (const { path, content } of artifacts) {
      const directory = await fs.mkdtemp(join(dirname(path), `.${basename(path)}-build-`));
      const stage = { path, directory, next: join(directory, 'next'),
        previous: join(directory, 'previous'), existed: false };
      stages.push(stage);
      await fs.writeFile(stage.next, content, 'utf8');
      try {
        await fs.copyFile(path, stage.previous);
        stage.existed = true;
      } catch (error) {
        if (error?.code !== 'ENOENT') throw error;
      }
    }
    for (const stage of stages) {
      await fs.rename(stage.next, stage.path);
      published.push(stage);
    }
  } catch (error) {
    primaryError = error;
    const rollbackErrors = [];
    for (const stage of published.reverse()) {
      try {
        if (stage.existed) await fs.rename(stage.previous, stage.path);
        else await fs.rm(stage.path, { force: true });
      } catch (rollbackError) {
        rollbackErrors.push(rollbackError);
        retained.add(stage.directory);
      }
    }
    if (rollbackErrors.length) {
      primaryError = new AggregateError([error, ...rollbackErrors],
        `Build rollback failed; retained staging directories: ${[...retained].join(', ')}`);
    }
  }
  const cleanupErrors = [];
  for (const stage of stages) {
    if (retained.has(stage.directory)) continue;
    try {
      await fs.rm(stage.directory, { recursive: true, force: true });
    } catch (error) {
      cleanupErrors.push(new Error(`Build staging cleanup failed: ${stage.directory}`, { cause: error }));
    }
  }
  if (cleanupErrors.length) {
    throw new AggregateError(primaryError ? [primaryError, ...cleanupErrors] : cleanupErrors,
      primaryError ? 'Build publication failed with cleanup errors' : 'Build published coherently; staging cleanup failed');
  }
  if (primaryError) throw primaryError;
}
