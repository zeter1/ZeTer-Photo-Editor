import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const main=await readFile(new URL('../src/main.js',import.meta.url),'utf8');
const textEditController=await readFile(new URL('../src/ui/text-edit-controller.js',import.meta.url),'utf8');
const smartObjectController=await readFile(new URL('../src/document/smart-object-controller.js',import.meta.url),'utf8');
const psdSmartObjectResource=await readFile(new URL('../src/document/psd-smart-object-resource.js',import.meta.url),'utf8');
const psdExportController=await readFile(new URL('../src/document/psd-export-controller.js',import.meta.url),'utf8');
const nativeGroup=await readFile(new URL('../src/core/native-rgb16-isolated.js',import.meta.url),'utf8');
const documentExportController=await readFile(new URL('../src/document/export-controller.js',import.meta.url),'utf8');
const psdNativeMetadataPlans=await readFile(new URL('../src/document/psd-native-metadata-plans.js',import.meta.url),'utf8');
const psdImportController=await readFile(new URL('../src/document/psd-import-controller.js',import.meta.url),'utf8');
const psdImportSemantics=await readFile(new URL('../src/document/psd-import-semantics.js',import.meta.url),'utf8');
const painting=await readFile(new URL('../src/painting/controller.js',import.meta.url),'utf8');
const render=await readFile(new URL('../src/core/render.js',import.meta.url),'utf8');
const state=await readFile(new URL('../src/core/state.js',import.meta.url),'utf8');
const adapter=await readFile(new URL('../src/formats/psd.js',import.meta.url),'utf8');
const colorManagement=await readFile(new URL('../src/ui/color-management-controller.js',import.meta.url),'utf8');
const layersPanelController=await readFile(new URL('../src/ui/layers-panel-controller.js',import.meta.url),'utf8');
const adjustmentCommandController=await readFile(new URL('../src/layers/adjustment-command-controller.js',import.meta.url),'utf8');

test('PSD Stage 4 and PSB Stage 7a are wired through the document export owner',()=>{
  assert.match(main,/import \{[^}]*decodePsd[^}]*encodePsdBlob[^}]*encodePsbBlob[^}]*isPsdFile[^}]*\} from '\.\/formats\/psd\.js'/);
  assert.match(main,/from '\.\/document\/export-controller\.js'/);
  assert.match(main,/createDocumentExportController\(\{/);
  assert.match(documentExportController,/PSD — RGB\/CMYK слои 8\/16\/32-bit/);
  assert.match(documentExportController,/PSB — RGB\/CMYK Large Document 8\/16\/32-bit/);
  assert.match(psdExportController,/async function preparePsdExport\(exportDoc\)/);
  assert.match(documentExportController,/async function exportPsdDocument\(exportDoc, \{ psb = false \} = \{\}\)/);
  assert.match(documentExportController,/const encodeBlob = psb \? encodePsbBlob : encodePsdBlob/);
  assert.match(documentExportController,/if \(type === PSB_FORMAT\)/);
  assert.match(documentExportController,/downloadBlob\(blob, filename\)/);
  assert.match(documentExportController,/const PSD_MIME = 'image\/vnd\.adobe\.photoshop'/);
  assert.match(documentExportController,/const PSD_MAX_PIXELS = 48_000_000/);
  assert.match(documentExportController,/const PSD_MAX_LAYERS = 500/);
  assert.match(psdExportController,/ZPE Composite Preview \(adjustments baked\)/);
});

test('PSD Stage 4 writer exposes Photoshop-compatible layered export primitives',()=>{
  assert.match(adapter,/export function encodePsd\(/);
  assert.match(adapter,/export function encodePsdBlob\(/);
  assert.match(adapter,/export function encodePsb\(/);
  assert.match(adapter,/export function encodePsbBlob\(/);
  assert.match(adapter,/const PSD_BLEND_KEYS/);
  assert.match(adapter,/writeUnicodeLayerName/);
  assert.match(adapter,/encodeRleRgbaChannel/);
  assert.match(adapter,/measureRleRgbaRows/);
  assert.match(adapter,/appendRleRgbaRows/);
  assert.match(adapter,/writeLayerMaskExtra/);
  assert.match(adapter,/const flags = 0x08/);
  assert.match(adapter,/while \(layerInfo\.length % 4\)/);
  assert.match(adapter,/function encodeCompositeRle/);
  assert.doesNotMatch(adapter,/function rgbaPlane/);
  assert.doesNotMatch(adapter,/function compositePlane/);
});


test('PSB Stage 7a import surface accepts .psb and strips either Photoshop extension',()=>{
  assert.match(psdImportController,/replace\(\/\\\.ps\[db\]\$\/i,''\)/);
  assert.match(adapter,/\/\\\.ps\[db\]\$\/i/);
});


test('PixelBuffer Stage 7b is the PSD/PSB adapter-to-UI raster boundary',()=>{
  assert.match(adapter,/createRgba8PixelBuffer/);
  assert.match(adapter,/pixelBuffer,/);
  assert.match(psdImportController,/pixelBufferToRgba8Preview/);
  assert.match(psdImportController,/sourceLayer\.pixelBuffer/);
  assert.match(psdImportController,/parsed\.compositePixelBuffer/);
});


test('PSD Group Import Stage 8a maps adapter group keys into ZPE layer groups',()=>{
  assert.match(adapter,/function reconstructPsdGroups\(/);
  assert.match(adapter,/groupKey: record\.groupKey \|\| null/);
  assert.match(adapter,/layers,\s*(?:fillLayers,\s*)?(?:adjustmentLayers,\s*)?groups,\s*composite,\s*compositePixelBuffer,\s*iccProfile:/);
  assert.match(psdImportController,/const adjustmentSources=adjustmentOnlyComposite\?\[\]:\(parsed\.adjustmentLayers\|\|\[\]\)/);
  assert.match(psdImportController,/const usedGroupKeys=new Set\(\[\.\.\.parsed\.layers,\.\.\.adjustmentSources\]\.map\(layer=>layer\.groupKey\)/);
  assert.match(psdImportController,/createLayerGroup\(\{/);
  assert.match(psdImportController,/groupId:sourceLayer\.groupKey\?/);
  assert.match(psdImportController,/next\.groups=importedGroups/);
});


test('PSD Group Export Stage 8b wires ZPE flat groups into the PSD/PSB writer',()=>{
  assert.match(adapter,/function expandExportLayerGroups\(/);
  assert.match(adapter,/writeSectionDividerExtra\(extra, layer\)/);
  assert.match(adapter,/groups = \[\]/);
  assert.match(psdExportController,/const exportGroups=await Promise\.all\(\(exportDoc\.groups\|\|\[\]\)/);
  assert.match(psdExportController,/groupKey:layer\.groupId/);
  assert.match(psdExportController,/return\{layers:\[\.\.\.prepared\]\.reverse\(\),groups:exportGroups,paths:structuredClone\(exportDoc\.paths\|\|\[\]\),linkedLayerBlocks:/);
  assert.match(documentExportController,/layers:\s*prepared\.layers/);
  assert.match(documentExportController,/groups:\s*prepared\.groups/);
  assert.match(documentExportController,/paths:\s*prepared\.paths/);
  assert.match(documentExportController,/linkedLayerBlocks:\s*prepared\.linkedLayerBlocks/);
  assert.match(documentExportController,/composite:\s*prepared\.composite/);
});


test('PSD Group Stage 8c carries native parent relationships through ZPE and writer',()=>{
  assert.match(adapter,/parentKey: group\.parent\?\.key \?\? null/);
  assert.match(adapter,/function exportGroupLineage\(/);
  assert.match(psdImportController,/group\.parentGroupId=sourceGroup\.parentKey/);
  assert.match(psdExportController,/parentKey:group\.parentGroupId/);
  assert.match(layersPanelController,/isGroupVisible\(owner, group\)/);
  assert.match(layersPanelController,/isGroupLocked\(owner, group\)/);
});


test('PSD Group Stage 8e maps opacity and blend mode through ZPE and lsct folder records',()=>{
  assert.match(adapter,/function groupBlendModeFor\(/);
  assert.match(adapter,/opacity: group\.opacity/);
  assert.match(adapter,/blendMode: groupBlendModeFor/);
  assert.match(adapter,/opacity: folder \? group\.opacity : 1/);
  assert.match(psdImportController,/opacity:clamp\(Number\(sourceGroup\.opacity\?\?1\),0,1\)/);
  assert.match(psdImportController,/blendMode:sourceGroup\.blendMode\|\|'pass-through'/);
  assert.match(psdExportController,/opacity:clamp\(Number\(group\.opacity\?\?1\),0,1\)/);
});


test('PSD Color Management Stage 7f surfaces ICC metadata without pretending to color-convert',()=>{
  assert.match(adapter,/function parseImageResources\(/);
  assert.match(adapter,/id === 1039/);
  assert.match(adapter,/id === 1041/);
  assert.match(adapter,/iccProfile: imageResources\.iccProfile/);
  assert.match(psdImportController,/ICC profile обнаружен/);
  assert.match(psdImportController,/RGB Canvas preview пока не выполняет явное ICC-преобразование/);
});


test('PSD Color Management Stage 7g persists ICC bytes in ZPE and passes them back to writer',()=>{
  assert.match(adapter,/function buildImageResources\(/);
  assert.match(adapter,/writeImageResourceBlock\(resources, 1039/);
  assert.match(psdImportController,/bytesToDataUrl\(parsed\.iccProfile\.bytes,'application\/vnd\.iccprofile'\)/);
  assert.match(documentExportController,/dataUrlToBytes\(profile\.dataUrl, \{ maxBytes: ICC_MAX_BYTES \}\)/);
  assert.match(documentExportController,/iccProfile/);
  assert.match(documentExportController,/iccUntagged:\s*Boolean\(profile\?\.untagged\)/);
});

test('PSD Vector/Path Stage 10d-10e wires native masks and saved paths through UI and adapter',()=>{
  assert.match(adapter,/parsePhotoshopPathRecords/);
  assert.match(adapter,/key === 'vmsk' \|\| key === 'vsms'/);
  assert.match(adapter,/writeVectorMaskExtra\(extra, layer, documentWidth, documentHeight\)/);
  assert.match(adapter,/id >= 2000 && id <= 2997/);
  assert.match(adapter,/writeSavedPathResources/);
  assert.match(psdImportController,/importedLayer\.vectorMask=canMapShape\?null:semantics\.importPsdVectorMask\(sourceLayer\.vectorMask,importedLayer\)/);
  assert.match(psdImportController,/next\.paths=structuredClone\(parsed\.paths\|\|\[\]\)/);
  assert.match(psdExportController,/vectorMask:nativeShape\?\.eligible\?nativeShape\.vectorMask:exportPsdVectorMask\(layer\)/);
  assert.match(documentExportController,/paths:\s*prepared\.paths/);
});


test('PSD/PSB Stage 12e routes native 16/32-bit PixelBuffers into Lr16/Lr32 writer structures',()=>{
  assert.match(adapter,/function encodeRawExportChannel\(/);
  assert.match(adapter,/function appendHighDepthLayerInfoBlock\(/);
  assert.match(adapter,/bitsPerChannel === 16 \? 'Lr16' : bitsPerChannel === 32 \? 'Lr32'/);
  assert.match(adapter,/version === PSB_VERSION \? '8B64' : '8BIM'/);
  assert.match(adapter,/out\.u16\(mode===PSD_COLOR_MODE_CMYK\?5:4\)\.u32\(documentHeight\)\.u32\(documentWidth\)\.u16\(depth\)\.u16\(mode\)/);
  assert.match(adapter,/compositePixelBuffer = null, bitsPerChannel = 8/);
  assert.match(nativeGroup,/export function nativeHighDepthPsdSource\(/);
  assert.match(psdExportController,/nativeHighDepthPsdSource\(layer\)/);
  assert.match(psdExportController,/from '\.\.\/core\/native-rgb16-isolated\.js'/);
  assert.match(psdExportController,/buildNativeRgb16IsolatedComposite\(/);
  assert.match(nativeGroup,/export function buildNativeRgb16IsolatedComposite\(/);
  assert.match(nativeGroup,/return buildNativeRgb16IsolatedComposite\(doc,/);
  assert.match(render,/prepareNativeRgb16GroupPreview\(doc,/);
  assert.doesNotMatch(psdExportController,/function buildNativeRgb16IsolatedComposite\(/);
  assert.match(psdExportController,/nativePixelBuffer\?nativePsdBounds/);
  assert.match(psdExportController,/const bitsPerChannel=nativeDepths\.includes\(32\)\?32:nativeDepths\.includes\(16\)\?16:8/);
  assert.match(psdExportController,/if\(nativePixelBuffer\)item\.pixelBuffer=nativePixelBuffer/);
  assert.match(documentExportController,/compositePixelBuffer:\s*prepared\.compositePixelBuffer/);
  assert.match(documentExportController,/bitsPerChannel:\s*prepared\.bitsPerChannel/);
  assert.match(documentExportController,/colorMode:\s*prepared\.colorMode/);
});

test('Stage 12e keeps honest fallback semantics for transformed or effect-bearing high-depth layers',()=>{
  assert.match(nativeGroup,/layerNeedsSemanticRasterWarning\(layer\)/); assert.match(psdExportController,/layerNeedsSemanticRasterWarning\(item\.layer\)/);
  assert.match(psdExportController,/downgradedHighDepth/);
  assert.match(psdExportController,/экспортированы через 8-bit raster preview/);
});

test('Stage 12g routes compatible multi-layer merged composites through typed PixelBuffers',()=>{
  assert.match(psdExportController,/function highDepthCompositePlan\(/);
  assert.match(psdExportController,/function buildHighDepthComposite\(/);
  assert.match(psdExportController,/compositePixelBufferLayers\(exportDoc\.width,exportDoc\.height,layers/);
  assert.match(psdExportController,/createRgba8PixelBuffer\(exported\.width,exported\.height,exported\.pixels/);
  assert.match(psdExportController,/MAX_HIGH_DEPTH_COMPOSITE_BYTES/);
  assert.match(psdExportController,/merged composite использует 8-bit Canvas fallback/);
  assert.doesNotMatch(main,/function exactHighDepthCompositeCandidate\(/);
});

test('Stage 13a wires CMYK PSD decode, ICC preview transform and bounded source preservation',()=>{
  assert.match(adapter,/const PSD_COLOR_MODE_CMYK = 4/);
  assert.match(adapter,/function composeCmykPixelBuffer\(/);
  assert.match(adapter,/invertCmykPlaneSample/);
  assert.match(main,/createCmykToSrgbTransform/);
  assert.match(main,/cmykPixelBufferToRgba8Preview/);
  assert.match(psdImportController,/sourceLayer\.pixelBuffer\.model==='cmyk'/);
  assert.match(psdImportController,/sourceLayer\.pixelBuffer\.model==='cmyk'/);
  assert.match(painting,/decoded\.model !== 'rgb'/);
});


test('Stage 13b wires advanced ICC policy and native CMYK PSD/PSB export',()=>{
  assert.match(main,/sanitizeColorManagement/);
  assert.match(main,/data-cmyk-rendering-intent/);
  assert.match(colorManagement,/function updateDocumentRenderingIntent\(intent\)/);
  assert.match(psdImportController,/createCmykToSrgbTransform\(sourceProfileBytes,\{intent:colorPolicy\.renderingIntent,displaySpace:colorPolicy\.displaySpace,displayProfileBytes/);
  assert.match(psdExportController,/function cmykNativeExportEligibility\(/);
  assert.match(psdExportController,/function buildNativeCmykComposite\(/);
  assert.match(psdExportController,/compositeCmykPixelBufferLayers\(/);
  assert.match(psdExportController,/const colorMode=cmykEligibility\.eligible\?'cmyk':'rgb'/);
  assert.match(documentExportController,/colorMode:\s*prepared\.colorMode/);
  assert.match(adapter,/colorMode = PSD_COLOR_MODE_RGB/);
  assert.match(adapter,/mode===PSD_COLOR_MODE_CMYK\?5:4/);
  assert.match(adapter,/expectedModel === 'cmyk' \? \[4,5\] : \[3,4\]/);
  assert.match(adapter,/\{ id:3, data:encodeExportChannel/);
  assert.match(adapter,/invert:true,matte:0/);
});

test('Stage 13d wires independent display ICC, proof intent and gamut warning into CMYK preview',()=>{
  assert.match(main,/inspectDisplayIccProfile/);
  assert.match(main,/data-cmyk-display-file/);
  assert.match(main,/data-cmyk-proof-intent/);
  assert.match(main,/data-cmyk-gamut-warning/);
  assert.match(main,/gamutWarningThreshold/);
  assert.match(psdImportController,/displayProfileBytes/);
  assert.match(colorManagement,/cmykPixelBufferToRgba8Preview\(buffer,\s*transform,\s*\{\s*gamutWarning:policy\.gamutWarningEnabled,?\s*\}\)/);
});

test('Stage 14a wires Photoshop Smart Object / Placed Layer opaque metadata through import and export',()=>{
  assert.match(adapter,/PSD_SMART_OBJECT_LAYER_KEYS = new Set\(\['PlLd','SoLd','SoLE'\]\)/);
  assert.match(adapter,/PSD_LINKED_LAYER_KEYS = new Set\(\['lnk2','lnkD','lnkE'\]\)/);
  assert.match(adapter,/appendSmartObjectLayerBlock/);
  assert.match(adapter,/psdSmartObject: record\.psdSmartObject/);
  assert.match(adapter,/linkedLayerBlocks/);
  assert.match(adapter,/writeSmartObjectLayerExtras\(extra, layer, version\)/);
  assert.match(adapter,/writeLinkedLayerBlocks\(layerAndMask,linkedLayerBlocks,version\)/);
  assert.match(psdImportController,/importPsdSmartObjectMetadata/);
  assert.match(psdImportSemantics,/function importPsdSmartObjectMetadata\(/);
  assert.match(psdImportController,/createSmartObjectLayer\(\{/);
  assert.match(psdNativeMetadataPlans,/psdSmartObjectRoundTripPlan/);
  assert.match(psdExportController,/psdSmartObject:psdSmartPlan\.eligible/);
  assert.match(psdImportController,/next\.psdLinkedLayerBlocks=/);
  assert.match(psdImportController,/next\.psdSmartObjectSourceCount=/);
  assert.match(documentExportController,/linkedLayerBlocks:\s*prepared\.linkedLayerBlocks/);
  assert.match(psdExportController,/Photoshop Smart Object native passthrough отключён/);
});

test('Stage 14b wires typed Photoshop descriptors and embedded asset extraction into editable smart-object content',()=>{
  assert.match(adapter,/function readPsdDescriptorBlock\(/);
  assert.match(adapter,/function parseSmartObjectDescriptor\(/);
  assert.match(adapter,/function parseLinkedLayerRecord\(/);
  assert.match(adapter,/linkedLayerEntries/);
  assert.match(adapter,/detectedFileType/);
  assert.match(psdImportSemantics,/function importPsdEmbeddedAssetDocument\(/);
  assert.match(psdImportSemantics,/function importPsdNestedDocument\(/);
  assert.match(psdImportSemantics,/embeddedFingerprint/);
  assert.match(main,/Редактировать извлечённое содержимое/);
  assert.match(main,/linked\/unsupported payload остаётся opaque/);
});

test('Stage 14c wires editable embedded Smart Object saves into native liFD resource rewrite',()=>{
  assert.match(adapter,/export function rewriteEmbeddedLinkedLayerAsset\(/);
  assert.match(adapter,/locateEmbeddedLinkedLayerRecord/);
  assert.match(psdSmartObjectResource,/function serializeEmbeddedAsset\(/);
  assert.match(psdSmartObjectResource,/function rewriteEmbeddedSource\(/);
  assert.match(psdSmartObjectResource,/function publishEmbeddedSourceRewrite\(/);
  assert.match(psdSmartObjectResource,/function updateTargetAfterRewrite\(/);
  assert.match(smartObjectController,/findPhotoshopLayers/);
  assert.match(psdSmartObjectResource,/embeddedWidth/);
  assert.match(psdSmartObjectResource,/embeddedHeight/);
  assert.match(smartObjectController,/Embedded Photoshop Smart Object обновлён без raster fallback/);
  assert.match(smartObjectController,/native Photoshop passthrough отключён/);
  assert.doesNotMatch(main,/function serializePhotoshopEmbeddedAsset\(/);
  assert.doesNotMatch(main,/function rewritePhotoshopEmbeddedSource\(/);
});

test('Stage 15a wires Photoshop TySh text mapping and safe native round-trip into import/export',()=>{
  assert.match(adapter,/PSD_TEXT_LAYER_KEYS = new Set\(\['TySh'\]\)/);
  assert.match(adapter,/function parseTypeToolObject\(/);
  assert.match(adapter,/export function rewriteTypeToolText\(/);
  assert.match(adapter,/writeTextLayerExtra\(extra, layer, version\)/);
  assert.match(psdImportSemantics,/function importPsdTextMetadata\(/);
  assert.match(psdNativeMetadataPlans,/psdTextNativePlan/);
  assert.match(psdImportController,/canMapText/);
  assert.match(textEditController,/createTextLayer\(\{/);
  assert.match(main,/createTextEditController\(\{/);
  assert.match(psdExportController,/psdText:nativeText\?\.eligible\?nativeText\.block:null/);
  assert.match(psdImportController,/Photoshop TySh imported as editable ZPE text|Photoshop TySh импортирован как editable ZPE text/);
  assert.match(psdExportController,/Stage 15b: .*TySh text layer/);
});

test('Stage 15b wires EngineData typography import and single-run text writeback',()=>{
  assert.match(adapter,/MAX_PSD_ENGINE_DATA_BYTES/);
  assert.match(adapter,/function parsePsdEngineData\(/);
  assert.match(adapter,/function engineDataTypographySummary\(/);
  assert.match(adapter,/editableSingleStyle/);
  assert.match(adapter,/findEngineEditorTextRange/);
  assert.match(adapter,/findEngineRunLengthRanges/);
  assert.match(adapter,/engineUpdated/);
  assert.match(psdImportController,/const typography=parsedText\.typography\|\|\{\}/);
  assert.match(psdImportController,/fontFamily:typography\.fontFamily/);
  assert.match(psdImportController,/fontSize:clamp\(Number\(typography\.fontSize\)/);
  assert.match(psdNativeMetadataPlans,/editableSingleStyle/);
  assert.match(main,/native TySh \+ EngineData round-trip/);
  assert.match(psdExportController,/Stage 15b: .*EngineData/);
});

test('Stage 15c wires Photoshop solid vector shapes into editable ZPE paths and native PSD/PSB metadata',()=>{
  assert.match(adapter,/PSD_SHAPE_LAYER_KEYS = new Set\(\['SoCo','GdFl','PtFl','vscg','vstk'\]\)/);
  assert.match(adapter,/function parseShapeContentBlock\(/);
  assert.match(adapter,/function parseShapeStrokeBlock\(/);
  assert.match(adapter,/appendShapeLayerBlock/);
  assert.match(adapter,/psdShape: record\.psdShape/);
  assert.match(adapter,/writeShapeLayerExtras\(extra, layer, version, 'content'\)/);
  assert.match(adapter,/writeShapeLayerExtras\(extra, layer, version, 'stroke'\)/);
  assert.match(psdImportSemantics,/function canMapPsdSolidShape\(/);
  assert.match(psdImportSemantics,/function importPsdShapeMetadata\(/);
  assert.match(psdNativeMetadataPlans,/function exportPsdShapePathMask\(/);
  assert.match(psdNativeMetadataPlans,/function psdShapeNativePlan\(/);
  assert.match(psdImportController,/const canMapShape=semantics\.canMapPsdSolidShape\(sourceLayer\)/);
  assert.match(psdImportController,/createShapeLayer\(\{/);
  assert.match(psdExportController,/psdShape:nativeShape\?\.eligible\?nativeShape\.metadata:null/);
  assert.match(psdImportController,/Photoshop solid-color vector shape/);
  assert.match(psdExportController,/Stage 15c: .*solid vector shape/);
});

test('Stage 15d wires solid shape descriptor rewrite plus gradient/pattern fill metadata foundation',()=>{
  assert.match(adapter,/export function rewritePsdShapeStyle\(/);
  assert.match(adapter,/function rewriteShapeSolidContentBlock\(/);
  assert.match(adapter,/function rewriteShapeStrokeBlock\(/);
  assert.match(adapter,/function psdGradientSummary\(/);
  assert.match(adapter,/function psdPatternSummary\(/);
  assert.match(adapter,/const fillLayers = \[\]/);
  assert.match(psdNativeMetadataPlans,/rewritePsdShapeStyle/);
  assert.match(psdNativeMetadataPlans,/shape descriptor rewrite недоступен/);
  assert.match(psdImportController,/parsed\.fillLayers\?\.length/);
  assert.match(psdImportController,/GdFl\/PtFl metadata/);
});

test('Stage 16c wires Photoshop adjustment records into semantic ZPE layers and native PSD/PSB round-trip',()=>{
  assert.match(adapter,/PSD_ADJUSTMENT_LAYER_KEYS = new Set\(\['brit','CgEd','expA','hue2','hue ','levl','curv','nvrt','post','thrs'\]\)/);
  assert.match(adapter,/function parsePsdAdjustmentBlocks\(/);
  assert.match(adapter,/export function rewritePsdAdjustmentBlocks\(/);
  assert.match(adapter,/const adjustmentLayers = \[\]/);
  assert.match(adapter,/writeAdjustmentLayerExtras\(extra, layer, version\)/);
  assert.match(psdImportSemantics,/function importPsdAdjustmentMetadata\(/);
  assert.match(psdNativeMetadataPlans,/psdAdjustmentNativePlan/);
  assert.match(psdImportController,/adjustmentSources/);
  assert.match(psdImportController,/createAdjustmentLayer\(\{/);
  assert.match(psdExportController,/needsAdjustmentRasterFallback/);
  assert.match(psdExportController,/psdAdjustment:nativeAdjustment\.metadata/);
  assert.match(psdExportController,/Stage 16[ab]: .*adjustment layer/);
});

test('Stage 16b wires adjustment masks, clipping, Levels channels and editable Curves end-to-end',()=>{
  assert.match(adapter,/const clipping = reader\.u8\(\)/);
  assert.match(adapter,/clipping:Boolean\(record\.clipping\)/);
  assert.match(adapter,/targetLeft = record\.left/);
  assert.match(adapter,/function patchLevelRecordAt\(/);
  assert.match(adapter,/function encodeCurvesAdjustmentBlock\(/);
  assert.match(adapter,/layerRecords\.u8\(opacity\)\.u8\(layer\.clipping \? 1 : 0\)/);
  assert.match(psdImportController,/adjustmentMaskDataUrl/);
  assert.match(main,/data-adjustment-curve-channel/);
  assert.ok(adjustmentCommandController.includes("match(/^channels\\.(\\d+)\\."));
  assert.match(psdExportController,/clipping:layer\.clipping===true/);
  assert.match(psdExportController,/Stage 16b: .*adjustment layer/);
  assert.match(render,/async function applyAdjustmentLayer\(canvas, ctx, layer, \{ clippingMask = null \} = \{\}\)/);
  assert.match(render,/function renderClippingBase|async function renderClippingBase/);
  assert.match(render,/entry\.layer\?\.clipping===true/);
  assert.match(state,/clipping: false/);
  assert.match(state,/clipping: layer\?\.clipping === true/);
});

