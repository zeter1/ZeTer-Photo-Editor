import test from 'node:test';
import assert from 'node:assert/strict';
import { createPixelBuffer, serializePixelBufferSource } from '../src/core/pixel-buffer.js';
import { createDocument, createLayerGroup, sanitizeProject, snapshotDocument, restoreDocument } from '../src/core/state.js';
import { HistoryStack } from '../src/core/history.js';
import { createLayerGroupCommandController } from '../src/layers/command-controller.js';
import { createPsdExportController } from '../src/document/psd-export-controller.js';
import { encodePsd, encodePsb, decodePsd } from '../src/formats/psd.js';

const baseWords = [10001, 20003, 30007, 32768, 0, 0, 0, 0];
const childWords = [50009, 10011, 60013, 40015, 1234, 2345, 3456, 65535];
const layer = (id, words, groupId = null) => ({
  id, name: id, type: 'raster', visible: true, groupId, clipping: false,
  x: 0, y: 0, width: 2, height: 1, scaleX: 1, scaleY: 1, rotation: 0,
  opacity: 1, blendMode: 'source-over', filters: {}, styles: null,
  highDepthSource: serializePixelBufferSource(createPixelBuffer({
    width: 2, height: 1, model: 'rgb', channels: 4, bitsPerChannel: 16,
    colorSpace: 'srgb', data: Uint16Array.from(words),
  })),
});

async function fixture() {
  const doc = {
    width: 2, height: 1, background: 'transparent', paths: [],
    layers: [layer('base', baseWords), layer('child', childWords, 'g')],
    groups: [{id: 'g', name: 'Clipped folder', visible: true, opacity: 1, blendMode: 'source-over'}],
  };
  const exporter = createPsdExportController({
    vectors: {exportPsdVectorMask: () => null},
    rendering: {
      createCanvas() { throw Error('unexpected Canvas fallback'); },
      renderLayer() { throw Error('unexpected rasterization'); },
      renderDocument() { throw Error('unexpected display composite'); },
    },
  });
  const out = await exporter.prepareDocument(doc);
  return {
    width: 2, height: 1, bitsPerChannel: 16, colorMode: 3,
    layers: out.layers, groups: out.groups, compositePixelBuffer: out.compositePixelBuffer,
  };
}

// Read the synthetic fixture's Lr16 record headers independently of the PSD
// decoder. Locate the named folder and confirm the section-divider tag before
// changing exactly its clipping byte. The closing boundary must stay untouched.
function groupRecord(bytes, name) {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const u16 = p => v.getUint16(p, false);
  const u32 = p => v.getUint32(p, false);
  const ascii = (p, n) => Buffer.from(bytes.subarray(p, p + n)).toString('latin1');
  const wide = u16(4) === 2, step = wide ? 8 : 4;
  const len = p => wide ? Number(v.getBigUint64(p, false)) : u32(p);
  assert.equal(ascii(0, 4), '8BPS');
  assert.equal(u16(22), 16);
  let p = 26;
  for (let i = 0; i < 2; i++) p += 4 + u32(p);
  const sectionEnd = p + step + len(p);
  p += step;
  assert.equal(len(p), 0);
  p += step;
  assert.equal(u32(p), 0);
  p += 4;
  assert.equal(ascii(p, 8), wide ? '8B64Lr16' : '8BIMLr16');
  p += 8 + step;
  const count = Math.abs(v.getInt16(p, false));
  assert.equal(count, 4);
  p += 2;
  const records = [];
  for (let i = 0; i < count; i++) {
    p += 16;
    const channels = u16(p);
    p += 2 + channels * (2 + step);
    assert.equal(ascii(p, 4), '8BIM');
    const clippingOffset = p + 9;
    p += 12;
    const extraEnd = p + 4 + u32(p);
    p += 4;
    p += 4 + u32(p);
    p += 4 + u32(p);
    const nameLength = bytes[p];
    const recordName = ascii(p + 1, nameLength);
    p += Math.ceil((1 + nameLength) / 4) * 4;
    let divider = 0;
    while (p + 12 <= extraEnd) {
      assert.equal(ascii(p, 4), '8BIM');
      const key = ascii(p + 4, 4);
      const n = u32(p + 8);
      assert.ok(p + 12 + n <= extraEnd);
      if (key === 'lsct') divider = u32(p + 12);
      p += 12 + n + (n & 1);
    }
    records.push({name: recordName, divider, clippingOffset});
    p = extraEnd;
  }
  assert.ok(p <= sectionEnd);
  const matches = records.filter(record => record.name === name && [1, 2].includes(record.divider));
  assert.equal(matches.length, 1, 'unique folder record');
  const boundaries = records.filter(record => record.divider === 3);
  assert.equal(boundaries.length, 1, 'one closing boundary');
  assert.equal(bytes[boundaries[0].clippingOffset], 0);
  return matches[0];
}

async function assertDecodedStructure(bytes) {
  const parsed = await decodePsd(bytes, {maxPixels: 16, maxLayers: 16});
  assert.equal(parsed.groups.length, 1);
  const group = parsed.groups[0];
  assert.equal(group.name, 'Clipped folder');
  assert.equal(parsed.layers.length, 2);
  const base = parsed.layers.find(l => l.name === 'base');
  const child = parsed.layers.find(l => l.name === 'child');
  assert.ok(base && child);
  assert.equal(base.groupKey || null, null);
  assert.equal(child.groupKey, group.key);
  assert.deepEqual([...base.pixelBuffer.data], baseWords);
  assert.deepEqual([...child.pixelBuffer.data], childWords);
  return group;
}

for (const [format, encode] of [['PSD16', encodePsd], ['PSB16', encodePsb]]) {
  test(`${format}: decoder retains the independently injected folder clipping flag`, async () => {
    const original = new Uint8Array(encode(await fixture()));
    const record = groupRecord(original, 'Clipped folder');
    assert.equal(original[record.clippingOffset], 0);
    assert.equal(Boolean((await assertDecodedStructure(original)).clipping), false);
    const changed = original.slice();
    changed[record.clippingOffset] = 1;
    assert.equal((await assertDecodedStructure(changed)).clipping, true,
      'folder clipping flag was discarded during decode');
  });

  test(`${format}: writer emits clipping on the folder record, not its boundary`, async () => {
    const options = await fixture();
    assert.equal(options.groups.length, 1);
    const bytes = new Uint8Array(encode({
      ...options, groups: options.groups.map(g => ({...g, clipping: true})),
    }));
    const record = groupRecord(bytes, 'Clipped folder');
    assert.equal(bytes[record.clippingOffset], 1, 'folder clipping flag was discarded during encode');
  });
}

test('ZPE: serialized group clipping survives sanitization; legacy group is not clipped', () => {
  const doc = createDocument({width: 2, height: 1});
  doc.groups = [
    createLayerGroup({id: 'clipped', name: 'Clipped folder', clipping: true}),
    createLayerGroup({id: 'legacy', name: 'Legacy folder'}),
  ];
  const restored = sanitizeProject(JSON.parse(JSON.stringify(doc)));
  assert.equal(restored.groups.find(g => g.id === 'clipped').clipping, true,
    'canonical project sanitization discarded folder clipping');
  assert.equal(Boolean(restored.groups.find(g => g.id === 'legacy').clipping), false);
});

test('History Undo/Redo restores strict group clipping flags without changing native sources', () => {
  const doc = createDocument({width: 2, height: 1});
  doc.layers = [layer('base', baseWords), layer('child', childWords, 'g')];
  doc.groups = [createLayerGroup({id: 'g', name: 'Folder', blendMode: 'source-over'})];
  delete doc.groups[0].clipping; // Legacy snapshot predates the canonical flag.
  const legacy = snapshotDocument(doc);
  const sources = doc.layers.map(item => item.highDepthSource);
  const history = new HistoryStack(10, 1024 * 1024, {shareNativeDataUrls: true});
  history.push('legacy', legacy);
  doc.groups[0].clipping = true;
  history.push('clipped', snapshotDocument(doc));
  const undone = restoreDocument(history.undo().snapshot);
  const redone = restoreDocument(history.redo().snapshot);
  assert.equal(undone.groups[0].clipping, false, 'legacy History group must be explicitly non-clipped');
  assert.equal(redone.groups[0].clipping, true);
  assert.deepEqual(undone.layers.map(item => item.highDepthSource), sources);
  assert.deepEqual(redone.layers.map(item => item.highDepthSource), sources);
  assert.deepEqual(undone.layers.map(item => item.id), ['base', 'child']);
  assert.equal(redone.layers[1].groupId, 'g');
  assert.equal(history.entries[0].snapshot, legacy, 'stored snapshot must not be rewritten');
});

test('History restore treats non-boolean legacy group clipping values as false', () => {
  for (const value of [false, null, 1, 'true', 'false', {}]) {
    const doc = createDocument({width: 2, height: 1});
    doc.groups = [createLayerGroup({id: 'g'})];
    doc.groups[0].clipping = value;
    assert.equal(restoreDocument(snapshotDocument(doc)).groups[0].clipping, false);
  }
});

test('group properties enable and disable supported same-parent RGB16 clipping without changing source words', () => {
  const doc = createDocument({width: 2, height: 1, background: 'transparent'});
  doc.layers = [layer('base', baseWords), layer('child', childWords, 'g')];
  const group = createLayerGroup({id: 'g', blendMode: 'source-over'});
  doc.groups = [group];
  const sources = doc.layers.map(item => item.highDepthSource);
  const commits = [], modals = [], statuses = [];
  let pending = false;
  const controller = createLayerGroupCommandController({
    state: {getDocument: () => doc},
    transaction: {commit: label => commits.push(label), blockPendingEdit: () => pending},
    ui: {showModal: modal => modals.push(modal), setStatus: message => statuses.push(message)},
  });
  const enable = {blendMode: 'source-over', opacity: '100', clipping: 'enabled'};
  assert.equal(controller.editGroupProperties(doc, 'g'), true);
  assert.equal(modals.at(-1).onSubmit(enable), true);
  assert.equal(group.clipping, true);
  assert.equal(commits.length, 1);
  assert.deepEqual(doc.layers.map(item => item.highDepthSource), sources);
  assert.equal(controller.editGroupProperties(doc, 'g'), true);
  assert.equal(modals.at(-1).onSubmit({...enable, blendMode: 'pass-through'}), false);
  assert.equal(group.blendMode, 'source-over');
  assert.equal(group.clipping, true);
  assert.equal(commits.length, 1);
  assert.ok(statuses.at(-1).includes('RGB16'));
  assert.equal(controller.editGroupProperties(doc, 'g'), true);
  const disable = {...enable, clipping: 'disabled'};
  pending = true;
  assert.equal(modals.at(-1).onSubmit(disable), false);
  assert.equal(group.clipping, true);
  pending = false;
  assert.equal(modals.at(-1).onSubmit(disable), true);
  assert.equal(group.clipping, false);
  assert.equal(commits.length, 2);
  assert.deepEqual(doc.layers.map(item => item.highDepthSource), sources);
  assert.equal(controller.editGroupProperties(doc, 'g'), true);
  const stale = modals.at(-1);
  doc.groups = [{...group}];
  stale.onSubmit(enable);
  assert.equal(doc.groups[0].clipping, false);
  assert.equal(commits.length, 2);
});
