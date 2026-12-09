import { bytesToDataUrl, dataUrlToBytes, encodedDataUrlChars } from './io.js';
import { inpaintSelectedSamples, inpaintSelectedSamplesCooperative } from './inpaint.js';

export const PIXEL_BUFFER_KIND = 'zpe-pixel-buffer-v1';
export const PIXEL_MODELS = Object.freeze(['rgb','cmyk']);
export const PIXEL_DEPTHS = Object.freeze([8,16,32]);
export const PIXEL_BUFFER_SOURCE_KIND = 'zpe-pixel-buffer-source-v1';
export const PIXEL_BUFFER_SOURCE_MIME = 'application/x-zeter-pixel-buffer';
export const PIXEL_BUFFER_TILED_SOURCE_KIND = 'zpe-pixel-buffer-source-v2';
export const PIXEL_BUFFER_TILE_MIME = 'application/x-zeter-pixel-buffer-tile';
export const PIXEL_BUFFER_TILE_SIZE = 256;
export const PIXEL_BUFFER_TILED_SOURCE_MIN_BYTES = 8 * 1024 * 1024;
export const MAX_PIXEL_BUFFER_SOURCE_TILES = 8192;
export const MAX_PIXEL_BUFFER_SOURCE_BYTES = 48 * 1024 * 1024;
export const MAX_PIXEL_BUFFER_SOURCE_DATA_URL = 4 * Math.ceil(MAX_PIXEL_BUFFER_SOURCE_BYTES / 3) + 128;

function integer(value, label) {
  const number = Math.trunc(Number(value));
  if (!Number.isInteger(number) || number <= 0) throw new TypeError(`${label} должен быть положительным целым числом`);
  return number;
}

function channelRange(model) {
  if (model === 'rgb') return { min: 3, max: 4 };
  if (model === 'cmyk') return { min: 4, max: 5 };
  throw new TypeError(`Неподдерживаемая модель PixelBuffer: ${model}`);
}

function expectedArrayConstructor(bitsPerChannel) {
  if (bitsPerChannel === 8) return Uint8ClampedArray;
  if (bitsPerChannel === 16) return Uint16Array;
  if (bitsPerChannel === 32) return Float32Array;
  throw new TypeError(`Неподдерживаемая глубина PixelBuffer: ${bitsPerChannel}-bit`);
}

function normalizeData(data, bitsPerChannel, length) {
  const Expected = expectedArrayConstructor(bitsPerChannel);
  if (data == null) return new Expected(length);
  if (bitsPerChannel === 8 && data instanceof Uint8Array && !(data instanceof Uint8ClampedArray)) {
    return new Uint8ClampedArray(data.buffer, data.byteOffset, data.byteLength);
  }
  if (!(data instanceof Expected)) {
    throw new TypeError(`PixelBuffer ${bitsPerChannel}-bit требует ${Expected.name}`);
  }
  if (data.length !== length) {
    throw new RangeError(`PixelBuffer data length ${data.length} не совпадает с ожидаемым ${length}`);
  }
  return data;
}

export function createPixelBuffer({
  width,
  height,
  model = 'rgb',
  channels,
  bitsPerChannel = 8,
  colorSpace = model === 'rgb' ? 'srgb' : 'device-cmyk',
  alphaMode,
  profileName = '',
  data = null,
} = {}) {
  const w = integer(width, 'PixelBuffer width');
  const h = integer(height, 'PixelBuffer height');
  const normalizedModel = String(model || '').toLowerCase();
  const range = channelRange(normalizedModel);
  const channelCount = channels == null ? range.max : integer(channels, 'PixelBuffer channels');
  if (channelCount < range.min || channelCount > range.max) {
    throw new RangeError(`PixelBuffer ${normalizedModel} поддерживает ${range.min}–${range.max} каналов`);
  }
  const depth = integer(bitsPerChannel, 'PixelBuffer bitsPerChannel');
  expectedArrayConstructor(depth);
  const samples = w * h * channelCount;
  if (!Number.isSafeInteger(samples)) throw new RangeError('PixelBuffer слишком большой для безопасной адресации');
  const hasAlpha = channelCount === range.max;
  const normalizedAlpha = alphaMode ?? (hasAlpha ? 'straight' : 'none');
  if (!['none','straight'].includes(normalizedAlpha)) throw new TypeError(`Неподдерживаемый alphaMode PixelBuffer: ${normalizedAlpha}`);
  if ((normalizedAlpha === 'none') === hasAlpha) {
    throw new RangeError('PixelBuffer alphaMode не согласован с числом каналов');
  }
  return {
    kind: PIXEL_BUFFER_KIND,
    width: w,
    height: h,
    model: normalizedModel,
    channels: channelCount,
    bitsPerChannel: depth,
    sampleType: depth === 32 ? 'float' : 'uint',
    colorSpace: String(colorSpace || ''),
    alphaMode: normalizedAlpha,
    profileName: String(profileName || ''),
    data: normalizeData(data, depth, samples),
  };
}

export function createRgba8PixelBuffer(width, height, data, options = {}) {
  return createPixelBuffer({
    width,
    height,
    model: 'rgb',
    channels: 4,
    bitsPerChannel: 8,
    colorSpace: options.colorSpace || 'srgb',
    alphaMode: 'straight',
    profileName: options.profileName || '',
    data,
  });
}

export function isPixelBuffer(value) {
  return Boolean(value)
    && value.kind === PIXEL_BUFFER_KIND
    && Number.isInteger(value.width)
    && Number.isInteger(value.height)
    && PIXEL_MODELS.includes(value.model)
    && PIXEL_DEPTHS.includes(value.bitsPerChannel)
    && ArrayBuffer.isView(value.data);
}

function sample01(buffer, index) {
  if (buffer.bitsPerChannel === 8) return buffer.data[index] / 255;
  if (buffer.bitsPerChannel === 16) return buffer.data[index] / 65535;
  return Math.min(1, Math.max(0, Number(buffer.data[index]) || 0));
}

export function pixelBufferToRgba8Preview(buffer) {
  if (!isPixelBuffer(buffer)) throw new TypeError('Ожидался PixelBuffer');
  if (buffer.model !== 'rgb') {
    throw new Error('CMYK PixelBuffer требует отдельного color-management преобразования перед RGB preview');
  }
  if (buffer.bitsPerChannel === 8 && buffer.channels === 4 && buffer.data instanceof Uint8ClampedArray) {
    return buffer.data;
  }
  const pixels = buffer.width * buffer.height;
  const rgba = new Uint8ClampedArray(pixels * 4);
  const hasAlpha = buffer.channels === 4;
  for (let pixel = 0; pixel < pixels; pixel += 1) {
    const source = pixel * buffer.channels;
    const target = pixel * 4;
    rgba[target] = Math.round(sample01(buffer, source) * 255);
    rgba[target + 1] = Math.round(sample01(buffer, source + 1) * 255);
    rgba[target + 2] = Math.round(sample01(buffer, source + 2) * 255);
    rgba[target + 3] = hasAlpha ? Math.round(sample01(buffer, source + 3) * 255) : 255;
  }
  return rgba;
}

const clampPreview01 = value => Math.min(1, Math.max(0, Number.isFinite(Number(value)) ? Number(value) : 0));

function sourceSampleValue(buffer, index) {
  if (buffer.bitsPerChannel === 8) return buffer.data[index] / 255;
  if (buffer.bitsPerChannel === 16) return buffer.data[index] / 65535;
  const value = Number(buffer.data[index]);
  return Number.isFinite(value) ? value : 0;
}

function srgbToLinear(value) {
  const v = Math.max(0, Number(value) || 0);
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
}

function linearToSrgb(value) {
  const v = Math.max(0, Number(value) || 0);
  return v <= 0.0031308 ? 12.92 * v : 1.055 * (v ** (1 / 2.4)) - 0.055;
}

function acesToneMap(value) {
  const v = Math.max(0, Number(value) || 0);
  const mapped = (v * (2.51 * v + 0.03)) / (v * (2.43 * v + 0.59) + 0.14);
  return clampPreview01(mapped);
}

function compileHighDepthAdjustments(filters = {}) {
  return {
    exposure: 2 ** Math.max(-4, Math.min(4, Number(filters.exposure) || 0)),
    gammaPower: 1 / Math.max(0.1, Math.min(5, Number(filters.gamma) || 1)),
    temperature: Math.max(-1, Math.min(1, (Number(filters.temperature) || 0) / 100)),
    tint: Math.max(-1, Math.min(1, (Number(filters.tint) || 0) / 100)),
    vibrance: Math.max(-1, Math.min(1, (Number(filters.vibrance) || 0) / 100)),
    highlights: Math.max(-1, Math.min(1, (Number(filters.highlights) || 0) / 100)),
    shadows: Math.max(-1, Math.min(1, (Number(filters.shadows) || 0) / 100)),
  };
}

function adjustHighDepthRgb(r, g, b, compiled) {
  let red = Math.max(0, r) * compiled.exposure;
  let green = Math.max(0, g) * compiled.exposure;
  let blue = Math.max(0, b) * compiled.exposure;

  const temperature = compiled.temperature;
  if (temperature) {
    red *= 1 + temperature * 0.14;
    green *= 1 + temperature * 0.018;
    blue *= 1 - temperature * 0.14;
  }
  const tint = compiled.tint;
  if (tint) {
    red *= 1 + tint * 0.055;
    green *= 1 - tint * 0.10;
    blue *= 1 + tint * 0.055;
  }

  let luminance = Math.max(0, red * 0.2126 + green * 0.7152 + blue * 0.0722);
  if (compiled.shadows) {
    const weight = (1 - clampPreview01(luminance)) ** 2;
    const strength = Math.abs(compiled.shadows) * weight * 0.72;
    if (compiled.shadows > 0) {
      red += (1 - Math.min(1, red)) * strength;
      green += (1 - Math.min(1, green)) * strength;
      blue += (1 - Math.min(1, blue)) * strength;
    } else {
      const factor = 1 - strength;
      red *= factor; green *= factor; blue *= factor;
    }
  }

  luminance = Math.max(0, red * 0.2126 + green * 0.7152 + blue * 0.0722);
  if (compiled.highlights) {
    const strength = Math.abs(compiled.highlights) * (clampPreview01(luminance) ** 2) * 0.72;
    if (compiled.highlights > 0) {
      const factor = 1 + strength * 0.35;
      red *= factor; green *= factor; blue *= factor;
    } else {
      const factor = 1 - strength * 0.62;
      red *= factor; green *= factor; blue *= factor;
    }
  }

  if (compiled.vibrance) {
    const maxChannel = Math.max(red, green, blue);
    const minChannel = Math.min(red, green, blue);
    const saturation = maxChannel > 1e-8 ? Math.min(1, (maxChannel - minChannel) / maxChannel) : 0;
    const factor = Math.max(0, 1 + compiled.vibrance * (1 - saturation) * 0.85);
    const gray = red * 0.2126 + green * 0.7152 + blue * 0.0722;
    red = gray + (red - gray) * factor;
    green = gray + (green - gray) * factor;
    blue = gray + (blue - gray) * factor;
  }

  if (Math.abs(compiled.gammaPower - 1) > 1e-9) {
    red = Math.max(0, red) ** compiled.gammaPower;
    green = Math.max(0, green) ** compiled.gammaPower;
    blue = Math.max(0, blue) ** compiled.gammaPower;
  }
  return [Math.max(0, red), Math.max(0, green), Math.max(0, blue)];
}

export function pixelBufferToToneMappedRgba8Preview(buffer, filters = {}, { toneMap = 'auto', displayExposure = 0 } = {}) {
  if (!isPixelBuffer(buffer)) throw new TypeError('Ожидался PixelBuffer');
  if (buffer.model !== 'rgb') throw new Error('High-depth preview пока поддерживает только RGB PixelBuffer');
  const mode = toneMap === 'auto' ? (buffer.bitsPerChannel === 32 ? 'aces' : 'clip') : toneMap;
  if (!['clip','aces'].includes(mode)) throw new TypeError(`Неподдерживаемый tone map: ${mode}`);
  const encodedSrgb = /srgb/i.test(buffer.colorSpace || '') && !/linear/i.test(buffer.colorSpace || '');
  const linearPipeline = encodedSrgb || /linear/i.test(buffer.colorSpace || '');
  const compiled = compileHighDepthAdjustments(filters);
  const displayMultiplier = 2 ** Math.max(-6, Math.min(6, Number(displayExposure) || 0));
  const pixels = buffer.width * buffer.height;
  const rgba = new Uint8ClampedArray(pixels * 4);
  const hasAlpha = buffer.channels === 4;
  for (let pixel = 0; pixel < pixels; pixel += 1) {
    const source = pixel * buffer.channels;
    const target = pixel * 4;
    let r = sourceSampleValue(buffer, source);
    let g = sourceSampleValue(buffer, source + 1);
    let b = sourceSampleValue(buffer, source + 2);
    if (encodedSrgb) { r = srgbToLinear(r); g = srgbToLinear(g); b = srgbToLinear(b); }
    [r,g,b] = adjustHighDepthRgb(r,g,b,compiled);
    r *= displayMultiplier; g *= displayMultiplier; b *= displayMultiplier;
    if (mode === 'aces') { r = acesToneMap(r); g = acesToneMap(g); b = acesToneMap(b); }
    else { r = clampPreview01(r); g = clampPreview01(g); b = clampPreview01(b); }
    if (linearPipeline) { r = linearToSrgb(r); g = linearToSrgb(g); b = linearToSrgb(b); }
    rgba[target] = Math.round(clampPreview01(r) * 255);
    rgba[target + 1] = Math.round(clampPreview01(g) * 255);
    rgba[target + 2] = Math.round(clampPreview01(b) * 255);
    rgba[target + 3] = hasAlpha ? Math.round(clampPreview01(sourceSampleValue(buffer, source + 3)) * 255) : 255;
  }
  return rgba;
}

function editableSampleMax(buffer) {
  if (buffer.bitsPerChannel === 8) return 255;
  if (buffer.bitsPerChannel === 16) return 65535;
  return 1;
}

function writeNormalizedSample(buffer, index, value) {
  const normalized = Number.isFinite(Number(value)) ? Number(value) : 0;
  if (buffer.bitsPerChannel === 8) buffer.data[index] = Math.round(clampPreview01(normalized) * 255);
  else if (buffer.bitsPerChannel === 16) buffer.data[index] = Math.round(clampPreview01(normalized) * 65535);
  else buffer.data[index] = normalized;
}

function normalizedSample(buffer, index) {
  return sourceSampleValue(buffer, index);
}

function clonePixelData(data) {
  return new data.constructor(data);
}

export function clonePixelBuffer(buffer) {
  if (!isPixelBuffer(buffer)) throw new TypeError('Ожидался PixelBuffer');
  return createPixelBuffer({
    width:buffer.width,height:buffer.height,model:buffer.model,channels:buffer.channels,bitsPerChannel:buffer.bitsPerChannel,
    colorSpace:buffer.colorSpace,alphaMode:buffer.alphaMode,profileName:buffer.profileName,data:clonePixelData(buffer.data),
  });
}

export function decontaminatePixelBufferEdgeColors(buffer, maskAlpha, {
  radius = 2,
  strength = 0,
} = {}) {
  if (!isPixelBuffer(buffer)) throw new TypeError('Ожидался PixelBuffer');
  if (!(maskAlpha instanceof Uint8Array || maskAlpha instanceof Uint8ClampedArray)) {
    throw new TypeError('Ожидалась 8-bit mask');
  }
  const pixels = buffer.width * buffer.height;
  if (maskAlpha.length < pixels) throw new RangeError('Mask alpha меньше PixelBuffer');
  const output = clonePixelBuffer(buffer);
  const searchRadius = Math.max(0, Math.min(8, Math.round(Number(radius) || 0)));
  const amount = Math.max(0, Math.min(100, Number(strength) || 0)) / 100;
  if (!searchRadius || !amount) return output;

  const colorChannels = buffer.model === 'cmyk' ? 4 : 3;
  const sums = new Float64Array(colorChannels);
  for (let y = 0; y < buffer.height; y += 1) {
    for (let x = 0; x < buffer.width; x += 1) {
      const pixel = y * buffer.width + x;
      const coverage = maskAlpha[pixel];
      if (coverage < 8 || coverage >= 250) continue;

      sums.fill(0);
      let weightSum = 0;
      const minY = Math.max(0, y - searchRadius);
      const maxY = Math.min(buffer.height - 1, y + searchRadius);
      const minX = Math.max(0, x - searchRadius);
      const maxX = Math.min(buffer.width - 1, x + searchRadius);
      for (let sy = minY; sy <= maxY; sy += 1) {
        for (let sx = minX; sx <= maxX; sx += 1) {
          const donorPixel = sy * buffer.width + sx;
          const donorCoverage = maskAlpha[donorPixel];
          if (donorCoverage < 224) continue;
          const dx = sx - x;
          const dy = sy - y;
          const weight = (donorCoverage / 255) / (1 + dx * dx + dy * dy);
          const donorOffset = donorPixel * buffer.channels;
          weightSum += weight;
          for (let channel = 0; channel < colorChannels; channel += 1) {
            sums[channel] += sourceSampleValue(buffer, donorOffset + channel) * weight;
          }
        }
      }
      if (weightSum <= 0) continue;

      const edgeWeight = Math.max(.2, Math.min(1, (255 - coverage) / 127));
      const localAmount = amount * edgeWeight;
      const sourceOffset = pixel * buffer.channels;
      for (let channel = 0; channel < colorChannels; channel += 1) {
        const current = sourceSampleValue(buffer, sourceOffset + channel);
        const donor = sums[channel] / weightSum;
        writeNormalizedSample(output, sourceOffset + channel, current * (1 - localAmount) + donor * localAmount);
      }
    }
  }
  return output;
}

export function pixelBufferWithStraightAlpha(buffer) {
  if (!isPixelBuffer(buffer)) throw new TypeError('Ожидался PixelBuffer');
  const colorChannels=buffer.model==='cmyk'?4:3;
  const alphaChannels=colorChannels+1;
  if(buffer.channels===alphaChannels)return clonePixelBuffer(buffer);
  if(buffer.channels!==colorChannels)throw new Error('PixelBuffer имеет несовместимое число цветовых каналов');
  const Type=expectedArrayConstructor(buffer.bitsPerChannel);
  const output=new Type(buffer.width*buffer.height*alphaChannels);
  const alpha=editableSampleMax(buffer);
  for(let pixel=0;pixel<buffer.width*buffer.height;pixel+=1){
    const source=pixel*colorChannels,target=pixel*alphaChannels;
    for(let channel=0;channel<colorChannels;channel+=1)output[target+channel]=buffer.data[source+channel];
    output[target+colorChannels]=alpha;
  }
  return createPixelBuffer({
    width:buffer.width,height:buffer.height,model:buffer.model,channels:alphaChannels,bitsPerChannel:buffer.bitsPerChannel,
    colorSpace:buffer.colorSpace,alphaMode:'straight',profileName:buffer.profileName,data:output,
  });
}

export const MAX_HIGH_DEPTH_COMPOSITE_BYTES = 256 * 1024 * 1024;
const HIGH_DEPTH_COMPOSITE_BLEND_MODES = new Set(['source-over','multiply','screen','overlay','soft-light','hard-light','darken','lighten','color-dodge','color-burn','difference','exclusion']);

function compositeColorSample(buffer, index, targetLinear) {
  let value = sourceSampleValue(buffer, index);
  const colorSpace = String(buffer.colorSpace || '');
  const sourceLinear = /linear/i.test(colorSpace);
  const sourceSrgb = /srgb/i.test(colorSpace) && !sourceLinear;
  if (targetLinear && sourceSrgb) value = srgbToLinear(value);
  else if (!targetLinear && sourceLinear) value = linearToSrgb(value);
  return Number.isFinite(value) ? value : 0;
}

function compositeBlendChannel(mode, backdrop, source) {
  const cb = Number.isFinite(backdrop) ? backdrop : 0;
  const cs = Number.isFinite(source) ? source : 0;
  if (mode === 'multiply') return cb * cs;
  if (mode === 'screen') return cb + cs - cb * cs;
  if (mode === 'overlay') return cb <= 0.5 ? 2 * cb * cs : 1 - 2 * (1 - cb) * (1 - cs);
  if (mode === 'soft-light') {
    const base=clampPreview01(cb),blend=clampPreview01(cs);
    const d=base<=0.25?((16*base-12)*base+4)*base:Math.sqrt(base);
    return blend<=0.5
      ? base-(1-2*blend)*base*(1-base)
      : base+(2*blend-1)*(d-base);
  }
  if (mode === 'hard-light') {
    const base=clampPreview01(cb),blend=clampPreview01(cs);
    return blend<=0.5?2*base*blend:1-2*(1-base)*(1-blend);
  }
  if (mode === 'darken') return Math.min(cb, cs);
  if (mode === 'lighten') return Math.max(cb, cs);
  // W3C Compositing 10.1.7?8: backdrop extrema take precedence at 0/0.
  if (mode === 'color-dodge') {
    const base = clampPreview01(cb);
    if (base === 0) return 0;
    if (cs >= 1) return 1;
    return Math.min(1, base / Math.max(1e-12, 1 - clampPreview01(cs)));
  }
  if (mode === 'color-burn') {
    const base = clampPreview01(cb);
    if (base === 1) return 1;
    if (cs <= 0) return 0;
    return 1 - Math.min(1, (1 - base) / Math.max(1e-12, clampPreview01(cs)));
  }
  if (mode === 'difference') return Math.abs(clampPreview01(cb)-clampPreview01(cs));
  if (mode === 'exclusion') {
    const base=clampPreview01(cb),blend=clampPreview01(cs);
    return base+blend-2*base*blend;
  }
  return cs;
}

// Native non-separable blend in encoded sRGB16 word space.
// SetLum/SetSat/ClipColor are one luminance-preserving projection:
// Y = (30R + 59G + 11B)/100; scale chroma around Y, limited by gamut.
// Keep integer ratio products exact until the final division. In particular
// exact opaque half words must round upward, not drift below .5 after
// normalization to [0,1] and back. Products stay below 2^53 for Uint16.
function compositeRgb16NonSeparable(mode, source, backdrop, out) {
  const M=65535;
  const lum100=c=>30*c[0]+59*c[1]+11*c[2];
  const target=lum100(mode==='luminosity'?source:backdrop);
  const hueColor=(mode==='luminosity'||mode==='saturation')?backdrop:source;
  const center=lum100(hueColor);
  let num=1,den=1;
  if(mode==='hue'||mode==='saturation'){
    const saturationColor=mode==='hue'?backdrop:source;
    const span=Math.max(...hueColor)-Math.min(...hueColor);
    num=span?Math.max(...saturationColor)-Math.min(...saturationColor):0;
    den=span||1;
  }
  for(let c=0;c<3;c++)out[c]=100*hueColor[c]-center;
  const low=Math.min(...out),high=Math.max(...out);
  if(low<0 && num*(-low)>target*den){num=target;den=-low;}
  if(high>0 && num*high>(100*M-target)*den){num=100*M-target;den=high;}
  for(let c=0;c<3;c++)out[c]=(target*den+out[c]*num)/(100*den);
  return out;
}

// A raster clipping stack modifies the base RGB, never its straight alpha.
// Base mask, opacity and blend are applied once by the parent compositor.
export function compositeNativeRgb16ClippingStack(base, clips) {
  const valid=entry=>{
    const b=entry.buffer;
    return isPixelBuffer(b)&&b.model==='rgb'&&b.bitsPerChannel===16&&
      String(b.colorSpace).toLowerCase()==='srgb'&&[3,4].includes(b.channels)&&
      b.width>0&&b.height>0&&b.data instanceof Uint16Array&&b.data.length===b.width*b.height*b.channels&&
      b.alphaMode===(b.channels===4?'straight':'none')&&
      Number.isSafeInteger(entry.x)&&Number.isSafeInteger(entry.y)&&
      (!entry.maskPixels||((entry.maskPixels instanceof Uint8Array||entry.maskPixels instanceof Uint8ClampedArray)&&entry.maskPixels.length===b.width*b.height*4));
  };
  if(!valid(base)||!clips.every(valid))throw new TypeError('Invalid native RGB16 clipping stack');
  const required=base.buffer.width*base.buffer.height*8;
  if(!Number.isSafeInteger(required)||required>MAX_HIGH_DEPTH_COMPOSITE_BYTES)throw new RangeError('Native RGB16 clipping budget exceeded');
  const out=pixelBufferWithStraightAlpha(base.buffer);
  const M=65535;
  for(const entry of clips){
    const src=entry.buffer, mode=entry.blendMode;
    const nonsep=['color','hue','saturation','luminosity'].includes(mode);
    if(!nonsep&&!HIGH_DEPTH_COMPOSITE_BLEND_MODES.has(mode))throw new TypeError('Unsupported native clipping blend');
    const opacity=clampPreview01(entry.opacity??1);
    const dx=entry.x-base.x,dy=entry.y-base.y;
    const source=[0,0,0],backdrop=[0,0,0],blended=[0,0,0];
    for(let y=Math.max(0,-dy);y<Math.min(src.height,out.height-dy);y++){
      for(let x=Math.max(0,-dx);x<Math.min(src.width,out.width-dx);x++){
        const pixel=y*src.width+x,si=pixel*src.channels,bi=((y+dy)*out.width+x+dx)*4;
        if(!out.data[bi+3])continue;
        const a=(src.channels===4?src.data[si+3]/M:1)*opacity*(entry.maskPixels?entry.maskPixels[pixel*4+3]/255:1);
        if(a<=0)continue;
        if(nonsep){
          for(let c=0;c<3;c++){source[c]=src.data[si+c];backdrop[c]=out.data[bi+c];}
          compositeRgb16NonSeparable(mode,source,backdrop,blended);
        }
        for(let c=0;c<3;c++){
          const b=out.data[bi+c],s=src.data[si+c];
          const v=nonsep?blended[c]:M*compositeBlendChannel(mode,b/M,s/M);
          out.data[bi+c]=Math.round(Math.max(0,Math.min(M,b+(v-b)*a)));
        }
      }
    }
  }
  return out;
}

function compositeBackgroundInto(buffer, background, targetLinear) {
  if (!background) return;
  const descriptor = Array.isArray(background) ? { rgba:background, colorSpace:'srgb' } : background;
  const rgba = Array.isArray(descriptor?.rgba) ? descriptor.rgba : null;
  if (!rgba || rgba.length < 3) throw new TypeError('High-depth composite background требует RGB/RGBA');
  const sourceSpace = String(descriptor.colorSpace || 'srgb');
  const sourceLinear = /linear/i.test(sourceSpace);
  const sourceSrgb = /srgb/i.test(sourceSpace) && !sourceLinear;
  let r = Number(rgba[0]) || 0;
  let g = Number(rgba[1]) || 0;
  let b = Number(rgba[2]) || 0;
  if (targetLinear && sourceSrgb) { r=srgbToLinear(r); g=srgbToLinear(g); b=srgbToLinear(b); }
  else if (!targetLinear && sourceLinear) { r=linearToSrgb(r); g=linearToSrgb(g); b=linearToSrgb(b); }
  const alpha = clampPreview01(rgba.length > 3 ? rgba[3] : 1);
  for (let pixelIndex=0; pixelIndex<buffer.width*buffer.height; pixelIndex+=1) {
    const offset=pixelIndex*4;
    writeNormalizedSample(buffer,offset,r);
    writeNormalizedSample(buffer,offset+1,g);
    writeNormalizedSample(buffer,offset+2,b);
    writeNormalizedSample(buffer,offset+3,alpha);
  }
}

export function compositePixelBufferLayers(width, height, layers = [], {
  bitsPerChannel = 16,
  colorSpace = bitsPerChannel === 32 ? 'linear-rgb-unmanaged' : 'srgb',
  background = null,
  maxBytes = MAX_HIGH_DEPTH_COMPOSITE_BYTES,
} = {}) {
  const w=integer(width,'High-depth composite width');
  const h=integer(height,'High-depth composite height');
  const depth=integer(bitsPerChannel,'High-depth composite bitsPerChannel');
  if (![8,16,32].includes(depth)) throw new TypeError('High-depth composite поддерживает только 8/16/32-bit');
  const sampleCount=w*h*4;
  if (!Number.isSafeInteger(sampleCount)) throw new RangeError('High-depth composite слишком большой для безопасной адресации');
  const requiredBytes=sampleCount*(depth/8);
  const limit=Math.trunc(Number(maxBytes));
  if (!Number.isSafeInteger(limit)||limit<=0) throw new TypeError('High-depth composite maxBytes должен быть положительным целым числом');
  if (requiredBytes>limit) throw new RangeError('High-depth composite требует ' + requiredBytes + ' байт, лимит ' + limit);

  const output=createPixelBuffer({
    width:w,height:h,model:'rgb',channels:4,bitsPerChannel:depth,
    colorSpace:String(colorSpace || (depth===32?'linear-rgb-unmanaged':'srgb')),alphaMode:'straight',
  });
  const targetLinear=/linear/i.test(output.colorSpace || '');
  compositeBackgroundInto(output,background,targetLinear);

  for (const entry of Array.isArray(layers)?layers:[]) {
    const source=entry?.buffer;
    if (!isPixelBuffer(source)||source.model!=='rgb'||![3,4].includes(source.channels)) {
      throw new TypeError('High-depth composite layer требует RGB PixelBuffer');
    }
    const nativeNonSeparable=['color','hue','saturation','luminosity'].includes(entry?.blendMode) && depth===16 && source.bitsPerChannel===16 &&
      String(source.colorSpace).toLowerCase()==='srgb' && String(output.colorSpace).toLowerCase()==='srgb';
    if (!nativeNonSeparable && ['color','hue','saturation','luminosity'].includes(entry?.blendMode)) throw new TypeError((entry.blendMode === 'luminosity' ? 'Luminosity' : entry.blendMode === 'saturation' ? 'Saturation' : entry.blendMode === 'hue' ? 'Hue' : 'Color') + ' blend is not supported by the native pixel compositor');
    const mode=nativeNonSeparable?entry.blendMode:HIGH_DEPTH_COMPOSITE_BLEND_MODES.has(entry?.blendMode)?entry.blendMode:'source-over';
    const sourceRgb=nativeNonSeparable?[0,0,0]:null, backdropRgb=nativeNonSeparable?[0,0,0]:null, blendRgb=nativeNonSeparable?[0,0,0]:null;
    const opacity=clampPreview01(entry?.opacity ?? 1);
    if (opacity<=0) continue;
    const x=Math.trunc(Number(entry?.x)||0);
    const y=Math.trunc(Number(entry?.y)||0);
    const mask=entry?.maskPixels || null;
    if (mask && (!ArrayBuffer.isView(mask) || mask.length < source.width*source.height*4)) {
      throw new RangeError('High-depth composite mask имеет неверный размер');
    }
    const left=Math.max(0,-x),top=Math.max(0,-y);
    const right=Math.min(source.width,w-x),bottom=Math.min(source.height,h-y);
    if (left>=right||top>=bottom) continue;

    for (let sy=top; sy<bottom; sy+=1) {
      const dy=y+sy;
      for (let sx=left; sx<right; sx+=1) {
        const dx=x+sx;
        const sourcePixel=sy*source.width+sx;
        const sourceOffset=sourcePixel*source.channels;
        const targetOffset=(dy*w+dx)*4;
        const sourceAlpha=clampPreview01((source.channels===4?sourceSampleValue(source,sourceOffset+3):1)*opacity*(mask?clampPreview01(Number(mask[sourcePixel*4+3]??255)/255):1));
        if (sourceAlpha<=0) continue;
        const backdropAlpha=clampPreview01(normalizedSample(output,targetOffset+3));
        const outputAlpha=sourceAlpha+backdropAlpha*(1-sourceAlpha);
        if (outputAlpha<=0) continue;

        if(nativeNonSeparable){
          for(let c=0;c<3;c++){
            sourceRgb[c]=source.data[sourceOffset+c];
            backdropRgb[c]=output.data[targetOffset+c];
          }
          compositeRgb16NonSeparable(mode,sourceRgb,backdropRgb,blendRgb);
        }
        for (let channel=0; channel<3; channel+=1) {
          const sourceColor=nativeNonSeparable?sourceRgb[channel]:compositeColorSample(source,sourceOffset+channel,targetLinear);
          const backdropColor=nativeNonSeparable?backdropRgb[channel]:normalizedSample(output,targetOffset+channel);
          const blended=nativeNonSeparable?blendRgb[channel]:compositeBlendChannel(mode,backdropColor,sourceColor);
          const premultiplied=
            sourceAlpha*((1-backdropAlpha)*sourceColor+backdropAlpha*blended)
            + backdropAlpha*(1-sourceAlpha)*backdropColor;
          if(nativeNonSeparable)output.data[targetOffset+channel]=Math.round(Math.max(0,Math.min(65535,premultiplied/outputAlpha)));
          else writeNormalizedSample(output,targetOffset+channel,premultiplied/outputAlpha);
        }
        writeNormalizedSample(output,targetOffset+3,outputAlpha);
      }
    }
  }
  return output;
}


export function compositeCmykPixelBufferLayers(width, height, layers = [], {
  bitsPerChannel = 16,
  colorSpace = 'device-cmyk',
  background = null,
  maxBytes = MAX_HIGH_DEPTH_COMPOSITE_BYTES,
} = {}) {
  const w=integer(width,'CMYK composite width');
  const h=integer(height,'CMYK composite height');
  const depth=integer(bitsPerChannel,'CMYK composite bitsPerChannel');
  if(![8,16,32].includes(depth))throw new TypeError('CMYK composite поддерживает только 8/16/32-bit');
  const sampleCount=w*h*5;
  if(!Number.isSafeInteger(sampleCount))throw new RangeError('CMYK composite слишком большой для безопасной адресации');
  const requiredBytes=sampleCount*(depth/8);
  const limit=Math.trunc(Number(maxBytes));
  if(!Number.isSafeInteger(limit)||limit<=0)throw new TypeError('CMYK composite maxBytes должен быть положительным целым числом');
  if(requiredBytes>limit)throw new RangeError('CMYK composite требует '+requiredBytes+' байт, лимит '+limit);

  const output=createPixelBuffer({
    width:w,height:h,model:'cmyk',channels:5,bitsPerChannel:depth,
    colorSpace:String(colorSpace||'device-cmyk'),alphaMode:'straight',
  });
  if(background){
    const descriptor=Array.isArray(background)?{cmyk:background,alpha:1}:background;
    const values=Array.isArray(descriptor?.cmyk)?descriptor.cmyk:null;
    if(!values||values.length<4)throw new TypeError('CMYK composite background требует CMYK values');
    const alpha=clampPreview01(descriptor.alpha??1);
    for(let pixel=0;pixel<w*h;pixel+=1){
      const offset=pixel*5;
      for(let channel=0;channel<4;channel+=1)writeNormalizedSample(output,offset+channel,clampPreview01(values[channel]));
      writeNormalizedSample(output,offset+4,alpha);
    }
  }

  for(const entry of Array.isArray(layers)?layers:[]){
    const source=entry?.buffer;
    if(!isPixelBuffer(source)||source.model!=='cmyk'||![4,5].includes(source.channels)){
      throw new TypeError('CMYK composite layer требует CMYK PixelBuffer');
    }
    if (entry?.blendMode === 'color' || entry?.blendMode === 'hue' || entry?.blendMode === 'saturation' || entry?.blendMode === 'luminosity') throw new TypeError((entry.blendMode === 'luminosity' ? 'Luminosity' : entry.blendMode === 'saturation' ? 'Saturation' : entry.blendMode === 'hue' ? 'Hue' : 'Color') + ' blend is not supported by the native pixel compositor');
    const mode=HIGH_DEPTH_COMPOSITE_BLEND_MODES.has(entry?.blendMode)?entry.blendMode:'source-over';
    const opacity=clampPreview01(entry?.opacity??1);
    if(opacity<=0)continue;
    const x=Math.trunc(Number(entry?.x)||0),y=Math.trunc(Number(entry?.y)||0);
    const mask=entry?.maskPixels||null;
    if(mask&&(!ArrayBuffer.isView(mask)||mask.length<source.width*source.height*4)){
      throw new RangeError('CMYK composite mask имеет неверный размер');
    }
    const left=Math.max(0,-x),top=Math.max(0,-y);
    const right=Math.min(source.width,w-x),bottom=Math.min(source.height,h-y);
    if(left>=right||top>=bottom)continue;
    for(let sy=top;sy<bottom;sy+=1){
      const dy=y+sy;
      for(let sx=left;sx<right;sx+=1){
        const dx=x+sx;
        const sourcePixel=sy*source.width+sx;
        const sourceOffset=sourcePixel*source.channels;
        const targetOffset=(dy*w+dx)*5;
        const maskAlpha=mask?clampPreview01(Number(mask[sourcePixel*4+3]??255)/255):1;
        const sourceAlpha=clampPreview01((source.channels===5?sourceSampleValue(source,sourceOffset+4):1)*opacity*maskAlpha);
        if(sourceAlpha<=0)continue;
        const backdropAlpha=clampPreview01(normalizedSample(output,targetOffset+4));
        const outputAlpha=sourceAlpha+backdropAlpha*(1-sourceAlpha);
        if(outputAlpha<=0)continue;
        const destFactor=backdropAlpha*(1-sourceAlpha);
        for(let channel=0;channel<4;channel+=1){
          const sourceInk=clampPreview01(sourceSampleValue(source,sourceOffset+channel));
          const backdropInk=clampPreview01(normalizedSample(output,targetOffset+channel));
          const blendedInk=compositeBlendChannel(mode,backdropInk,sourceInk);
          const premultiplied=sourceAlpha*((1-backdropAlpha)*sourceInk+backdropAlpha*blendedInk)+destFactor*backdropInk;
          writeNormalizedSample(output,targetOffset+channel,premultiplied/outputAlpha);
        }
        writeNormalizedSample(output,targetOffset+4,outputAlpha);
      }
    }
  }
  return output;
}

function uiSrgbRgbForBuffer(buffer, rgb8) {
  if (!Array.isArray(rgb8) || rgb8.length < 3) throw new TypeError('Для high-depth editing нужен RGB-цвет');
  const encoded = rgb8.slice(0,3).map(value=>clampPreview01((Number(value)||0)/255));
  if (/linear/i.test(buffer.colorSpace || '')) return encoded.map(srgbToLinear);
  return encoded;
}

function highDepthBrushFalloff(distance, radius) {
  const normalized = clampPreview01(distance / Math.max(radius, 0.001));
  if (normalized <= 0.55) return 1;
  const edge = (normalized - 0.55) / 0.45;
  return 1 - edge * edge * (3 - 2 * edge);
}

function blendPixelBufferSourceOver(buffer, offset, color, opacity) {
  const sourceAlpha=clampPreview01(opacity);
  if(sourceAlpha<=0)return;
  const hasAlpha=buffer.channels===4;
  const destAlpha=hasAlpha?clampPreview01(normalizedSample(buffer,offset+3)):1;
  const outAlpha=sourceAlpha+destAlpha*(1-sourceAlpha);
  if(outAlpha<=0){
    for(let channel=0;channel<buffer.channels;channel+=1)writeNormalizedSample(buffer,offset+channel,0);
    return;
  }
  const destFactor=destAlpha*(1-sourceAlpha);
  for(let channel=0;channel<3;channel+=1){
    const dest=normalizedSample(buffer,offset+channel);
    writeNormalizedSample(buffer,offset+channel,(color[channel]*sourceAlpha+dest*destFactor)/outAlpha);
  }
  if(hasAlpha)writeNormalizedSample(buffer,offset+3,outAlpha);
}


function validateCmykEditBuffer(buffer,label='CMYK PixelBuffer') {
  if(!isPixelBuffer(buffer)||buffer.model!=='cmyk'||![4,5].includes(buffer.channels))throw new TypeError(label+': нужен CMYK PixelBuffer');
}

function cmykInkColor(values) {
  if(!Array.isArray(values)||values.length<4)throw new TypeError('Нужен CMYK-цвет [C,M,Y,K]');
  return values.slice(0,4).map(clampPreview01);
}

function cmykAlphaIndex(buffer) {
  return buffer.channels===5?4:-1;
}

function blendCmykSourceOver(buffer,offset,color,opacity,sourceCoverage=1) {
  const sourceAlpha=clampPreview01(opacity)*clampPreview01(sourceCoverage);
  if(sourceAlpha<=0)return;
  const alphaIndex=cmykAlphaIndex(buffer);
  const destAlpha=alphaIndex>=0?clampPreview01(normalizedSample(buffer,offset+alphaIndex)):1;
  const outAlpha=sourceAlpha+destAlpha*(1-sourceAlpha);
  if(outAlpha<=0){
    for(let channel=0;channel<buffer.channels;channel+=1)writeNormalizedSample(buffer,offset+channel,0);
    return;
  }
  const destFactor=destAlpha*(1-sourceAlpha);
  for(let channel=0;channel<4;channel+=1){
    const dest=clampPreview01(normalizedSample(buffer,offset+channel));
    writeNormalizedSample(buffer,offset+channel,(color[channel]*sourceAlpha+dest*destFactor)/outAlpha);
  }
  if(alphaIndex>=0)writeNormalizedSample(buffer,offset+alphaIndex,outAlpha);
}

export function applyCmykPixelBufferBrushDab(buffer,centerX,centerY,radius,cmyk,{opacity=1,erase=false,isAllowed=null}={}) {
  validateCmykEditBuffer(buffer,'CMYK brush');
  if(erase&&buffer.channels!==5)throw new Error('Для CMYK eraser требуется alpha channel');
  const brushRadius=Math.max(.5,Number(radius)||.5);
  const strength=clampPreview01(opacity);
  if(strength<=0)return 0;
  const color=erase?null:cmykInkColor(cmyk);
  const left=Math.max(0,Math.floor(centerX-brushRadius)),right=Math.min(buffer.width-1,Math.ceil(centerX+brushRadius));
  const top=Math.max(0,Math.floor(centerY-brushRadius)),bottom=Math.min(buffer.height-1,Math.ceil(centerY+brushRadius));
  let changed=0;
  for(let y=top;y<=bottom;y+=1)for(let x=left;x<=right;x+=1){
    if(isAllowed&&!isAllowed(x,y))continue;
    const distance=Math.hypot(x+.5-centerX,y+.5-centerY);
    if(distance>brushRadius)continue;
    const local=strength*highDepthBrushFalloff(distance,brushRadius);
    if(local<=0)continue;
    const offset=(y*buffer.width+x)*buffer.channels;
    if(erase){
      const alpha=clampPreview01(normalizedSample(buffer,offset+4));
      const next=alpha*(1-local);
      if(Math.abs(next-alpha)<1e-12)continue;
      writeNormalizedSample(buffer,offset+4,next);
    }else blendCmykSourceOver(buffer,offset,color,local);
    changed+=1;
  }
  return changed;
}

export function applyCmykPixelBufferStrokeSegment(buffer,from,to,radius,cmyk,options={}) {
  const distance=Math.hypot(to.x-from.x,to.y-from.y);
  const spacing=Math.max(.75,Math.max(1,Number(radius)||1)*.35);
  const steps=Math.max(1,Math.ceil(distance/spacing));
  let changed=0;
  for(let index=1;index<=steps;index+=1){
    const t=index/steps;
    changed+=applyCmykPixelBufferBrushDab(buffer,from.x+(to.x-from.x)*t,from.y+(to.y-from.y)*t,radius,cmyk,options);
  }
  return changed;
}

function cmykPixelAlpha01(buffer,offset) {
  return buffer.channels===5?clampPreview01(normalizedSample(buffer,offset+4)):1;
}

function sampleCmykBilinear(buffer,x,y) {
  if(x<0||y<0||x>buffer.width-1||y>buffer.height-1)return null;
  const x0=Math.floor(x),y0=Math.floor(y),x1=Math.min(buffer.width-1,x0+1),y1=Math.min(buffer.height-1,y0+1);
  const tx=x-x0,ty=y-y0;
  const weights=[[(1-tx)*(1-ty),x0,y0],[tx*(1-ty),x1,y0],[(1-tx)*ty,x0,y1],[tx*ty,x1,y1]];
  const ink=[0,0,0,0];let alpha=0;
  for(const [weight,sx,sy] of weights){
    if(weight<=0)continue;
    const offset=(sy*buffer.width+sx)*buffer.channels;
    const a=cmykPixelAlpha01(buffer,offset);
    for(let channel=0;channel<4;channel+=1)ink[channel]+=clampPreview01(normalizedSample(buffer,offset+channel))*weight;
    alpha+=a*weight;
  }
  return{ink,alpha};
}

function cmykNeighborhoodMean(buffer,centerX,centerY,radius=3) {
  const r=Math.max(1,Math.min(12,Math.trunc(radius)||3));
  const left=Math.max(0,Math.floor(centerX)-r),right=Math.min(buffer.width-1,Math.floor(centerX)+r);
  const top=Math.max(0,Math.floor(centerY)-r),bottom=Math.min(buffer.height-1,Math.floor(centerY)+r);
  const sum=[0,0,0,0];let weight=0;
  for(let y=top;y<=bottom;y+=1)for(let x=left;x<=right;x+=1){
    const offset=(y*buffer.width+x)*buffer.channels;
    const alpha=cmykPixelAlpha01(buffer,offset);
    if(alpha<=0)continue;
    for(let channel=0;channel<4;channel+=1)sum[channel]+=clampPreview01(normalizedSample(buffer,offset+channel))*alpha;
    weight+=alpha;
  }
  return weight>1e-9?sum.map(value=>value/weight):[0,0,0,0];
}

export function applyCmykPixelBufferToneDab(buffer,centerX,centerY,radius,amount,{brighten=true,isAllowed=null,strokeCoverage=null,originX=0,originY=0}={}) {
  validateCmykEditBuffer(buffer,'CMYK tone brush');
  const brushRadius=Math.max(.5,Number(radius)||.5),strength=clampPreview01(amount);
  if(strength<=0)return 0;
  const left=Math.max(0,Math.floor(centerX-brushRadius)),right=Math.min(buffer.width-1,Math.ceil(centerX+brushRadius));
  const top=Math.max(0,Math.floor(centerY-brushRadius)),bottom=Math.min(buffer.height-1,Math.ceil(centerY+brushRadius));
  let changed=0;
  for(let y=top;y<=bottom;y+=1)for(let x=left;x<=right;x+=1){
    if(isAllowed&&!isAllowed(x,y))continue;
    const distance=Math.hypot(x+.5-centerX,y+.5-centerY);
    if(distance>brushRadius)continue;
    const offset=(y*buffer.width+x)*buffer.channels;
    if(cmykPixelAlpha01(buffer,offset)<=0)continue;
    const increment=retouchStrokeIncrement(strokeCoverage,x+originX,y+originY,strength*highDepthBrushFalloff(distance,brushRadius));
    if(increment<=0)continue;
    const factor=2**(-increment);
    let pixelChanged=false;
    if(brighten){
      for(let channel=0;channel<4;channel+=1){
        const current=clampPreview01(normalizedSample(buffer,offset+channel));
        const next=current*factor;
        if(Math.abs(next-current)>1e-12){writeNormalizedSample(buffer,offset+channel,next);pixelChanged=true;}
      }
    }else{
      const current=clampPreview01(normalizedSample(buffer,offset+3));
      const next=1-(1-current)*factor;
      if(Math.abs(next-current)>1e-12){writeNormalizedSample(buffer,offset+3,next);pixelChanged=true;}
    }
    if(pixelChanged)changed+=1;
  }
  return changed;
}

export function applyCmykPixelBufferBlurDab(buffer,centerX,centerY,radius,amount,{sampleRadius=3,isAllowed=null,strokeCoverage=null,originX=0,originY=0}={}) {
  validateCmykEditBuffer(buffer,'CMYK blur');
  const brushRadius=Math.max(.5,Number(radius)||.5),strength=clampPreview01(amount);
  const kernel=Math.max(1,Math.min(8,Math.trunc(sampleRadius)||3));
  if(strength<=0)return 0;
  const left=Math.max(0,Math.floor(centerX-brushRadius)),right=Math.min(buffer.width-1,Math.ceil(centerX+brushRadius));
  const top=Math.max(0,Math.floor(centerY-brushRadius)),bottom=Math.min(buffer.height-1,Math.ceil(centerY+brushRadius));
  const pending=[];
  for(let y=top;y<=bottom;y+=1)for(let x=left;x<=right;x+=1){
    if(isAllowed&&!isAllowed(x,y))continue;
    const distance=Math.hypot(x+.5-centerX,y+.5-centerY);
    if(distance>brushRadius)continue;
    const offset=(y*buffer.width+x)*buffer.channels;
    if(cmykPixelAlpha01(buffer,offset)<=0)continue;
    const increment=retouchStrokeIncrement(strokeCoverage,x+originX,y+originY,strength*highDepthBrushFalloff(distance,brushRadius));
    if(increment<=0)continue;
    const sum=[0,0,0,0];let weight=0;
    for(let sy=Math.max(0,y-kernel);sy<=Math.min(buffer.height-1,y+kernel);sy+=1)for(let sx=Math.max(0,x-kernel);sx<=Math.min(buffer.width-1,x+kernel);sx+=1){
      const source=(sy*buffer.width+sx)*buffer.channels;
      const alpha=cmykPixelAlpha01(buffer,source);
      if(alpha<=0)continue;
      for(let channel=0;channel<4;channel+=1)sum[channel]+=clampPreview01(normalizedSample(buffer,source+channel))*alpha;
      weight+=alpha;
    }
    if(weight<=1e-9)continue;
    pending.push({offset,ink:sum.map((value,channel)=> {
      const blurred=value/weight,dest=clampPreview01(normalizedSample(buffer,offset+channel));
      return dest*(1-increment)+blurred*increment;
    })});
  }
  for(const item of pending)for(let channel=0;channel<4;channel+=1)writeNormalizedSample(buffer,item.offset+channel,item.ink[channel]);
  return pending.length;
}

export function applyCmykPixelBufferCloneDab(buffer,snapshot,centerX,centerY,radius,sourceOffset,{opacity=1,healing=false,isAllowed=null}={}) {
  validateCmykEditBuffer(buffer,'CMYK clone target');
  validateCmykEditBuffer(snapshot,'CMYK clone source');
  if(!buffersMatchForRetouch(buffer,snapshot))throw new TypeError('CMYK clone source должен совпадать с target PixelBuffer');
  const brushRadius=Math.max(.5,Number(radius)||.5);
  const strength=clampPreview01(opacity)*(healing?.68:1);
  if(strength<=0)return 0;
  const offsetX=Number(sourceOffset?.x)||0,offsetY=Number(sourceOffset?.y)||0;
  let gain=null;
  if(healing){
    const localRadius=Math.max(2,Math.min(8,brushRadius*.25));
    const sourceMean=cmykNeighborhoodMean(snapshot,centerX+offsetX,centerY+offsetY,localRadius);
    const targetMean=cmykNeighborhoodMean(snapshot,centerX,centerY,localRadius);
    gain=sourceMean.map((value,index)=>Math.max(.25,Math.min(4,(targetMean[index]+1e-6)/(value+1e-6))));
  }
  const left=Math.max(0,Math.floor(centerX-brushRadius)),right=Math.min(buffer.width-1,Math.ceil(centerX+brushRadius));
  const top=Math.max(0,Math.floor(centerY-brushRadius)),bottom=Math.min(buffer.height-1,Math.ceil(centerY+brushRadius));
  const pending=[];
  for(let y=top;y<=bottom;y+=1)for(let x=left;x<=right;x+=1){
    if(isAllowed&&!isAllowed(x,y))continue;
    const distance=Math.hypot(x+.5-centerX,y+.5-centerY);
    if(distance>brushRadius)continue;
    const sampled=sampleCmykBilinear(snapshot,x+offsetX,y+offsetY);
    if(!sampled||sampled.alpha<=0)continue;
    const local=strength*highDepthBrushFalloff(distance,brushRadius);
    if(local<=0)continue;
    const ink=gain?sampled.ink.map((value,index)=>clampPreview01(value*gain[index])):sampled.ink;
    pending.push({offset:(y*buffer.width+x)*buffer.channels,ink,alpha:sampled.alpha,local});
  }
  for(const item of pending)blendCmykSourceOver(buffer,item.offset,item.ink,item.local,item.alpha);
  return pending.length;
}

export function applyCmykPixelBufferSmudgeDab(buffer,from,to,radius,amount,{isAllowed=null}={}) {
  validateCmykEditBuffer(buffer,'CMYK smudge');
  const brushRadius=Math.max(.5,Number(radius)||.5),strength=clampPreview01(amount);
  if(strength<=0)return 0;
  const dx=Number(from?.x)-Number(to?.x),dy=Number(from?.y)-Number(to?.y);
  if(!Number.isFinite(dx)||!Number.isFinite(dy))return 0;
  const left=Math.max(0,Math.floor(to.x-brushRadius)),right=Math.min(buffer.width-1,Math.ceil(to.x+brushRadius));
  const top=Math.max(0,Math.floor(to.y-brushRadius)),bottom=Math.min(buffer.height-1,Math.ceil(to.y+brushRadius));
  const pending=[];
  for(let y=top;y<=bottom;y+=1)for(let x=left;x<=right;x+=1){
    if(isAllowed&&!isAllowed(x,y))continue;
    const distance=Math.hypot(x+.5-to.x,y+.5-to.y);
    if(distance>brushRadius)continue;
    const sampled=sampleCmykBilinear(buffer,x+dx,y+dy);
    if(!sampled||sampled.alpha<=0)continue;
    const local=strength*highDepthBrushFalloff(distance,brushRadius);
    if(local<=0)continue;
    pending.push({offset:(y*buffer.width+x)*buffer.channels,ink:sampled.ink,alpha:sampled.alpha,local});
  }
  for(const item of pending)blendCmykSourceOver(buffer,item.offset,item.ink,item.local,item.alpha);
  return pending.length;
}

export function applyPixelBufferBrushDab(buffer, centerX, centerY, radius, rgb8, { opacity=1, erase=false, isAllowed=null } = {}) {
  if (!isPixelBuffer(buffer) || buffer.model !== 'rgb' || ![3,4].includes(buffer.channels)) throw new TypeError('Нужен RGB PixelBuffer');
  if (erase && buffer.channels !== 4) throw new Error('Для high-depth eraser требуется alpha channel');
  const brushRadius=Math.max(0.5,Number(radius)||0.5);
  const strength=clampPreview01(opacity);
  if(strength<=0)return 0;
  const color=erase?null:uiSrgbRgbForBuffer(buffer,rgb8);
  const left=Math.max(0,Math.floor(centerX-brushRadius)),right=Math.min(buffer.width-1,Math.ceil(centerX+brushRadius));
  const top=Math.max(0,Math.floor(centerY-brushRadius)),bottom=Math.min(buffer.height-1,Math.ceil(centerY+brushRadius));
  let changed=0;
  for(let y=top;y<=bottom;y+=1){
    for(let x=left;x<=right;x+=1){
      if(isAllowed&&!isAllowed(x,y))continue;
      const distance=Math.hypot(x+.5-centerX,y+.5-centerY);
      if(distance>brushRadius)continue;
      const local=strength*highDepthBrushFalloff(distance,brushRadius);
      if(local<=0)continue;
      const offset=(y*buffer.width+x)*buffer.channels;
      if(erase){
        const alpha=clampPreview01(normalizedSample(buffer,offset+3));
        const next=alpha*(1-local);
        if(Math.abs(next-alpha)<1e-12)continue;
        writeNormalizedSample(buffer,offset+3,next);
      }else blendPixelBufferSourceOver(buffer,offset,color,local);
      changed+=1;
    }
  }
  return changed;
}

export function applyPixelBufferStrokeSegment(buffer, from, to, radius, rgb8, options = {}) {
  const distance=Math.hypot(to.x-from.x,to.y-from.y);
  const spacing=Math.max(0.75,Math.max(1,Number(radius)||1)*0.35);
  const steps=Math.max(1,Math.ceil(distance/spacing));
  let changed=0;
  for(let index=1;index<=steps;index+=1){
    const t=index/steps;
    changed+=applyPixelBufferBrushDab(buffer,from.x+(to.x-from.x)*t,from.y+(to.y-from.y)*t,radius,rgb8,options);
  }
  return changed;
}

function retouchStrokeIncrement(coverage, x, y, localStrength) {
  if (!coverage) return localStrength;
  const tileX=Math.floor(x/128),tileY=Math.floor(y/128);
  const tileKey=tileY*Math.ceil(Math.max(1,Number(coverage.width)||1)/128)+tileX;
  let tile=coverage.tiles.get(tileKey);
  if(!tile){tile=new Uint8Array(128*128);coverage.tiles.set(tileKey,tile);}
  const index=(y%128)*128+x%128;
  const previous=tile[index];
  const next=Math.max(previous,Math.round(clampPreview01(localStrength)*255));
  if(next===previous)return 0;
  tile[index]=next;
  return (next-previous)/(255-previous);
}

function retouchEncodedSrgb(buffer) {
  return /srgb/i.test(buffer.colorSpace || '') && !/linear/i.test(buffer.colorSpace || '');
}

function retouchReadRgb(buffer, offset) {
  let r=normalizedSample(buffer,offset),g=normalizedSample(buffer,offset+1),b=normalizedSample(buffer,offset+2);
  if(retouchEncodedSrgb(buffer)){r=srgbToLinear(r);g=srgbToLinear(g);b=srgbToLinear(b);}
  return [r,g,b];
}

function retouchWriteRgb(buffer, offset, rgb) {
  let [r,g,b]=rgb;
  if(retouchEncodedSrgb(buffer)){r=linearToSrgb(r);g=linearToSrgb(g);b=linearToSrgb(b);}
  writeNormalizedSample(buffer,offset,r);
  writeNormalizedSample(buffer,offset+1,g);
  writeNormalizedSample(buffer,offset+2,b);
}

function validateRgbRetouchBuffer(buffer,label='PixelBuffer') {
  if(!isPixelBuffer(buffer)||buffer.model!=='rgb'||![3,4].includes(buffer.channels))throw new TypeError(label+': нужен RGB PixelBuffer');
}

function buffersMatchForRetouch(buffer,source) {
  return isPixelBuffer(source)&&source.model===buffer.model&&source.width===buffer.width&&source.height===buffer.height&&
    source.channels===buffer.channels&&source.bitsPerChannel===buffer.bitsPerChannel;
}

function pixelAlpha01(buffer,offset) {
  return buffer.channels===4?clampPreview01(normalizedSample(buffer,offset+3)):1;
}

function blendRetouchRgb(buffer,offset,rgb,opacity,sourceAlpha=1) {
  const amount=clampPreview01(opacity)*clampPreview01(sourceAlpha);
  if(amount<=0)return;
  const dest=retouchReadRgb(buffer,offset);
  const alpha=pixelAlpha01(buffer,offset);
  const outAlpha=amount+alpha*(1-amount);
  const factor=alpha*(1-amount);
  const out=outAlpha>1e-12
    ? [(rgb[0]*amount+dest[0]*factor)/outAlpha,(rgb[1]*amount+dest[1]*factor)/outAlpha,(rgb[2]*amount+dest[2]*factor)/outAlpha]
    : [0,0,0];
  retouchWriteRgb(buffer,offset,out);
  if(buffer.channels===4)writeNormalizedSample(buffer,offset+3,outAlpha);
}

function sampleRetouchBilinear(buffer,x,y) {
  if(x<0||y<0||x>buffer.width-1||y>buffer.height-1)return null;
  const x0=Math.floor(x),y0=Math.floor(y),x1=Math.min(buffer.width-1,x0+1),y1=Math.min(buffer.height-1,y0+1);
  const tx=x-x0,ty=y-y0;
  const weights=[[(1-tx)*(1-ty),x0,y0],[tx*(1-ty),x1,y0],[(1-tx)*ty,x0,y1],[tx*ty,x1,y1]];
  const rgb=[0,0,0];let alpha=0;
  for(const [weight,sx,sy] of weights){
    if(weight<=0)continue;
    const offset=(sy*buffer.width+sx)*buffer.channels;
    const a=pixelAlpha01(buffer,offset);
    const c=retouchReadRgb(buffer,offset);
    rgb[0]+=c[0]*weight;rgb[1]+=c[1]*weight;rgb[2]+=c[2]*weight;alpha+=a*weight;
  }
  return {rgb,alpha};
}

function retouchNeighborhoodMean(buffer,centerX,centerY,radius=3) {
  const r=Math.max(1,Math.min(12,Math.trunc(radius)||3));
  const left=Math.max(0,Math.floor(centerX)-r),right=Math.min(buffer.width-1,Math.floor(centerX)+r);
  const top=Math.max(0,Math.floor(centerY)-r),bottom=Math.min(buffer.height-1,Math.floor(centerY)+r);
  const sum=[0,0,0];let weight=0;
  for(let y=top;y<=bottom;y+=1)for(let x=left;x<=right;x+=1){
    const offset=(y*buffer.width+x)*buffer.channels;
    const alpha=pixelAlpha01(buffer,offset);
    if(alpha<=0)continue;
    const rgb=retouchReadRgb(buffer,offset);
    sum[0]+=rgb[0]*alpha;sum[1]+=rgb[1]*alpha;sum[2]+=rgb[2]*alpha;weight+=alpha;
  }
  return weight>1e-9?sum.map(value=>value/weight):[0,0,0];
}

export function applyPixelBufferToneDab(buffer, centerX, centerY, radius, amount, { brighten=true, isAllowed=null, strokeCoverage=null, originX=0, originY=0 } = {}) {
  validateRgbRetouchBuffer(buffer,'High-depth tone brush');
  const brushRadius=Math.max(.5,Number(radius)||.5);
  const strength=clampPreview01(amount);
  if(strength<=0)return 0;
  const left=Math.max(0,Math.floor(centerX-brushRadius)),right=Math.min(buffer.width-1,Math.ceil(centerX+brushRadius));
  const top=Math.max(0,Math.floor(centerY-brushRadius)),bottom=Math.min(buffer.height-1,Math.ceil(centerY+brushRadius));
  let changed=0;
  for(let y=top;y<=bottom;y+=1)for(let x=left;x<=right;x+=1){
    if(isAllowed&&!isAllowed(x,y))continue;
    const distance=Math.hypot(x+.5-centerX,y+.5-centerY);
    if(distance>brushRadius)continue;
    const offset=(y*buffer.width+x)*buffer.channels;
    if(pixelAlpha01(buffer,offset)<=0)continue;
    const local=strength*highDepthBrushFalloff(distance,brushRadius);
    const increment=retouchStrokeIncrement(strokeCoverage,x+originX,y+originY,local);
    if(increment<=0)continue;
    const factor=2**(brighten?increment:-increment);
    const rgb=retouchReadRgb(buffer,offset).map(value=>value*factor);
    retouchWriteRgb(buffer,offset,rgb);
    changed+=1;
  }
  return changed;
}

export function applyPixelBufferBlurDab(buffer, centerX, centerY, radius, amount, { sampleRadius=3, isAllowed=null, strokeCoverage=null, originX=0, originY=0 } = {}) {
  validateRgbRetouchBuffer(buffer,'High-depth blur brush');
  const brushRadius=Math.max(.5,Number(radius)||.5);
  const strength=clampPreview01(amount);
  const kernel=Math.max(1,Math.min(8,Math.trunc(sampleRadius)||3));
  if(strength<=0)return 0;
  const left=Math.max(0,Math.floor(centerX-brushRadius)),right=Math.min(buffer.width-1,Math.ceil(centerX+brushRadius));
  const top=Math.max(0,Math.floor(centerY-brushRadius)),bottom=Math.min(buffer.height-1,Math.ceil(centerY+brushRadius));
  const pending=[];
  for(let y=top;y<=bottom;y+=1)for(let x=left;x<=right;x+=1){
    if(isAllowed&&!isAllowed(x,y))continue;
    const distance=Math.hypot(x+.5-centerX,y+.5-centerY);
    if(distance>brushRadius)continue;
    const offset=(y*buffer.width+x)*buffer.channels;
    if(pixelAlpha01(buffer,offset)<=0)continue;
    const local=strength*highDepthBrushFalloff(distance,brushRadius);
    const increment=retouchStrokeIncrement(strokeCoverage,x+originX,y+originY,local);
    if(increment<=0)continue;
    const sum=[0,0,0];let weight=0;
    for(let sy=Math.max(0,y-kernel);sy<=Math.min(buffer.height-1,y+kernel);sy+=1){
      for(let sx=Math.max(0,x-kernel);sx<=Math.min(buffer.width-1,x+kernel);sx+=1){
        const source=(sy*buffer.width+sx)*buffer.channels;
        const alpha=pixelAlpha01(buffer,source);
        if(alpha<=0)continue;
        const rgb=retouchReadRgb(buffer,source);
        sum[0]+=rgb[0]*alpha;sum[1]+=rgb[1]*alpha;sum[2]+=rgb[2]*alpha;weight+=alpha;
      }
    }
    if(weight<=1e-9)continue;
    const blurred=sum.map(value=>value/weight);
    const dest=retouchReadRgb(buffer,offset);
    pending.push({offset,rgb:dest.map((value,channel)=>value*(1-increment)+blurred[channel]*increment)});
  }
  for(const item of pending)retouchWriteRgb(buffer,item.offset,item.rgb);
  return pending.length;
}

export function applyPixelBufferCloneDab(buffer, snapshot, centerX, centerY, radius, sourceOffset, { opacity=1, healing=false, isAllowed=null } = {}) {
  validateRgbRetouchBuffer(buffer,'High-depth clone target');
  if(!buffersMatchForRetouch(buffer,snapshot))throw new TypeError('High-depth clone source должен совпадать с target PixelBuffer');
  const brushRadius=Math.max(.5,Number(radius)||.5);
  const strength=clampPreview01(opacity)*(healing?.68:1);
  if(strength<=0)return 0;
  const offsetX=Number(sourceOffset?.x)||0,offsetY=Number(sourceOffset?.y)||0;
  let gain=null;
  if(healing){
    const localRadius=Math.max(2,Math.min(8,brushRadius*.25));
    const sourceMean=retouchNeighborhoodMean(snapshot,centerX+offsetX,centerY+offsetY,localRadius);
    const targetMean=retouchNeighborhoodMean(snapshot,centerX,centerY,localRadius);
    gain=sourceMean.map((value,index)=>Math.max(.25,Math.min(4,(targetMean[index]+1e-6)/(value+1e-6))));
  }
  const left=Math.max(0,Math.floor(centerX-brushRadius)),right=Math.min(buffer.width-1,Math.ceil(centerX+brushRadius));
  const top=Math.max(0,Math.floor(centerY-brushRadius)),bottom=Math.min(buffer.height-1,Math.ceil(centerY+brushRadius));
  const pending=[];
  for(let y=top;y<=bottom;y+=1)for(let x=left;x<=right;x+=1){
    if(isAllowed&&!isAllowed(x,y))continue;
    const distance=Math.hypot(x+.5-centerX,y+.5-centerY);
    if(distance>brushRadius)continue;
    const sampled=sampleRetouchBilinear(snapshot,x+offsetX,y+offsetY);
    if(!sampled||sampled.alpha<=0)continue;
    const local=strength*highDepthBrushFalloff(distance,brushRadius);
    if(local<=0)continue;
    const rgb=gain?sampled.rgb.map((value,index)=>value*gain[index]):sampled.rgb;
    pending.push({offset:(y*buffer.width+x)*buffer.channels,rgb,alpha:sampled.alpha,local});
  }
  for(const item of pending)blendRetouchRgb(buffer,item.offset,item.rgb,item.local,item.alpha);
  return pending.length;
}

export function applyPixelBufferSmudgeDab(buffer, from, to, radius, amount, { isAllowed=null } = {}) {
  validateRgbRetouchBuffer(buffer,'High-depth smudge');
  const brushRadius=Math.max(.5,Number(radius)||.5);
  const strength=clampPreview01(amount);
  if(strength<=0)return 0;
  const dx=Number(from?.x)-Number(to?.x),dy=Number(from?.y)-Number(to?.y);
  if(!Number.isFinite(dx)||!Number.isFinite(dy))return 0;
  const left=Math.max(0,Math.floor(to.x-brushRadius)),right=Math.min(buffer.width-1,Math.ceil(to.x+brushRadius));
  const top=Math.max(0,Math.floor(to.y-brushRadius)),bottom=Math.min(buffer.height-1,Math.ceil(to.y+brushRadius));
  const pending=[];
  for(let y=top;y<=bottom;y+=1)for(let x=left;x<=right;x+=1){
    if(isAllowed&&!isAllowed(x,y))continue;
    const distance=Math.hypot(x+.5-to.x,y+.5-to.y);
    if(distance>brushRadius)continue;
    const sampled=sampleRetouchBilinear(buffer,x+dx,y+dy);
    if(!sampled||sampled.alpha<=0)continue;
    const local=strength*highDepthBrushFalloff(distance,brushRadius);
    if(local<=0)continue;
    pending.push({offset:(y*buffer.width+x)*buffer.channels,rgb:sampled.rgb,alpha:sampled.alpha,local});
  }
  for(const item of pending)blendRetouchRgb(buffer,item.offset,item.rgb,item.local,item.alpha);
  return pending.length;
}

function pixelBufferDistanceSq(buffer, offset, target) {
  let distance=0;
  const count=Math.min(buffer.channels,4);
  for(let channel=0;channel<count;channel+=1){
    const delta=normalizedSample(buffer,offset+channel)-target[channel];
    distance+=delta*delta;
  }
  return distance;
}

function highDepthBitIsSet(bits,index){return (bits[index>>3]&(1<<(index&7)))!==0;}
function highDepthSetBit(bits,index){bits[index>>3]|=1<<(index&7);}


export function floodFillCmykPixelBuffer(buffer,startX,startY,cmyk,{tolerance=0,opacity=1,isAllowed=null}={}) {
  validateCmykEditBuffer(buffer,'CMYK fill');
  const sx=Math.max(0,Math.min(buffer.width-1,Math.trunc(startX)));
  const sy=Math.max(0,Math.min(buffer.height-1,Math.trunc(startY)));
  if(isAllowed&&!isAllowed(sx,sy))return 0;
  const color=cmykInkColor(cmyk),sourceAlpha=clampPreview01(opacity);
  if(sourceAlpha<=0)return 0;
  const startOffset=(sy*buffer.width+sx)*buffer.channels;
  const target=[0,1,2,3].map(channel=>clampPreview01(normalizedSample(buffer,startOffset+channel)));
  const normalizedTolerance=Math.max(0,Math.min(100,Number(tolerance)||0));
  const threshold=(normalizedTolerance/100)**2*4;
  const visited=new Uint8Array(Math.ceil(buffer.width*buffer.height/8));
  const stack=[[sx,sy]];
  let filled=0;
  const matches=(x,y)=>{
    if(x<0||x>=buffer.width||y<0||y>=buffer.height)return false;
    const index=y*buffer.width+x;
    if(highDepthBitIsSet(visited,index))return false;
    if(isAllowed&&!isAllowed(x,y))return false;
    let distance=0,offset=index*buffer.channels;
    for(let channel=0;channel<4;channel+=1){const delta=clampPreview01(normalizedSample(buffer,offset+channel))-target[channel];distance+=delta*delta;}
    return distance<=threshold;
  };
  while(stack.length){
    const [seedX,y]=stack.pop();
    if(!matches(seedX,y))continue;
    let left=seedX;
    while(left>0&&matches(left-1,y))left-=1;
    let spanAbove=false,spanBelow=false;
    for(let x=left;x<buffer.width&&matches(x,y);x+=1){
      const index=y*buffer.width+x;
      highDepthSetBit(visited,index);
      blendCmykSourceOver(buffer,index*buffer.channels,color,sourceAlpha);
      filled+=1;
      if(y>0){const match=matches(x,y-1);if(match&&!spanAbove)stack.push([x,y-1]);spanAbove=match;}
      if(y+1<buffer.height){const match=matches(x,y+1);if(match&&!spanBelow)stack.push([x,y+1]);spanBelow=match;}
    }
  }
  return filled;
}

export function floodFillPixelBuffer(buffer, startX, startY, rgb8, { tolerance=0, opacity=1, isAllowed=null } = {}) {
  if (!isPixelBuffer(buffer) || buffer.model !== 'rgb' || ![3,4].includes(buffer.channels)) throw new TypeError('Нужен RGB PixelBuffer');
  const sx=Math.max(0,Math.min(buffer.width-1,Math.trunc(startX)));
  const sy=Math.max(0,Math.min(buffer.height-1,Math.trunc(startY)));
  if(isAllowed&&!isAllowed(sx,sy))return 0;
  const color=uiSrgbRgbForBuffer(buffer,rgb8);
  const sourceAlpha=clampPreview01(opacity);
  if(sourceAlpha<=0)return 0;
  const startOffset=(sy*buffer.width+sx)*buffer.channels;
  const target=[];
  for(let channel=0;channel<Math.min(buffer.channels,4);channel+=1)target.push(normalizedSample(buffer,startOffset+channel));
  const normalizedTolerance=Math.max(0,Math.min(100,Number(tolerance)||0));
  const threshold=(normalizedTolerance/100)**2*Math.min(buffer.channels,4);
  const visited=new Uint8Array(Math.ceil(buffer.width*buffer.height/8));
  const stack=[[sx,sy]];
  let filled=0;
  const matches=(x,y)=>{
    if(x<0||x>=buffer.width||y<0||y>=buffer.height)return false;
    const index=y*buffer.width+x;
    if(highDepthBitIsSet(visited,index))return false;
    if(isAllowed&&!isAllowed(x,y))return false;
    return pixelBufferDistanceSq(buffer,index*buffer.channels,target)<=threshold;
  };
  while(stack.length){
    const [seedX,y]=stack.pop();
    if(!matches(seedX,y))continue;
    let left=seedX;
    while(left>0&&matches(left-1,y))left-=1;
    let spanAbove=false,spanBelow=false;
    for(let x=left;x<buffer.width&&matches(x,y);x+=1){
      const index=y*buffer.width+x;
      highDepthSetBit(visited,index);
      blendPixelBufferSourceOver(buffer,index*buffer.channels,color,sourceAlpha);
      filled+=1;
      if(y>0){const match=matches(x,y-1);if(match&&!spanAbove)stack.push([x,y-1]);spanAbove=match;}
      if(y+1<buffer.height){const match=matches(x,y+1);if(match&&!spanBelow)stack.push([x,y+1]);spanBelow=match;}
    }
  }
  return filled;
}

export function clearPixelBufferPixels(buffer, { isAllowed=null } = {}) {
  if(!isPixelBuffer(buffer))throw new TypeError('Для high-depth clear нужен PixelBuffer');
  const alphaIndex=buffer.model==='cmyk'?(buffer.channels===5?4:-1):(buffer.channels===4?3:-1);
  if(alphaIndex<0)throw new TypeError('Для high-depth clear нужен PixelBuffer со straight alpha');
  let changed=0;
  for(let y=0;y<buffer.height;y+=1){
    for(let x=0;x<buffer.width;x+=1){
      if(isAllowed&&!isAllowed(x,y))continue;
      const offset=(y*buffer.width+x)*buffer.channels;
      const alpha=normalizedSample(buffer,offset+alphaIndex);
      if(alpha<=0)continue;
      writeNormalizedSample(buffer,offset+alphaIndex,0);
      changed+=1;
    }
  }
  return changed;
}


export function inpaintPixelBuffer(buffer, options = {}) {
  if (!isPixelBuffer(buffer)) throw new TypeError('Контент-заливка требует корректный PixelBuffer');
  return inpaintSelectedSamples(buffer.data, buffer.width, buffer.height, buffer.channels, {
    ...options,
    // CMYK4 has four opaque ink channels; its K channel is not alpha.
    alphaChannel: buffer.alphaMode === 'straight' ? buffer.channels - 1 : -1,
  });
}

// Private ROI pixels are never published when the cooperative kernel cancels.
export function inpaintPixelBufferCooperative(buffer, options = {}, controls = {}) {
  if (!isPixelBuffer(buffer)) throw new TypeError('Контент-заливка требует корректный PixelBuffer');
  return inpaintSelectedSamplesCooperative(buffer.data, buffer.width, buffer.height, buffer.channels, {
    ...options,
    alphaChannel:buffer.alphaMode === 'straight' ? buffer.channels - 1 : -1,
  }, controls);
}

function sourceSampleBytes(bitsPerChannel) {
  if (bitsPerChannel === 8) return 1;
  if (bitsPerChannel === 16) return 2;
  if (bitsPerChannel === 32) return 4;
  throw new TypeError(`Неподдерживаемая глубина PixelBuffer source: ${bitsPerChannel}-bit`);
}

function pixelBufferCanonicalBytes(buffer) {
  if (!isPixelBuffer(buffer)) throw new TypeError('Ожидался PixelBuffer');
  // Reuse the full-plane native view where possible; preserve original
  // Float32 payload bits rather than reading through JS Number.
  return canonicalTileBytes(buffer, 0, 0, buffer.width, buffer.height);
}

function expectedSourceBytes({ width, height, channels, bitsPerChannel }) {
  const samples = Number(width) * Number(height) * Number(channels);
  const bytes = samples * sourceSampleBytes(Number(bitsPerChannel));
  return Number.isSafeInteger(bytes) && bytes > 0 ? bytes : 0;
}

function sourceMetadata(buffer) {
  return {
    width: buffer.width, height: buffer.height, model: buffer.model, channels: buffer.channels,
    bitsPerChannel: buffer.bitsPerChannel, sampleType: buffer.sampleType,
    colorSpace: String(buffer.colorSpace || '').slice(0, 120), alphaMode: buffer.alphaMode,
    profileName: String(buffer.profileName || '').slice(0, 240), byteOrder: 'little-endian',
  };
}

// A decoded tile already owns one contiguous native plane. On little-endian
// runtimes the backing bytes are canonical as-is, including Float32 NaN payload
// bits. Avoid a second raw tile allocation before synchronous Base64 encoding.
const NATIVE_LITTLE_ENDIAN = new Uint8Array(new Uint16Array([1]).buffer)[0] === 1;

function canonicalTileBytes(buffer, x, y, width, height) {
  if (NATIVE_LITTLE_ENDIAN && x === 0 && y === 0 && width === buffer.width && height === buffer.height) {
    return new Uint8Array(buffer.data.buffer, buffer.data.byteOffset, buffer.data.byteLength);
  }
  const sampleBytes = sourceSampleBytes(buffer.bitsPerChannel);
  const rowBytes = width * buffer.channels * sampleBytes;
  const bytes = new Uint8Array(rowBytes * height);
  const sourceBytes = new Uint8Array(buffer.data.buffer, buffer.data.byteOffset, buffer.data.byteLength);

  // A byte-wise row copy preserves Float32 signaling-NaN payloads, signed zero
  // and alpha. Reading Float32 as a JS Number before setFloat32 can quiet NaNs.
  if (NATIVE_LITTLE_ENDIAN || sampleBytes === 1) {
    for (let row = 0; row < height; row += 1) {
      const sourceOffset = ((y + row) * buffer.width + x) * buffer.channels * sampleBytes;
      bytes.set(sourceBytes.subarray(sourceOffset, sourceOffset + rowBytes), row * rowBytes);
    }
    return bytes;
  }

  // Big-endian hosts must swap the raw words, not round-trip through Number.
  const sourceView = new DataView(buffer.data.buffer, buffer.data.byteOffset, buffer.data.byteLength);
  const targetView = new DataView(bytes.buffer);
  for (let row = 0; row < height; row += 1) {
    const sourceOffset = ((y + row) * buffer.width + x) * buffer.channels * sampleBytes;
    const targetOffset = row * rowBytes;
    for (let offset = 0; offset < rowBytes; offset += sampleBytes) {
      if (sampleBytes === 2) targetView.setUint16(targetOffset + offset, sourceView.getUint16(sourceOffset + offset, false), true);
      else targetView.setUint32(targetOffset + offset, sourceView.getUint32(sourceOffset + offset, false), true);
    }
  }
  return bytes;
}

function decodeCanonicalSamples(bytes, bitsPerChannel, samples) {
  if (bitsPerChannel === 8) return new Uint8ClampedArray(bytes);
  const SampleArray = bitsPerChannel === 16 ? Uint16Array : Float32Array;
  // dataUrlToBytes has already allocated a private exact-length byte plane.
  // On little-endian hosts an aligned typed view can own those same bytes;
  // allocating and copying another full plane only doubles the decoded
  // transient and can unnecessarily retain both during tile traversal.
  // The byte view never escapes independently, so writable PixelBuffer
  // callers retain their existing ownership/isolation guarantees.
  if (NATIVE_LITTLE_ENDIAN && bytes.byteOffset % SampleArray.BYTES_PER_ELEMENT === 0) {
    return new SampleArray(bytes.buffer, bytes.byteOffset, samples);
  }
  const data = new SampleArray(samples);
  const output = new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
  if (NATIVE_LITTLE_ENDIAN) {
    output.set(bytes);
  } else {
    const size = sourceSampleBytes(bitsPerChannel);
    for (let i = 0; i < bytes.length; i += size) {
      for (let j = 0; j < size; j += 1) output[i + j] = bytes[i + size - 1 - j];
    }
  }
  return data;
}

function sanitizeSourceHeader(source, maxBytes) {
  if (!source || typeof source !== 'object' || Array.isArray(source)) return null;
  const width=Math.trunc(Number(source.width)), height=Math.trunc(Number(source.height));
  const model=String(source.model||'').toLowerCase(), channels=Math.trunc(Number(source.channels));
  const bitsPerChannel=Math.trunc(Number(source.bitsPerChannel));
  if(width<1||height<1||!PIXEL_MODELS.includes(model)||!PIXEL_DEPTHS.includes(bitsPerChannel))return null;
  const range=channelRange(model); if(channels<range.min||channels>range.max)return null;
  const expected=expectedSourceBytes({width,height,channels,bitsPerChannel});
  const limit=Math.max(1,Math.trunc(Number(maxBytes)||0));
  if(!expected||expected>limit||Number(source.rawBytes)!==expected)return null;
  const hasAlpha=channels===range.max;
  return {width,height,model,channels,bitsPerChannel,sampleType:bitsPerChannel===32?'float':'uint',
    colorSpace:String(source.colorSpace||'').slice(0,120),alphaMode:hasAlpha?'straight':'none',
    profileName:String(source.profileName||'').slice(0,240),byteOrder:'little-endian',rawBytes:expected};
}

// Keep persisted native sources and detached Worker bytes in one exact
// representation. atob() accepts several non-canonical spellings whose
// padding bits differ, so a regex and encoded-length check alone is unsafe.
export function isCanonicalPixelBufferBase64(encoded, rawBytes) {
  if (!Number.isSafeInteger(rawBytes) || rawBytes < 1 ||
      typeof encoded !== 'string' ||
      encoded.length !== 4 * Math.ceil(rawBytes / 3) ||
      !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded)) return false;
  const padding = (3 - rawBytes % 3) % 3;
  if (encoded.slice(encoded.length - padding) !== '='.repeat(padding)) return false;
  const last = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
    .indexOf(encoded[encoded.length - padding - 1]);
  return last >= 0 && (last & ((1 << (2 * padding)) - 1)) === 0;
}

// Optional limit accounts for actual persisted ASCII URL characters, not
// raw bytes, JS heap copies, History, or Worker allocations.
function assertEncodedSourceBudget(required, limit) {
  if (!Number.isSafeInteger(required) || required < 0 ||
      (limit !== null && (!Number.isSafeInteger(limit) || limit < required))) {
    throw new RangeError('PixelBuffer encoded data URL превышает maxDataUrlChars');
  }
}

export function serializePixelBufferSource(buffer, { maxBytes = MAX_PIXEL_BUFFER_SOURCE_BYTES, maxDataUrlChars = null } = {}) {
  if (!isPixelBuffer(buffer)) throw new TypeError('Ожидался PixelBuffer');
  const rawBytes = expectedSourceBytes(buffer);
  const limit = Math.max(1, Math.trunc(Number(maxBytes) || 0));
  // Refuse before allocating a canonical byte array or starting Base64 work.
  if (!rawBytes || rawBytes > limit) throw new RangeError('PixelBuffer source ' + rawBytes + ' байт превышает лимит ' + limit + ' байт');
  assertEncodedSourceBudget(encodedDataUrlChars(rawBytes, PIXEL_BUFFER_SOURCE_MIME), maxDataUrlChars);
  const bytes = pixelBufferCanonicalBytes(buffer);
  return {kind:PIXEL_BUFFER_SOURCE_KIND,...sourceMetadata(buffer),rawBytes,dataUrl:bytesToDataUrl(bytes,PIXEL_BUFFER_SOURCE_MIME)};
}

export function serializeTiledPixelBufferSource(buffer, { maxBytes = MAX_PIXEL_BUFFER_SOURCE_BYTES, tileSize = PIXEL_BUFFER_TILE_SIZE, maxDataUrlChars = null } = {}) {
  if (!isPixelBuffer(buffer)) throw new TypeError('Ожидался PixelBuffer');
  const rawBytes=expectedSourceBytes(buffer), limit=Math.max(1,Math.trunc(Number(maxBytes)||0));
  if(!rawBytes||rawBytes>limit)throw new RangeError('PixelBuffer source '+rawBytes+' байт превышает лимит '+limit+' байт');
  const size=Math.max(1,Math.min(2048,Math.trunc(Number(tileSize)||PIXEL_BUFFER_TILE_SIZE)));
  const columns=Math.ceil(buffer.width/size),rows=Math.ceil(buffer.height/size),count=columns*rows;
  if(!Number.isSafeInteger(count)||count<1||count>MAX_PIXEL_BUFFER_SOURCE_TILES)throw new RangeError('Tiled PixelBuffer требует '+count+' tiles; лимит '+MAX_PIXEL_BUFFER_SOURCE_TILES);
  // Preflight the aggregate retained URLs, including one prefix per tile,
  // before allocating even the first edge-tile raw byte array or Base64 chunk.
  if (maxDataUrlChars !== null) {
    let required = 0;
    const pixelBytes = buffer.channels * sourceSampleBytes(buffer.bitsPerChannel);
    for (let row = 0; row < rows; row += 1) {
      const height = Math.min(size, buffer.height - row * size);
      for (let column = 0; column < columns; column += 1) {
        const width = Math.min(size, buffer.width - column * size);
        required += encodedDataUrlChars(width * height * pixelBytes, PIXEL_BUFFER_TILE_MIME);
        assertEncodedSourceBudget(required, maxDataUrlChars);
      }
    }
  }
  const tiles=[]; let total=0;
  for(let row=0;row<rows;row+=1){
    const y=row*size,height=Math.min(size,buffer.height-y);
    for(let column=0;column<columns;column+=1){
      const x=column*size,width=Math.min(size,buffer.width-x),bytes=canonicalTileBytes(buffer,x,y,width,height);
      total+=bytes.byteLength;
      tiles.push({x,y,width,height,rawBytes:bytes.byteLength,dataUrl:bytesToDataUrl(bytes,PIXEL_BUFFER_TILE_MIME)});
    }
  }
  if(total!==rawBytes)throw new RangeError('Tiled PixelBuffer source имеет несогласованный byte budget');
  return {kind:PIXEL_BUFFER_TILED_SOURCE_KIND,...sourceMetadata(buffer),tileSize:size,rawBytes,tiles};
}

export function serializePixelBufferSourceAdaptive(buffer, { maxBytes = MAX_PIXEL_BUFFER_SOURCE_BYTES, tileSize = PIXEL_BUFFER_TILE_SIZE, tiledThresholdBytes = PIXEL_BUFFER_TILED_SOURCE_MIN_BYTES, maxDataUrlChars = null } = {}) {
  if (!isPixelBuffer(buffer)) throw new TypeError('Ожидался PixelBuffer');
  const threshold=Math.max(1,Math.trunc(Number(tiledThresholdBytes)||PIXEL_BUFFER_TILED_SOURCE_MIN_BYTES));
  return buffer.data.byteLength>=threshold?serializeTiledPixelBufferSource(buffer,{maxBytes,tileSize,maxDataUrlChars}):serializePixelBufferSource(buffer,{maxBytes,maxDataUrlChars});
}

export function sanitizeSerializedPixelBufferSource(source, { maxBytes = MAX_PIXEL_BUFFER_SOURCE_BYTES } = {}) {
  const safe=sanitizeSourceHeader(source,maxBytes); if(!safe)return null;
  if(source.kind===PIXEL_BUFFER_SOURCE_KIND){
    const dataUrl=typeof source.dataUrl==='string'?source.dataUrl:'';
    if(dataUrl.length>MAX_PIXEL_BUFFER_SOURCE_DATA_URL)return null;
    const prefix='data:'+PIXEL_BUFFER_SOURCE_MIME+';base64,'; if(!dataUrl.startsWith(prefix))return null;
    const base64=dataUrl.slice(prefix.length); if(!isCanonicalPixelBufferBase64(base64,safe.rawBytes))return null;
    return {kind:PIXEL_BUFFER_SOURCE_KIND,...safe,dataUrl};
  }
  if(source.kind!==PIXEL_BUFFER_TILED_SOURCE_KIND)return null;
  const tileSize=Math.trunc(Number(source.tileSize)); if(tileSize<1||tileSize>2048||!Array.isArray(source.tiles))return null;
  const columns=Math.ceil(safe.width/tileSize),rows=Math.ceil(safe.height/tileSize),count=columns*rows;
  if(!Number.isSafeInteger(count)||count<1||count>MAX_PIXEL_BUFFER_SOURCE_TILES||source.tiles.length!==count)return null;
  const prefix='data:'+PIXEL_BUFFER_TILE_MIME+';base64,',tiles=[]; let total=0;
  for(let index=0;index<count;index+=1){
    const tile=source.tiles[index]; if(!tile||typeof tile!=='object'||Array.isArray(tile))return null;
    const column=index%columns,row=Math.floor(index/columns),x=column*tileSize,y=row*tileSize;
    const width=Math.min(tileSize,safe.width-x),height=Math.min(tileSize,safe.height-y);
    const rawBytes=expectedSourceBytes({width,height,channels:safe.channels,bitsPerChannel:safe.bitsPerChannel});
    if(Number(tile.x)!==x||Number(tile.y)!==y||Number(tile.width)!==width||Number(tile.height)!==height||Number(tile.rawBytes)!==rawBytes)return null;
    const dataUrl=typeof tile.dataUrl==='string'?tile.dataUrl:''; if(!dataUrl.startsWith(prefix))return null;
    const base64=dataUrl.slice(prefix.length); if(!isCanonicalPixelBufferBase64(base64,rawBytes))return null;
    total+=rawBytes; tiles.push({x,y,width,height,rawBytes,dataUrl});
  }
  if(total!==safe.rawBytes)return null;
  return {kind:PIXEL_BUFFER_TILED_SOURCE_KIND,...safe,tileSize,tiles};
}

function decodeSerializedTile(safe,tile){
  const bytes=dataUrlToBytes(tile.dataUrl,{maxBytes:tile.rawBytes});
  if(bytes.byteLength!==tile.rawBytes)throw new RangeError('Serialized PixelBuffer tile имеет неверный размер');
  const samples=tile.width*tile.height*safe.channels;
  return createPixelBuffer({width:tile.width,height:tile.height,model:safe.model,channels:safe.channels,bitsPerChannel:safe.bitsPerChannel,
    colorSpace:safe.colorSpace,alphaMode:safe.alphaMode,profileName:safe.profileName,data:decodeCanonicalSamples(bytes,safe.bitsPerChannel,samples)});
}

export function forEachSerializedPixelBufferTile(source,visitor,{maxBytes=MAX_PIXEL_BUFFER_SOURCE_BYTES}={}){
  if(typeof visitor!=='function')throw new TypeError('Tiled PixelBuffer visitor должен быть функцией');
  const safe=sanitizeSerializedPixelBufferSource(source,{maxBytes}); if(!safe)throw new TypeError('Некорректный serialized PixelBuffer source');
  if(safe.kind===PIXEL_BUFFER_SOURCE_KIND){
    const buffer=deserializePixelBufferSource(safe,{maxBytes});
    visitor({index:0,count:1,x:0,y:0,width:safe.width,height:safe.height,buffer}); return 1;
  }
  const count=safe.tiles.length;
  for(let index=0;index<count;index+=1){
    const tile=safe.tiles[index];
    visitor({index,count,x:tile.x,y:tile.y,width:tile.width,height:tile.height,buffer:decodeSerializedTile(safe,tile)});
  }
  return count;
}


/**
 * Decode/render one native tile at a time and yield between bounded batches.
 * A cancelled traversal never invokes the remaining visitors. The caller
 * owns its private preview canvas and must discard it when this returns false.
 */
export async function forEachSerializedPixelBufferTileCooperative(source, visitor, {
  maxBytes = MAX_PIXEL_BUFFER_SOURCE_BYTES,
  batchTiles = 2,
  isCancelled = () => false,
  yieldControl = () => new Promise(resolve => setTimeout(resolve, 0)),
} = {}) {
  if (typeof visitor !== 'function' || typeof isCancelled !== 'function' ||
      typeof yieldControl !== 'function' || !Number.isSafeInteger(batchTiles) || batchTiles < 1) {
    throw new TypeError('Tiled PixelBuffer cooperative preview: invalid callbacks/batchTiles');
  }
  const safe = sanitizeSerializedPixelBufferSource(source, { maxBytes });
  if (!safe) throw new TypeError('Некорректный serialized PixelBuffer source');
  const tiled = safe.kind === PIXEL_BUFFER_TILED_SOURCE_KIND;
  const count = tiled ? safe.tiles.length : 1;
  for (let index = 0; index < count; index += 1) {
    if (isCancelled()) return false;
    if (index > 0 && index % batchTiles === 0) {
      await yieldControl();
      if (isCancelled()) return false;
    }
    if (tiled) {
      const tile = safe.tiles[index];
      visitor({
        index, count, x:tile.x, y:tile.y, width:tile.width, height:tile.height,
        buffer:decodeSerializedTile(safe, tile),
      });
    } else {
      visitor({
        index, count, x:0, y:0, width:safe.width, height:safe.height,
        buffer:deserializePixelBufferSource(safe, { maxBytes }),
      });
    }
  }
  return !isCancelled();
}

export function mutateSerializedPixelBufferTiles(source, visitor, {
  maxBytes = MAX_PIXEL_BUFFER_SOURCE_BYTES,
  requireAlpha = false,
} = {}) {
  if (typeof visitor !== 'function') throw new TypeError('Tiled PixelBuffer mutation visitor должен быть функцией');
  const safe = sanitizeSerializedPixelBufferSource(source, { maxBytes });
  if (!safe) throw new TypeError('Некорректный serialized PixelBuffer source');
  if (safe.kind !== PIXEL_BUFFER_TILED_SOURCE_KIND) return null;
  const range = channelRange(safe.model);
  const targetChannels = requireAlpha ? range.max : safe.channels;
  const targetRawBytes = expectedSourceBytes({ ...safe, channels:targetChannels });
  const limit = Math.max(1, Math.trunc(Number(maxBytes) || 0));
  if (!targetRawBytes || targetRawBytes > limit) {
    throw new RangeError('Tiled PixelBuffer mutation требует ' + targetRawBytes + ' байт; лимит ' + limit + ' байт');
  }
  const promoteAlpha = targetChannels !== safe.channels;
  const tiles = [];
  let changed = 0;
  let changedTiles = 0;
  let total = 0;
  for (let index = 0; index < safe.tiles.length; index += 1) {
    const tile = safe.tiles[index];
    let buffer = decodeSerializedTile(safe, tile);
    if (promoteAlpha) buffer = pixelBufferWithStraightAlpha(buffer);
    const rawResult = visitor({
      index, count:safe.tiles.length, x:tile.x, y:tile.y,
      width:tile.width, height:tile.height, buffer,
    });
    const delta = rawResult == null || rawResult === false ? 0 : rawResult === true ? 1 : Number(rawResult);
    if (!Number.isSafeInteger(delta) || delta < 0) {
      throw new TypeError('Tiled PixelBuffer mutation visitor должен вернуть неотрицательное целое число изменений');
    }
    changed += delta;
    if (!Number.isSafeInteger(changed)) throw new RangeError('Tiled PixelBuffer mutation change count переполнен');
    if (!promoteAlpha && delta === 0) {
      tiles.push(tile);
      total += tile.rawBytes;
      continue;
    }
    const bytes = canonicalTileBytes(buffer, 0, 0, tile.width, tile.height);
    total += bytes.byteLength;
    tiles.push({ ...tile, rawBytes:bytes.byteLength, dataUrl:bytesToDataUrl(bytes, PIXEL_BUFFER_TILE_MIME) });
    changedTiles += 1;
  }
  if (total !== targetRawBytes) throw new RangeError('Tiled PixelBuffer mutation имеет несогласованный byte budget');
  return {
    source:{ ...safe, channels:targetChannels, alphaMode:targetChannels === range.max ? 'straight' : 'none', rawBytes:targetRawBytes, tiles },
    changed, changedTiles, promotedAlpha:promoteAlpha,
  };
}

export function createSerializedPixelBufferTileWorkingSet(source, {
  maxBytes = MAX_PIXEL_BUFFER_SOURCE_BYTES,
  requireAlpha = false,
  // Maximum extra typed-array bytes owned by one synchronous tile visit.
  maxVisitBytes = maxBytes,
  // Maximum contiguous native ROI owned by readRegion (or accepted for writeRegion).
  maxRegionBytes = maxBytes,
  // Raw typed tile cache only; encoded dirty writebacks are retained separately.
  maxResidentBytes = null,
  // ASCII data-URL byte reservations for every dirty tile, resident or evicted.
  maxEncodedDirtyBytes = null,
} = {}) {
  const safe = sanitizeSerializedPixelBufferSource(source, { maxBytes });
  if (!safe) throw new TypeError('Некорректный serialized PixelBuffer source');
  if (safe.kind !== PIXEL_BUFFER_TILED_SOURCE_KIND) return null;

  const range = channelRange(safe.model);
  const targetChannels = requireAlpha ? range.max : safe.channels;
  const targetRawBytes = expectedSourceBytes({ ...safe, channels:targetChannels });
  const limit = Math.max(1, Math.trunc(Number(maxBytes) || 0));
  if (!targetRawBytes || targetRawBytes > limit) {
    throw new RangeError('Tiled PixelBuffer working set требует ' + targetRawBytes + ' байт; лимит ' + limit + ' байт');
  }

  const visitByteLimit = Number(maxVisitBytes);
  if (!Number.isSafeInteger(visitByteLimit) || visitByteLimit < 1) {
    throw new RangeError('Tiled PixelBuffer maxVisitBytes должен быть положительным безопасным целым');
  }
  const regionByteLimit = Number(maxRegionBytes);
  const oneRegionPixelBytes = targetChannels * sourceSampleBytes(safe.bitsPerChannel);
  if (!Number.isSafeInteger(regionByteLimit) ||
      regionByteLimit < oneRegionPixelBytes || regionByteLimit > limit) {
    throw new RangeError('Tiled PixelBuffer maxRegionBytes должен вмещать один пиксель и не превышать maxBytes');
  }

  const promoteAlpha = targetChannels !== safe.channels;
  const sampleBytes = sourceSampleBytes(safe.bitsPerChannel);
  const largestTileBytes = safe.tiles.reduce((largest, tile) =>
    Math.max(largest, tile.width * tile.height * targetChannels * sampleBytes), 0);
  // Default to a bounded 16 MiB typed working set, except when a single
  // valid source tile itself requires more space.
  const residentLimit = maxResidentBytes == null
    ? Math.min(limit, Math.max(16 * 1024 * 1024, largestTileBytes))
    : Number(maxResidentBytes);
  if (!Number.isSafeInteger(residentLimit) || residentLimit < largestTileBytes || residentLimit > limit) {
    throw new RangeError('Tiled PixelBuffer maxResidentBytes должен вмещать один tile и не превышать maxBytes');
  }

  // Charge the exact ASCII data-URL length, not compressed browser string
  // heap bytes (which vary across JS engines). Include the MIME prefix.
  const encodedPrefixBytes = `data:${PIXEL_BUFFER_TILE_MIME};base64,`.length;
  const encodedTileBytes = tile => encodedPrefixBytes +
    4 * Math.ceil(tile.width * tile.height * targetChannels * sampleBytes / 3);
  const largestEncodedTileBytes = safe.tiles.reduce((largest, tile) =>
    Math.max(largest, encodedTileBytes(tile)), 0);
  // Default must not reject previously supported dense native edits. The
  // entire validated source is bounded by maxBytes and the fixed tile count;
  // callers can opt into a stricter overlay allowance explicitly.
  const fullSourceEncodedBytes = safe.tiles.reduce((sum, tile) =>
    sum + encodedTileBytes(tile), 0);
  if (!Number.isSafeInteger(fullSourceEncodedBytes)) {
    throw new RangeError('Tiled PixelBuffer encoded dirty tile byte budget overflow');
  }
  const encodedLimit = maxEncodedDirtyBytes == null
    ? fullSourceEncodedBytes
    : Number(maxEncodedDirtyBytes);
  if (!Number.isSafeInteger(encodedLimit) ||
      encodedLimit < largestEncodedTileBytes) {
    throw new RangeError('Tiled PixelBuffer maxEncodedDirtyBytes должен вмещать один tile');
  }

  let loaded = new Map(); // LRU: oldest at the front
  let dirty = new Set();
  const previewDirty = new Set();
  let writtenBack = new Map(); // canonical encoded dirty tiles, never discarded without replacement
  let residentBytes = 0;
  let encodedDirtyBytes = 0; // reserved for dirty resident tiles too
  let revision = 0;

  function makeRoom(extraBytes) {
    // Prepare every writeback before committing any eviction. If a later
    // encoder fails, the original live LRU and dirty tiles remain intact.
    let plannedBytes = residentBytes;
    const victims = [];
    for (const [index, buffer] of loaded) {
      if (plannedBytes + extraBytes <= residentLimit) break;
      let writeback = null;
      if (dirty.has(index)) {
        const tile = safe.tiles[index];
        const bytes = canonicalTileBytes(buffer, 0, 0, tile.width, tile.height);
        const dataUrl = bytesToDataUrl(bytes, PIXEL_BUFFER_TILE_MIME);
        if (dataUrl.length !== encodedTileBytes(tile)) {
          throw new RangeError('Tiled PixelBuffer encoded dirty tile length mismatch');
        }
        writeback = { ...tile, rawBytes:bytes.byteLength, dataUrl };
      }
      victims.push({ index, byteLength:buffer.data.byteLength, writeback });
      plannedBytes -= buffer.data.byteLength;
    }
    if (plannedBytes + extraBytes > residentLimit) {
      throw new RangeError('Tiled PixelBuffer resident tile byte budget exceeded');
    }
    for (const victim of victims) {
      if (victim.writeback) writtenBack.set(victim.index, victim.writeback);
      loaded.delete(victim.index);
    }
    residentBytes = plannedBytes;
  }

  function cacheTile(index, buffer) {
    const prior = loaded.get(index);
    if (prior) {
      loaded.delete(index);
      residentBytes -= prior.data.byteLength;
    }
    makeRoom(buffer.data.byteLength);
    loaded.set(index, buffer);
    residentBytes += buffer.data.byteLength;
  }

  function load(index) {
    if (!Number.isSafeInteger(index) || index < 0 || index >= safe.tiles.length) {
      throw new RangeError('Tiled PixelBuffer tile index вне диапазона');
    }
    if (loaded.has(index)) {
      const buffer = loaded.get(index);
      loaded.delete(index);
      loaded.set(index, buffer);
      return buffer;
    }
    const pending = writtenBack.get(index);
    let buffer = pending
      ? decodeSerializedTile({ ...safe, channels:targetChannels,
        alphaMode:promoteAlpha ? 'straight' : safe.alphaMode }, pending)
      : decodeSerializedTile(safe, safe.tiles[index]);
    if (promoteAlpha && !pending) buffer = pixelBufferWithStraightAlpha(buffer);
    cacheTile(index, buffer);
    // The typed cache now owns this dirty tile. Keep one representation only.
    if (pending) writtenBack.delete(index);
    return buffer;
  }

  function intersects(tile, bounds) {
    if (!bounds) return true;
    const left = Number(bounds.left);
    const top = Number(bounds.top);
    const right = Number(bounds.right);
    const bottom = Number(bounds.bottom);
    if (![left, top, right, bottom].every(Number.isFinite)) {
      throw new TypeError('Tiled PixelBuffer bounds должны быть конечными числами');
    }
    return right > tile.x && bottom > tile.y && left < tile.x + tile.width && top < tile.y + tile.height;
  }

  // Plan all resident evictions and encode dirty victims BEFORE publishing a
  // multi-tile edit. Both a budget refusal and a failing encoder leave the
  // previous committed source intact (including all dirty tile contents).
  function publishStaged(staged) {
    if (!staged.length) return;
    let reserved = encodedDirtyBytes;
    for (const { index } of staged) {
      if (dirty.has(index)) continue;
      reserved += encodedTileBytes(safe.tiles[index]);
      if (!Number.isSafeInteger(reserved) || reserved > encodedLimit) {
        throw new RangeError('Tiled PixelBuffer encoded dirty tile byte budget exceeded');
      }
    }
    const nextLoaded = new Map(loaded);
    const nextWrittenBack = new Map(writtenBack);
    const nextDirty = new Set(dirty);
    let nextResidentBytes = residentBytes;
    for (const { index, buffer } of staged) {
      const existing = nextLoaded.get(index);
      if (existing) {
        nextLoaded.delete(index);
        nextResidentBytes -= existing.data.byteLength;
      }
      nextWrittenBack.delete(index);
      nextDirty.add(index);
      while (nextResidentBytes + buffer.data.byteLength > residentLimit) {
        const first = nextLoaded.entries().next().value;
        if (!first) throw new RangeError('Tiled PixelBuffer resident tile byte budget exceeded');
        const [evictedIndex, evicted] = first;
        if (nextDirty.has(evictedIndex)) {
          const tile = safe.tiles[evictedIndex];
          const bytes = canonicalTileBytes(evicted, 0, 0, tile.width, tile.height);
          const dataUrl = bytesToDataUrl(bytes, PIXEL_BUFFER_TILE_MIME);
          if (dataUrl.length !== encodedTileBytes(tile)) {
            throw new RangeError('Tiled PixelBuffer encoded dirty tile length mismatch');
          }
          nextWrittenBack.set(evictedIndex, { ...tile, rawBytes:bytes.byteLength, dataUrl });
        }
        nextLoaded.delete(evictedIndex);
        nextResidentBytes -= evicted.data.byteLength;
      }
      nextLoaded.set(index, buffer);
      nextResidentBytes += buffer.data.byteLength;
    }
    loaded = nextLoaded;
    dirty = nextDirty;
    writtenBack = nextWrittenBack;
    residentBytes = nextResidentBytes;
    encodedDirtyBytes = reserved;
    for (const { index } of staged) previewDirty.add(index);
    revision += 1;
  }

  // A visitor only owns a private tile copy. Its returned change count is the
  // commit decision; false/zero, exceptions and budget failures discard all
  // staged bytes (including changes to earlier tiles in the same visit).
  // Publish synchronously after every visitor succeeds, never mid-transaction.
  function visit(bounds, visitor) {
    if (typeof visitor !== 'function') throw new TypeError('Tiled PixelBuffer working-set visitor должен быть функцией');
    const staged = [];
    let stagedBytes = 0;
    let changed = 0;
    for (let index = 0; index < safe.tiles.length; index += 1) {
      const tile = safe.tiles[index];
      if (!intersects(tile, bounds)) continue;
      const original = load(index);
      const buffer = clonePixelBuffer(original);
      const rawResult = visitor({
        index,
        count:safe.tiles.length,
        x:tile.x,
        y:tile.y,
        width:tile.width,
        height:tile.height,
        buffer,
      });
      const delta = rawResult == null || rawResult === false ? 0 : rawResult === true ? 1 : Number(rawResult);
      if (!Number.isSafeInteger(delta) || delta < 0) {
        throw new TypeError('Tiled PixelBuffer working-set visitor должен вернуть неотрицательное целое число изменений');
      }
      if (!delta) continue;
      const nextBytes = stagedBytes + buffer.data.byteLength;
      if (!Number.isSafeInteger(nextBytes) || nextBytes > visitByteLimit) {
        throw new RangeError('Tiled PixelBuffer visit превысил private tile byte budget');
      }
      stagedBytes = nextBytes;
      changed += delta;
      if (!Number.isSafeInteger(changed)) throw new RangeError('Tiled PixelBuffer working-set change count переполнен');
      staged.push({ index, buffer });
    }
    publishStaged(staged);
    return changed;
  }

  function forEachPreviewDirty(visitor) {
    if (typeof visitor !== 'function') throw new TypeError('Tiled PixelBuffer preview visitor должен быть функцией');
    for (const index of [...previewDirty]) {
      const tile = safe.tiles[index];
      const buffer = load(index);
      visitor({
        index,
        x:tile.x,
        y:tile.y,
        width:tile.width,
        height:tile.height,
        buffer,
      });
      previewDirty.delete(index);
    }
  }


  function normalizeRegionBounds(bounds) {
    if (!bounds || typeof bounds !== 'object') throw new TypeError('Tiled PixelBuffer region bounds обязательны');
    const values = [bounds.left, bounds.top, bounds.right, bounds.bottom].map(Number);
    if (!values.every(Number.isFinite)) throw new TypeError('Tiled PixelBuffer region bounds должны быть конечными числами');
    const left = Math.max(0, Math.min(safe.width, Math.floor(values[0])));
    const top = Math.max(0, Math.min(safe.height, Math.floor(values[1])));
    const right = Math.max(0, Math.min(safe.width, Math.ceil(values[2])));
    const bottom = Math.max(0, Math.min(safe.height, Math.ceil(values[3])));
    if (right <= left || bottom <= top) return null;
    return { left, top, right, bottom, width:right-left, height:bottom-top };
  }

  function* readRegionSteps(bounds) {
    const area = normalizeRegionBounds(bounds);
    if (!area) return null;
    const regionBytes = area.width * area.height * targetChannels * sampleBytes;
    // Refuse before allocating or decoding any ROI tile. No implicit downcast.
    if (!Number.isSafeInteger(regionBytes) || regionBytes > regionByteLimit) {
      throw new RangeError('Tiled PixelBuffer region byte budget exceeded');
    }
    const Expected = expectedArrayConstructor(safe.bitsPerChannel);
    const data = new Expected(area.width * area.height * targetChannels);
    let copiedPixels = 0;
    for (let index = 0; index < safe.tiles.length; index += 1) {
      const tile = safe.tiles[index];
      if (!intersects(tile, area)) continue;
      const buffer = load(index);
      const left = Math.max(area.left, tile.x);
      const top = Math.max(area.top, tile.y);
      const right = Math.min(area.right, tile.x + tile.width);
      const bottom = Math.min(area.bottom, tile.y + tile.height);
      for (let y = top; y < bottom; y += 1) {
        const sourceOffset = ((y - tile.y) * tile.width + (left - tile.x)) * targetChannels;
        const targetOffset = ((y - area.top) * area.width + (left - area.left)) * targetChannels;
        data.set(buffer.data.subarray(sourceOffset, sourceOffset + (right - left) * targetChannels), targetOffset);
        copiedPixels += right - left;
        // Yield within a single large ROI without changing the row-copy order.
        if (copiedPixels >= 32_768) {
          copiedPixels = 0;
          yield;
        }
      }
    }
    return {
      x:area.left,
      y:area.top,
      buffer:createPixelBuffer({
        width:area.width,
        height:area.height,
        model:safe.model,
        channels:targetChannels,
        bitsPerChannel:safe.bitsPerChannel,
        colorSpace:safe.colorSpace,
        alphaMode:promoteAlpha ? 'straight' : safe.alphaMode,
        profileName:safe.profileName,
        data,
      }),
    };
  }

  function readRegion(bounds) {
    const steps = readRegionSteps(bounds);
    let step = steps.next();
    while (!step.done) step = steps.next();
    return step.value;
  }

  // A cancelled read drops the private region buffer; dirty tiles stay untouched.
  async function readRegionCooperative(bounds, {
    isCancelled = () => false,
    yieldControl = () => new Promise(resolve => setTimeout(resolve, 0)),
  } = {}) {
    if (typeof isCancelled !== 'function' || typeof yieldControl !== 'function') {
      throw new TypeError('Tiled PixelBuffer region read: invalid cancellation callbacks');
    }
    if (isCancelled()) return null;
    const steps = readRegionSteps(bounds);
    let step = steps.next();
    while (!step.done) {
      if (isCancelled()) return null;
      await yieldControl();
      if (isCancelled()) return null;
      step = steps.next();
    }
    return isCancelled() ? null : step.value;
  }

  // Stage changes privately; cancellation must not dirty any working tiles.
  function* writeRegionSteps(region) {
    const x = Math.trunc(Number(region?.x));
    const y = Math.trunc(Number(region?.y));
    const buffer = region?.buffer;
    if (!Number.isSafeInteger(x) || !Number.isSafeInteger(y) || !isPixelBuffer(buffer)) {
      throw new TypeError('Tiled PixelBuffer writeRegion требует region из readRegion()');
    }
    if (
      x < 0 || y < 0 ||
      x + buffer.width > safe.width || y + buffer.height > safe.height ||
      buffer.model !== safe.model ||
      buffer.channels !== targetChannels ||
      buffer.bitsPerChannel !== safe.bitsPerChannel
    ) throw new TypeError('Tiled PixelBuffer writeRegion несовместим с working set');
    if (buffer.data.byteLength > regionByteLimit) {
      throw new RangeError('Tiled PixelBuffer region byte budget exceeded');
    }

    const bounds = { left:x, top:y, right:x+buffer.width, bottom:y+buffer.height };
    const startingRevision = revision;
    const staged = [];
    let stagedBytes = 0; // Private changed tile copies retained until atomic publication.
    let changedPixels = 0;
    let scannedPixels = 0;
    for (let index = 0; index < safe.tiles.length; index += 1) {
      const tile = safe.tiles[index];
      if (!intersects(tile, bounds)) continue;
      const target = load(index);
      const left = Math.max(bounds.left, tile.x);
      const top = Math.max(bounds.top, tile.y);
      const right = Math.min(bounds.right, tile.x + tile.width);
      const bottom = Math.min(bounds.bottom, tile.y + tile.height);
      let nextData = null;
      for (let globalY = top; globalY < bottom; globalY += 1) {
        for (let globalX = left; globalX < right; globalX += 1) {
          const sourceOffset = ((globalY - y) * buffer.width + (globalX - x)) * targetChannels;
          const targetOffset = ((globalY - tile.y) * tile.width + (globalX - tile.x)) * targetChannels;
          let pixelChanged = false;
          for (let channel = 0; channel < targetChannels; channel += 1) {
            if (!Object.is(target.data[targetOffset + channel], buffer.data[sourceOffset + channel])) {
              pixelChanged = true;
              break;
            }
          }
          if (pixelChanged) {
            if (!nextData) {
              const nextStagedBytes = stagedBytes + target.data.byteLength;
              // Check before slice(): even the rejected tile must not be allocated.
              if (!Number.isSafeInteger(nextStagedBytes) || nextStagedBytes > visitByteLimit) {
                throw new RangeError('Tiled PixelBuffer region write превысил private tile byte budget');
              }
              nextData = target.data.slice();
              stagedBytes = nextStagedBytes;
            }
            nextData.set(buffer.data.subarray(sourceOffset, sourceOffset + targetChannels), targetOffset);
            changedPixels += 1;
          }
          // One large ROI remains cancellable; staged arrays stay invisible here.
          if (++scannedPixels >= 32_768) {
            scannedPixels = 0;
            yield;
          }
        }
      }
      if (nextData) staged.push({ index, buffer:createPixelBuffer({ ...target, data:nextData }) });
    }
    // A cooperative writer must never overwrite a newer edit after yielding.
    if (revision !== startingRevision) {
      throw new Error('Tiled PixelBuffer stale region write: newer edit committed');
    }
    // No await/yield during validation, encoding or atomic publication.
    publishStaged(staged);
    return changedPixels;
  }

  function writeRegion(region) {
    const steps = writeRegionSteps(region);
    let step = steps.next();
    while (!step.done) step = steps.next();
    return step.value;
  }

  // null means cancelled; pending staged arrays are simply discarded.
  async function writeRegionCooperative(region, {
    isCancelled = () => false,
    yieldControl = () => new Promise(resolve => setTimeout(resolve, 0)),
  } = {}) {
    if (typeof isCancelled !== 'function' || typeof yieldControl !== 'function') {
      throw new TypeError('Tiled PixelBuffer region write: invalid cancellation callbacks');
    }
    if (isCancelled()) return null;
    const steps = writeRegionSteps(region);
    let step = steps.next();
    while (!step.done) {
      if (isCancelled()) return null;
      await yieldControl();
      if (isCancelled()) return null;
      step = steps.next();
    }
    return isCancelled() ? null : step.value;
  }

  // Assemble privately; never expose the partially serialized tile list.
  // Only modified/promoted tiles need encoding, and groups of four keep the
  // cooperative fallback responsive without adding yields for tiny jobs.
  function* serializeSteps() {
    const tiles = [];
    let total = 0;
    let encodedTiles = 0;
    for (let index = 0; index < safe.tiles.length; index += 1) {
      const tile = safe.tiles[index];
      if (!dirty.has(index) && !promoteAlpha) {
        tiles.push(tile);
        total += tile.rawBytes;
        continue;
      }
      if (encodedTiles && encodedTiles % 4 === 0) yield;
      const writeback = writtenBack.get(index);
      let buffer = loaded.get(index);
      if (!buffer && writeback) {
        total += writeback.rawBytes;
        tiles.push(writeback);
      } else {
        if (!buffer) {
          buffer = decodeSerializedTile(safe, tile);
          if (promoteAlpha) buffer = pixelBufferWithStraightAlpha(buffer);
        }
        const bytes = canonicalTileBytes(buffer, 0, 0, tile.width, tile.height);
        total += bytes.byteLength;
        tiles.push({
          ...tile,
          rawBytes:bytes.byteLength,
          dataUrl:bytesToDataUrl(bytes, PIXEL_BUFFER_TILE_MIME),
        });
      }
      encodedTiles += 1;
    }
    if (total !== targetRawBytes) throw new RangeError('Tiled PixelBuffer working-set serialization имеет несогласованный byte budget');
    return {
      ...safe,
      channels:targetChannels,
      alphaMode:promoteAlpha ? 'straight' : safe.alphaMode,
      rawBytes:targetRawBytes,
      tiles,
    };
  }

  function serialize() {
    const steps = serializeSteps();
    let next = steps.next();
    while (!next.done) next = steps.next();
    return next.value;
  }

  // null signals cancellation. The original source remains immutable; even
  // completed private payloads from prior checkpoints are discarded.
  async function serializeCooperative({
    isCancelled = () => false,
    yieldControl = () => new Promise(resolve => setTimeout(resolve, 0)),
  } = {}) {
    if (typeof isCancelled !== 'function' || typeof yieldControl !== 'function') {
      throw new TypeError('Tiled PixelBuffer serialization: invalid cancellation callbacks');
    }
    if (isCancelled()) return null;
    const steps = serializeSteps();
    let next = steps.next();
    while (!next.done) {
      if (isCancelled()) return null;
      await yieldControl();
      if (isCancelled()) return null;
      next = steps.next();
    }
    return isCancelled() ? null : next.value;
  }

  return {
    kind:PIXEL_BUFFER_TILED_SOURCE_KIND,
    width:safe.width,
    height:safe.height,
    model:safe.model,
    channels:targetChannels,
    bitsPerChannel:safe.bitsPerChannel,
    promotedAlpha:promoteAlpha,
    visit,
    forEachPreviewDirty,
    readRegion,
    readRegionCooperative,
    writeRegion,
    writeRegionCooperative,
    serialize,
    serializeCooperative,
    get loadedTileCount() { return loaded.size; },
    get residentTileBytes() { return residentBytes; },
    get maxResidentBytes() { return residentLimit; },
    get maxRegionBytes() { return regionByteLimit; },
    get writtenBackTileCount() { return writtenBack.size; },
    get encodedDirtyTileBytes() { return encodedDirtyBytes; },
    get maxEncodedDirtyBytes() { return encodedLimit; },
    get dirtyTileCount() { return dirty.size; },
  };
}

// A bounded alternative to fixed tile/stripe fragmentation. Sort only small
// frozen selections, then merge touching horizontal runs across at most eight
// adjacent scanlines. This deliberately does not chase arbitrarily large
// connected components (which can recreate an oversized bounding rectangle).
// Caps bound sort memory, run count and number of private ROI allocations.
function planAdaptiveTiledInpaintRuns(selectedIndices, width, height, padding, maxLayerPixels, chargePlanningVisit = () => {}) {
  const MAX_SORTED_PIXELS = 65_536;
  const MAX_RUNS = 4_096;
  const MAX_REGIONS = 256;
  const MAX_GROUP_ROWS = 8;
  if (selectedIndices.length > MAX_SORTED_PIXELS) return null;
  // Reserve a bounded sort allowance before cloning the frozen indices.
  chargePlanningVisit(selectedIndices.length * 16);
  // InpaintFromIndices accepts arbitrary input order. Numeric sorting makes
  // identical frozen masks produce exactly the same regions across paths.
  const ordered = Uint32Array.from(selectedIndices).sort();
  const groups = [];
  let runCount = 0;
  for (let i = 0; i < ordered.length;) {
    chargePlanningVisit();
    const first = ordered[i], y = Math.floor(first / width);
    const left = first - y * width, start = i++;
    let right = left + 1;
    while (i < ordered.length && ordered[i] === ordered[i - 1] + 1 &&
           Math.floor(ordered[i] / width) === y) {
      right += 1;
      i += 1;
    }
    if (++runCount > MAX_RUNS) return null;
    const previous = groups[groups.length - 1];
    const adjacent = previous && y === previous.lastY + 1 &&
      y - previous.minY < MAX_GROUP_ROWS &&
      left <= previous.lastRight + 1 && right >= previous.lastLeft - 1;
    let group;
    if (adjacent) {
      group = previous;
      group.minX = Math.min(group.minX, left);
      group.maxX = Math.max(group.maxX, right - 1);
      group.maxY = y;
      group.lastY = y;
      group.lastLeft = left;
      group.lastRight = right;
    } else {
      if (groups.length >= MAX_REGIONS) return null;
      group = {
        minX:left, maxX:right - 1, minY:y, maxY:y,
        lastY:y, lastLeft:left, lastRight:right, indices:[],
      };
      groups.push(group);
    }
    for (let j = start; j < i; j += 1) {
      chargePlanningVisit();
      group.indices.push(ordered[j]);
    }
  }
  if (groups.length < 2) return null;
  let totalArea = 0;
  for (const group of groups) {
    group.bounds = {
      left:Math.max(0, group.minX - padding),
      top:Math.max(0, group.minY - padding),
      right:Math.min(width, group.maxX + 1 + padding),
      bottom:Math.min(height, group.maxY + 1 + padding),
    };
    totalArea += (group.bounds.right - group.bounds.left) *
      (group.bounds.bottom - group.bounds.top);
    if (totalArea > maxLayerPixels) return null;
  }
  return groups;
}

// 010E-B2: bounded 8-connected horizontal-run components within eight-row
// bands. Unlike the greedy previous-run planner, this joins forks, merges and
// multiple simultaneous components irrespective of original index order.
// Caps also bound sorting, adjacency checks, and private region allocations.
function planConnectedTiledInpaintRunBands(selectedIndices, width, height, padding, maxLayerPixels, chargePlanningVisit = () => {}) {
  const MAX_SORTED_PIXELS = 65_536;
  const MAX_RUNS = 4_096;
  const MAX_LINK_CHECKS = 32_768;
  const MAX_REGIONS = 256;
  const BAND_HEIGHT = 8;
  if (selectedIndices.length > MAX_SORTED_PIXELS) return null;
  // Reserve a bounded sort allowance before cloning the frozen indices.
  chargePlanningVisit(selectedIndices.length * 16);
  const ordered = Uint32Array.from(selectedIndices).sort();
  const runs = [];
  for (let i = 0; i < ordered.length;) {
    chargePlanningVisit();
    const first = ordered[i], y = Math.floor(first / width);
    const left = first - y * width, start = i++;
    let right = left + 1;
    while (i < ordered.length && ordered[i] === ordered[i - 1] + 1 &&
           Math.floor(ordered[i] / width) === y) {
      right++;
      i++;
    }
    if (runs.length >= MAX_RUNS) return null;
    runs.push({ y, left, right, start, end:i });
  }
  const parents = Int32Array.from({ length:runs.length }, (_, i) => i);
  const root = index => {
    while (parents[index] !== index) {
      parents[index] = parents[parents[index]];
      index = parents[index];
    }
    return index;
  };
  const join = (left, right) => {
    const a = root(left), b = root(right);
    if (a !== b) parents[Math.max(a, b)] = Math.min(a, b);
  };
  let lastY = -2, previousRow = [], currentRow = [], cursor = 0, checks = 0;
  for (let i = 0; i < runs.length; i++) {
    chargePlanningVisit();
    const run = runs[i];
    if (run.y !== lastY) {
      previousRow = run.y === lastY + 1 ? currentRow : [];
      currentRow = [];
      cursor = 0;
      lastY = run.y;
    }
    // Never connect across band boundaries: this bounds each private ROI's
    // height even if the original connected component spans the whole image.
    if (run.y % BAND_HEIGHT !== 0) {
      while (cursor < previousRow.length && runs[previousRow[cursor]].right < run.left) {
        if (++checks > MAX_LINK_CHECKS) return null;
        chargePlanningVisit();
        cursor++;
      }
      for (let j = cursor; j < previousRow.length; j++) {
        const neighbor = runs[previousRow[j]];
        if (neighbor.left > run.right) break;
        if (++checks > MAX_LINK_CHECKS) return null;
        chargePlanningVisit();
        if (neighbor.right >= run.left) join(i, previousRow[j]);
      }
    }
    currentRow.push(i);
  }
  const components = new Map();
  for (let i = 0; i < runs.length; i++) {
    chargePlanningVisit();
    const run = runs[i], id = root(i);
    let group = components.get(id);
    if (!group) {
      if (components.size >= MAX_REGIONS) return null;
      group = { minX:run.left, maxX:run.right - 1,
        minY:run.y, maxY:run.y, runs:[] };
      components.set(id, group);
    }
    group.minX = Math.min(group.minX, run.left);
    group.maxX = Math.max(group.maxX, run.right - 1);
    group.minY = Math.min(group.minY, run.y);
    group.maxY = Math.max(group.maxY, run.y);
    group.runs.push(run);
  }
  if (components.size < 2) return null;
  let area = 0;
  for (const group of components.values()) {
    chargePlanningVisit();
    group.bounds = {
      left:Math.max(0, group.minX - padding),
      top:Math.max(0, group.minY - padding),
      right:Math.min(width, group.maxX + 1 + padding),
      bottom:Math.min(height, group.maxY + 1 + padding),
    };
    area += (group.bounds.right - group.bounds.left) *
      (group.bounds.bottom - group.bounds.top);
    if (area > maxLayerPixels) return null;
  }
  const groups = [...components.values()];
  for (const group of groups) {
    group.indices = [];
    for (const run of group.runs) {
      chargePlanningVisit();
      for (let i = run.start; i < run.end; i++) {
        chargePlanningVisit();
        group.indices.push(ordered[i]);
      }
    }
    delete group.runs;
  }
  return groups;
}

// Content-Aware Fill keeps source tiles private until exact-owner publication.
// A frozen selected-index snapshot (not a full-document alpha plane) is shared
// by synchronous and cooperative selection scanners.
function newTiledInpaintSelection(width, height) {
  return { selected:0, minX:width, minY:height, maxX:-1, maxY:-1, selectedIndices:[] };
}

function recordTiledInpaintSelection(scan, x, y, width, maxFillPixels) {
  scan.selected += 1;
  if (scan.selected <= maxFillPixels) scan.selectedIndices.push(y * width + x);
  if (x < scan.minX) scan.minX = x;
  if (y < scan.minY) scan.minY = y;
  if (x > scan.maxX) scan.maxX = x;
  if (y > scan.maxY) scan.maxY = y;
}

function* inpaintFrozenTiledSelectionSteps(source, working, scan, {
  halo, maxLayerPixels, maxFillPixels,
}) {
  const { width, height } = working;
  const { selected, minX, minY, maxX, maxY, selectedIndices } = scan;
  const noChange = { source, changed:0, filled:0, changedTiles:0, loadedTiles:0 };
  if (!selected || selected === width * height) return noChange;
  if (selected > maxFillPixels) {
    throw new RangeError('Контент-заливка: выделено больше безопасного лимита ' + maxFillPixels + ' px');
  }

  const requestedHalo = Math.trunc(Number(halo));
  const padding = Number.isFinite(requestedHalo) ? Math.max(1, Math.min(128, requestedHalo)) : 24;
  const bounds = {
    left:Math.max(0, minX - padding),
    top:Math.max(0, minY - padding),
    right:Math.min(width, maxX + 1 + padding),
    bottom:Math.min(height, maxY + 1 + padding),
  };
  const area = (bounds.right - bounds.left) * (bounds.bottom - bounds.top);
  if (area > maxLayerPixels) {
    // Planning checkpoints are consumed by the cooperative runner before
    // any private ROI is decoded. The synchronous/Worker runner simply
    // resumes these steps; the chosen groups and native bytes stay identical.
    const PLANNING_CHECKPOINT_PIXELS = 32_768;
    const MAX_PLANNING_VISITS = 4_194_304;
    let planningVisits = 0;
    const chargePlanningVisit = (count = 1) => {
      planningVisits += count;
      if (planningVisits > MAX_PLANNING_VISITS) {
        throw new RangeError('Контент-заливка: превышен лимит планирования ' + MAX_PLANNING_VISITS + ' операций');
      }
    };
    // First try halo-disjoint groups for historical texture-search parity.
    // When a connected/sparse selection merges into a huge bounding box,
    // fall back to independent bounded tile fragments. Every fragment uses
    // the SAME global frozen selection as the donor-exclusion authority.
    const oversized = () => new RangeError('Контент-заливка: рабочая область ' + area + ' px превышает безопасный лимит ' + maxLayerPixels + ' px');
    const tileSize = source.tileSize, columns = Math.ceil(width / tileSize);
    const occupied = new Map();
    for (const index of selectedIndices) {
      chargePlanningVisit();
      if (planningVisits % PLANNING_CHECKPOINT_PIXELS === 0) yield { kind:'planningCheckpoint' };
      const x = index % width, y = Math.floor(index / width);
      const tx = Math.floor(x / tileSize), ty = Math.floor(y / tileSize);
      const key = ty * columns + tx;
      const cell = occupied.get(key);
      if (cell) {
        cell.left = Math.min(cell.left, x);
        cell.top = Math.min(cell.top, y);
        cell.right = Math.max(cell.right, x + 1);
        cell.bottom = Math.max(cell.bottom, y + 1);
        continue;
      }
      // Source topology is capped by MAX_PIXEL_BUFFER_SOURCE_TILES. For a wide
      // but sparse selection, a fixed 256-cell cutoff is unnecessarily small:
      // enforce the actual source-tile cap, then the aggregate ROI pixel budget.
      if (occupied.size >= MAX_PIXEL_BUFFER_SOURCE_TILES) throw oversized();
      occupied.set(key, { key, left:x, top:y, right:x + 1, bottom:y + 1 });
    }
    const cells = [...occupied.values()];
    const makeFragments = () => cells.map(cell => ({ ...cell, keys:[cell.key], indices:[] }));
    // Pairwise halo-group merging is intentionally limited to 256 occupied
    // cells (quadratic comparisons, repeated merges). Above that threshold,
    // plan independent bounded cells in a linear pass instead. Each cell still
    // shares the global frozen selection donor-exclusion bitmap.
    const groups = cells.length <= 256 ? makeFragments() : null;
    // Preserve the old disjoint grouping whenever it fits the aggregate cap.
    for (let i = 0; groups && i < groups.length; i += 1) {
      let merged = false;
      for (let j = i + 1; j < groups.length; j += 1) {
        chargePlanningVisit();
      if (planningVisits % PLANNING_CHECKPOINT_PIXELS === 0) yield { kind:'planningCheckpoint' };
        const a = groups[i], b = groups[j];
        if (a.left - padding >= b.right + padding ||
            b.left - padding >= a.right + padding ||
            a.top - padding >= b.bottom + padding ||
            b.top - padding >= a.bottom + padding) continue;
        a.left = Math.min(a.left, b.left);
        a.top = Math.min(a.top, b.top);
        a.right = Math.max(a.right, b.right);
        a.bottom = Math.max(a.bottom, b.bottom);
        a.keys.push(...b.keys);
        groups.splice(j, 1);
        merged = true;
        break;
      }
      if (merged) i = -1;
    }

    function* planRegions(candidate) {
      const byTile = new Map();
      for (const group of candidate) {
        group.indices = [];
        group.minX = width; group.minY = height; group.maxX = -1; group.maxY = -1;
        for (const key of group.keys) byTile.set(key, group);
      }
      for (const index of selectedIndices) {
        chargePlanningVisit();
      if (planningVisits % PLANNING_CHECKPOINT_PIXELS === 0) yield { kind:'planningCheckpoint' };
        const x = index % width, y = Math.floor(index / width);
        const group = byTile.get(Math.floor(y / tileSize) * columns + Math.floor(x / tileSize));
        group.indices.push(index);
        group.minX = Math.min(group.minX, x);
        group.minY = Math.min(group.minY, y);
        group.maxX = Math.max(group.maxX, x);
        group.maxY = Math.max(group.maxY, y);
      }
      let totalArea = 0;
      for (const group of candidate) {
        group.bounds = {
          left:Math.max(0, group.minX - padding), top:Math.max(0, group.minY - padding),
          right:Math.min(width, group.maxX + 1 + padding),
          bottom:Math.min(height, group.maxY + 1 + padding),
        };
        totalArea += (group.bounds.right - group.bounds.left) * (group.bounds.bottom - group.bounds.top);
        if (totalArea > maxLayerPixels) return null;
      }
      return candidate;
    }

    let planned = groups?.length > 1 ? yield* planRegions(groups) : null;
    if (!planned) planned = yield* planRegions(makeFragments());

    // Dense islands can exceed the aggregate halo budget with per-tile
    // fragments even though their filled pixels fit comfortably. Try bounded
    // horizontal strips, optionally split into fixed-width segments. A first
    // pass computes only group extents (not copies of millions of indices);
    // allocate the group index lists only for the winning plan.
    if (!planned) {
      let best = null;
      const segmentWidths = [...new Set([128, 256, width].map(value => Math.min(width, value)))];
      for (const stripHeight of [32, 64, 128, 256]) {
        for (const segmentWidth of segmentWidths) {
          const segments = Math.ceil(width / segmentWidth);
          const candidates = new Map();
          let tooMany = false;
          for (const index of selectedIndices) {
            chargePlanningVisit();
      if (planningVisits % PLANNING_CHECKPOINT_PIXELS === 0) yield { kind:'planningCheckpoint' };
            const y = Math.floor(index / width), x = index - y * width;
            const key = Math.floor(y / stripHeight) * segments + Math.floor(x / segmentWidth);
            let group = candidates.get(key);
            if (!group) {
              if (candidates.size >= 256) { tooMany = true; break; }
              group = { key, minX:x, maxX:x, minY:y, maxY:y };
              candidates.set(key, group);
            } else {
              group.minX = Math.min(group.minX, x);
              group.maxX = Math.max(group.maxX, x);
              group.minY = Math.min(group.minY, y);
              group.maxY = Math.max(group.maxY, y);
            }
          }
          if (tooMany) continue;
          let totalArea = 0;
          for (const group of candidates.values()) {
            group.bounds = {
              left:Math.max(0, group.minX - padding),
              top:Math.max(0, group.minY - padding),
              right:Math.min(width, group.maxX + 1 + padding),
              bottom:Math.min(height, group.maxY + 1 + padding),
            };
            totalArea += (group.bounds.right - group.bounds.left) *
              (group.bounds.bottom - group.bounds.top);
            if (totalArea > maxLayerPixels) break;
          }
          if (totalArea > maxLayerPixels) continue;
          if (!best || totalArea < best.area ||
              (totalArea === best.area && candidates.size < best.groups.size)) {
            best = { area:totalArea, groups:candidates, stripHeight, segmentWidth, segments };
          }
        }
      }
      if (best) {
        // Stripe keys are geometric, so input index ordering cannot affect
        // region execution order. Original-selection donors remain globally
        // excluded by selectionBits in the common region executor below.
        planned = [...best.groups.values()].sort((a, b) => a.key - b.key);
        for (const group of planned) group.indices = [];
        for (const index of selectedIndices) {
          chargePlanningVisit();
      if (planningVisits % PLANNING_CHECKPOINT_PIXELS === 0) yield { kind:'planningCheckpoint' };
          const y = Math.floor(index / width), x = index - y * width;
          const key = Math.floor(y / best.stripHeight) * best.segments +
            Math.floor(x / best.segmentWidth);
          best.groups.get(key).indices.push(index);
        }
      }
    }
    // If fixed stripes still exceed the budget, try small touching horizontal
    // runs. The planner has strict sorting/run/region caps; a pathological
    // checkerboard falls back to the existing atomic refusal.
    if (!planned) {
      planned = planAdaptiveTiledInpaintRuns(
        selectedIndices, width, height, padding, maxLayerPixels, chargePlanningVisit);
    }
    // A forked/parallel 8-connected mask may have several runs per scanline.
    // The greedy path cannot associate those runs across rows; use bounded
    // union-find inside short bands before the existing atomic refusal.
    if (!planned) {
      planned = planConnectedTiledInpaintRunBands(
        selectedIndices, width, height, padding, maxLayerPixels, chargePlanningVisit);
    }
    if (!planned) {
      if (groups?.length === 1) throw oversized();
      throw new RangeError('Контент-заливка: сумма рабочих областей превышает безопасный лимит ' + maxLayerPixels + ' px');
    }

    // A 1-bit global snapshot covers only frozen indices, not the mutable
    // tile working set. Adjacent fragment halos can overlap; a selected pixel
    // from ANY fragment is forbidden as a donor or PatchMatch context even
    // after a previous fragment has filled it.
    const selectionBits = new Uint8Array(Math.ceil(width * height / 8));
    for (const index of selectedIndices) {
      chargePlanningVisit();
      if (planningVisits % PLANNING_CHECKPOINT_PIXELS === 0) yield { kind:'planningCheckpoint' };
      selectionBits[index >> 3] |= 1 << (index & 7);
    }
    let totalFilled = 0, totalChanged = 0;
    for (const group of planned) {
      const rect = group.bounds, regionWidth = rect.right - rect.left;
      const mask = new Uint8Array(regionWidth * (rect.bottom - rect.top));
      for (const index of group.indices) {
        chargePlanningVisit();
      if (planningVisits % PLANNING_CHECKPOINT_PIXELS === 0) yield { kind:'planningCheckpoint' };
        const x = index % width, y = Math.floor(index / width);
        mask[(y - rect.top) * regionWidth + (x - rect.left)] = 1;
      }
      const region = yield { kind:'readRegion', bounds:rect };
      const filled = yield { kind:'inpaint', buffer:region.buffer, options:{
        isAllowed:(x, y) => mask[y * regionWidth + x] === 1,
        isDonorExcluded:(x, y) => {
          const index = (rect.top + y) * width + rect.left + x;
          return (selectionBits[index >> 3] & (1 << (index & 7))) !== 0;
        },
        maxLayerPixels, maxFillPixels, preserveAlpha:true,
      } };
      if (filled !== group.indices.length) {
        throw new RangeError('Контент-заливка: для отдельной области не найдены все доноры');
      }
      totalChanged += yield { kind:'writeRegion', region };
      totalFilled += filled;
      // No private tile escapes before the full job finishes.
      yield;
    }
    const serialized = totalChanged ? yield { kind:'serialize' } : source;
    return {
      source:serialized, changed:totalChanged,
      filled:totalFilled, changedTiles:working.dirtyTileCount, loadedTiles:working.loadedTileCount,
    };
  }
  // The per-ROI mask is bounded by maxLayerPixels; no full-document mask or
  // second call into potentially mutable/expensive selection geometry is needed.
  const selectionMask = new Uint8Array(area);
  const regionWidth = bounds.right - bounds.left;
  for (const index of selectedIndices) {
    const x = index % width, y = Math.floor(index / width);
    selectionMask[(y - bounds.top) * regionWidth + (x - bounds.left)] = 1;
  }
  const region = yield { kind:'readRegion', bounds };
  const filled = yield { kind:'inpaint', buffer:region.buffer, options:{
    isAllowed:(x, y) => selectionMask[y * regionWidth + x] === 1,
    maxLayerPixels,
    maxFillPixels, preserveAlpha:true,
  } };
  if (!filled) return { ...noChange, loadedTiles:working.loadedTileCount };
  const changed = yield { kind:'writeRegion', region };
  // Yield before serializing the one-ROI result.
  yield;
  const serialized = changed ? yield { kind:'serialize' } : source;
  return {
    source:serialized,
    changed,
    filled,
    changedTiles:working.dirtyTileCount,
    loadedTiles:working.loadedTileCount,
  };
}

// Synchronous and detached Worker callers exhaust the same deterministic steps.
function inpaintFrozenTiledSelection(source, working, scan, options) {
  const steps = inpaintFrozenTiledSelectionSteps(source, working, scan, options);
  let step = steps.next();
  while (!step.done) {
    if (step.value?.kind === 'inpaint') {
      step = steps.next(inpaintPixelBuffer(step.value.buffer, step.value.options));
    } else if (step.value?.kind === 'readRegion') {
      step = steps.next(working.readRegion(step.value.bounds));
    } else if (step.value?.kind === 'writeRegion') {
      step = steps.next(working.writeRegion(step.value.region));
    } else if (step.value?.kind === 'serialize') {
      step = steps.next(working.serialize());
    } else {
      step = steps.next();
    }
  }
  return step.value;
}

// The asynchronous fallback also yields inside the deterministic single-ROI
// kernel, without committing its working tiles until the entire job finishes.
async function inpaintFrozenTiledSelectionCooperative(source, working, scan, options, {
  isCancelled, yieldControl,
}) {
  const cancelled = () => ({ source, changed:0, filled:0, changedTiles:0, loadedTiles:0, cancelled:true });
  const steps = inpaintFrozenTiledSelectionSteps(source, working, scan, options);
  let step = steps.next();
  while (!step.done) {
    if (isCancelled()) return cancelled();
    if (step.value?.kind === 'inpaint') {
      const filled = await inpaintPixelBufferCooperative(step.value.buffer, step.value.options,
        { isCancelled, yieldControl });
      if (filled === null || isCancelled()) return cancelled();
      step = steps.next(filled);
      continue;
    }
    if (step.value?.kind === 'readRegion') {
      const region = await working.readRegionCooperative(step.value.bounds, { isCancelled, yieldControl });
      if (region === null || isCancelled()) return cancelled();
      step = steps.next(region);
      continue;
    }
    if (step.value?.kind === 'writeRegion') {
      const changed = await working.writeRegionCooperative(step.value.region, { isCancelled, yieldControl });
      if (changed === null || isCancelled()) return cancelled();
      step = steps.next(changed);
      continue;
    }
    if (step.value?.kind === 'serialize') {
      const serialized = await working.serializeCooperative({ isCancelled, yieldControl });
      if (serialized === null || isCancelled()) return cancelled();
      step = steps.next(serialized);
      continue;
    }
    await yieldControl();
    if (isCancelled()) return cancelled();
    step = steps.next();
  }
  return isCancelled() ? cancelled() : step.value;
}

// Frozen Worker indices use one validator for synchronous and cooperative paths.
function prepareTiledInpaintFromIndices(source, selectedIndices, maxBytes, maxFillPixels) {
  if (!Array.isArray(selectedIndices) && !(selectedIndices instanceof Uint32Array)) {
    throw new TypeError('Tiled inpaint Worker: frozen selection indices must be an Array or Uint32Array');
  }
  const width = Number(source?.width);
  const height = Number(source?.height);
  const total = width * height;
  const maxPixels = Math.floor(MAX_PIXEL_BUFFER_SOURCE_BYTES / 3);
  if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height) ||
      width < 1 || height < 1 || !Number.isSafeInteger(total) || total > maxPixels) {
    throw new RangeError('Tiled inpaint Worker: invalid source geometry');
  }
  if (selectedIndices.length > total) {
    throw new RangeError('Tiled inpaint Worker: invalid or duplicate selected index');
  }

  const working = createSerializedPixelBufferTileWorkingSet(source, { maxBytes });
  if (!working) return null;
  const seen = new Uint8Array(Math.ceil(total / 8));
  const scan = newTiledInpaintSelection(width, height);
  for (const index of selectedIndices) {
    if (!Number.isSafeInteger(index) || index < 0 || index >= total) {
      throw new RangeError('Tiled inpaint Worker: invalid or duplicate selected index');
    }
    const byte = Math.floor(index / 8), bit = 1 << (index % 8);
    if (seen[byte] & bit) {
      throw new RangeError('Tiled inpaint Worker: invalid or duplicate selected index');
    }
    seen[byte] |= bit;
    recordTiledInpaintSelection(scan, index % width, Math.floor(index / width), width, maxFillPixels);
  }
  return { working, scan };
}

export function inpaintTiledPixelBufferSourceFromIndices(source, {
  selectedIndices,
  halo = 24,
  maxLayerPixels = 8_000_000,
  maxFillPixels = 2_000_000,
  maxBytes = MAX_PIXEL_BUFFER_SOURCE_BYTES,
} = {}) {
  const prepared = prepareTiledInpaintFromIndices(source, selectedIndices, maxBytes, maxFillPixels);
  if (!prepared) return null;
  return inpaintFrozenTiledSelection(source, prepared.working, prepared.scan, { halo, maxLayerPixels, maxFillPixels });
}

// UI fallback yields before the first ROI, within large kernels, and between
// private ROIs. No source tile escapes before the complete job commits.
export async function inpaintTiledPixelBufferSourceFromIndicesCooperative(source, {
  selectedIndices,
  halo = 24,
  maxLayerPixels = 8_000_000,
  maxFillPixels = 2_000_000,
  maxBytes = MAX_PIXEL_BUFFER_SOURCE_BYTES,
  isCancelled = () => false,
  yieldControl = () => new Promise(resolve => setTimeout(resolve, 0)),
} = {}) {
  if (typeof isCancelled !== 'function' || typeof yieldControl !== 'function') {
    throw new TypeError('Контент-заливка: неверный callback отмены или yield');
  }
  const prepared = prepareTiledInpaintFromIndices(source, selectedIndices, maxBytes, maxFillPixels);
  if (!prepared) return null;
  const cancelled = () => ({ source, changed:0, filled:0, changedTiles:0, loadedTiles:0, cancelled:true });
  if (isCancelled()) return cancelled();
  await yieldControl();
  if (isCancelled()) return cancelled();
  return inpaintFrozenTiledSelectionCooperative(source, prepared.working, prepared.scan,
    { halo, maxLayerPixels, maxFillPixels }, { isCancelled, yieldControl });
}

// Historical synchronous API remains deterministic for callers and profiles.
export function inpaintTiledPixelBufferSource(source, {
  isAllowed,
  halo = 24,
  maxLayerPixels = 8_000_000,
  maxFillPixels = 2_000_000,
  maxBytes = MAX_PIXEL_BUFFER_SOURCE_BYTES,
} = {}) {
  if (typeof isAllowed !== 'function') throw new TypeError('Контент-заливка требует frozen isAllowed predicate');
  const working = createSerializedPixelBufferTileWorkingSet(source, { maxBytes });
  if (!working) return null;
  const { width, height } = working;
  const scan = newTiledInpaintSelection(width, height);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (isAllowed(x, y)) recordTiledInpaintSelection(scan, x, y, width, maxFillPixels);
    }
  }
  return inpaintFrozenTiledSelection(source, working, scan, { halo, maxLayerPixels, maxFillPixels });
}

// Yield through a real macrotask between bounded scan chunks so navigation or
// document changes can invalidate a pending job before expensive ROI decoding.
// The fallback also yields inside a large private ROI kernel, while the
// detached Worker remains the preferred path for expensive selections.
export async function inpaintTiledPixelBufferSourceCooperative(source, {
  isAllowed,
  isCancelled = () => false,
  yieldControl = () => new Promise(resolve => setTimeout(resolve, 0)),
  scanChunkPixels = 32_768,
  halo = 24,
  maxLayerPixels = 8_000_000,
  maxFillPixels = 2_000_000,
  maxBytes = MAX_PIXEL_BUFFER_SOURCE_BYTES,
} = {}) {
  if (typeof isAllowed !== 'function') throw new TypeError('Контент-заливка требует frozen isAllowed predicate');
  if (typeof isCancelled !== 'function' || typeof yieldControl !== 'function') {
    throw new TypeError('Контент-заливка: неверный callback отмены или yield');
  }
  const working = createSerializedPixelBufferTileWorkingSet(source, { maxBytes });
  if (!working) return null;
  const { width, height } = working;
  const scan = newTiledInpaintSelection(width, height);
  const chunk = Math.max(1, Math.min(262_144, Math.trunc(Number(scanChunkPixels) || 32_768)));
  const cancelled = () => ({ source, changed:0, filled:0, changedTiles:0, loadedTiles:0, cancelled:true });
  const total = width * height;
  for (let start = 0; start < total; start += chunk) {
    if (isCancelled()) return cancelled();
    if (start > 0) {
      await yieldControl();
      if (isCancelled()) return cancelled();
    }
    const end = Math.min(total, start + chunk);
    for (let index = start; index < end; index += 1) {
      const y = Math.floor(index / width);
      const x = index - y * width;
      if (isAllowed(x, y)) recordTiledInpaintSelection(scan, x, y, width, maxFillPixels);
    }
  }
  if (isCancelled()) return cancelled();
  return inpaintFrozenTiledSelectionCooperative(source, working, scan, { halo, maxLayerPixels, maxFillPixels }, { isCancelled, yieldControl });
}

export function deserializePixelBufferSource(source,{maxBytes=MAX_PIXEL_BUFFER_SOURCE_BYTES}={}){
  const safe=sanitizeSerializedPixelBufferSource(source,{maxBytes}); if(!safe)throw new TypeError('Некорректный serialized PixelBuffer source');
  if(safe.kind===PIXEL_BUFFER_SOURCE_KIND){
    const bytes=dataUrlToBytes(safe.dataUrl,{maxBytes:safe.rawBytes});
    if(bytes.byteLength!==safe.rawBytes)throw new RangeError('Serialized PixelBuffer source имеет неверный размер');
    const samples=safe.width*safe.height*safe.channels;
    return createPixelBuffer({width:safe.width,height:safe.height,model:safe.model,channels:safe.channels,bitsPerChannel:safe.bitsPerChannel,
      colorSpace:safe.colorSpace,alphaMode:safe.alphaMode,profileName:safe.profileName,data:decodeCanonicalSamples(bytes,safe.bitsPerChannel,samples)});
  }
  const Expected=expectedArrayConstructor(safe.bitsPerChannel),data=new Expected(safe.width*safe.height*safe.channels);
  for(const tile of safe.tiles){
    const decoded=decodeSerializedTile(safe,tile);
    for(let row=0;row<tile.height;row+=1){
      const sourceOffset=row*tile.width*safe.channels,targetOffset=((tile.y+row)*safe.width+tile.x)*safe.channels;
      data.set(decoded.data.subarray(sourceOffset,sourceOffset+tile.width*safe.channels),targetOffset);
    }
  }
  return createPixelBuffer({width:safe.width,height:safe.height,model:safe.model,channels:safe.channels,bitsPerChannel:safe.bitsPerChannel,
    colorSpace:safe.colorSpace,alphaMode:safe.alphaMode,profileName:safe.profileName,data});
}

// Serialized sources are immutable envelopes: decoding always allocates fresh
// typed data. That first decoded plane is already caller-owned and writable;
// cloning it again would allocate an unnecessary second full native plane.
export function deserializeEditablePixelBufferSource(source, {
  maxBytes = MAX_PIXEL_BUFFER_SOURCE_BYTES,
  requireAlpha = false,
} = {}) {
  const decoded = deserializePixelBufferSource(source, { maxBytes });
  const alphaChannels = channelRange(decoded.model).max;
  return requireAlpha && decoded.channels !== alphaChannels
    ? pixelBufferWithStraightAlpha(decoded)
    : decoded;
}

export function pixelBufferByteLength(buffer) {
  if (!isPixelBuffer(buffer)) throw new TypeError('Ожидался PixelBuffer');
  return buffer.data.byteLength;
}
