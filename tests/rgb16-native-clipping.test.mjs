import test from 'node:test';
import assert from 'node:assert/strict';
import { createPixelBuffer, serializePixelBufferSource } from '../src/core/pixel-buffer.js';
import { nativeRgb16GroupWorkingBytes, prepareNativeRgb16GroupPreview } from '../src/core/native-rgb16-isolated.js';
import { createPsdExportController } from '../src/document/psd-export-controller.js';
import { encodePsd, encodePsb, decodePsd } from '../src/formats/psd.js';
const M=65535;
const layer=(id,words,extra={})=>({id,name:id,type:'raster',visible:true,groupId:null,clipping:false,x:0,y:0,width:words.length/4,height:1,scaleX:1,scaleY:1,rotation:0,opacity:1,blendMode:'source-over',filters:{},styles:null,
 highDepthSource:serializePixelBufferSource(createPixelBuffer({width:words.length/4,height:1,model:'rgb',channels:4,bitsPerChannel:16,colorSpace:'srgb',data:Uint16Array.from(words)})),...extra});
const controller=()=>createPsdExportController({vectors:{exportPsdVectorMask:()=>null},rendering:{createCanvas(){throw Error('unexpected Canvas fallback');},renderLayer(){throw Error('unexpected rasterization');},renderDocument(){throw Error('unexpected display composite');}}});
const document=(layers,groups=[])=>({width:2,height:1,background:'transparent',paths:[],layers,groups});
test('native RGB16 clipping changes color but never base matte; flat and isolated group',async()=>{
 for(const groupId of [null,'g']){
  const base=[10001,20003,30007,32768,1234,2345,3456,0], clip=[50009,10011,60013,40015,65535,65535,65535,65535];
  const d=document([layer('base',base,{groupId,opacity:.75}),layer('clip',clip,{groupId,clipping:true,opacity:.5})],groupId?[{id:'g',name:'g',blendMode:'source-over',opacity:1,visible:true}]:[]);
  const before=JSON.stringify(d),a=clip[3]/M*.5;
  const expected=base.slice(0,3).map((b,i)=>Math.round(b+(clip[i]-b)*a)).concat(Math.round(base[3]*.75),0,0,0,0);
  const out=await controller().prepareDocument(d);
  assert.deepEqual([...out.compositePixelBuffer.data],expected);
  assert.equal(out.composite,null);
  assert.deepEqual([...(await prepareNativeRgb16GroupPreview(d)).data],expected);
  for(const encode of [encodePsd,encodePsb]){
   const bytes=new Uint8Array(encode({width:2,height:1,bitsPerChannel:16,colorMode:3,layers:out.layers,groups:out.groups,compositePixelBuffer:out.compositePixelBuffer}));
   const raw=new DataView(bytes.buffer,bytes.byteOffset+bytes.byteLength-18,18);
   const matte=expected.slice(0,3).map(v=>Math.round(v*expected[3]/M+M-expected[3]));
   assert.deepEqual(Array.from({length:9},(_,i)=>raw.getUint16(i*2,false)),[0,matte[0],0,matte[1],0,matte[2],0,expected[3],0]);
   const parsed=await decodePsd(bytes,{maxPixels:16,maxLayers:16});
   assert.deepEqual([...parsed.layers.find(l=>l.name==='base').pixelBuffer.data],base);
   assert.deepEqual([...parsed.layers.find(l=>l.name==='clip').pixelBuffer.data],clip);
   assert.equal(parsed.layers.find(l=>l.name==='clip').clipping,true);
  }
  assert.equal(JSON.stringify(d),before);
 }
});
test('hidden base suppresses all clips; orphan and group boundary fail closed',async()=>{
 const b=layer('base',[10000,20000,30000,M],{visible:false});
 const c=layer('clip',[40000,50000,60000,M],{clipping:true});
 const d=document([b,c]);
 assert.deepEqual([...(await controller().prepareDocument(d)).compositePixelBuffer.data],Array(8).fill(0));
 for(const invalid of [document([c]),document([b,{...c,groupId:'g'}],[{id:'g',blendMode:'source-over',visible:true,opacity:1}])]){
  await assert.rejects(controller().prepareDocument(invalid),/native high-depth/);
  assert.equal(await prepareNativeRgb16GroupPreview(invalid),null);
 }
});

// Independent word-domain blend oracle. No production compositing calls.
import { referenceNonSeparable } from '../tools/rgb16-non-separable-oracle.mjs';
function blend(b,s,mode){
 if(['color','hue','saturation','luminosity'].includes(mode))return referenceNonSeparable(b,s,mode);
 return b.map((v,i)=>{
  const x=v/M,y=s[i]/M;
  switch(mode){
   case 'source-over':return s[i];
   case 'multiply':return v*y;
   case 'screen':return M*(1-(1-x)*(1-y));
   case 'overlay':return M*(x<=.5?2*x*y:1-2*(1-x)*(1-y));
   case 'hard-light':return M*(y<=.5?2*x*y:1-2*(1-x)*(1-y));
   case 'darken':return Math.min(v,s[i]);
   case 'lighten':return Math.max(v,s[i]);
   case 'difference':return Math.abs(v-s[i]);
   case 'exclusion':return v+s[i]-2*v*y;
   case 'color-dodge':return x===0?0:y===1?M:Math.min(M,v/(1-y));
   case 'color-burn':return x===1?M:y===0?0:Math.max(0,M-(M-v)/y);
   case 'soft-light':return M*(y<=.5?x-(1-2*y)*x*(1-x):x+(2*y-1)*((x<=.25?16*x*x*x-12*x*x+4*x:Math.sqrt(x))-x));
   default:throw Error(mode);
  }
 });
}
const modes=['source-over','multiply','screen','overlay','hard-light','darken','lighten','difference','exclusion','soft-light','color-dodge','color-burn','color','hue','saturation','luminosity'];
const maskedController=()=>createPsdExportController({vectors:{exportPsdVectorMask:()=>null},rendering:{
 createCanvas(){return {getContext(){const c=this;return {fillRect(){},getImageData(){return {data:new Uint8ClampedArray(c.width*c.height*4).fill(255)};}};}};},
 renderLayer(){throw Error('unexpected rasterization');},renderDocument(){throw Error('unexpected display composite');}}});
test('all 16 clip modes, ordered multiple clips, base/clip masks, lower backdrop, exact RGB16 words',async()=>{
 const b=[10001,32003,55007,40011],s=[58013,4001,29017,33019],t=[5501,43007,21011,39013],bg=[14001,27003,38007,M];
 for(const mode of modes){
  const mask={enabled:true,invert:true,density:.5};
  const d=document([layer('bg',bg),layer('base',b,{opacity:.75,blendMode:'multiply',mask}),layer('c1',s,{clipping:true,opacity:.6,blendMode:mode,mask}),layer('c2',t,{clipping:true,opacity:.3,blendMode:'screen'})]);
  const before=JSON.stringify(d),a1=s[3]/M*.6*128/255,a2=t[3]/M*.3;
  const first=blend(b.slice(0,3),s,mode).map((v,i)=>Math.round(b[i]*(1-a1)+v*a1));
  const finished=blend(first,t,'screen').map((v,i)=>Math.round(first[i]*(1-a2)+v*a2));
  const a=b[3]/M*.75*128/255;
  const expected=bg.slice(0,3).map((v,i)=>Math.round(v*(1-a)+v*finished[i]/M*a)).concat(M,0,0,0,0);
  const out=await maskedController().prepareDocument(d);
  assert.deepEqual([...out.compositePixelBuffer.data],expected,mode);
  const preview=await prepareNativeRgb16GroupPreview(d,{prepareMask:async()=>Uint8ClampedArray.of(255,255,255,128)});
  assert.deepEqual([...preview.data],expected,mode);
  assert.deepEqual(out.layers.filter(l=>l.mask).map(l=>l.mask.pixels[3]),[128,128],mode);
  for(const encode of [encodePsd,encodePsb]){
   const bytes=new Uint8Array(encode({width:2,height:1,bitsPerChannel:16,colorMode:3,layers:out.layers,groups:out.groups,compositePixelBuffer:out.compositePixelBuffer}));
   const raw=new DataView(bytes.buffer,bytes.byteOffset+bytes.byteLength-18,18);
   assert.deepEqual(Array.from({length:9},(_,i)=>raw.getUint16(i*2,false)),[0,expected[0],0,expected[1],0,expected[2],0,M,0],mode);
   assertFlatWire(bytes,[['c2',t,1],['c1',s,1],['base',b,0],['bg',bg,0]]);
  }
  assert.equal(JSON.stringify(d),before);
 }
});
// Independent flat Lr16 record and raw channel reader (PSD/PSB).
function assertFlatWire(bytes,expected){
 const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),u16=o=>v.getUint16(o,false),u32=o=>v.getUint32(o,false);
 const ascii=(o,n)=>Buffer.from(bytes.subarray(o,o+n)).toString('latin1');
 const wide=u16(4)===2,step=wide?8:4,len=o=>wide?Number(v.getBigUint64(o,false)):u32(o);
 assert.equal(ascii(0,4),'8BPS');assert.equal(u16(22),16);
 let p=26;for(let i=0;i<2;i++)p+=4+u32(p);
 const end=p+step+len(p);p+=step;
 assert.equal(len(p),0);p+=step;assert.equal(u32(p),0);p+=4;
 assert.equal(ascii(p,8),wide?'8B64Lr16':'8BIMLr16');p+=8+step;
 assert.equal(Math.abs(v.getInt16(p,false)),expected.length);p+=2;
 const records=[];
 for(let i=0;i<expected.length;i++){
  p+=16;const n=u16(p);p+=2;const channels=[];
  for(let j=0;j<n;j++){channels.push([v.getInt16(p,false),len(p+2)]);p+=2+step;}
  assert.equal(ascii(p,4),'8BIM');const clipping=bytes[p+9];p+=12;
  const extraEnd=p+4+u32(p);p+=4;p+=4+u32(p);p+=4+u32(p);
  const name=ascii(p+1,bytes[p]);p=extraEnd;records.push({name,clipping,channels});
 }
 for(let i=0;i<records.length;i++){
  const r=records[i],[name,words,clip]=expected[i];assert.equal(r.name,name);assert.equal(r.clipping,clip);
  const read=new Map();
  for(const [id,n] of r.channels){assert.equal(u16(p),0);if(id>=-1){assert.equal(n,4);read.set(id,u16(p+2));}p+=n;}
  assert.deepEqual([read.get(0),read.get(1),read.get(2),read.get(-1)],words);
 }
 assert.ok(p<=end);
}
test('offset clips only affect intersection, hidden clip does not interrupt stack, zero base opacity suppresses clips',async()=>{
 const b=layer('base',[10001,20003,30007,M,11001,21003,31007,M]);
 const hidden=layer('hidden',[1,2,3,M],{clipping:true,visible:false});
 const c=layer('clip',[45009,46011,47013,M],{x:1,clipping:true});
 const d=document([b,hidden,c]);
 assert.deepEqual([...(await controller().prepareDocument(d)).compositePixelBuffer.data],[10001,20003,30007,M,45009,46011,47013,M]);
 b.opacity=0;
 assert.deepEqual([...(await controller().prepareDocument(d)).compositePixelBuffer.data],Array(8).fill(0));
});

test('native clipping rejects mixed precision, ICC, adjustments, vector mask and memory before mask preparation',async()=>{
 const base=layer('base',[10001,20003,30007,M]);
 const clip=layer('clip',[45009,46011,47013,M],{clipping:true});
 for(const change of [
  d=>{delete d.layers[1].highDepthSource;},
  d=>{d.colorProfile={kind:'icc'};},
  d=>{d.layers[1].type='adjustment';},
  d=>{d.layers[1].vectorMask={enabled:true,subpaths:[{}]};},
  d=>{d.width=100000;d.height=100000;},
  d=>{d.layers[1].scaleX=2;},
  d=>{d.groups=[{id:'g',blendMode:'pass-through',visible:true,opacity:1}];d.layers.forEach(l=>{l.groupId='g';});}
 ]){
  const d=document([structuredClone(base),structuredClone(clip)]);change(d);
  const before=JSON.stringify(d);
  await assert.rejects(controller().prepareDocument(d),/native high-depth/);
  assert.equal(await prepareNativeRgb16GroupPreview(d,{prepareMask:()=>{throw Error('mask prepared');}}),null);
  assert.equal(JSON.stringify(d),before);
 }
});
test('nested isolated group mask and hidden ancestor preserve the clipping matte',async()=>{
 const base=layer('base',[10001,20003,30007,32768],{groupId:'g2'});
 const clip=layer('clip',[45009,46011,47013,M],{groupId:'g2',clipping:true});
 const d=document([base,clip],[{id:'g1',name:'g1',blendMode:'source-over',visible:true,opacity:.5,mask:{enabled:true,invert:true,density:.5}},{id:'g2',name:'g2',parentGroupId:'g1',blendMode:'source-over',visible:true,opacity:1}]);
 const expected=[45009,46011,47013,8224,0,0,0,0];
 assert.deepEqual([...(await maskedController().prepareDocument(d)).compositePixelBuffer.data],expected);
 assert.deepEqual([...(await prepareNativeRgb16GroupPreview(d,{prepareMask:async()=>Uint8ClampedArray.of(255,255,255,128,255,255,255,128)})).data],expected);
 d.groups[0].visible=false;
 assert.deepEqual([...(await maskedController().prepareDocument(d)).compositePixelBuffer.data],Array(8).fill(0));
 assert.deepEqual([...(await prepareNativeRgb16GroupPreview(d,{prepareMask:async()=>Uint8ClampedArray.of(255,255,255,128,255,255,255,128)})).data],Array(8).fill(0));
});

test('group-as-base native RGB16: all 16 modes, masked group and clip, root and nested, wire metadata',async()=>{
 const b=[10001,32003,55007,40011,9001,8003,7007,0],s=[58013,4001,29017,33019,M,M,M,M],bg=[14001,27003,38007,M];
 for(const parent of [null,'outer'])for(const mode of modes){
  const mask={enabled:true,invert:true,density:.5};
  const groups=[{id:'g',name:'g',parentGroupId:parent,blendMode:mode,visible:true,opacity:.75,mask}];
  if(parent)groups.push({id:parent,name:parent,blendMode:'source-over',visible:true,opacity:1});
  const d=document([layer('bg',bg,{groupId:parent}),layer('base',b,{groupId:'g'}),layer('clip',s,{groupId:parent,clipping:true,opacity:.6,blendMode:mode,mask})],groups);
  const before=JSON.stringify(d),a1=s[3]/M*.6*128/255,a=b[3]/M*.75*128/255;
  const finished=blend(b.slice(0,3),s,mode).map((v,i)=>Math.round(b[i]*(1-a1)+v*a1));
  const expected=blend(bg.slice(0,3),finished,mode).map((v,i)=>Math.round(bg[i]*(1-a)+v*a)).concat(M,0,0,0,0);
  const out=await maskedController().prepareDocument(d);
  assert.deepEqual([...out.compositePixelBuffer.data],expected,mode);
  const preview=await prepareNativeRgb16GroupPreview(d,{prepareMask:async(_,bounds)=>Uint8ClampedArray.from({length:bounds.width*bounds.height*4},(_,i)=>i%4===3?128:255)});
  assert.deepEqual([...preview.data],expected,mode);
  for(const encode of [encodePsd,encodePsb]){
   const bytes=new Uint8Array(encode({width:2,height:1,bitsPerChannel:16,colorMode:3,layers:out.layers,groups:out.groups,compositePixelBuffer:out.compositePixelBuffer}));
   const raw=new DataView(bytes.buffer,bytes.byteOffset+bytes.byteLength-18,18);
   assert.deepEqual(Array.from({length:9},(_,i)=>raw.getUint16(i*2,false)),[0,expected[0],0,expected[1],0,expected[2],0,M,0],mode);
   const parsed=await decodePsd(bytes,{maxPixels:16,maxLayers:16});
   const g=parsed.groups.find(g=>g.name==='g'),clip=parsed.layers.find(l=>l.name==='clip');
   assert.equal(g.blendMode,mode);assert.equal(g.mask.pixels[3],128);
   assert.equal(g.parentKey||null,parent?parsed.groups.find(g=>g.name===parent).key:null);
   assert.equal(clip.groupKey||null,g.parentKey||null);assert.equal(clip.clipping,true);
   assert.deepEqual([...clip.pixelBuffer.data],s);
   const base=parsed.layers.find(l=>l.name==='base');assert.equal(base.groupKey,g.key);assert.deepEqual([...base.pixelBuffer.data],b);
  }
  assert.equal(JSON.stringify(d),before);
 }
});
test('group-as-base hidden, zero opacity, empty visible result, consecutive clips and new base boundary',async()=>{
 const base=layer('base',[10001,20003,30007,32768,1234,2345,3456,0],{groupId:'g'});
 const hidden=layer('hidden',[1,2,3,M],{clipping:true,visible:false});
 const c1=layer('clip1',[45009,46011,47013,M],{clipping:true});
 const c2=layer('clip2',[60001,61003,62007,M],{clipping:true,opacity:.5});
 const next=layer('next',[11001,21003,31007,M],{x:1});
 const nextClip=layer('nextClip',[50001,51003,52007,M],{x:1,clipping:true});
 const g={id:'g',name:'g',blendMode:'source-over',opacity:1,visible:true};
 const d=document([base,hidden,c1,c2,next,nextClip],[g]);
 const verify=async expected=>{
  assert.deepEqual([...(await controller().prepareDocument(d)).compositePixelBuffer.data],expected);
  assert.deepEqual([...(await prepareNativeRgb16GroupPreview(d)).data],expected);
 };
 await verify([52505,53507,54510,32768,50001,51003,52007,M]);
 g.visible=false;await verify([0,0,0,0,50001,51003,52007,M]);
 g.visible=true;g.opacity=0;await verify([0,0,0,0,50001,51003,52007,M]);
 g.opacity=1;base.visible=false;await verify([0,0,0,0,50001,51003,52007,M]);
});

test('group-base clipping preflight counts full-document scratch and rejects unsupported topology',async()=>{
 const b=layer('base',[10001,20003,30007,32768],{groupId:'g'});
 const c=layer('clip',[45009,46011,47013,M],{clipping:true});
 const group={id:'g',name:'g',blendMode:'source-over',visible:true,opacity:1};
 const d=document([b,c],[group]);
 d.width=1200;d.height=1000;
 assert.equal(nativeRgb16GroupWorkingBytes(d,{preview:true}),1200000*32+48);
 assert.equal(await prepareNativeRgb16GroupPreview(d),null);
 d.width=4000;d.height=3000;
 assert.equal(nativeRgb16GroupWorkingBytes(d),12000000*24+48);
 await assert.rejects(controller().prepareDocument(d),/native high-depth/);
 for(const change of [
  x=>{x.groups[0].clipping=true;},
  x=>{x.groups[0].blendMode='pass-through';},
  x=>{x.groups[0].vectorMask={enabled:true,subpaths:[{}]};},
  x=>{x.layers.reverse();}
 ]){
  const x=document([structuredClone(b),structuredClone(c)],[structuredClone(group)]);
  change(x);const before=JSON.stringify(x);
  assert.equal(await prepareNativeRgb16GroupPreview(x),null);
  await assert.rejects(controller().prepareDocument(x),/native high-depth/);
  assert.equal(JSON.stringify(x),before);
 }
});


test('clipped-group entry: all 16 modes, raster/group base, root/nested, independent words and editable PSD/PSB',async()=>{
 const b=[10001,32003,55007,40011,9001,8003,7007,0],s=[58013,4001,29017,33019,M,M,M,M];
 for(const parent of [null,'outer'])for(const groupBase of [false,true])for(const mode of modes){
  const label=JSON.stringify({parent,groupBase,mode});
  const mask={enabled:true,invert:true,density:.5};
  const groups=[{id:'clip-group',name:'clip-group',parentGroupId:parent,blendMode:mode,clipping:true,visible:true,opacity:.6,mask}];
  if(groupBase)groups.push({id:'base-group',name:'base-group',parentGroupId:parent,blendMode:'source-over',visible:true,opacity:.75});
  if(parent)groups.push({id:parent,name:parent,blendMode:'source-over',visible:true,opacity:1});
  const d=document([layer('base',b,{groupId:groupBase?'base-group':parent,opacity:groupBase?1:.75}),layer('child',s,{groupId:'clip-group'})],groups);
  const before=JSON.stringify(d),a=s[3]/M*.6*128/255;
  const expected=blend(b.slice(0,3),s,mode).map((v,i)=>Math.round(b[i]*(1-a)+v*a)).concat(Math.round(b[3]*.75),0,0,0,0);
  const out=await maskedController().prepareDocument(d);
  assert.equal(out.composite,null,label);
  assert.deepEqual([...out.compositePixelBuffer.data],expected,label);
  const preview=await prepareNativeRgb16GroupPreview(d,{prepareMask:async(_,bounds)=>Uint8ClampedArray.from({length:bounds.width*bounds.height*4},(_,i)=>i%4===3?128:255)});
  assert.ok(preview,label);
  assert.deepEqual([...preview.data],expected,label);
  assert.equal(out.groups.find(g=>g.key==='clip-group').clipping,true,label);
  for(const encode of [encodePsd,encodePsb]){
   const bytes=new Uint8Array(encode({width:2,height:1,bitsPerChannel:16,colorMode:3,layers:out.layers,groups:out.groups,compositePixelBuffer:out.compositePixelBuffer}));
   const raw=new DataView(bytes.buffer,bytes.byteOffset+bytes.byteLength-18,18);
   const matte=expected.slice(0,3).map(v=>Math.round(v*expected[3]/M+M-expected[3]));
   assert.deepEqual(Array.from({length:9},(_,i)=>raw.getUint16(i*2,false)),[0,matte[0],0,matte[1],0,matte[2],0,expected[3],0],label);
   const parsed=await decodePsd(bytes,{maxPixels:16,maxLayers:16});
   const group=parsed.groups.find(g=>g.name==='clip-group'),base=parsed.layers.find(l=>l.name==='base'),child=parsed.layers.find(l=>l.name==='child');
   assert.equal(group.clipping,true,label);assert.equal(group.blendMode,mode,label);assert.equal(group.mask.pixels[3],128,label);
   assert.equal(group.parentKey||null,parent?parsed.groups.find(g=>g.name===parent).key:null,label);
   assert.equal(child.groupKey,group.key,label);assert.deepEqual([...child.pixelBuffer.data],s,label);assert.deepEqual([...base.pixelBuffer.data],b,label);
  }
  assert.equal(JSON.stringify(d),before,label);
 }
});

test('hidden and zero-opacity clipped groups consume their sibling entry without replacing the base',async()=>{
 const b=layer('base',[10001,20003,30007,32768,1234,2345,3456,0]);
 const child=layer('child',[1,2,3,M,M,M,M,M],{groupId:'g'});
 const following=layer('following',[45009,46011,47013,M,M,M,M,M],{clipping:true});
 const next=layer('next',[11001,21003,31007,M],{x:1});
 const g={id:'g',name:'g',blendMode:'source-over',clipping:true,visible:false,opacity:1};
 const d=document([b,child,following,next],[g]);
 const expected=[45009,46011,47013,32768,11001,21003,31007,M];
 for(const state of [{visible:false,opacity:1},{visible:true,opacity:0},{visible:true,opacity:1}]){
  Object.assign(g,state);child.visible=state.opacity!==1||!state.visible;
  const before=JSON.stringify(d);
  const out=await controller().prepareDocument(d);
  assert.deepEqual([...out.compositePixelBuffer.data],expected);
  const preview=await prepareNativeRgb16GroupPreview(d);assert.ok(preview);
  assert.deepEqual([...preview.data],expected);assert.equal(JSON.stringify(d),before);
 }
});


import { createDocument, createLayerGroup, moveLayer, moveLayerToIndex, moveLayerIntoGroup, moveLayerGroupIntoGroup, removeLayer, removeLayerGroup, duplicateLayer, snapshotDocument, restoreDocument } from '../src/core/state.js';
import { nativeRgb16IsolatedGroup, prepareNativeRgb16GroupPreviewSources } from '../src/core/native-rgb16-isolated.js';

const topologyGroup=(id,extra={})=>({...createLayerGroup({name:id,blendMode:'source-over',...extra}),id});
const topologyDoc=()=>{
 const b=layer('topo-base',[10001,20003,30007,32768]);
 const c=layer('topo-child',[45009,46011,47013,M],{groupId:'topo-clip'});
 return {...createDocument({width:2,height:1}),layers:[b,c],groups:[topologyGroup('topo-clip',{clipping:true})],selectedLayerId:b.id};
};
async function topologyFrame(doc,expected){
 const before=JSON.stringify(doc);
 const preview=await prepareNativeRgb16GroupPreview(doc);
 assert.ok(preview,'valid topology has native preview');
 assert.deepEqual([...preview.data],expected);
 const out=await controller().prepareDocument(doc);
 assert.equal(out.composite,null);
 assert.deepEqual([...out.compositePixelBuffer.data],expected);
 assert.equal(JSON.stringify(doc),before);
}
async function topologyRefusal(doc){
 const before=JSON.stringify(doc);
 assert.equal(nativeRgb16IsolatedGroup(doc),null);
 assert.equal(await prepareNativeRgb16GroupPreview(doc),null);
 await assert.rejects(controller().prepareDocument(doc),/native high-depth/);
 assert.equal(JSON.stringify(doc),before);
}

test('clipped-group state edits preserve native words and fail closed for newly orphaned same-parent stacks',async()=>{
 const expected=[45009,46011,47013,32768,0,0,0,0];
 for(const operation of ['move','index','delete','reparent-base','reparent-group']){
  const d=topologyDoc();
  if(operation.startsWith('reparent')){
   d.groups.push(topologyGroup('other'));
   d.layers.push(layer('other-child',[1,2,3,0],{groupId:'other'}));
  }
  const b=d.layers[0],c=d.layers[1],g=d.groups[0];
  const before=snapshotDocument(d),raw=[b.highDepthSource,c.highDepthSource].map(x=>structuredClone(x));
  await topologyFrame(d,expected);
  if(operation==='move')assert.equal(moveLayer(d,b.id,1),true);
  if(operation==='index')assert.equal(moveLayerToIndex(d,b.id,1),true);
  if(operation==='delete')assert.equal(removeLayer(d,b.id),b);
  if(operation==='reparent-base')assert.equal(moveLayerIntoGroup(d,b.id,'other'),true);
  if(operation==='reparent-group')assert.equal(moveLayerGroupIntoGroup(d,g.id,'other'),true);
  assert.equal(g.clipping,true,operation);
  assert.deepEqual([b.highDepthSource,c.highDepthSource],raw,operation);
  await topologyRefusal(d);
  const restored=restoreDocument(before);
  assert.equal(restored.groups[0].clipping,true,operation);
  assert.deepEqual(restored.layers.slice(0,2).map(l=>l.highDepthSource),raw,operation);
  await topologyFrame(restored,expected);
 }
});

test('native group-base visibility, ungroup and duplicate preserve words and explicit clipping topology',async()=>{
 const d=topologyDoc(), b=d.layers[0],c=d.layers[1],g=d.groups[0];
 const raw=[b.highDepthSource,c.highDepthSource].map(x=>structuredClone(x));
 const baseGroup=topologyGroup('topo-base-group');
 d.groups.unshift(baseGroup);b.groupId=baseGroup.id;
 const expected=[45009,46011,47013,32768,0,0,0,0];
 await topologyFrame(d,expected);
 baseGroup.visible=false;
 await topologyFrame(d,Array(8).fill(0));
 baseGroup.visible=true;
 await topologyFrame(d,expected);
 const copy=duplicateLayer(d,c.id);
 assert.ok(copy);assert.notEqual(copy.id,c.id);assert.equal(copy.groupId,g.id);
 assert.deepEqual(copy.highDepthSource,raw[1]);
 assert.equal(copy.x,c.x+18);assert.equal(copy.y,c.y+18);
 await topologyFrame(d,expected);
 assert.equal(removeLayer(d,copy.id),copy);
 assert.equal(removeLayerGroup(d,baseGroup.id),baseGroup);
 assert.equal(b.groupId,null);assert.equal(g.clipping,true);
 await topologyFrame(d,expected);
 assert.equal(removeLayerGroup(d,g.id),g);
 assert.equal(c.groupId,null);
 assert.deepEqual([b.highDepthSource,c.highDepthSource],raw);
 assert.equal(c.clipping,false);
 const out=await controller().prepareDocument(d);
 assert.deepEqual([...out.compositePixelBuffer.data],[45009,46011,47013,M,0,0,0,0]);
});

test('clipped-group scratch budgets at preview and export estimate boundaries before masks',async()=>{
 for(const groupBase of [false,true]){
  const d=topologyDoc();
  d.groups[0].mask={enabled:true};
  if(groupBase){d.groups.unshift(topologyGroup('topo-base-group'));d.layers[0].groupId='topo-base-group';}
  const fixed=48;
  const exportPerPixel=groupBase?48:32;
  const previewPerPixel=exportPerPixel+8;
  d.width=1;
  for(const [preview,cap,perPixel] of [[true,32*1024*1024,previewPerPixel],[false,256*1024*1024,exportPerPixel]]){
   d.height=Math.floor((cap-fixed)/perPixel);
   assert.equal(nativeRgb16GroupWorkingBytes(d,{preview}),d.height*perPixel+fixed);
   if(preview)assert.ok(prepareNativeRgb16GroupPreviewSources(d));
   d.height++;
   assert.equal(nativeRgb16GroupWorkingBytes(d,{preview}),d.height*perPixel+fixed);
   assert.ok(nativeRgb16GroupWorkingBytes(d,{preview})>cap);
   const before=JSON.stringify(d);
   if(preview)assert.equal(await prepareNativeRgb16GroupPreview(d,{prepareMask(){throw Error('mask prepared above preview budget');}}),null);
   else await assert.rejects(controller().prepareDocument(d),/native high-depth/);
   assert.equal(JSON.stringify(d),before);
  }
 }
});


test('mixed clipped-group and raster chain: offset masks, hidden entries, zero matte, root/nested and both base types',async()=>{
 const baseWords=[10001,32003,55007,40011,9001,8003,7007,0,18001,28003,38007,32768];
 const firstWords=[58013,4001,29017,33019,M,M,M,M];
 const rasterWords=[5501,43007,21011,39013];
 const lastWords=[42001,22003,62007,31019];
 const mask={enabled:true,invert:true,density:.5};
 const blendClip=(b,s,mode,a)=>blend(b,s,mode).map((v,i)=>Math.round(b[i]*(1-a)+v*a));
 for(const parent of [null,'outer'])for(const groupBase of [false,true]){
  const label=JSON.stringify({parent,groupBase});
  const groups=[
   {id:'first-group',name:'first-group',parentGroupId:parent,blendMode:'multiply',opacity:.6,visible:true,clipping:true,mask},
   {id:'last-group',name:'last-group',parentGroupId:parent,blendMode:'difference',opacity:.4,visible:true,clipping:true,mask},
  ];
  if(groupBase)groups.push({id:'base-group',name:'base-group',parentGroupId:parent,blendMode:'source-over',opacity:.75,visible:true,mask});
  if(parent)groups.push({id:parent,name:parent,blendMode:'source-over',visible:true,opacity:1});
  const base=layer('base',baseWords,{groupId:groupBase?'base-group':parent,...(!groupBase?{opacity:.75,mask}:{})});
  const first=layer('first',firstWords,{groupId:'first-group'});
  const raster=layer('raster',rasterWords,{groupId:parent,x:2,clipping:true,opacity:.3,blendMode:'screen'});
  const last=layer('last',lastWords,{groupId:'last-group',x:2});
  const d=document([base,first,raster,last],groups);d.width=3;
  const x0=blendClip(baseWords.slice(0,3),firstWords,'multiply',firstWords[3]/M*.6*128/255);
  const x2afterRaster=blendClip(baseWords.slice(8,11),rasterWords,'screen',rasterWords[3]/M*.3);
  const x2=blendClip(x2afterRaster,lastWords,'difference',lastWords[3]/M*.4*128/255);
  const a0=Math.round(baseWords[3]*.75*128/255),a2=Math.round(baseWords[11]*.75*128/255);
  const expected=x0.concat(a0,0,0,0,0,x2,a2);
  const originalSources=d.layers.map(l=>structuredClone(l.highDepthSource));
  const check=async expected=>{
   const before=JSON.stringify(d);
   const out=await maskedController().prepareDocument(d);
   assert.equal(out.composite,null,label);
   assert.deepEqual([...out.compositePixelBuffer.data],expected,label);
   const preview=await prepareNativeRgb16GroupPreview(d,{prepareMask:async(_,bounds)=>Uint8ClampedArray.from({length:bounds.width*bounds.height*4},(_,i)=>i%4===3?128:255)});
   assert.ok(preview,label);assert.deepEqual([...preview.data],expected,label);
   assert.equal(JSON.stringify(d),before,label);
   assert.deepEqual(d.layers.map(l=>l.highDepthSource),originalSources,label);
   return out;
  };
  const out=await check(expected);
  for(const encode of [encodePsd,encodePsb]){
   const bytes=new Uint8Array(encode({width:3,height:1,bitsPerChannel:16,colorMode:3,layers:out.layers,groups:out.groups,compositePixelBuffer:out.compositePixelBuffer}));
   const raw=new DataView(bytes.buffer,bytes.byteOffset+bytes.byteLength-26,26);
   const matte=(rgb,a)=>rgb.map(v=>Math.round(v*a/M+M-a));
   const m0=matte(x0,a0),m2=matte(x2,a2);
   assert.deepEqual(Array.from({length:13},(_,i)=>raw.getUint16(i*2,false)),[0,m0[0],0,m2[0],m0[1],0,m2[1],m0[2],0,m2[2],a0,0,a2],label);
   const parsed=await decodePsd(bytes,{maxPixels:16,maxLayers:16});
   for(const [name,words] of [['base',baseWords],['first',firstWords],['raster',rasterWords],['last',lastWords]])assert.deepEqual([...parsed.layers.find(l=>l.name===name).pixelBuffer.data],words,label+' '+name);
   for(const name of ['first-group','last-group']){
    const g=parsed.groups.find(g=>g.name===name);assert.equal(g.clipping,true,label);assert.equal(g.mask.pixels[3],128,label);
    assert.equal(g.parentKey||null,parent?parsed.groups.find(g=>g.name===parent).key:null,label);
   }
   assert.equal(parsed.layers.find(l=>l.name==='raster').clipping,true,label);
  }
  groups[0].visible=false;
  await check(baseWords.slice(0,3).concat(a0,0,0,0,0,x2,a2));
  groups[0].visible=true;groups[0].opacity=0;
  await check(baseWords.slice(0,3).concat(a0,0,0,0,0,x2,a2));
  groups[0].opacity=.6;groups[1].visible=false;
  await check(x0.concat(a0,0,0,0,0,x2afterRaster,a2));
  groups[1].visible=true;
  const owner=groupBase?groups.find(g=>g.id==='base-group'):base;
  owner.visible=false;await check(Array(12).fill(0));
  owner.visible=true;owner.opacity=0;await check(Array(12).fill(0));
 }
});
