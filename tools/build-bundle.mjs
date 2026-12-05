import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { publishBuildArtifacts } from './build-output-transaction.mjs';
import { workerArtifact } from './build-tiled-inpaint-worker.mjs';

const root = resolve(import.meta.dirname, '..');
const sources = [
  'src/core/local-storage.js',
  'src/core/geometry.js',
  'src/workspace/viewport-controller.js',
  'src/ui/tool-layout.js',
  'src/ui/tool-config.js',
  'src/ui/workspace-layout-controller.js',
  'src/ui/layers-panel-controller.js',
  'src/ui/history-panel-controller.js',
  'src/ui/paths-controller.js',
  'src/ui/color-management-controller.js',
  'src/ui/toolbar-controller.js',
  'src/ui/menu-controller.js',
  'src/ui/modal-controller.js',
  'src/ui/learning-center-controller.js',
  'src/interaction/pointer-lifecycle-router.js',
  'src/interaction/crop-gesture-controller.js',
  'src/core/history.js',
  'src/core/io.js',
  'src/core/pixels.js',
  'src/core/inpaint.js',
  'src/core/pixel-buffer.js',
  'src/core/tiled-inpaint-worker-client.js',
  'src/core/tiled-inpaint-browser-worker.js',
  'src/core/color-management.js',
  'src/core/recovery.js',
  'src/core/layer-styles.js',
  'src/core/adjustments.js',
  'src/core/state.js',
  'src/interaction/layer-transform-surface-controller.js',
  'src/interaction/layer-transform-gesture-controller.js',
  'src/interaction/path-control-surface-controller.js',
  'src/interaction/path-control-command-controller.js',
  'src/interaction/path-control-gesture-controller.js',
  'src/interaction/pen-draft-gesture-controller.js',
  'src/interaction/pen-path-command-controller.js',
  'src/ui/color-correction-controller.js',
  'src/layers/command-controller.js',
  'src/layers/property-command-controller.js',
  'src/layers/adjustment-command-controller.js',
  'src/layers/transform-command-controller.js',
  'src/ui/layer-blending-controller.js',
  'src/ui/text-edit-controller.js',
  'src/ui/text-settings-controller.js',
  'src/ui/smart-filter-controller.js',
  'src/workspace/session-controller.js',
  'src/workspace/history-navigation-controller.js',
  'src/workspace/recovery-controller.js',
  'src/core/color.js',
  'src/core/pixel-worker.js',
  'src/core/native-rgb16-isolated.js',
  'src/core/render.js',
  'src/painting/tiled-inpaint-dispatch.js',
  'src/painting/controller.js',
  'src/painting/command-controller.js',
  'src/ai/lama-assets.js',
  'src/ai/asset-cache.js',
  'src/ai/lama-preprocess.js',
  'src/ai/lama-runtime.js',
  'src/ai/sam-assets.js',
  'src/ai/sam-preprocess.js',
  'src/ai/sam-runtime.js',
  'src/ai/background-models.js',
  'src/ui/background-model-settings-controller.js',
  'src/painting/background-removal-command-controller.js',
  'src/ui/editor-settings-controller.js',
  'src/ui/object-removal-progress-controller.js',
  'src/painting/object-removal-command-controller.js',
  'src/painting/object-removal-controller.js',
  'src/painting/gradient-command-controller.js',
  'src/retouch/controller.js',
  'src/painting/gesture-controller.js',
  'src/selection/gesture-controller.js',
  'src/selection/raster-mutation-controller.js',
  'src/selection/mask-controller.js',
  'src/selection/vector-mask-controller.js',
  'src/selection/clipboard-copy-cut-controller.js',
  'src/selection/clipboard-controller.js',
  'src/document/new-document-controller.js',
  'src/document/project-controller.js',
  'src/formats/dng-clipping-warning.js',
  'src/formats/dng-presets.js',
  'src/formats/dng-color.js',
  'src/formats/dng-lossless-jpeg.js',
  'src/formats/dng.js',
  'src/document/import-controller.js',
  'src/document/background-command-controller.js',
  'src/ui/document-background-controller.js',
  'src/document/crop-command-controller.js',
  'src/document/resize-command-controller.js',
  'src/ui/document-resize-controller.js',
  'src/document/smart-object-controller.js',
  'src/document/psd-native-metadata-plans.js',
  'src/document/psd-import-semantics.js',
  'src/document/psd-import-controller.js',
  'src/document/psd-export-controller.js',
  'src/document/export-controller.js',
  'src/formats/psd.js',
  'src/document/psd-smart-object-resource.js',
  'src/main.js',
];

function stripModules(source, filename) {
  let text = source
    .replace(/^\s*import\s+[\s\S]*?from\s+['\"][^'\"]+['\"];?\s*$/gm, '')
    .replace(/^\s*import\s+['\"][^'\"]+['\"];?\s*$/gm, '')
    .replace(/^\s*export\s+(?=(?:async\s+)?function\b|class\b|const\b|let\b|var\b)/gm, '');
  if (/^\s*(?:import|export)\b/m.test(text)) {
    throw new Error(`Unsupported module syntax remains in ${filename}`);
  }
  return text.trim();
}

function stripBuildMeta(source) {
  return source.replace(/^  <meta name="application-build" content="[^"]*" \/>\r?\n/m, '');
}

function stampApplicationVersion(source, version) {
  const marker = `  <meta name="application-version" content="${version}" />`;
  const versionMeta = /^  <meta name="application-version" content="[^"]*" \/>$/m;
  if (!versionMeta.test(source)) throw new Error('application-version meta marker is missing from index.html');
  return source.replace(versionMeta, marker);
}

function stampBuildMeta(source, buildId) {
  const marker = `  <meta name="application-build" content="${buildId}" />`;
  if (/^  <meta name="application-build" content="[^"]*" \/>$/m.test(source)) {
    return source.replace(/^  <meta name="application-build" content="[^"]*" \/>$/m, marker);
  }
  const versionMeta = /^(  <meta name="application-version" content="[^"]*" \/>)$/m;
  if (!versionMeta.test(source)) throw new Error('application-version meta marker is missing from index.html');
  return source.replace(versionMeta, `$1\n${marker}`);
}

function hashBuild(parts) {
  let hash = 0xcbf29ce484222325n;
  const prime = 0x100000001b3n;
  const step = value => {
    hash ^= BigInt(value & 0xff);
    hash = BigInt.asUintN(64, hash * prime);
    hash ^= BigInt((value >>> 8) & 0xff);
    hash = BigInt.asUintN(64, hash * prime);
  };
  for (const part of parts) {
    for (let i = 0; i < part.length; i += 1) step(part.charCodeAt(i));
    step(0xffff);
  }
  return hash.toString(16).padStart(16, '0');
}

// Ensure build IDs are independent of mixed Windows CRLF/LF source bytes.
// Git stores canonical LF, but developer working trees may contain CRLF.
const normalizeBuildText = text => text.replace(/\r\n?/g, '\n');

const chunks = [];
for (const file of sources) {
  const source = normalizeBuildText(await readFile(resolve(root, file), 'utf8'));
  chunks.push(`// ---- ${file} ----\n${stripModules(source, file)}`);
}
const banner = `/* ZeTer Photo Editor browser bundle. Generated by tools/build-bundle.mjs. */\n(function(){\n'use strict';\n`;
const footer = `\n})();\n`;
const bundle = banner + chunks.join('\n\n') + footer;

const [indexText, stylesText, packageText] = await Promise.all([
  readFile(resolve(root, 'index.html'), 'utf8'),
  readFile(resolve(root, 'src/styles.css'), 'utf8'),
  readFile(resolve(root, 'package.json'), 'utf8'),
]);
const indexSource = normalizeBuildText(indexText);
const stylesSource = normalizeBuildText(stylesText);
const packageJson = JSON.parse(packageText);
const versionedIndex = stampApplicationVersion(indexSource, packageJson.version);
const normalizedIndex = stripBuildMeta(versionedIndex);
const buildId = hashBuild([normalizedIndex, stylesSource, bundle]);
const stampedIndex = stampBuildMeta(versionedIndex, buildId);
const versionManifest = JSON.stringify({ version: packageJson.version, build: buildId }, null, 2) + '\n';

// All four related generated outputs are prepared before any publication.
await publishBuildArtifacts([
  { path: resolve(root, 'src/app.bundle.js'), content: bundle },
  { path: resolve(root, 'index.html'), content: stampedIndex },
  { path: resolve(root, 'version.json'), content: versionManifest },
  workerArtifact,
]);
console.log(`Built src/app.bundle.js, Worker and cache manifest ${buildId}`);
