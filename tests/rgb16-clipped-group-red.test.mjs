import test from 'node:test';
import assert from 'node:assert/strict';
import { createPixelBuffer, serializePixelBufferSource } from '../src/core/pixel-buffer.js';
import { createDocument, createLayerGroup, sanitizeProject } from '../src/core/state.js';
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
