import {
  affineTransformMaxScale, clamp, layerLocalTransform,
  multiplyAffineTransforms, normalizeAffineTransform,
} from './geometry.js';
import { createRasterLayer, checkedCanvasSize, DEFAULT_LAYER_FILTERS, sanitizeFilters } from './state.js';
import { applyMaskControlsAlpha, hexToRgb } from './pixels.js';
import { deserializePixelBufferSource, compositePixelBufferLayers, compositeNativeRgb16ClippingStack, MAX_HIGH_DEPTH_COMPOSITE_BYTES } from './pixel-buffer.js';

// Shared native raster preparation and bounded isolated-group compositor.
// Export and eligible display preview consume the same typed group boundaries.

export function canvasRgbaPixels(canvas,label){
  try{
    return canvas.getContext('2d',{alpha:true,willReadFrequently:true}).getImageData(0,0,canvas.width,canvas.height).data;
  }catch(error){
    throw new Error(`${label}: не удалось прочитать пиксели (${error?.message||error})`);
  }
}

export async function prepareNativeRasterMaskPixels(layer,bounds,{createCanvas,renderLayer}){
  if(!layer.mask)return null;
  const canvas=createCanvas();canvas.width=bounds.width;canvas.height=bounds.height;
  const ctx=canvas.getContext('2d',{alpha:true,willReadFrequently:true});
  let maskScale=1;
  if(layer.mask.dataUrl){
    // Adjustment masks are document-scoped, even when their canonical layer
    // has the default 1x1 geometry. Exporting through layerLocalTransform
    // otherwise collapses a full-document raster mask into one pixel.
    const documentMask=layer.type==='adjustment'||layer.type==='group';
    const localWidth=documentMask?bounds.width:Math.max(1,Number(layer.width)||1);
    const localHeight=documentMask?bounds.height:Math.max(1,Number(layer.height)||1);
    const source=createCanvas();
    source.width=Math.max(1,Math.ceil(localWidth));
    source.height=Math.max(1,Math.ceil(localHeight));
    checkedCanvasSize(source.width,source.height,`PSD mask source «${layer.name||'Без имени'}»`);
    const sourceCtx=source.getContext('2d',{alpha:true,willReadFrequently:true});
    const maskLayer=createRasterLayer({
      name:`${layer.name||'Слой'} — mask`,
      x:0,y:0,width:localWidth,height:localHeight,
      scaleX:1,scaleY:1,rotation:0,
      opacity:1,blendMode:'source-over',dataUrl:layer.mask.dataUrl,
      filters:{...DEFAULT_LAYER_FILTERS},styles:null,mask:null,
    });
    await renderLayer(sourceCtx,maskLayer);
    const relative=normalizeAffineTransform(layer.mask.transform);
    const world=documentMask?relative:multiplyAffineTransforms(layerLocalTransform(layer),relative);
    maskScale=affineTransformMaxScale(world);
    ctx.setTransform(world.a,world.b,world.c,world.d,world.e-bounds.x,world.f-bounds.y);
    ctx.drawImage(source,0,0,source.width,source.height,0,0,localWidth,localHeight);
    ctx.setTransform(1,0,0,1,0,0);
  }else{
    ctx.fillStyle='#fff';
    ctx.fillRect(0,0,canvas.width,canvas.height);
  }
  const pixels=canvasRgbaPixels(canvas,`PSD mask «${layer.name||'Без имени'}»`);
  const alpha=new Uint8ClampedArray(bounds.width*bounds.height);
  for(let index=0;index<alpha.length;index+=1)alpha[index]=pixels[index*4+3];
  const controlled=applyMaskControlsAlpha(alpha,bounds.width,bounds.height,{
    invert:Boolean(layer.mask.invert),
    density:layer.mask.density??1,
    feather:layer.mask.dataUrl?(Number(layer.mask.feather)||0)*maskScale:0,
  });
  for(let index=0;index<controlled.length;index+=1)pixels[index*4+3]=controlled[index];
  return pixels;
}

export function layerNeedsSemanticRasterWarning(layer){
  if(layer.type!=='raster')return true;
  if(layer.styles)return true;
  const filters=sanitizeFilters(layer.filters);
  return Object.keys(DEFAULT_LAYER_FILTERS).some(key=>Math.abs(Number(filters[key])-Number(DEFAULT_LAYER_FILTERS[key]))>1e-9)||
    Math.abs(Number(layer.scaleX??1)-1)>1e-9||Math.abs(Number(layer.scaleY??1)-1)>1e-9||Math.abs(Number(layer.rotation)||0)>1e-9;
}

export function nativeHighDepthPsdSource(layer){
  if(!layer?.highDepthSource||layer.type!=='raster'||layerNeedsSemanticRasterWarning(layer))return null;
  if(!Number.isInteger(Number(layer.x))||!Number.isInteger(Number(layer.y)))return null;
  try{
    const buffer=deserializePixelBufferSource(layer.highDepthSource);
    const supported=buffer.model==='cmyk'?[8,16,32].includes(buffer.bitsPerChannel):buffer.model==='rgb'&&[16,32].includes(buffer.bitsPerChannel);
    if(!supported)return null;
    if(buffer.width!==Math.trunc(Number(layer.width))||buffer.height!==Math.trunc(Number(layer.height)))return null;
    return buffer;
  }catch(error){
    console.warn(`PSD/PSB native source «${layer.name||'Без имени'}» не прошёл export validation`,error);
    return null;
  }
}

export function highDepthCompositeBackground(exportDoc){
  if(!exportDoc.background||exportDoc.background==='transparent')return{background:null,reason:null};
  try{
    const [r,g,b]=hexToRgb(exportDoc.background);
    return{background:{rgba:[r/255,g/255,b/255,1],colorSpace:'srgb'},reason:null};
  }catch(error){
    return{background:null,reason:'фон документа не является поддерживаемым RGB hex-цветом'};
  }
}

export const exactSeparableFolderModes = ['multiply','screen','overlay','hard-light','darken','lighten','difference','exclusion','soft-light','color-dodge','color-burn'];
const exactNonSeparableFolderModes=['color','hue','saturation','luminosity'];
const exactRgb16IsolatedModes=['source-over',...exactSeparableFolderModes,...exactNonSeparableFolderModes];

// Keep unsupported native root-blend requests out of the Canvas8 export path.
export function nativeRgb16IsolatedExactRequested(doc){
  const groups=doc.groups||[];
  const native=doc.layers.some(layer=>layer.highDepthSource?.model==='rgb'&&layer.highDepthSource.bitsPerChannel===16);
  // New multi-folder isolated requests must fail closed even when all modes are Normal.
  return native&&(nativeRgb16ClippingRequested(doc)||(groups.length>2&&groups.some(group=>exactRgb16IsolatedModes.includes(group.blendMode)))||
    (groups.length===2&&groups.every(group=>exactRgb16IsolatedModes.includes(group.blendMode))&&
      doc.layers.some(layer=>!layer.groupId&&exactSeparableFolderModes.includes(layer.blendMode))));
}
// Bound recursion and metadata work independently of the pixel budget.
const MAX_NATIVE_RGB16_GROUPS=32, MAX_NATIVE_RGB16_GROUP_DEPTH=8;
export function nativeRgb16ClippingRequested(doc){return doc.layers.some(layer=>layer.clipping===true)||(doc.groups||[]).some(group=>group.clipping===true);}
// Plan contiguous subtrees once; the layer array, not group declaration order,
// determines bottom-to-top composition.
export function nativeRgb16IsolatedGroup(exportDoc){
  const groups=exportDoc.groups||[];
  const clipping=nativeRgb16ClippingRequested(exportDoc);
  if((!groups.length&&!clipping)||groups.length>MAX_NATIVE_RGB16_GROUPS)return null;
  const modes=exactRgb16IsolatedModes;
  const byId=new Map(groups.map(group=>[group.id,group]));
  const ids=new Set(byId.keys());
  if(ids.size!==groups.length||groups.some(group=>typeof group.id!=='string'||!group.id||!modes.includes(group.blendMode)||
    (group.vectorMask?.enabled!==false&&group.vectorMask?.subpaths?.length)))return null;
  const ancestors=new Map(), activeGroupIds=new Set();
  for(const group of groups){
    const path=[],seen=new Set();
    let current=group;
    while(current){
      if(seen.has(current.id)||path.length>=MAX_NATIVE_RGB16_GROUP_DEPTH)return null;
      seen.add(current.id);path.push(current);
      if(current.parentGroupId==null||current.parentGroupId==='')break;
      current=byId.get(current.parentGroupId);
      if(!current)return null;
    }
    ancestors.set(group.id,path);
    if(path.every(item=>item.visible!==false&&Number(item.opacity??1)>0))activeGroupIds.add(group.id);
  }
  const independent=groups.every(group=>group.parentGroupId==null||group.parentGroupId==='');
  const layerIds=new Set(ids);
  const intervals=new Map(groups.map(group=>[group.id,{first:-1,last:-1,count:0}]));
  for(let i=0;i<exportDoc.layers.length;i++){
    const layer=exportDoc.layers[i],mode=layer.blendMode||'source-over';
    if(typeof layer.id!=='string'||!layer.id||layerIds.has(layer.id)||!modes.includes(mode)||
      (layer.groupId!=null&&layer.groupId!==''&&!ids.has(layer.groupId)))return null;
    layerIds.add(layer.id);
    for(const group of ancestors.get(layer.groupId)||[]){
      const range=intervals.get(group.id);
      if(range.first<0)range.first=i;
      range.last=i;range.count++;
    }
  }
  if([...intervals.values()].some(range=>!range.count||range.last-range.first+1!==range.count))return null;
  // Root plus each isolated Uint16 RGBA surface, and each prepared RGBA8 folder mask.
  if(!Number.isSafeInteger(exportDoc.width)||exportDoc.width<=0||!Number.isSafeInteger(exportDoc.height)||exportDoc.height<=0)return null;
  const bytes=exportDoc.width*exportDoc.height*(8*(groups.length+1)+4*groups.filter(group=>group.mask).length);
  if(!Number.isSafeInteger(bytes)||bytes>MAX_HIGH_DEPTH_COMPOSITE_BYTES)return null;
  const children=new Map([[null,new Map()]]);
  for(const group of groups){
    const parent=group.parentGroupId||null;
    if(!children.has(parent))children.set(parent,new Map());
    children.get(parent).set(intervals.get(group.id).first,group);
  }
  const groupClippingBaseIds=new Set();
  if(clipping){
    // Each isolated subtree is one sibling entry. Clipped groups retain
    // the preceding same-parent base, including structurally hidden bases.
    const check=parent=>{
      const range=parent?intervals.get(parent.id):{first:0,last:exportDoc.layers.length-1};
      const nested=children.get(parent?.id||null);
      let base=false,baseGroup=null;
      for(let i=range.first;i<=range.last;i++){
        const group=nested?.get(i);
        if(group){
          if(!check(group))return false;
          if(group.clipping===true){
            if(!base)return false;
            if(baseGroup)groupClippingBaseIds.add(baseGroup);
          }else{base=true;baseGroup=group.id;}
          i=intervals.get(group.id).last;continue;
        }
        const layer=exportDoc.layers[i];
        if(layer.type!=='raster')return false;
        if(layer.clipping===true){
          if(!base)return false;
          if(baseGroup)groupClippingBaseIds.add(baseGroup);
        }else{base=true;baseGroup=null;}
      }
      return true;
    };
    if(!check(null))return null;
  }
  return {ids,byId,intervals,children,independent,activeGroupIds,groupClippingBaseIds};
}

export function buildNativeRgb16IsolatedComposite(exportDoc,planned,prepared,plan,exportGroups){
  const background=highDepthCompositeBackground(exportDoc);
  if(background.reason)throw new Error(background.reason);
  const metadata=new Map(exportGroups.map(group=>[group.key,group]));
  const options={bitsPerChannel:16,colorSpace:'srgb',maxBytes:MAX_HIGH_DEPTH_COMPOSITE_BYTES};
  const build=parent=>{
    const entries=[];
    const children=plan.children.get(parent?.id||null);
    const interval=parent?plan.intervals.get(parent.id):{first:0,last:planned.length-1};
    const parentId=parent?.id||null;
    const makeEntry=index=>{
      const item=planned[index],exported=prepared[index],layer=item.layer;
      if(!item.nativePixelBuffer)throw new Error('Native RGB16 isolated group source unavailable');
      return {buffer:item.nativePixelBuffer,x:item.bounds.x,y:item.bounds.y,
        opacity:clamp(Number(layer.opacity??1),0,1),blendMode:layer.blendMode||'source-over',
        maskPixels:exported.mask&&!exported.mask.disabled?exported.mask.pixels:null};
    };
    const makeGroupEntry=group=>{
      const groupMetadata=metadata.get(group.id);
      if(!groupMetadata)throw new Error('Native RGB16 isolated group metadata unavailable');
      if(groupMetadata.visible===false||groupMetadata.opacity<=0)return null;
      const isolated=build(group);
      if(!isolated)return null;
      return {buffer:isolated,x:0,y:0,blendMode:groupMetadata.blendMode,opacity:groupMetadata.opacity,
        maskPixels:groupMetadata.mask&&!groupMetadata.mask.disabled?groupMetadata.mask.pixels:null};
    };
    const consumeClips=baseEnd=>{
      const clips=[];
      let end=baseEnd;
      while(end<interval.last){
        const group=children?.get(end+1);
        if(group){
          if(group.clipping!==true)break;
          clips.push({group});
          end=plan.intervals.get(group.id).last;
          continue;
        }
        const clip=planned[end+1].layer;
        if(clip.clipping!==true||(clip.groupId||null)!==parentId)break;
        end++;
        if(clip.visible!==false&&Number(clip.opacity??1)>0)clips.push({index:end});
      }
      return {end,clips};
    };
    const appendStack=(entry,clips)=>{
      const activeClips=clips.map(clip=>clip.group?makeGroupEntry(clip.group):makeEntry(clip.index)).filter(Boolean);
      if(activeClips.length)entry.buffer=compositeNativeRgb16ClippingStack(entry,activeClips);
      entries.push(entry);
    };
    for(let i=interval.first;i<=interval.last;i++){
      const nested=children?.get(i);
      if(nested){
        if(nested.clipping===true)throw new Error('Unexpected orphan native RGB16 clipping group');
        const {end,clips}=consumeClips(plan.intervals.get(nested.id).last);
        i=end;
        // Group opacity/mask/blend belong to the parent stack, not to the
        // isolated child surface. Hidden/empty bases consume the same span.
        const entry=makeGroupEntry(nested);
        if(entry)appendStack(entry,clips);
        continue;
      }
      const layer=planned[i].layer,layerGroupId=layer.groupId||null;
      if(layerGroupId!==parentId)continue;
      if(layer.clipping===true)throw new Error('Unexpected orphan native RGB16 clipping layer');
      const baseIndex=i,{end,clips}=consumeClips(i);
      i=end;
      if(layer.visible===false||Number(layer.opacity??1)<=0)continue;
      appendStack(makeEntry(baseIndex),clips);
    }
    if(parent&&!entries.length)return null;
    return compositePixelBufferLayers(exportDoc.width,exportDoc.height,entries,parent?options:{...options,background:background.background});
  };
  return build(null);
}


const NATIVE_RGB16_GROUP_PREVIEW_BYTES=32*1024*1024;

// Conservative accounting for all typed surfaces, decoded planes + decode scratch,
// prepared masks + mask scratch. Not a measurement of browser/encoder peak memory.
export function nativeRgb16GroupWorkingBytes(doc,{preview=false}={}){
  const groups=doc.groups||[],pixels=doc.width*doc.height;
  if(!Number.isSafeInteger(pixels)||pixels<=0)return Infinity;
  const hasMask=item=>item.mask&&(!preview||item.mask.enabled!==false);
  let bytes=pixels*(8*(groups.length+1)+(preview?8:0)+16*groups.filter(hasMask).length);
  const clipping=nativeRgb16ClippingRequested(doc);
  if(clipping&&groups.length){
    const plan=nativeRgb16IsolatedGroup(doc);
    if(!plan)return Infinity;
    // One additional full-document Uint16 RGBA scratch per group used as
    // a clipping base. The original isolated surfaces (including clipped
    // groups retained as sources) remain counted above.
    bytes+=8*pixels*plan.groupClippingBaseIds.size;
  }
  for(const layer of doc.layers){
    const source=layer.highDepthSource;
    if(source?.model!=='rgb'||source.bitsPerChannel!==16||String(source.colorSpace).toLowerCase()!=='srgb'||
      !Number.isSafeInteger(source.width)||source.width<=0||!Number.isSafeInteger(source.height)||source.height<=0||
      ![3,4].includes(source.channels))return Infinity;
    const raw=source.width*source.height*source.channels*2;
    if(!Number.isSafeInteger(raw)||raw!==source.rawBytes)return Infinity;
    bytes+=2*raw+(hasMask(layer)?16*source.width*source.height:0)+(clipping?8*source.width*source.height:0);
    if(!Number.isSafeInteger(bytes))return Infinity;
  }
  return Number.isSafeInteger(bytes)?bytes:Infinity;
}

// Bounded two-level advanced blends and independent roots use
// the typed composite. Preserve existing HDR/exposure/filter/paint previews.
// Shared bounded preflight for property edits and rendering. Validates and
// decodes native sources before any live property mutation; masks are prepared
// only by the actual renderer after this preflight.
export function prepareNativeRgb16GroupPreviewSources(doc,{rasterOverrides=null}={}){
  if(rasterOverrides?.size || doc.colorProfile?.kind==='icc')return null;
  const groups=doc.groups||[];
  const clipping=nativeRgb16ClippingRequested(doc);
  if(groups.length<2&&!clipping)return null;
  const plan=nativeRgb16IsolatedGroup(doc);
  if(!plan || highDepthCompositeBackground(doc).reason)return null;
  if(!clipping&&groups.length===2&&!plan.independent&&!groups.some(group=>['color-dodge','color-burn',...exactNonSeparableFolderModes].includes(group.blendMode))&&
    !doc.layers.some(layer=>(layer.blendMode||'source-over')!=='source-over'))return null;
  // Validate declared source sizes before allocating any decoded planes.
  if(nativeRgb16GroupWorkingBytes(doc,{preview:true})>NATIVE_RGB16_GROUP_PREVIEW_BYTES)return null;
  for(const layer of doc.layers){
    const source=layer.highDepthSource,preview=layer.highDepthPreview||{};
    if((layer.vectorMask?.enabled!==false&&layer.vectorMask?.subpaths?.length) ||
      layerNeedsSemanticRasterWarning(layer) || !Number.isInteger(Number(layer.x)) || !Number.isInteger(Number(layer.y)) ||
      source?.model!=='rgb' || source.bitsPerChannel!==16 || String(source.colorSpace).toLowerCase()!=='srgb' ||
      !Number.isSafeInteger(source.rawBytes) || source.rawBytes<=0 ||
      !['auto','clip'].includes(preview.toneMap||'auto') || Number(preview.displayExposure||0)!==0)return null;
  }
  const planned=[];
  for(const layer of doc.layers){
    const nativePixelBuffer=nativeHighDepthPsdSource(layer);
    if(!nativePixelBuffer||nativePixelBuffer.model!=='rgb'||nativePixelBuffer.bitsPerChannel!==16 ||
      String(nativePixelBuffer.colorSpace).toLowerCase()!=='srgb')return null;
    planned.push({layer,nativePixelBuffer,bounds:{x:Number(layer.x),y:Number(layer.y),width:nativePixelBuffer.width,height:nativePixelBuffer.height}});
  }
  return {plan,planned};
}

export async function prepareNativeRgb16GroupPreview(doc,{rasterOverrides=null,prepareMask}={}){
  const sources=prepareNativeRgb16GroupPreviewSources(doc,{rasterOverrides});
  if(!sources)return null;
  const {plan,planned}=sources;
  const groups=doc.groups||[];
  const active=item=>item.visible!==false&&Number(item.opacity??1)>0;
  const groupActive=group=>plan.activeGroupIds.has(group.id);
  const mask=async(layer,bounds,visible)=>{
    if(!visible||!layer.mask||layer.mask.enabled===false)return null;
    const pixels=await prepareMask(layer,bounds);
    if(!(pixels instanceof Uint8ClampedArray||pixels instanceof Uint8Array)||pixels.length!==bounds.width*bounds.height*4)return false;
    return {pixels,disabled:false};
  };
  const prepared=[];
  for(const item of planned){
    const group=item.layer.groupId?plan.byId.get(item.layer.groupId):null;
    const pixels=await mask(item.layer,item.bounds,active(item.layer)&&(!group||groupActive(group)));
    if(pixels===false)return null;
    prepared.push({mask:pixels});
  }
  const exportGroups=[];
  for(const group of groups){
    const pixels=await mask({...group,type:'group'},{x:0,y:0,width:doc.width,height:doc.height},groupActive(group));
    if(pixels===false)return null;
    exportGroups.push({key:group.id,visible:group.visible!==false,opacity:clamp(Number(group.opacity??1),0,1),
      blendMode:group.blendMode,mask:pixels});
  }
  return buildNativeRgb16IsolatedComposite(doc,planned,prepared,plan,exportGroups);
}
