import test from 'node:test';
import assert from 'node:assert/strict';
import { createPixelBuffer, serializePixelBufferSource, compositePixelBufferLayers } from '../src/core/pixel-buffer.js';
import { nativeRgb16GroupWorkingBytes, nativeRgb16IsolatedGroup, prepareNativeRgb16GroupPreview, prepareNativeRasterMaskPixels } from '../src/core/native-rgb16-isolated.js';
import { createPsdExportController } from '../src/document/psd-export-controller.js';
import { encodePsd, encodePsb, decodePsd } from '../src/formats/psd.js';
import { referenceNonSeparable } from '../tools/rgb16-non-separable-oracle.mjs';

const layer=(id,values,groupId=null,blendMode='source-over')=>({
  id,name:id,type:'raster',visible:true,groupId,clipping:false,x:0,y:0,width:1,height:1,scaleX:1,scaleY:1,rotation:0,opacity:1,blendMode,filters:{},styles:null,
  highDepthSource:serializePixelBufferSource(createPixelBuffer({width:1,height:1,model:'rgb',channels:4,bitsPerChannel:16,colorSpace:'srgb',data:Uint16Array.from(values)}))
});
const make=()=>({width:1,height:1,background:'transparent',paths:[],
  groups:[{id:'g',name:'g',blendMode:'source-over',visible:true,opacity:.5}],
  layers:[layer('outer',[20000,20000,20000,65535]),layer('inner',[15000,30000,45000,65535],'g'),layer('light',[60000,10000,10000,65535],'g','luminosity')]
});
const controller=()=>createPsdExportController({vectors:{exportPsdVectorMask:()=>null},rendering:{createCanvas(){throw Error('unexpected Canvas fallback');},renderLayer(){throw Error('unexpected rasterization');},renderDocument(){throw Error('unexpected display composite');}}});
test('isolated normal RGB16 group blends internally, then applies group opacity once',async()=>{
  const doc=make(), before=JSON.stringify(doc);
  const out=await controller().prepareDocument(doc);
  // Internal luminosity [12850,27850,42850]; 50% source-over onto [20000,20000,20000].
  assert.deepEqual([...out.compositePixelBuffer.data],[16425,23925,31425,65535]);
  assert.equal(out.composite,null);assert.equal(out.bitsPerChannel,16);
  assert.equal(out.groups.length,1);assert.equal(out.groups[0].opacity,.5);
  for(const encode of [encodePsd,encodePsb]){
    const data=encode({width:1,height:1,bitsPerChannel:16,colorMode:3,layers:out.layers,groups:out.groups,compositePixelBuffer:out.compositePixelBuffer});
    const bytes=new Uint8Array(data), raw=new DataView(bytes.buffer,bytes.byteOffset+bytes.byteLength-10,10);
    assert.deepEqual([0,2,4,6,8].map(i=>raw.getUint16(i,false)),[0,16425,23925,31425,65535]);
    const parsed=await decodePsd(data,{maxPixels:16,maxLayers:16});
    assert.equal(parsed.bitsPerChannel,16);
    const edited=parsed.layers.find(l=>l.name==='light');
    assert.equal(edited.blendMode,'luminosity');assert.deepEqual([...edited.pixelBuffer.data.slice(0,3)],[60000,10000,10000]);
  }
  assert.equal(JSON.stringify(doc),before);
});
test('isolated group opacity zero and hidden group exclude children',async()=>{
  for(const change of [d=>d.groups[0].opacity=0,d=>d.groups[0].visible=false]){
    const doc=make();change(doc);const out=await controller().prepareDocument(doc);
    assert.deepEqual([...out.compositePixelBuffer.data],[20000,20000,20000,65535]);
  }
});
test('unsupported RGB16 group topology fails closed',async()=>{
  for(const change of [d=>d.groups[0].blendMode='pass-through',d=>d.groups[0].parentGroupId='g',d=>d.layers.push(layer('other',[1,2,3,65535],'unknown')),d=>d.layers.splice(2,0,layer('interleaved',[1,2,3,65535])),d=>d.layers[1].clipping=true]){
    const doc=make();change(doc);const before=JSON.stringify(doc);
    await assert.rejects(controller().prepareDocument(doc),/native high-depth/);
    assert.equal(JSON.stringify(doc),before);
  }
});

test('isolated RGB16 group applies the prepared raster mask once and preserves its metadata',async()=>{
  // Mask renderer is a white single-pixel canvas; invert makes its alpha zero.
  const maskController=createPsdExportController({vectors:{exportPsdVectorMask:()=>null},rendering:{
    createCanvas(){return {getContext(){return {fillRect(){},getImageData(){return {data:Uint8ClampedArray.of(255,255,255,255)};}};}};},
    renderLayer(){throw Error('unexpected rasterization');},renderDocument(){throw Error('unexpected display composite');}
  }});
  for(const [enabled,density,expected,maskAlpha] of [[true,1,[20000,20000,20000,65535],0],[false,1,[16425,23925,31425,65535],0],[true,.5,[18205,21970,25735,65535],128]]){
    const doc=make();doc.groups[0].mask={enabled,invert:true,density};
    const before=JSON.stringify(doc);
    const out=await maskController.prepareDocument(doc);
    assert.deepEqual([...out.compositePixelBuffer.data],expected);
    assert.equal(out.groups[0].mask.disabled,!enabled);
    assert.equal(out.groups[0].mask.pixels[3],maskAlpha);
    assert.equal(JSON.stringify(doc),before);
  }
});
test('isolated RGB16 group remains behind the following root raster',async()=>{
  const doc=make();doc.layers.push(layer('above',[12345,23456,34567,65535]));
  const out=await controller().prepareDocument(doc);
  assert.deepEqual([...out.compositePixelBuffer.data],[12345,23456,34567,65535]);
});

test('RGB16 isolated group modes blend the finished group against the parent, not each child',async()=>{
  const cases=[
    ['color',[26950,11950,26950,65535]],
    ['hue',[20500,15500,25500,65535]],
    ['saturation',[5950,20950,35950,65535]],
    ['luminosity',[13050,23050,33050,65535]],
  ];
  for(const [mode,expected] of cases){
    const doc=make();
    doc.groups[0].blendMode=mode;
    doc.layers=[layer('outer',[10000,20000,30000,65535]),layer('inner',[1000,2000,3000,65535],'g'),layer('top',[50000,10000,30000,65535],'g')];
    const before=JSON.stringify(doc);
    const out=await controller().prepareDocument(doc);
    assert.equal(out.composite,null,mode);
    assert.deepEqual([...out.compositePixelBuffer.data],expected,mode);
    assert.equal(out.groups[0].blendMode,mode);
    for(const encode of [encodePsd,encodePsb]){
      const bytes=new Uint8Array(encode({width:1,height:1,bitsPerChannel:16,colorMode:3,layers:out.layers,groups:out.groups,compositePixelBuffer:out.compositePixelBuffer}));
      const raw=new DataView(bytes.buffer,bytes.byteOffset+bytes.byteLength-10,10);
      assert.deepEqual([0,2,4,6,8].map(i=>raw.getUint16(i,false)),[0,...expected],mode);
      const parsed=await decodePsd(bytes,{maxPixels:16,maxLayers:16});
      assert.equal(parsed.bitsPerChannel,16);
      assert.equal(parsed.groups[0].blendMode,mode);
      assert.equal(parsed.layers.find(l=>l.name==='top').groupKey,parsed.groups[0].key);
      assert.deepEqual([...parsed.layers.find(l=>l.name==='top').pixelBuffer.data],[50000,10000,30000,65535]);
    }
    assert.equal(JSON.stringify(doc),before);
  }
});
test('non-separable group opacity and prepared mask multiply coverage exactly once',async()=>{
  const maskController=createPsdExportController({vectors:{exportPsdVectorMask:()=>null},rendering:{
    createCanvas(){return {getContext(){return {fillRect(){},getImageData(){return {data:Uint8ClampedArray.of(255,255,255,255)};}};}};},
    renderLayer(){throw Error('unexpected rasterization');},renderDocument(){throw Error('unexpected display composite');}
  }});
  for(const [enabled,density,expected] of [[true,1,[10000,20000,30000,65535]],[false,1,[13050,23050,33050,65535]],[true,.5,[11531,21531,31531,65535]]]){
    const doc=make();
    doc.groups[0].blendMode='luminosity';doc.groups[0].mask={enabled,invert:true,density};
    doc.layers=[layer('outer',[10000,20000,30000,65535]),layer('top',[50000,10000,30000,65535],'g')];
    const before=JSON.stringify(doc);
    const out=await maskController.prepareDocument(doc);
    assert.deepEqual([...out.compositePixelBuffer.data],expected);
    assert.equal(JSON.stringify(doc),before);
  }
});
test('isolated group with partial source alpha and transparent parent preserves native straight alpha',async()=>{
  const doc=make();doc.groups[0].blendMode='hue';
  doc.layers=[layer('top',[50000,10000,30000,32768],'g')];
  const out=await controller().prepareDocument(doc);
  assert.deepEqual([...out.compositePixelBuffer.data],[50000,10000,30000,16384]);
});
test('isolated RGB16 Multiply and Screen use the finished folder as source, with exact PSD/PSB words',async()=>{
  for(const mode of ['multiply','screen']){
    for(const backdropAlpha of [0,32768,65535]){
      const doc=make();
      doc.groups[0].blendMode=mode;
      const b=[10001,20003,30007,backdropAlpha], f=[50009,10011,30013,40015];
      doc.layers=[layer('outer',b),layer('top',f,'g')];
      const before=JSON.stringify(doc);
      // Independent normalized straight-alpha Porter-Duff source-over oracle.
      const ab=b[3]/65535, as=f[3]/65535*.5, ao=as+ab*(1-as);
      const expected=b.slice(0,3).map((v,i)=>{
        const cb=v/65535,cs=f[i]/65535;
        const blend=mode==='multiply'?cb*cs:1-(1-cb)*(1-cs);
        return Math.round(65535*((1-as)*ab*cb+(1-ab)*as*cs+ab*as*blend)/ao);
      }).concat(Math.round(ao*65535));
      const out=await controller().prepareDocument(doc);
      assert.equal(out.composite,null,mode);
      assert.deepEqual([...out.compositePixelBuffer.data],expected,mode);
      for(const encode of [encodePsd,encodePsb]){
        const bytes=new Uint8Array(encode({width:1,height:1,bitsPerChannel:16,colorMode:3,layers:out.layers,groups:out.groups,compositePixelBuffer:out.compositePixelBuffer}));
        const raw=new DataView(bytes.buffer,bytes.byteOffset+bytes.byteLength-10,10);
        // PSD merged RGB channels use a white matte for partial alpha; editable
        // layer channels remain straight. Compute the file words independently.
        const alpha=expected[3]/65535;
        const matte=expected.slice(0,3).map(v=>alpha>0&&alpha<1?Math.round(v*alpha+65535*(1-alpha)):v);
        assert.deepEqual([0,2,4,6,8].map(i=>raw.getUint16(i,false)),[0,...matte,expected[3]]);
        const parsed=await decodePsd(bytes,{maxPixels:16,maxLayers:16});
        assert.equal(parsed.groups[0].blendMode,mode);
        assert.deepEqual([...parsed.layers.find(l=>l.name==='top').pixelBuffer.data],f);
      }
      assert.equal(JSON.stringify(doc),before);
    }
  }
});
test('native separable folder rejects unsupported topology without Canvas fallback or mutation',async()=>{
  for(const change of [d=>d.groups[0].parentGroupId='g',d=>d.layers[1].clipping=true,d=>d.layers[1].scaleX=2,d=>delete d.layers[1].highDepthSource]){
    const doc=make();doc.groups[0].blendMode='multiply';doc.layers[2].blendMode='source-over';change(doc);
    const before=JSON.stringify(doc);
    await assert.rejects(controller().prepareDocument(doc),/native high-depth/);
    assert.equal(JSON.stringify(doc),before);
  }
});

test('Multiply/Screen folder uses group mask once and keeps a mixed native child blend editable',async()=>{
  const maskController=createPsdExportController({vectors:{exportPsdVectorMask:()=>null},rendering:{
    createCanvas(){return {getContext(){return {fillRect(){},getImageData(){return {data:Uint8ClampedArray.of(255,255,255,255)};}};}};},
    renderLayer(){throw Error('unexpected rasterization');},renderDocument(){throw Error('unexpected display composite');}
  }});
  for(const mode of ['multiply','screen']){
    const doc=make();
    doc.groups[0].blendMode=mode;
    doc.groups[0].mask={enabled:true,invert:true,density:.5};
    const b=[10001,20003,30007], inner=[31001,22003,19007], top=[50009,10011,30013];
    doc.layers=[layer('outer',[...b,65535]),layer('inner',[...inner,65535],'g'),layer('top',[...top,65535],'g','multiply')];
    const isolated=inner.map((v,i)=>Math.round(v*top[i]/65535));
    const coverage=.5*128/255;
    const expected=b.map((v,i)=>Math.round(v*(1-coverage)+coverage*(mode==='multiply'?v*isolated[i]/65535:v+isolated[i]-v*isolated[i]/65535))).concat(65535);
    const before=JSON.stringify(doc);
    const out=await maskController.prepareDocument(doc);
    assert.deepEqual([...out.compositePixelBuffer.data],expected);
    assert.equal(out.groups[0].mask.pixels[3],128);
    assert.equal(out.layers.find(l=>l.name==='top').blendMode,'multiply');
    assert.equal(JSON.stringify(doc),before);
  }
});

test('Overlay and Hard Light native folder: both threshold branches, partial alpha and exact editable PSD/PSB words',async()=>{
  for(const mode of ['overlay','hard-light']){
    for(const backdropAlpha of [0,32768,65535]){
      const doc=make();
      doc.groups[0].blendMode=mode;
      const b=[10001,40003,32768,backdropAlpha], f=[50009,10011,32767,40015];
      doc.layers=[layer('outer',b),layer('top',f,'g')];
      const before=JSON.stringify(doc);
      // Overlay branches on backdrop; Hard Light branches on source.
      const ab=b[3]/65535, as=f[3]/65535*.5, ao=as+ab*(1-as);
      const expected=b.slice(0,3).map((v,i)=>{
        const cb=v/65535,cs=f[i]/65535;
        const pivot=mode==='overlay'?cb:cs;
        const blended=pivot<=.5?2*cb*cs:1-2*(1-cb)*(1-cs);
        return Math.round(65535*((1-as)*ab*cb+(1-ab)*as*cs+ab*as*blended)/ao);
      }).concat(Math.round(ao*65535));
      const out=await controller().prepareDocument(doc);
      assert.equal(out.composite,null,mode);
      assert.deepEqual([...out.compositePixelBuffer.data],expected,mode);
      for(const encode of [encodePsd,encodePsb]){
        const bytes=new Uint8Array(encode({width:1,height:1,bitsPerChannel:16,colorMode:3,layers:out.layers,groups:out.groups,compositePixelBuffer:out.compositePixelBuffer}));
        const raw=new DataView(bytes.buffer,bytes.byteOffset+bytes.byteLength-10,10);
        const alpha=expected[3]/65535;
        const matte=expected.slice(0,3).map(v=>alpha>0&&alpha<1?Math.round(v*alpha+65535*(1-alpha)):v);
        assert.deepEqual([0,2,4,6,8].map(i=>raw.getUint16(i,false)),[0,...matte,expected[3]]);
        const parsed=await decodePsd(bytes,{maxPixels:16,maxLayers:16});
        assert.equal(parsed.groups[0].blendMode,mode);
        assert.deepEqual([...parsed.layers.find(l=>l.name==='top').pixelBuffer.data],f);
      }
      assert.equal(JSON.stringify(doc),before);
    }
  }
});
test('Overlay and Hard Light reject unsupported native topology before rasterization',async()=>{
  for(const mode of ['overlay','hard-light']){
    for(const change of [d=>d.groups[0].parentGroupId='g',d=>d.layers[1].clipping=true,d=>d.layers[1].scaleX=2,d=>delete d.layers[1].highDepthSource]){
      const doc=make();doc.groups[0].blendMode=mode;doc.layers[2].blendMode='source-over';change(doc);
      const before=JSON.stringify(doc);
      await assert.rejects(controller().prepareDocument(doc),/native high-depth/);
      assert.equal(JSON.stringify(doc),before);
    }
  }
});
test('Overlay and Hard Light apply prepared mask once after native child compositing',async()=>{
  const maskController=createPsdExportController({vectors:{exportPsdVectorMask:()=>null},rendering:{
    createCanvas(){return {getContext(){return {fillRect(){},getImageData(){return {data:Uint8ClampedArray.of(255,255,255,255)};}};}};},
    renderLayer(){throw Error('unexpected rasterization');},renderDocument(){throw Error('unexpected display composite');}
  }});
  for(const mode of ['overlay','hard-light']){
    const doc=make();doc.groups[0].blendMode=mode;doc.groups[0].mask={enabled:true,invert:true,density:.5};
    const b=[10001,40003,50007], inner=[31001,22003,59007], top=[50009,10011,60013];
    doc.layers=[layer('outer',[...b,65535]),layer('inner',[...inner,65535],'g'),layer('top',[...top,65535],'g','multiply')];
    const isolated=inner.map((v,i)=>Math.round(v*top[i]/65535));
    const coverage=.5*128/255;
    const expected=b.map((v,i)=>{
      const cb=v/65535,cs=isolated[i]/65535,pivot=mode==='overlay'?cb:cs;
      const blended=pivot<=.5?2*cb*cs:1-2*(1-cb)*(1-cs);
      return Math.round(v*(1-coverage)+coverage*65535*blended);
    }).concat(65535);
    const before=JSON.stringify(doc);
    const out=await maskController.prepareDocument(doc);
    assert.deepEqual([...out.compositePixelBuffer.data],expected);
    assert.equal(out.groups[0].mask.pixels[3],128);
    assert.equal(out.layers.find(l=>l.name==='top').blendMode,'multiply');
    assert.equal(JSON.stringify(doc),before);
  }
});

const remainingSeparableModes=['darken','lighten','difference','exclusion','soft-light','color-dodge','color-burn'];
// Independent word-domain oracle; soft light uses the W3C polynomial below 1/4.
function remainingBlendWord(mode,b,s){
  const max=65535;
  switch(mode){
    case 'darken':return Math.min(b,s);
    case 'lighten':return Math.max(b,s);
    case 'difference':return Math.abs(b-s);
    case 'exclusion':return b+s-2*b*s/max;
    case 'color-dodge':return b===0?0:s===max?max:Math.min(max,max*b/(max-s));
    case 'color-burn':return b===max?max:s===0?0:Math.max(0,max-max*(max-b)/s);
    case 'soft-light':{
      const x=b/max,y=s/max;
      const d=x<=.25?16*x*x*x-12*x*x+4*x:Math.sqrt(x);
      return max*(y<=.5?x+(2*y-1)*x*(1-x):x+(2*y-1)*(d-x));
    }
    default:throw Error('unknown oracle mode');
  }
}
test('remaining separable RGB16 groups preserve exact PSD/PSB samples across branch and alpha edges',async()=>{
  for(const mode of remainingSeparableModes){
    for(const [b,f] of [
      [[10001,40003,32768,32768],[50009,10011,32767,40015]],
      [[0,16383,16384,65535],[65535,32768,50001,65535]],
      [[65535,12345,0,0],[0,65535,32768,40015]],
      [[0,65535,32767,65535],[0,65535,32768,65535]],
      [[0,65535,1,65535],[65535,0,65534,65535]],
      [[65534,1,40000,32768],[1,65534,10000,40015]],
    ]){
      const doc=make();doc.groups[0].blendMode=mode;
      doc.layers=[layer('outer',b),layer('top',f,'g')];
      const before=JSON.stringify(doc);
      const ab=b[3]/65535,as=f[3]/65535*.5,ao=as+ab*(1-as);
      const expected=b.slice(0,3).map((v,i)=>Math.round(((1-as)*ab*v+(1-ab)*as*f[i]+ab*as*remainingBlendWord(mode,v,f[i]))/ao)).concat(Math.round(65535*ao));
      const out=await controller().prepareDocument(doc);
      assert.equal(out.composite,null,mode);assert.deepEqual([...out.compositePixelBuffer.data],expected,mode);
      for(const encode of [encodePsd,encodePsb]){
        const bytes=new Uint8Array(encode({width:1,height:1,bitsPerChannel:16,colorMode:3,layers:out.layers,groups:out.groups,compositePixelBuffer:out.compositePixelBuffer}));
        const raw=new DataView(bytes.buffer,bytes.byteOffset+bytes.byteLength-10,10),alpha=expected[3]/65535;
        const matte=expected.slice(0,3).map(v=>alpha>0&&alpha<1?Math.round(v*alpha+65535*(1-alpha)):v);
        assert.deepEqual([0,2,4,6,8].map(i=>raw.getUint16(i,false)),[0,...matte,expected[3]],mode);
        const parsed=await decodePsd(bytes,{maxPixels:16,maxLayers:16});
        assert.equal(parsed.groups[0].blendMode,mode);
        assert.deepEqual([...parsed.layers.find(l=>l.name==='top').pixelBuffer.data],f,mode);
      }
      assert.equal(JSON.stringify(doc),before);
    }
  }
});
test('remaining separable group modes apply prepared mask once to finished native child pixels',async()=>{
  const maskController=createPsdExportController({vectors:{exportPsdVectorMask:()=>null},rendering:{
    createCanvas(){return {getContext(){return {fillRect(){},getImageData(){return {data:Uint8ClampedArray.of(255,255,255,255)};}};}};},
    renderLayer(){throw Error('unexpected rasterization');},renderDocument(){throw Error('unexpected display composite');}
  }});
  for(const mode of remainingSeparableModes){
    const doc=make();doc.groups[0].blendMode=mode;doc.groups[0].mask={enabled:true,invert:true,density:.5};
    const b=[10001,40003,50007],inner=[31001,22003,59007],top=[50009,10011,60013];
    doc.layers=[layer('outer',[...b,65535]),layer('inner',[...inner,65535],'g'),layer('top',[...top,65535],'g','difference')];
    const isolated=inner.map((v,i)=>Math.abs(v-top[i])),coverage=.5*128/255;
    const expected=b.map((v,i)=>Math.round(v*(1-coverage)+coverage*remainingBlendWord(mode,v,isolated[i]))).concat(65535);
    const before=JSON.stringify(doc),out=await maskController.prepareDocument(doc);
    assert.deepEqual([...out.compositePixelBuffer.data],expected,mode);
    assert.equal(out.groups[0].mask.pixels[3],128);assert.equal(JSON.stringify(doc),before);
  }
});
test('remaining separable folder modes reject unsupported topology and precision without mutation',async()=>{
  for(const mode of remainingSeparableModes){
    for(const change of [d=>d.groups[0].parentGroupId='g',d=>d.layers[1].clipping=true,d=>d.layers[1].scaleX=2,d=>delete d.layers[1].highDepthSource]){
      const doc=make();doc.groups[0].blendMode=mode;doc.layers[2].blendMode='source-over';change(doc);
      const before=JSON.stringify(doc);
      await assert.rejects(controller().prepareDocument(doc),/native high-depth/);
      assert.equal(JSON.stringify(doc),before);
    }
  }
});


test('typed Color Dodge and Burn preserve extreme backdrop before source singularity (W3C 10.1.7-8)',()=>{
  const buffer=values=>createPixelBuffer({width:1,height:1,model:'rgb',channels:4,bitsPerChannel:16,colorSpace:'srgb',data:Uint16Array.from(values)});
  const cases=[
    ['color-dodge',[0,1,32000,65535],[65535,65534,0,65535],[0,65535,32000,65535]],
    ['color-burn',[65535,65534,32000,65535],[0,1,65535,65535],[65535,0,32000,65535]]
  ];
  for(const [blendMode,b,s,expected] of cases){
    const base=buffer(b), source=buffer(s);
    const out=compositePixelBufferLayers(1,1,[{buffer:base},{buffer:source,blendMode}],{bitsPerChannel:16});
    assert.deepEqual([...out.data],expected,blendMode);
    assert.deepEqual([...base.data],b);assert.deepEqual([...source.data],s);
  }
});

test('Normal-only RGB16 folder exports exact native merged words without non-separable trigger',async()=>{
  for(const [opacity,visible,expected] of [[.5,true,[30000,15000,30000,65535]],[0,true,[10000,20000,30000,65535]],[1,false,[10000,20000,30000,65535]]]){
    const doc=make();
    doc.groups[0].opacity=opacity;doc.groups[0].visible=visible;
    doc.layers=[layer('outer',[10000,20000,30000,65535]),layer('top',[50000,10000,30000,65535],'g')];
    const before=JSON.stringify(doc);
    const out=await controller().prepareDocument(doc);
    assert.equal(out.composite,null);
    assert.deepEqual([...out.compositePixelBuffer.data],expected);
    for(const encode of [encodePsd,encodePsb]){
      const bytes=new Uint8Array(encode({width:1,height:1,bitsPerChannel:16,colorMode:3,layers:out.layers,groups:out.groups,compositePixelBuffer:out.compositePixelBuffer}));
      const words=new DataView(bytes.buffer,bytes.byteOffset+bytes.byteLength-10,10);
      assert.deepEqual([0,2,4,6,8].map(i=>words.getUint16(i,false)),[0,...expected]);
      const parsed=await decodePsd(bytes,{maxPixels:16,maxLayers:16});
      assert.equal(parsed.groups[0].blendMode,'source-over');
      assert.deepEqual([...parsed.layers.find(l=>l.name==='top').pixelBuffer.data],[50000,10000,30000,65535]);
    }
    assert.equal(JSON.stringify(doc),before);
  }
});

test('Normal-only native group uses prepared mask and straight alpha once',async()=>{
  const maskController=createPsdExportController({vectors:{exportPsdVectorMask:()=>null},rendering:{
    createCanvas(){return {getContext(){return {fillRect(){},getImageData(){return {data:Uint8ClampedArray.of(255,255,255,255)};}};}};},
    renderLayer(){throw Error('unexpected rasterization');},renderDocument(){throw Error('unexpected display composite');}
  }});
  const b=[10001,20003,30005,32768],f=[50009,10011,30013,40015];
  const doc=make();doc.groups[0].mask={enabled:true,invert:true,density:.5};
  doc.layers=[layer('outer',b),layer('top',f,'g')];
  const ab=b[3]/65535,as=f[3]/65535*.5*128/255,ao=as+ab*(1-as);
  const expected=b.slice(0,3).map((v,i)=>Math.round((ab*(1-as)*v+as*f[i])/ao)).concat(Math.round(65535*ao));
  const before=JSON.stringify(doc),out=await maskController.prepareDocument(doc);
  assert.deepEqual([...out.compositePixelBuffer.data],expected);
  assert.equal(out.groups[0].mask.pixels[3],128);assert.equal(JSON.stringify(doc),before);
});

test('Normal-only eligibility preserves explicit legacy fallback for unsupported precision or topology',async()=>{
  for(const change of [d=>d.colorProfile={kind:'icc'},d=>d.groups.push({id:'other',name:'other',blendMode:'source-over',opacity:1,visible:true})]){
    const doc=make();doc.layers=[layer('outer',[10000,20000,30000,65535]),layer('top',[50000,10000,30000,65535],'g')];change(doc);
    const before=JSON.stringify(doc);let renders=0;
    const fallback=createPsdExportController({vectors:{exportPsdVectorMask:()=>null},rendering:{
      createCanvas(){return {width:1,height:1,getContext(){return {getImageData(){return {data:Uint8ClampedArray.of(117,58,117,255)};}};}};},
      renderLayer(){throw Error('unexpected layer rasterization');},renderDocument(){renders++;}
    }});
    const out=await fallback.prepareDocument(doc);
    assert.equal(renders,1);assert.equal(out.compositePixelBuffer,null);
    assert.equal(out.bitsPerChannel,16);assert.ok(out.warnings.some(w=>w.includes('8-bit Canvas fallback')));
    assert.deepEqual([...out.layers.find(l=>l.name==='top').pixelBuffer.data],[50000,10000,30000,65535]);
    assert.equal(JSON.stringify(doc),before);
  }
});

test('two-level Normal isolated RGB16 folder retains native samples and ordered editable PSD/PSB hierarchy',async()=>{
  const doc=make();
  doc.groups.push({id:'inner',name:'inner',parentGroupId:'g',blendMode:'source-over',visible:true,opacity:.5});
  doc.layers=[layer('root',[10000,20000,30000,65535]),layer('outer base',[20000,30000,40000,65535],'g'),
    layer('inner top',[60000,10000,20000,65535],'inner'),layer('outer top',[40000,40000,40000,65535],'g')];
  doc.layers[3].opacity=.25;
  // Inner over outer base: [40000,20000,30000]; outer top 25% -> [40000,25000,32500];
  // Outer 50% over root -> [25000,22500,31250].
  const expected=[25000,22500,31250,65535],before=JSON.stringify(doc);
  const out=await controller().prepareDocument(doc);
  assert.equal(out.composite,null);
  assert.deepEqual([...out.compositePixelBuffer.data],expected);
  for(const encode of [encodePsd,encodePsb]){
    const bytes=new Uint8Array(encode({width:1,height:1,bitsPerChannel:16,colorMode:3,layers:out.layers,groups:out.groups,compositePixelBuffer:out.compositePixelBuffer}));
    const raw=new DataView(bytes.buffer,bytes.byteOffset+bytes.byteLength-10,10);
    assert.deepEqual([0,2,4,6,8].map(i=>raw.getUint16(i,false)),[0,...expected]);
    const parsed=await decodePsd(bytes,{maxPixels:16,maxLayers:16});
    const outer=parsed.groups.find(g=>g.name==='g'),inner=parsed.groups.find(g=>g.name==='inner');
    assert.ok(outer&&inner);assert.equal(inner.parentKey,outer.key);
    assert.deepEqual([...parsed.layers.find(l=>l.name==='inner top').pixelBuffer.data],[60000,10000,20000,65535]);
  }
  assert.equal(JSON.stringify(doc),before);
});

test('nested Normal RGB16 masks and partial straight alpha are applied once at each group boundary',async()=>{
  const maskController=createPsdExportController({vectors:{exportPsdVectorMask:()=>null},rendering:{
    createCanvas(){return {getContext(){return {fillRect(){},getImageData(){return {data:Uint8ClampedArray.of(255,255,255,255)};}};}};},
    renderLayer(){throw Error('unexpected rasterization');},renderDocument(){throw Error('unexpected display composite');}
  }});
  const root=[10001,20003,30005,32768],outer=[20007,30009,40011,40015],inner=[60013,10017,20019,50021];
  const normalOver=(b,s,coverage)=>{
    const ab=b[3]/65535,as=s[3]/65535*coverage,ao=as+ab*(1-as);
    return b.slice(0,3).map((v,i)=>Math.round((v*ab*(1-as)+s[i]*as)/ao)).concat(Math.round(ao*65535));
  };
  for(const [innerVisible,innerOpacity,outerVisible,outerOpacity] of [[true,.5,true,.5],[false,.5,true,.5],[true,0,true,.5],[true,.5,false,.5],[true,.5,true,0]]){
    const doc=make();
    Object.assign(doc.groups[0],{visible:outerVisible,opacity:outerOpacity,mask:{enabled:true,invert:true,density:.5}});
    doc.groups.push({id:'inner',name:'inner',parentGroupId:'g',blendMode:'source-over',visible:innerVisible,opacity:innerOpacity,mask:{enabled:true,invert:true,density:.25}});
    doc.layers=[layer('root',root),layer('outer base',outer,'g'),layer('inner top',inner,'inner')];
    const before=JSON.stringify(doc),out=await maskController.prepareDocument(doc);
    const inGroup=innerVisible&&innerOpacity?normalOver(outer,inner,innerOpacity*191/255):outer;
    const expected=outerVisible&&outerOpacity?normalOver(root,inGroup,outerOpacity*128/255):root;
    assert.deepEqual([...out.compositePixelBuffer.data],expected);
    assert.equal(out.groups.find(g=>g.key==='g').mask.pixels[3],128);
    assert.equal(out.groups.find(g=>g.key==='inner').mask.pixels[3],191);
    for(const encode of [encodePsd,encodePsb]){
      const bytes=new Uint8Array(encode({width:1,height:1,bitsPerChannel:16,colorMode:3,layers:out.layers,groups:out.groups,compositePixelBuffer:out.compositePixelBuffer}));
      const raw=new DataView(bytes.buffer,bytes.byteOffset+bytes.byteLength-10,10),alpha=expected[3]/65535;
      assert.deepEqual([0,2,4,6,8].map(i=>raw.getUint16(i,false)),[0,...expected.slice(0,3).map(v=>Math.round(v*alpha+65535*(1-alpha))),expected[3]]);
      const parsed=await decodePsd(bytes,{maxPixels:16,maxLayers:16});
      assert.equal(parsed.groups.find(g=>g.name==='inner').mask.pixels[3],191);
      assert.equal(parsed.groups.find(g=>g.name==='g').mask.pixels[3],128);
    }
    assert.equal(JSON.stringify(doc),before);
  }
});

test('nested RGB16 unsupported topology stays explicit even with a supported non-Normal raster mode',async()=>{
  const nested=()=>{
    const doc=make();
    doc.groups.push({id:'inner',name:'inner',parentGroupId:'g',blendMode:'source-over',visible:true,opacity:.5});
    doc.layers=[layer('root',[10000,20000,30000,65535]),layer('outer base',[20000,30000,40000,65535],'g'),
      layer('inner top',[60000,10000,20000,65535],'inner')];
    return doc;
  };
  for(const change of [d=>{d.groups[1].parentGroupId=null;d.layers[0].blendMode='unsupported';},d=>d.groups[1].blendMode='pass-through',
    d=>d.layers.push(layer('outer top',[1,2,3,65535],'g'),layer('inner split',[4,5,6,65535],'inner')),
    d=>d.layers.splice(2,0,layer('root split',[1,2,3,65535])),
    d=>d.groups.push({id:'deep',parentGroupId:'inner',blendMode:'source-over',visible:true,opacity:1}),
    d=>d.layers[2].scaleX=2]){
    const doc=nested();change(doc);doc.layers[1].blendMode='luminosity';
    const before=JSON.stringify(doc);
    await assert.rejects(controller().prepareDocument(doc),/native high-depth/);
    assert.equal(JSON.stringify(doc),before);
  }
  const doc=nested();
  doc.groups[1].blendMode='pass-through';
  const before=JSON.stringify(doc);
  const fallback=createPsdExportController({vectors:{exportPsdVectorMask:()=>null},rendering:{
    createCanvas(){return {width:1,height:1,getContext(){return {getImageData(){return {data:Uint8ClampedArray.of(117,58,117,255)};}};}};},
    renderLayer(){throw Error('unexpected layer rasterization');},renderDocument(){}
  }});
  const out=await fallback.prepareDocument(doc);
  assert.equal(out.compositePixelBuffer,null);assert.equal(out.bitsPerChannel,16);
  assert.ok(out.warnings.some(w=>w.includes('8-bit Canvas fallback')));
  assert.equal(JSON.stringify(doc),before);
});

test('two-level RGB16 Multiply/Screen use each finished isolated surface against its immediate parent',async()=>{
  const root=[10001,20003,30005,32768],base=[20007,30009,40011,40015],source=[60013,10017,20019,50021];
  const over=(b,s,coverage,mode)=>{
    const ab=b[3]/65535,as=s[3]/65535*coverage,ao=as+ab*(1-as);
    const blend=(cb,cs)=>mode==='multiply'?cb*cs/65535:mode==='screen'?cb+cs-cb*cs/65535:cs;
    return b.slice(0,3).map((v,i)=>Math.round((v*ab*(1-as)+s[i]*as*(1-ab)+blend(v,s[i])*as*ab)/ao)).concat(Math.round(ao*65535));
  };
  const maskController=createPsdExportController({vectors:{exportPsdVectorMask:()=>null},rendering:{
    createCanvas(){return {getContext(){return {fillRect(){},getImageData(){return {data:Uint8ClampedArray.of(255,255,255,255)};}};}};},
    renderLayer(){throw Error('unexpected rasterization');},renderDocument(){throw Error('unexpected display composite');}
  }});
  for(const outerMode of ['source-over','multiply','screen'])for(const innerMode of ['source-over','multiply','screen']){
    if(outerMode==='source-over'&&innerMode==='source-over')continue;
    const doc=make();
    Object.assign(doc.groups[0],{blendMode:outerMode,opacity:.5,mask:{enabled:true,invert:true,density:.5}});
    doc.groups.push({id:'inner',name:'inner',parentGroupId:'g',blendMode:innerMode,visible:true,opacity:.75,mask:{enabled:true,invert:true,density:.25}});
    doc.layers=[layer('root',root),layer('outer base',base,'g'),layer('inner top',source,'inner')];
    const expected=over(root,over(base,source,.75*191/255,innerMode),.5*128/255,outerMode);
    const before=JSON.stringify(doc),out=await maskController.prepareDocument(doc);
    assert.equal(out.composite,null);
    assert.deepEqual([...out.compositePixelBuffer.data],expected,outerMode+'/'+innerMode);
    if([outerMode,innerMode].some(mode=>mode==='color-dodge'||mode==='color-burn'||nonSeparableModes.includes(mode))){
      const preview=await prepareNativeRgb16GroupPreview(doc,{prepareMask:(layer,bounds)=>prepareNativeRasterMaskPixels(layer,bounds,{
        createCanvas(){return {getContext(){return {fillRect(){},getImageData(){return {data:Uint8ClampedArray.of(255,255,255,255)};}};}};},
        renderLayer(){throw Error('unexpected rasterization');}
      })});
      assert.deepEqual([...preview.data],expected,'preview '+outerMode+'/'+innerMode);
    }
    for(const encode of [encodePsd,encodePsb]){
      const bytes=new Uint8Array(encode({width:1,height:1,bitsPerChannel:16,colorMode:3,layers:out.layers,groups:out.groups,compositePixelBuffer:out.compositePixelBuffer}));
      const raw=new DataView(bytes.buffer,bytes.byteOffset+bytes.byteLength-10,10),alpha=expected[3]/65535;
      assert.deepEqual([0,2,4,6,8].map(i=>raw.getUint16(i,false)),[0,...expected.slice(0,3).map(v=>Math.round(v*alpha+65535*(1-alpha))),expected[3]]);
      const parsed=await decodePsd(bytes,{maxPixels:16,maxLayers:16});
      const g=parsed.groups.find(g=>g.name==='g'),h=parsed.groups.find(g=>g.name==='inner');
      assert.equal(g.blendMode,outerMode);assert.equal(h.blendMode,innerMode);assert.equal(h.parentKey,g.key);
      assert.equal(g.mask.pixels[3],128);assert.equal(h.mask.pixels[3],191);
      assert.deepEqual([...parsed.layers.find(l=>l.name==='inner top').pixelBuffer.data],source);
    }
    assert.equal(JSON.stringify(doc),before);
  }
});

test('two-level RGB16 rejects modes and geometry outside its bounded contract',async()=>{
  for(const change of [d=>d.layers[2].blendMode='unsupported',d=>d.layers[0].blendMode='pass-through',d=>d.groups[1].blendMode='pass-through',
   d=>d.layers[2].clipping=true,d=>d.layers[2].scaleX=2,
    d=>d.groups[1].parentGroupId='missing',d=>d.colorProfile={kind:'icc'}]){
    const doc=make();doc.groups[0].blendMode='multiply';
    doc.groups.push({id:'inner',name:'inner',parentGroupId:'g',blendMode:'screen',visible:true,opacity:.5});
    doc.layers=[layer('root',[10000,20000,30000,65535]),layer('outer base',[20000,30000,40000,65535],'g'),layer('inner top',[60000,10000,20000,65535],'inner')];
    change(doc);const before=JSON.stringify(doc);
    await assert.rejects(controller().prepareDocument(doc),/native high-depth/);
    assert.equal(JSON.stringify(doc),before);
  }
});

test('two-level RGB16 Overlay/Hard Light use the correct pivot on each finished isolated surface',async()=>{
  await verifyNestedRgb16ModePairs(['source-over','multiply','screen','overlay','hard-light'],['overlay','hard-light']);
});

test('two-level RGB16 Darken/Lighten compare native channel words at both isolated boundaries',async()=>{
  await verifyNestedRgb16ModePairs(['source-over','multiply','screen','overlay','hard-light','darken','lighten'],['darken','lighten']);
});

test('two-level RGB16 Difference/Exclusion preserve exact native words at both isolated boundaries',async()=>{
  await verifyNestedRgb16ModePairs(['source-over','multiply','screen','overlay','hard-light','darken','lighten','difference','exclusion'],['difference','exclusion']);
});

test('two-level RGB16 Soft Light covers both piecewise pivots and preserves editable native words',async()=>{
  await verifyNestedRgb16ModePairs(['source-over','multiply','screen','overlay','hard-light','darken','lighten','difference','exclusion','soft-light'],['soft-light']);
});

test('two-level RGB16 Color Dodge/Burn preserve endpoint priority and native words at both isolated boundaries',async()=>{
  await verifyNestedRgb16ModePairs(['source-over','multiply','screen','overlay','hard-light','darken','lighten','difference','exclusion','soft-light','color-dodge','color-burn'],['color-dodge','color-burn']);
});

const nonSeparableModes=['color','hue','saturation','luminosity'];
test('opaque RGB16 Saturation rounds exact half words upward',()=>{
  const buffer=words=>createPixelBuffer({width:1,height:1,model:'rgb',channels:4,bitsPerChannel:16,colorSpace:'srgb',data:Uint16Array.from(words)});
  // Sat=30190, Lum=19660.5; expected RGB before quantization:
  // 40793.5, 10603.5, 10603.5.
  const result=compositePixelBufferLayers(1,1,[
    {buffer:buffer([65535,0,0,65535]),blendMode:'source-over'},
    {buffer:buffer([35345,35345,65535,65535]),blendMode:'saturation'}
  ],{bitsPerChannel:16,colorSpace:'srgb'});
  assert.deepEqual([...result.data],[40794,10604,10604,65535]);
});

test('two-level RGB16 all 112 new non-separable mode pairs preserve native PSD/PSB words and preview',async()=>{
  await verifyNestedRgb16ModePairs(['source-over','multiply','screen','overlay','hard-light','darken','lighten','difference','exclusion','soft-light','color-dodge','color-burn',...nonSeparableModes],nonSeparableModes);
});


async function verifyNestedRgb16ModePairs(modes,requiredModes){
  const contrast=['overlay','hard-light'];
  const fixtures=[
    [[10001,42003,32767,32768],[20007,50009,32768,40015],[60013,10017,32767,50021]],
    [[65535,0,32768,60001],[0,65535,32767,50003],[65535,0,32768,40005]],
    [[10001,20003,50005,0],[45007,10009,40011,27015],[10013,60017,30019,50021]],
  ];
  if(requiredModes.includes('difference'))fixtures.push(
    [[32767,32768,12345,65535],[32768,32767,12345,65535],[32768,32767,12345,65535]],
    [[0,65535,32768,65535],[65535,0,32767,65535],[0,65535,32768,65535]]
  );
  if(requiredModes.includes('soft-light'))fixtures.push(
    [[16383,16384,16385,65535],[16383,16384,16385,65535],[32767,32768,32769,65535]],
    [[0,1,65535,65535],[0,1,65535,65535],[65535,65534,0,65535]],
    [[16384,32768,65534,65535],[16384,32768,65534,65535],[65535,0,32768,65535]],
    [[16383,16384,16385,65535],[32767,32768,32769,65535],[32767,32768,32769,65535]],
    [[0,1,65535,0],[16383,16384,16385,32768],[65535,65534,32769,32767]]
  );
  if(requiredModes.includes('color-dodge'))fixtures.push(
    [[0,65535,1,65535],[0,65535,1,65535],[65535,0,65534,65535],true],
    [[65535,0,65534,65535],[65535,0,65534,65535],[0,65535,1,65535],true],
    [[0,65535,32768,65535],[0,65535,32768,65535],[0,65535,32767,65535],true],
    [[1,65534,32767,65535],[1,65534,32767,65535],[65534,1,32768,65535],true],
    [[1,32768,65534,65535],[65534,32767,1,65535],[1,32768,65534,65535],true],
    [[0,65535,1,32768],[65535,0,65534,32767],[0,65535,65534,50021]]
  );
  if(requiredModes.includes('color'))fixtures.push(
    [[0,0,0,65535],[65535,0,0,65535],[0,65535,65535,65535],true],
    [[65535,65535,65535,65535],[0,0,65535,65535],[65535,65535,0,65535],true],
    [[1,1,1,65535],[32768,32768,32768,65535],[65534,65534,65534,65535],true],
    [[65535,0,0,65535],[0,0,65535,65535],[0,65535,0,65535],true],
    [[32767,32768,32769,65535],[65534,65535,65535,65535],[0,1,1,65535],true],
    [[65535,65534,0,65535],[1,1,0,65535],[65535,1,65535,65535],true],
    [[0,65535,65535,0],[65535,0,65535,0],[1,65534,32768,0]],
    [[0,65535,1,65535],[65534,1,65535,0],[32767,32768,32769,40005]],
    [[65535,0,65535,10001],[0,65535,0,65535],[32768,32768,32768,65535]]
  );
  // Independent word-domain reference: pivot, extrema, difference, exclusion, Soft Light and Dodge/Burn.
  const blend=(b,s,m)=>{
    if(m==='multiply')return b*s/65535;
    if(m==='screen')return b+s-b*s/65535;
    if(m==='darken')return Math.min(b,s);
    if(m==='lighten')return Math.max(b,s);
    if(m==='difference')return Math.abs(b-s);
    if(m==='exclusion')return b+s-2*b*s/65535;
    if(m==='soft-light'){
      const M=65535;
      if(2*s<=M)return b*b/M+2*s*b*(M-b)/(M*M);
      const D=4*b<=M?16*b**3/(M*M)-12*b*b/M+4*b:Math.sqrt(b*M);
      return b+(2*s/M-1)*(D-b);
    }
    if(m==='color-dodge'){
      const M=65535;
      return b===0?0:s===M?M:Math.min(M,b*M/(M-s));
    }
    if(m==='color-burn'){
      const M=65535;
      return b===M?M:s===0?0:Math.max(0,M-(M-b)*M/s);
    }
    if(contrast.includes(m)){
      const pivot=m==='overlay'?b:s;
      return pivot<32768?2*b*s/65535:65535-2*(65535-b)*(65535-s)/65535;
    }
    return s;
  };
  const over=(b,s,coverage,m)=>{
    const ab=b[3]/65535,as=s[3]/65535*coverage,ao=as+ab*(1-as);
    if(!ao)return [0,0,0,0];
    const mixed=nonSeparableModes.includes(m)?referenceNonSeparable(b,s,m):b.slice(0,3).map((v,i)=>blend(v,s[i],m));
    return b.slice(0,3).map((v,i)=>Math.round((v*ab*(1-as)+s[i]*as*(1-ab)+mixed[i]*as*ab)/ao)).concat(Math.round(ao*65535));
  };
  const maskController=createPsdExportController({vectors:{exportPsdVectorMask:()=>null},rendering:{
    createCanvas(){return {getContext(){return {fillRect(){},getImageData(){return {data:Uint8ClampedArray.of(255,255,255,255)};}};}};},
    renderLayer(){throw Error('unexpected rasterization');},renderDocument(){throw Error('unexpected display composite');}
  }});
  let exercised=0;
  for(const [root,base,source,opaque] of fixtures)for(const outerMode of modes)for(const innerMode of modes){
    if(!requiredModes.includes(outerMode)&&!requiredModes.includes(innerMode))continue;
    exercised++;
    const doc=make();
    Object.assign(doc.groups[0],{blendMode:outerMode,opacity:opaque?1:.5,...(opaque?{}:{mask:{enabled:true,invert:true,density:.5}})});
    doc.groups.push({id:'inner',name:'inner',parentGroupId:'g',blendMode:innerMode,visible:true,opacity:opaque?1:.75,...(opaque?{}:{mask:{enabled:true,invert:true,density:.25}})});
    doc.layers=[layer('root',root),layer('outer base',base,'g'),layer('inner top',source,'inner')];
    const expected=over(root,over(base,source,opaque?1:.75*191/255,innerMode),opaque?1:.5*128/255,outerMode);
    const before=JSON.stringify(doc),out=await maskController.prepareDocument(doc);
    assert.equal(out.composite,null);assert.equal(out.bitsPerChannel,16);
    assert.deepEqual([...out.compositePixelBuffer.data],expected,outerMode+'/'+innerMode+' '+JSON.stringify({root,base,source,opaque,inner:over(base,source,opaque?1:.75*191/255,innerMode)}));
    if([outerMode,innerMode].some(mode=>mode==='color-dodge'||mode==='color-burn'||nonSeparableModes.includes(mode))){
      const preview=await prepareNativeRgb16GroupPreview(doc,{prepareMask:(layer,bounds)=>prepareNativeRasterMaskPixels(layer,bounds,{
        createCanvas(){return {getContext(){return {fillRect(){},getImageData(){return {data:Uint8ClampedArray.of(255,255,255,255)};}};}};},
        renderLayer(){throw Error('unexpected rasterization');}
      })});
      assert.deepEqual([...preview.data],expected,'preview '+outerMode+'/'+innerMode);
    }
    for(const encode of [encodePsd,encodePsb]){
      const bytes=new Uint8Array(encode({width:1,height:1,bitsPerChannel:16,colorMode:3,layers:out.layers,groups:out.groups,compositePixelBuffer:out.compositePixelBuffer}));
      const raw=new DataView(bytes.buffer,bytes.byteOffset+bytes.byteLength-10,10),alpha=expected[3]/65535;
      assert.deepEqual([0,2,4,6,8].map(i=>raw.getUint16(i,false)),[0,...expected.slice(0,3).map(v=>alpha>0&&alpha<1?Math.round(v*alpha+65535*(1-alpha)):v),expected[3]]);
      const parsed=await decodePsd(bytes,{maxPixels:16,maxLayers:16});
      const g=parsed.groups.find(g=>g.name==='g'),h=parsed.groups.find(g=>g.name==='inner');
      assert.equal(g.blendMode,outerMode);assert.equal(h.blendMode,innerMode);assert.equal(h.parentKey,g.key);
      if(!opaque){assert.equal(g.mask.pixels[3],128);assert.equal(h.mask.pixels[3],191);}else{assert.equal(g.opacity,1);assert.equal(h.opacity,1);}
      assert.deepEqual([...parsed.layers.find(l=>l.name==='outer base').pixelBuffer.data],base);
      assert.deepEqual([...parsed.layers.find(l=>l.name==='inner top').pixelBuffer.data],source);
    }
    assert.equal(JSON.stringify(doc),before);
  }
  if(requiredModes.includes('color'))assert.equal(exercised,112*12);
}

test('native advanced RGB16 display path keeps unsupported preview states on the existing renderer and validates budget before masks',async()=>{
  const nested=()=>{
    const doc=make();
    Object.assign(doc.groups[0],{blendMode:'color-dodge',opacity:1});
    doc.groups.push({id:'inner',parentGroupId:'g',blendMode:'color-burn',visible:true,opacity:1});
    doc.layers=[layer('root',[0,65535,18001,65535]),layer('base',[1,65534,32768,65535],'g'),layer('top',[65534,1,32767,65535],'inner')];
    return doc;
  };
  const maskPort=()=>{throw Error('unexpected mask preparation');};
  const variants=[
    d=>{d.groups[1].parentGroupId=null;d.groups[1].blendMode='color';d.layers[2].blendMode='hue';d.layers[0].blendMode='unsupported';},
    d=>d.groups.push({id:'deep',parentGroupId:'inner',blendMode:'source-over'}),
    d=>d.layers[2].blendMode='unsupported',
    d=>d.groups[1].blendMode='pass-through',
    d=>d.layers[0].blendMode='pass-through',
    d=>d.layers[2].clipping=true,
    d=>d.layers[2].scaleX=2,
    d=>d.layers[2].x=.5,
    d=>d.layers[2].highDepthPreview={displayExposure:1},
    d=>d.layers[2].highDepthPreview={toneMap:'reinhard'},
    d=>d.colorProfile={kind:'icc'},
    d=>d.layers[2].highDepthSource.rawBytes=0,
    d=>{d.width=2000;d.height=2000;},
  ];
  for(const change of variants){
    const doc=nested();doc.groups[0].mask={enabled:true,invert:true};change(doc);
    const before=JSON.stringify(doc);
    assert.equal(await prepareNativeRgb16GroupPreview(doc,{prepareMask:maskPort}),null);
    assert.equal(JSON.stringify(doc),before);
  }
  const doc=nested();
  doc.groups[0].mask={enabled:false,invert:true};
  const before=JSON.stringify(doc);
  assert.equal(await prepareNativeRgb16GroupPreview(doc,{rasterOverrides:new Map([['top',{}]]),prepareMask:maskPort}),null);
  const preview=await prepareNativeRgb16GroupPreview(doc,{prepareMask:maskPort});
  const out=await createPsdExportController({vectors:{exportPsdVectorMask:()=>null},rendering:{
    createCanvas(){return {getContext(){return {fillRect(){},getImageData(){return {data:Uint8ClampedArray.of(255,255,255,255)};}};}};},
    renderLayer(){throw Error('unexpected rasterization');},renderDocument(){throw Error('unexpected display composite');}
  }}).prepareDocument(doc);
  assert.deepEqual([...preview.data],[...out.compositePixelBuffer.data]);
  assert.equal(JSON.stringify(doc),before);
});


test('bounded non-separable preview skips hidden masks, and rejects damaged visible mask/source before composition',async()=>{
  const nested=()=>{
    const doc=make();
    Object.assign(doc.groups[0],{blendMode:'color',opacity:1});
    doc.groups.push({id:'inner',parentGroupId:'g',blendMode:'hue',visible:true,opacity:1});
    doc.layers=[layer('root',[65535,0,32768,65535]),layer('base',[1,65534,32768,65535],'g'),layer('top',[65534,1,32767,65535],'inner')];
    return doc;
  };
  const mask={enabled:true,dataUrl:'data:image/png;base64,broken'};
  const noMask=()=>{throw Error('hidden or disabled mask must not be decoded');};
  for(const change of [
    d=>{d.groups[0].visible=false;d.groups[0].mask=mask;d.groups[1].mask=mask;d.layers[2].mask=mask;},
    d=>{d.groups[0].opacity=0;d.groups[1].mask=mask;d.layers[2].mask=mask;},
    d=>{d.groups[1].visible=false;d.groups[1].mask=mask;d.layers[2].mask=mask;},
    d=>{d.layers[2].visible=false;d.layers[2].mask=mask;},
    d=>{d.layers[2].opacity=0;d.layers[2].mask=mask;},
    d=>{d.groups[0].mask={...mask,enabled:false};d.layers[2].mask={...mask,enabled:false};}
  ]){
    const doc=nested();change(doc);
    const before=JSON.stringify(doc),preview=await prepareNativeRgb16GroupPreview(doc,{prepareMask:noMask});
    const control=structuredClone(doc);
    for(const entry of [...control.groups,...control.layers])delete entry.mask;
    const out=await controller().prepareDocument(control);
    assert.deepEqual([...preview.data],[...out.compositePixelBuffer.data]);
    assert.equal(JSON.stringify(doc),before);
  }
  for(const target of ['group','layer']){
    const doc=nested();(target==='group'?doc.groups[0]:doc.layers[2]).mask=mask;
    const before=JSON.stringify(doc);
    for(const pixels of [null,Uint8ClampedArray.of(255)]){
      assert.equal(await prepareNativeRgb16GroupPreview(doc,{prepareMask:async()=>pixels}),null);
    }
    assert.equal(JSON.stringify(doc),before);
  }
  const doc=nested();doc.layers[2].highDepthSource.dataUrl='broken';
  const before=JSON.stringify(doc);
  assert.equal(await prepareNativeRgb16GroupPreview(doc,{prepareMask:noMask}),null);
  await assert.rejects(controller().prepareDocument(doc),/native high-depth/);
  assert.equal(JSON.stringify(doc),before);
});

test('nested RGB16 raster Multiply blends against the immediate isolated backdrop before outer Color Dodge',async()=>{
  const doc=make();
  Object.assign(doc.groups[0],{blendMode:'color-dodge',opacity:1});
  doc.groups.push({id:'inner',name:'inner',parentGroupId:'g',blendMode:'source-over',visible:true,opacity:1});
  doc.layers=[layer('root',[1000,2000,3000,65535]),layer('outer base',[20000,30000,40000,65535],'g'),
    layer('inner base',[32768,20000,10000,65535],'inner'),layer('inner top',[32768,40000,60000,65535],'inner','multiply')];
  const expected=[1333,2458,3487,65535],before=JSON.stringify(doc);
  const out=await controller().prepareDocument(doc);
  assert.deepEqual([...out.compositePixelBuffer.data],expected);
  assert.equal(out.composite,null);
  const preview=await prepareNativeRgb16GroupPreview(doc,{prepareMask(){throw Error('unexpected mask');}});
  assert.deepEqual([...preview.data],expected);
  for(const encode of [encodePsd,encodePsb]){
    const bytes=new Uint8Array(encode({width:1,height:1,bitsPerChannel:16,colorMode:3,layers:out.layers,groups:out.groups,compositePixelBuffer:out.compositePixelBuffer}));
    const raw=new DataView(bytes.buffer,bytes.byteOffset+bytes.byteLength-10,10);
    assert.deepEqual([0,2,4,6,8].map(i=>raw.getUint16(i,false)),[0,...expected]);
    const parsed=await decodePsd(bytes,{maxPixels:16,maxLayers:16});
    const top=parsed.layers.find(l=>l.name==='inner top');
    assert.equal(top.blendMode,'multiply');
    assert.equal(top.groupKey,parsed.groups.find(g=>g.name==='inner').key);
    assert.deepEqual([...top.pixelBuffer.data],[32768,40000,60000,65535]);
  }
  assert.equal(JSON.stringify(doc),before);
});

test('all 16 RGB16 raster modes at either isolated level: independent word oracle, masks, PSD/PSB, typed preview and no mutation',async()=>{
  const M=65535;
  const nonsep=['color','hue','saturation','luminosity'];
  const modes=['source-over','multiply','screen','overlay','hard-light','darken','lighten','difference','exclusion','soft-light','color-dodge','color-burn',...nonsep];
  const blend=(b,s,m)=>{
    switch(m){
      case 'multiply':return b*s/M;
      case 'screen':return b+s-b*s/M;
      case 'overlay':case 'hard-light':return (m==='overlay'?b:s)<32768?2*b*s/M:M-2*(M-b)*(M-s)/M;
      case 'darken':return Math.min(b,s);
      case 'lighten':return Math.max(b,s);
      case 'difference':return Math.abs(b-s);
      case 'exclusion':return b+s-2*b*s/M;
      case 'soft-light':return 2*s<=M?b*b/M+2*s*b*(M-b)/(M*M):b+(2*s/M-1)*((4*b<=M?16*b**3/(M*M)-12*b*b/M+4*b:Math.sqrt(b*M))-b);
      case 'color-dodge':return b===0?0:s===M?M:Math.min(M,b*M/(M-s));
      case 'color-burn':return b===M?M:s===0?0:Math.max(0,M-(M-b)*M/s);
      default:return s;
    }
  };
  const over=(b,s,k,m)=>{
    const ab=b[3]/M,as=s[3]/M*k,ao=as+ab*(1-as);
    if(!as)return b.slice();
    const mixed=nonsep.includes(m)?referenceNonSeparable(b,s,m):b.slice(0,3).map((v,i)=>blend(v,s[i],m));
    return b.slice(0,3).map((v,i)=>Math.round((v*ab*(1-as)+s[i]*as*(1-ab)+mixed[i]*as*ab)/ao)).concat(Math.round(ao*M));
  };
  const rendering={createCanvas(){return {getContext(){return {fillRect(){},getImageData(){return {data:Uint8ClampedArray.of(255,255,255,255)};}};}};},renderLayer(){throw Error('unexpected rasterization');},renderDocument(){throw Error('unexpected display composite');}};
  const exporter=createPsdExportController({vectors:{exportPsdVectorMask:()=>null},rendering});
  const prepareMask=(layer,bounds)=>prepareNativeRasterMaskPixels(layer,bounds,rendering);
  const fixtures=[
    {root:[1000,2000,3000,M],outer:[20000,30000,40000,M],inner:[32768,20000,10000,M],top:[32768,40000,60000,M],opaque:true},
    {root:[10001,42003,32767,32768],outer:[20007,50009,32768,40015],inner:[16383,16384,16385,50021],top:[60013,10017,32767,50021]},
    {root:[M,0,32768,M],outer:[0,M,32767,M],inner:[0,M,1,M],top:[M,0,M-1,M],opaque:true},
    {root:[10001,20003,50005,0],outer:[45007,10009,40011,27015],inner:[0,M,32768,0],top:[10013,60017,30019,50021]},
    {root:[1,32768,M-1,M],outer:[M-1,32767,1,M],inner:[32767,32768,32769,M],top:[M-1,1,32768,0]},
    {root:[M,0,32768,10001],outer:[0,M,0,M],inner:[32768,32768,32768,M],top:[M,0,M,M],hidden:true},
  ];
  let exercised=0;
  for(const mode of modes)for(const level of ['inner','g'])for(const [outerMode,innerMode] of [['color-dodge','source-over'],['source-over','source-over'],['screen','hue']])for(const f of fixtures){
    if(mode==='source-over'&&outerMode==='source-over')continue;
    exercised++;
    const doc=make(),masked=!f.opaque;
    Object.assign(doc.groups[0],{blendMode:outerMode,opacity:masked?.5:1,...(masked?{mask:{enabled:true,invert:true,density:.5}}:{})});
    doc.groups.push({id:'inner',name:'inner',parentGroupId:'g',blendMode:innerMode,visible:true,opacity:masked?.75:1,...(masked?{mask:{enabled:true,invert:true,density:.25}}:{})});
    const top=layer('top',f.top,level,mode);
    if(masked)Object.assign(top,{opacity:.75,mask:{enabled:true,invert:true,density:.25}});
    if(f.hidden)top.visible=false;
    doc.layers=[layer('root',f.root),layer('outer base',f.outer,'g'),layer('inner base',f.inner,'inner'),top];
    const empty=[0,0,0,0],innerBase=over(empty,f.inner,1,'source-over'),outerBase=over(empty,f.outer,1,'source-over');
    const coverage=f.hidden?0:masked?.75*191/255:1;
    const child=level==='inner'?over(innerBase,f.top,coverage,mode):innerBase;
    const parent=over(outerBase,child,masked?.75*191/255:1,innerMode);
    const finished=level==='g'?over(parent,f.top,coverage,mode):parent;
    const expected=over(over(empty,f.root,1,'source-over'),finished,masked?.5*128/255:1,outerMode);
    const label=mode+'/'+level+'/'+outerMode+'/'+innerMode+' '+JSON.stringify(f);
    const before=JSON.stringify(doc),out=await exporter.prepareDocument(doc);
    assert.equal(out.composite,null,label);
    assert.deepEqual([...out.compositePixelBuffer.data],expected,label);
    const preview=await prepareNativeRgb16GroupPreview(doc,{prepareMask});
    assert.deepEqual([...preview.data],expected,'preview '+label);
    for(const encode of [encodePsd,encodePsb]){
      const bytes=new Uint8Array(encode({width:1,height:1,bitsPerChannel:16,colorMode:3,layers:out.layers,groups:out.groups,compositePixelBuffer:out.compositePixelBuffer}));
      const raw=new DataView(bytes.buffer,bytes.byteOffset+bytes.byteLength-10,10),alpha=expected[3]/M;
      assert.deepEqual([0,2,4,6,8].map(i=>raw.getUint16(i,false)),[0,...expected.slice(0,3).map(v=>alpha>0&&alpha<1?Math.round(v*alpha+M*(1-alpha)):v),expected[3]],label);
      const parsed=await decodePsd(bytes,{maxPixels:16,maxLayers:16});
      const g=parsed.groups.find(g=>g.name==='g'),h=parsed.groups.find(g=>g.name==='inner'),edited=parsed.layers.find(l=>l.name==='top');
      assert.equal(h.parentKey,g.key);assert.equal(g.blendMode,outerMode);assert.equal(h.blendMode,innerMode);
      assert.equal(edited.groupKey,level==='inner'?h.key:g.key);assert.equal(edited.blendMode,mode);assert.equal(edited.visible,!f.hidden);
      assert.deepEqual([...edited.pixelBuffer.data],f.top,label);
      if(masked){assert.equal(g.mask.pixels[3],128);assert.equal(h.mask.pixels[3],191);assert.equal(edited.mask.pixels[3],191);}
    }
    assert.equal(JSON.stringify(doc),before);
  }
  assert.equal(exercised,16*2*3*6-2*6);
});

const independentGroups=()=>{
  const doc=make();
  doc.groups=[{id:'a',name:'A',blendMode:'multiply',opacity:1,visible:true},
    {id:'b',name:'B',blendMode:'screen',opacity:1,visible:true}];
  doc.layers=[layer('root',[20001,30003,40005,65535]),layer('a raster',[40007,20009,10011,65535],'a'),
    layer('middle',[10013,40015,20017,65535]),layer('b raster',[50019,10021,30023,65535],'b')];
  doc.layers[2].opacity=.5;
  return doc;
};
test('two independent RGB16 isolated groups composite in layer order, preserve PSD and PSB words and typed preview',async()=>{
  for(const reversed of [false,true])for(const aVisible of [true,false])for(const bOpacity of [0,.5,1]){
    const doc=independentGroups();
    doc.groups[0].visible=aVisible;doc.groups[1].opacity=bOpacity;
    if(reversed)doc.groups.reverse();
    const before=JSON.stringify(doc);
    // Word-domain oracle for opaque root: no production blend functions.
    const [root,a,middle,b]=doc.layers.map(l=>l.id);
    assert.deepEqual([root,a,middle,b],['root','a raster','middle','b raster']);
    const first=[20001,30003,40005],aw=[40007,20009,10011],mid=[10013,40015,20017],bw=[50019,10021,30023];
    const expected=first.map((v,i)=>{
      const afterA=aVisible?Math.round(v*aw[i]/65535):v;
      const afterMiddle=Math.round((afterA+mid[i])/2);
      return Math.round(afterMiddle+bOpacity*bw[i]*(1-afterMiddle/65535));
    }).concat(65535);
    const out=await controller().prepareDocument(doc);
    assert.equal(out.composite,null);assert.deepEqual([...out.compositePixelBuffer.data],expected);
    const preview=await prepareNativeRgb16GroupPreview(doc,{prepareMask(){throw Error('unexpected mask');}});
    assert.deepEqual([...preview.data],expected);
    for(const encode of [encodePsd,encodePsb]){
      const bytes=new Uint8Array(encode({width:1,height:1,bitsPerChannel:16,colorMode:3,layers:out.layers,groups:out.groups,compositePixelBuffer:out.compositePixelBuffer}));
      const raw=new DataView(bytes.buffer,bytes.byteOffset+bytes.byteLength-10,10);
      assert.deepEqual([0,2,4,6,8].map(i=>raw.getUint16(i,false)),[0,...expected]);
      const parsed=await decodePsd(bytes,{maxPixels:16,maxLayers:16});
      assert.equal(parsed.groups.length,2);
      for(const [name,mode,words] of [['A','multiply',aw],['B','screen',bw]]){
        const g=parsed.groups.find(g=>g.name===name);
        assert.equal(g.blendMode,mode);assert.ok(!g.parentKey);
        const raster=parsed.layers.find(l=>l.name===name.toLowerCase()+' raster');
        assert.equal(raster.groupKey,g.key);assert.deepEqual([...raster.pixelBuffer.data],[...words,65535]);
      }
    }
    assert.equal(JSON.stringify(doc),before);
  }
});
test('independent RGB16 topology rejects malformed or out-of-scope plans before masks or Canvas',async()=>{
  for(const mode of ['multiply','darken','lighten','difference','exclusion','soft-light','color-dodge','color-burn',...nonSeparableModes])for(const change of [
    d=>d.groups[1].id='a',
    d=>d.layers[2].id='a',
    d=>d.layers[2].id='root',
    d=>d.groups[1].parentGroupId='missing',
    d=>{d.groups[0].parentGroupId='b';d.groups[1].parentGroupId='a';},
    d=>d.layers[3].groupId='missing',
    d=>d.layers.push(layer('split',[1,2,3,65535],'a')),
    d=>d.groups.push({id:'c',blendMode:'source-over'}),
    d=>d.groups[1].blendMode='pass-through',
    d=>d.layers[0].blendMode='unsupported',
    d=>d.layers[2].blendMode='pass-through',
    d=>d.layers[3].clipping=true,
    d=>d.layers[3].blendMode='unsupported',
    d=>d.layers[3].type='adjustment',
    d=>d.layers[3].rotation=15,
    d=>d.layers[3].highDepthSource.colorSpace='linear-rgb-unmanaged',
    d=>d.colorProfile={kind:'icc'},
    d=>d.groups[1].vectorMask={enabled:true,subpaths:[{}]},
    d=>{d.width=100000;d.height=100000;}
  ]){
    const doc=independentGroups();doc.groups[0].blendMode=mode;change(doc);
    const before=JSON.stringify(doc);
    assert.equal(await prepareNativeRgb16GroupPreview(doc,{prepareMask(){throw Error('unexpected mask');}}),null);
    await assert.rejects(controller().prepareDocument(doc),/native high-depth/);
    assert.equal(JSON.stringify(doc),before);
  }
});

test('independent groups use partial straight alpha and prepared masks once, in all nine mode pairs',async()=>{
  const maskController=createPsdExportController({vectors:{exportPsdVectorMask:()=>null},rendering:{
    createCanvas(){return {getContext(){return {fillRect(){},getImageData(){return {data:Uint8ClampedArray.of(255,255,255,255)};}};}};},
    renderLayer(){throw Error('unexpected rasterization');},renderDocument(){throw Error('unexpected display composite');}
  }});
  const M=65535;
  const over=(base,source,mode,opacity)=>{
    const ab=base[3]/M,as=source[3]/M*opacity,ao=as+ab*(1-as);
    if(!ao)return [0,0,0,0];
    const rgb=base.slice(0,3).map((b,i)=>{
      const s=source[i],blend=mode==='multiply'?b*s/M:mode==='screen'?b+s-b*s/M:s;
      return Math.round((ab*(1-as)*b+as*(1-ab)*s+as*ab*blend)/ao);
    });
    return [...rgb,Math.round(ao*M)];
  };
  for(const aMode of ['source-over','multiply','screen'])for(const bMode of ['source-over','multiply','screen']){
    const doc=independentGroups();
    const root=[19003,30007,40011,31001],a=[40013,20017,10019,41003],middle=[10021,40023,20025,51007],b=[50027,10029,30031,61009];
    doc.layers=[layer('root',root),layer('a raster',a,'a'),layer('middle',middle),layer('b raster',b,'b')];
    doc.layers[2].opacity=.5;
    Object.assign(doc.groups[0],{blendMode:aMode,opacity:.75,mask:{enabled:true,invert:true,density:.5}});
    Object.assign(doc.groups[1],{blendMode:bMode,opacity:.25,mask:{enabled:false,invert:true}});
    const expected=over(over(over(root,a,aMode,.75*128/255),middle,'source-over',.5),b,bMode,.25);
    const before=JSON.stringify(doc),out=await maskController.prepareDocument(doc);
    assert.deepEqual([...out.compositePixelBuffer.data],expected,aMode+'/'+bMode);
    assert.equal(out.groups.find(g=>g.key==='a').mask.pixels[3],128);
    assert.equal(out.groups.find(g=>g.key==='b').mask.disabled,true);
    const preview=await prepareNativeRgb16GroupPreview(doc,{prepareMask:async item=>{
      assert.equal(item.id,'a');return Uint8ClampedArray.of(255,255,255,128);
    }});
    assert.deepEqual([...preview.data],expected);
    assert.equal(JSON.stringify(doc),before);
  }
});

// Bounded 1x1 RGB16 wire oracle, based on the independent layer-record
// layout used by psd-masked-group-corpus.test.mjs. No production decoder.
// High-depth layer info is Lr16, with PSD/PSB length widths and raw BE words.
function assertIndependentRgb16Wire(bytes,doc,expected,maskAlpha,label){
  const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  const u16=o=>v.getUint16(o,false),u32=o=>v.getUint32(o,false);
  const ascii=(o,n)=>Buffer.from(bytes.subarray(o,o+n)).toString('latin1');
  const version=u16(4),wide=version===2,step=wide?8:4;
  const lengthAt=o=>{
    const n=wide?Number(v.getBigUint64(o,false)):u32(o);
    assert.ok(Number.isSafeInteger(n)&&n>=0&&n<=bytes.length,label);
    return n;
  };
  assert.equal(ascii(0,4),'8BPS');assert.ok(version===1||wide);
  assert.deepEqual([u16(12),u32(14),u32(18),u16(22),u16(24)],[4,1,1,16,3],label);
  let pos=26;
  for(let i=0;i<2;i++)pos+=4+u32(pos);
  const maskEnd=pos+step+lengthAt(pos);pos+=step;
  assert.equal(maskEnd,bytes.length-10,label);
  assert.equal(lengthAt(pos),0);pos+=step;
  assert.equal(u32(pos),0);pos+=4;
  assert.equal(ascii(pos,8),wide?'8B64Lr16':'8BIMLr16');
  const infoEnd=pos+8+step+lengthAt(pos+8);pos+=8+step;
  assert.equal(infoEnd,maskEnd,label);
  const recordCount=doc.layers.length+2*doc.groups.length; assert.equal(v.getInt16(pos,false),-recordCount);pos+=2;
  const records=[];
  for(let i=0;i<recordCount;i++){
    const rect=Array.from({length:4},(_,j)=>v.getInt32(pos+4*j,false));pos+=16;
    const count=u16(pos);pos+=2;
    const channels=[];
    for(let j=0;j<count;j++){
      channels.push({id:v.getInt16(pos,false),length:lengthAt(pos+2)});pos+=2+step;
    }
    assert.equal(ascii(pos,4),'8BIM');
    const key=ascii(pos+4,4),opacity=bytes[pos+8],visible=!(bytes[pos+10]&2);
    assert.equal(bytes[pos+9],0,label);pos+=12;
    const extraEnd=pos+4+u32(pos);pos+=4;
    assert.ok(extraEnd<=infoEnd);
    pos+=4+u32(pos); // raster mask header
    pos+=4+u32(pos); // blending ranges
    const name=ascii(pos+1,bytes[pos]);
    pos+=Math.ceil((bytes[pos]+1)/4)*4;
    let divider=0,sectionKey=null;
    while(pos<extraEnd){
      assert.equal(ascii(pos,4),'8BIM');
      const tag=ascii(pos+4,4),size=u32(pos+8),start=pos+12;
      assert.ok(start+size<=extraEnd);
      if(tag==='lsct'){
        assert.equal(size,12);divider=u32(start);
        assert.equal(ascii(start+4,4),'8BIM');sectionKey=ascii(start+8,4);
      }
      pos=start+size+(size&1);
    }
    assert.equal(pos,extraEnd);
    records.push({name,rect,channels,key,opacity,visible,divider,sectionKey});
  }
  const blendKeys={'source-over':'norm',multiply:'mul ',screen:'scrn',overlay:'over','hard-light':'hLit',darken:'dark',lighten:'lite',difference:'diff',exclusion:'smud','soft-light':'sLit','color-dodge':'div ','color-burn':'idiv',color:'colr',hue:'hue ',saturation:'sat ',luminosity:'lum '};
  const names=[], ordered=[...doc.layers].reverse();
  const path=layer=>{
    const groups=[];
    for(let id=layer?.groupId;id;){
      const group=doc.groups.find(g=>g.id===id);assert.ok(group,label);
      assert.ok(!groups.includes(group),label);groups.unshift(group);id=group.parentGroupId;
    }
    return groups;
  };
  const shared=(a,b)=>{let n=0;while(n<a.length&&n<b.length&&a[n]===b[n])n++;return n;};
  for(let i=0;i<ordered.length;i++){
    const layer=ordered[i],current=path(layer);
    for(let j=shared(path(ordered[i-1]),current);j<current.length;j++)names.push(['</Layer group>',3]);
    names.push([layer.name,0]);
    for(let j=current.length-1;j>=shared(current,path(ordered[i+1]));j--)names.push([current[j].name,1]);
  }
  assert.deepEqual(records.map(r=>[r.name,r.divider]),names,label);
  for(const record of records){
    const raster=doc.layers.find(l=>l.name===record.name);
    const group=doc.groups.find(g=>g.name===record.name);
    if(group){
      assert.equal(record.key,blendKeys[group.blendMode],label);
      assert.equal(record.sectionKey,record.key,label);
      assert.equal(record.opacity,Math.round(group.opacity*255),label);
      assert.equal(record.visible,group.visible!==false,label);
      assert.equal(record.channels.some(c=>c.id===-2),Boolean(group.mask),label);
    }
    if(raster){
      assert.deepEqual(record.rect,[0,0,1,1],label);
      assert.equal(record.key,blendKeys[raster.blendMode],label);
      assert.equal(record.visible,raster.visible!==false,label);
      assert.equal(record.opacity,Math.round(raster.opacity*255),label);
      assert.deepEqual(record.channels.map(c=>c.id).sort((a,b)=>a-b),raster.mask?[-2,-1,0,1,2]:[-1,0,1,2],label);
    }
    for(const channel of record.channels){
      assert.ok(channel.length>=2&&pos+channel.length<=infoEnd,label);
      if(raster&&channel.id!==-2){
        assert.equal(channel.length,4,label);
        assert.equal(u16(pos),0,label);
        assert.equal(u16(pos+2),expected[raster.name][channel.id===-1?3:channel.id],label);
      }
      if((group||raster)&&channel.id===-2){
        assert.equal(channel.length,4,label);
        assert.equal(u16(pos),0,label);
        assert.equal(u16(pos+2),(typeof maskAlpha==="number"?maskAlpha:maskAlpha[record.name])*257,label);
      }
      pos+=channel.length;
    }
  }
  assert.ok(infoEnd-pos>=0&&infoEnd-pos<4,label);
  while(pos<infoEnd)assert.equal(bytes[pos++],0,label);
}


function independentWordOver(b,s,m,k){
  const M=65535;
  const blend=(b,s,m)=>{
    switch(m){
      case 'multiply':return b*s/M;
      case 'screen':return b+s-b*s/M;
      case 'overlay':return b<32768?2*b*s/M:M-2*(M-b)*(M-s)/M;
      case 'hard-light':return s<32768?2*b*s/M:M-2*(M-b)*(M-s)/M;
      case 'darken':return b<s?b:s;
      case 'lighten':return b>s?b:s;
      case 'difference':return Math.abs(b-s);
      case 'exclusion':return b+s-2*b*s/M;
      case 'color-dodge':return b===0?0:s===M?M:Math.min(M,b*M/(M-s));
      case 'color-burn':return b===M?M:s===0?0:Math.max(0,M-(M-b)*M/s);
      case 'soft-light':{
        if(2*s<=M)return b*b/M+2*s*b*(M-b)/(M*M);
        const d=4*b<=M?16*b**3/(M*M)-12*b*b/M+4*b:Math.sqrt(b*M);
        return b+(2*s/M-1)*(d-b);
      }
      default:return s;
    }
  };
  const over=(b,s,m,k)=>{
    const ab=b[3]/M,as=s[3]/M*k,ao=as+ab*(1-as);
    if(!as)return b.slice();
    const mixed=nonSeparableModes.includes(m)?referenceNonSeparable(b,s,m):b.slice(0,3).map((v,i)=>blend(v,s[i],m));
    return b.slice(0,3).map((v,i)=>Math.round((v*ab*(1-as)+s[i]*as*(1-ab)+mixed[i]*ab*as)/ao)).concat(Math.round(ao*M));
  };
  return over(b,s,m,k);
}

async function verifyIndependentRgb16Pairs(modes,includePair,pairCount){
  const M=65535;
  const over=independentWordOver;
  const fixtures=[
    {root:[32767,32768,65535,M],a:[32768,32767,0,M],mid:[10013,40015,20017,M],b:[0,M,32768,M],opaque:true},
    {root:[19003,30007,40011,31001],a:[40013,20017,10019,41003],mid:[10021,40023,20025,51007],b:[50027,10029,30031,61009]},
    {root:[0,0,0,0],a:[32767,32768,1,M],mid:[0,0,0,0],b:[M,0,M-1,51007],hidden:true},
    {root:[0,M,32767,M],a:[M,0,32768,M],mid:[10013,40015,20017,M],b:[32768,32767,0,M],zero:true},
    {root:[32768,32769,32768,M],a:[32769,32768,32768,M],mid:[0,0,0,0],b:[32768,32769,32769,M],opaque:true},
    {root:[19003,30007,40011,31001],a:[40013,20017,10019,41003],mid:[10021,40023,20025,51007],b:[50027,10029,30031,61009],maskAlpha:0},
    {root:[19003,30007,40011,31001],a:[40013,20017,10019,41003],mid:[10021,40023,20025,51007],b:[50027,10029,30031,61009],maskAlpha:255,reverse:true},
    {root:[19003,30007,40011,31001],a:[40013,20017,10019,41003],mid:[10021,40023,20025,51007],b:[50027,10029,30031,61009],hiddenChild:true}
  ];
  if(modes.includes('soft-light'))fixtures.push(
    {root:[16383,16384,16385,M],a:[M,M,M,M],mid:[0,0,0,0],b:[32767,32768,32769,M],opaque:true},
    {root:[16383,16384,16385,M],a:[32767,32768,32769,M],mid:[0,0,0,0],b:[M,M,M,M],opaque:true,hidden:true},
    {root:[0,1,M,M],a:[M,M-1,0,M],mid:[0,0,0,0],b:[M-1,0,32768,M],opaque:true},
    {root:[16383,16384,16385,M],a:[32767,32768,32769,M],mid:[0,0,0,0],b:[32767,32768,32769,M],opaque:true}
  );
  if(modes.includes('color-dodge'))fixtures.push(
    {root:[0,M,0,M],a:[M,0,0,M],mid:[0,0,0,0],b:[M,0,M,M],opaque:true},
    {root:[0,M,M,M],a:[M,0,M,M],mid:[0,0,0,0],b:[0,M,0,M],opaque:true,reverse:true},
    {root:[1,M-1,32767,M],a:[M-1,1,M,M],mid:[0,0,0,0],b:[1,M-1,0,M],opaque:true},
    {root:[0,M,1,32768],a:[M,0,M-1,41003],mid:[0,0,0,0],b:[M-1,1,0,51007]}
  );
  if(modes.includes('color'))fixtures.push(
    {root:[0,0,0,M],a:[M,0,0,M],mid:[0,0,0,0],b:[0,M,M,M],opaque:true},
    {root:[M,M,M,M],a:[0,0,M,M],mid:[0,0,0,0],b:[M,M,0,M],opaque:true},
    {root:[1,1,1,M],a:[32768,32768,32768,M],mid:[0,0,0,0],b:[M-1,M-1,M-1,M],opaque:true},
    {root:[M,0,0,M],a:[0,0,M,M],mid:[0,0,0,0],b:[0,M,0,M],opaque:true},
    {root:[32767,32768,32769,M],a:[M-1,M,M,M],mid:[0,0,0,0],b:[0,1,1,M],opaque:true},
    {root:[M,M-1,0,M],a:[1,1,0,M],mid:[0,0,0,0],b:[M,1,M,M],opaque:true,reverse:true},
    {root:[M,0,M,10001],a:[0,M,0,M],mid:[0,0,0,0],b:[32768,32768,32768,M]},
    {root:[M,0,0,M],a:[35345,35345,M,M],mid:[0,0,0,0],b:[35345,35345,M,M],opaque:true}
  );
  const exporter=createPsdExportController({vectors:{exportPsdVectorMask:()=>null},rendering:{
    createCanvas(){return {getContext(){return {fillRect(){},getImageData(){return {data:Uint8ClampedArray.of(255,255,255,255)};}};}};},
    renderLayer(){throw Error('unexpected rasterization');},renderDocument(){throw Error('unexpected display composite');}
  }});
  let exercised=0;
  for(const aMode of modes)for(const bMode of modes){
    if(!includePair(aMode,bMode))continue;
    for(const f of fixtures){
      const doc=independentGroups();
      doc.layers=[layer('root',f.root),layer('a raster',f.a,'a'),layer('middle',f.mid),layer('b raster',f.b,'b')];
      doc.layers[2].opacity=.5;
      if(f.hiddenChild)doc.layers[1].visible=false;
      if(f.reverse)[doc.layers[1],doc.layers[3]]=[doc.layers[3],doc.layers[1]];
      const maskAlpha=f.maskAlpha??128;
      const aOpacity=f.opaque?1:.75,bOpacity=f.zero?0:f.opaque?1:.25;
      Object.assign(doc.groups[0],{blendMode:aMode,opacity:aOpacity,visible:!f.hidden,...(f.opaque?{}:{mask:{enabled:true,invert:true,density:f.maskAlpha===undefined?.5:1-maskAlpha/255}})});
      Object.assign(doc.groups[1],{blendMode:bMode,opacity:bOpacity});
      doc.groups.reverse();
      const empty=[0,0,0,0];
      const root=over(empty,f.root,'source-over',1);
      const a=over(empty,f.a,'source-over',1),b=over(empty,f.b,'source-over',1);
      const kA=f.hidden||f.hiddenChild?0:aOpacity*(f.opaque?1:maskAlpha/255),kB=bOpacity;
      const expected=f.reverse?over(over(over(root,b,bMode,kB),f.mid,'source-over',.5),a,aMode,kA):over(over(over(root,a,aMode,kA),f.mid,'source-over',.5),b,bMode,kB);
      const before=JSON.stringify(doc),label=aMode+'/'+bMode+' '+JSON.stringify(f);
      const out=await exporter.prepareDocument(doc);
      assert.equal(out.composite,null,label);
      assert.deepEqual([...out.compositePixelBuffer.data],expected,label);
      const preview=await prepareNativeRgb16GroupPreview(doc,{prepareMask:async item=>{
        assert.equal(item.id,'a');return Uint8ClampedArray.of(255,255,255,maskAlpha);
      }});
      assert.deepEqual([...preview.data],expected,'preview '+label);
      for(const encode of [encodePsd,encodePsb]){
        const bytes=new Uint8Array(encode({width:1,height:1,bitsPerChannel:16,colorMode:3,layers:out.layers,groups:out.groups,compositePixelBuffer:out.compositePixelBuffer}));
        const raw=new DataView(bytes.buffer,bytes.byteOffset+bytes.byteLength-10,10),alpha=expected[3]/M;
        assert.deepEqual([0,2,4,6,8].map(i=>raw.getUint16(i,false)),[0,...expected.slice(0,3).map(v=>alpha>0&&alpha<1?Math.round(v*alpha+M*(1-alpha)):v),expected[3]],label);
        assertIndependentRgb16Wire(bytes,doc,{root:f.root,"a raster":f.a,middle:f.mid,"b raster":f.b},maskAlpha,label);
        const parsed=await decodePsd(bytes,{maxPixels:16,maxLayers:16});
        assert.equal(parsed.groups.length,2);
        for(const [name,mode,words] of [['A',aMode,f.a],['B',bMode,f.b]]){
          const group=parsed.groups.find(g=>g.name===name),raster=parsed.layers.find(l=>l.name===name.toLowerCase()+' raster');
          assert.equal(group.blendMode,mode);assert.ok(!group.parentKey);
          assert.equal(raster.groupKey,group.key);assert.equal(raster.blendMode,'source-over');
          assert.deepEqual([...raster.pixelBuffer.data],words,label);
        }
      }
      assert.equal(JSON.stringify(doc),before);
      exercised++;
    }
  }
  assert.equal(exercised,pairCount*fixtures.length);
}
const independentContrastModes=['source-over','multiply','screen','overlay','hard-light'];
test('independent RGB16 contrast group boundaries: ordered pairs, word oracle, PSD/PSB, typed preview',()=>verifyIndependentRgb16Pairs(
  independentContrastModes,(a,b)=>[a,b].some(m=>m==='overlay'||m==='hard-light'),16));
test('independent RGB16 Darken/Lighten group boundaries: ordered pairs, word oracle, PSD/PSB, typed preview',()=>verifyIndependentRgb16Pairs(
  [...independentContrastModes,'darken','lighten'],(a,b)=>[a,b].some(m=>m==='darken'||m==='lighten'),24));

test('independent RGB16 Difference/Exclusion group boundaries: ordered pairs, word oracle, PSD/PSB, typed preview',()=>verifyIndependentRgb16Pairs(
  [...independentContrastModes,'darken','lighten','difference','exclusion'],(a,b)=>[a,b].some(m=>m==='difference'||m==='exclusion'),32));

test('independent RGB16 Soft Light group boundaries: ordered pairs, both piecewise pivots, word oracle, PSD/PSB, typed preview',()=>verifyIndependentRgb16Pairs(
  [...independentContrastModes,'darken','lighten','difference','exclusion','soft-light'],(a,b)=>a==='soft-light'||b==='soft-light',19));

test('independent RGB16 Dodge/Burn group boundaries: ordered pairs, singularities, word oracle, PSD/PSB, typed preview',()=>verifyIndependentRgb16Pairs(
  [...independentContrastModes,'darken','lighten','difference','exclusion','soft-light','color-dodge','color-burn'],(a,b)=>[a,b].some(m=>m==='color-dodge'||m==='color-burn'),44));

test('independent RGB16 non-separable group boundaries: 112 ordered pairs, word oracle, PSD/PSB, typed preview',()=>verifyIndependentRgb16Pairs(
  [...independentContrastModes,'darken','lighten','difference','exclusion','soft-light','color-dodge','color-burn',...nonSeparableModes],(a,b)=>[a,b].some(m=>nonSeparableModes.includes(m)),112));

test('independent RGB16 raster modes inside either or both roots preserve exact words and editable masks',async()=>{
  const M=65535;
  const modes=['source-over','multiply','screen','overlay','hard-light','darken','lighten','difference','exclusion','soft-light','color-dodge','color-burn',...nonSeparableModes];
  const rendering={createCanvas(){return {getContext(){return {fillRect(){},getImageData(){return {data:Uint8ClampedArray.of(255,255,255,255)};}};}};},renderLayer(){throw Error('unexpected rasterization');},renderDocument(){throw Error('unexpected display composite');}};
  const exporter=createPsdExportController({vectors:{exportPsdVectorMask:()=>null},rendering});
  const fixtures=[
    {a:[32767,32768,32769,M],at:[32769,32768,32767,M],b:[16383,16384,16385,M],bt:[M,32768,0,M]},
    {a:[20007,50009,32768,40015],at:[60013,10017,32767,50021],b:[10003,20007,60011,41003],bt:[40013,20017,10019,51007],masked:true},
    {a:[0,M,1,M],at:[M,0,M-1,M],b:[M,0,32768,M],bt:[0,M,32767,M]},
    {a:[0,0,0,0],at:[10013,60017,30019,50021],b:[32768,32767,1,M],bt:[M,0,M,0],masked:true},
    {a:[32768,32768,32768,M],at:[M,0,M,M],b:[0,M,0,M],bt:[M,M,0,M],hidden:true},
    {a:[M,0,1,M],at:[0,M,M,M],b:[32769,32768,32767,M],bt:[32767,32768,32769,M],zero:true},
    {a:[1,M-1,32767,M],at:[M-1,1,M,M],b:[M,0,1,M],bt:[M-1,1,0,M],masked:true,reverse:true},
    {a:[35345,35345,M,M],at:[M,0,0,M],b:[0,0,M,M],bt:[M,M,0,M],hiddenGroup:true},
  ];
  let cases=0;
  for(const mode of modes)for(const position of ['a','b','both'])for(const [aMode,bMode] of [['source-over','source-over'],['multiply','screen'],['color-dodge','hue']])for(const f of fixtures){
    const doc=independentGroups(),root=[19003,30007,40011,31001],mid=[10021,40023,20025,51007];
    const am=position==='b'?'source-over':mode,bm=position==='a'?'source-over':position==='both'?modes[(modes.indexOf(mode)+5)%modes.length]:mode;
    const ab=layer('a base',f.a,'a'),at=layer('a top',f.at,'a',am),bb=layer('b base',f.b,'b'),bt=layer('b top',f.bt,'b',bm);
    if(f.masked){Object.assign(at,{opacity:.75,mask:{enabled:true,invert:true,density:.25}});Object.assign(bt,{opacity:.5,mask:{enabled:true,invert:true,density:.5}});}
    if(f.hidden)at.visible=false;
    if(f.zero){at.opacity=0;bt.mask={enabled:true,invert:true,density:1};}
    const middle=layer('middle',mid);middle.opacity=.5;
    doc.layers=[layer('root',root),...(f.reverse?[bb,bt]:[ab,at]),middle,...(f.reverse?[ab,at]:[bb,bt])];
    Object.assign(doc.groups[0],{blendMode:aMode,opacity:f.masked?.75:1,visible:!f.hiddenGroup,...(f.masked?{mask:{enabled:true,invert:true,density:.5}}:{})});
    Object.assign(doc.groups[1],{blendMode:bMode,opacity:f.masked?.25:1});
    doc.groups.reverse();
    const empty=[0,0,0,0];
    const a=independentWordOver(independentWordOver(empty,f.a,'source-over',1),f.at,am,f.hidden||f.zero?0:f.masked?.75*191/255:1);
    const b=independentWordOver(independentWordOver(empty,f.b,'source-over',1),f.bt,bm,f.zero?0:f.masked?.5*128/255:1);
    const ka=f.hiddenGroup?0:f.masked?.75*128/255:1,kb=f.masked?.25:1;
    const r=independentWordOver(empty,root,'source-over',1);
    const expected=f.reverse?independentWordOver(independentWordOver(independentWordOver(r,b,bMode,kb),mid,'source-over',.5),a,aMode,ka):
      independentWordOver(independentWordOver(independentWordOver(r,a,aMode,ka),mid,'source-over',.5),b,bMode,kb);
    const label=mode+'/'+position+'/'+aMode+'/'+bMode+' '+JSON.stringify(f),before=JSON.stringify(doc);
    const out=await exporter.prepareDocument(doc);
    assert.equal(out.composite,null,label);
    assert.deepEqual([...out.compositePixelBuffer.data],expected,label);
    const preview=await prepareNativeRgb16GroupPreview(doc,{prepareMask:(item,bounds)=>prepareNativeRasterMaskPixels(item,bounds,rendering)});
    assert.ok(preview,'typed preview '+label);
    assert.deepEqual([...preview.data],expected,'preview '+label);
    const words={root,middle:mid,'a base':f.a,'a top':f.at,'b base':f.b,'b top':f.bt};
    const maskWords={'A':128,'a top':191,'b top':f.zero?0:128};
    for(const encode of [encodePsd,encodePsb]){
      const bytes=new Uint8Array(encode({width:1,height:1,bitsPerChannel:16,colorMode:3,layers:out.layers,groups:out.groups,compositePixelBuffer:out.compositePixelBuffer}));
      const raw=new DataView(bytes.buffer,bytes.byteOffset+bytes.byteLength-10,10),alpha=expected[3]/M;
      assert.deepEqual([0,2,4,6,8].map(i=>raw.getUint16(i,false)),[0,...expected.slice(0,3).map(v=>alpha>0&&alpha<1?Math.round(v*alpha+M*(1-alpha)):v),expected[3]],label);
      assertIndependentRgb16Wire(bytes,doc,words,maskWords,label);
      const parsed=await decodePsd(bytes,{maxPixels:16,maxLayers:16});
      assert.equal(parsed.groups.length,2,label);
      for(const src of doc.layers){
        const dst=parsed.layers.find(l=>l.name===src.name);
        assert.equal(dst.blendMode,src.blendMode,label);
        assert.equal(dst.groupKey||null,src.groupId?parsed.groups.find(g=>g.name===src.groupId.toUpperCase()).key:null,label);
        assert.deepEqual([...dst.pixelBuffer.data],words[src.name],label);
      }
    }
    assert.equal(JSON.stringify(doc),before);
    cases++;
  }
  assert.equal(cases,modes.length*3*3*fixtures.length);
});

test('root RGB16 raster modes in nested and independent isolated groups preserve native words and preview',async()=>{
  const M=65535,empty=[0,0,0,0],over=independentWordOver;
  const modes=['multiply','screen','overlay','hard-light','darken','lighten','difference','exclusion','soft-light','color-dodge','color-burn',...nonSeparableModes,'source-over'];
  const rendering={createCanvas(){return {getContext(){return {fillRect(){},getImageData(){return {data:Uint8ClampedArray.of(255,255,255,255)};}};}};},renderLayer(){throw Error('unexpected rasterization');},renderDocument(){throw Error('unexpected display composite');}};
  const exporter=createPsdExportController({vectors:{exportPsdVectorMask:()=>null},rendering});
  const fixtures=[
    {base:[20001,30003,40005,M],r:[32769,32768,32767,M],a:[16383,16384,16385,M],b:[M,32768,0,M]},
    {base:[10001,42003,32767,32768],r:[60013,10017,32767,50021],a:[20007,50009,32768,40015],b:[10003,20007,60011,41003],masked:true},
    {base:[0,0,0,0],r:[M,0,M-1,51007],a:[32768,32767,1,M],b:[M,0,M,0],hidden:true},
    {base:[0,M,32767,M],r:[M,0,32768,M],a:[0,M,1,M],b:[M,1,0,M],zero:true},
    {base:[M,0,32768,10001],r:[0,M,0,M],a:[32768,32768,32768,M],b:[M,0,M,M],masked:true,reverse:true},
  ];
  let cases=0;
  for(const topology of ['independent','nested'])for(const mode of modes)for(const position of ['before','middle','above'])for(const [am,bm] of [['source-over','source-over'],['color-dodge','hue']])for(const f of fixtures){
    const doc=independentGroups();
    const ga=doc.groups[0],gb=doc.groups[1];
    if(topology==='nested')gb.parentGroupId=ga.id;
    Object.assign(ga,{blendMode:am,opacity:f.masked?.75:1,visible:!f.zero,...(f.masked?{mask:{enabled:true,invert:true,density:.5}}:{})});
    Object.assign(gb,{blendMode:bm,opacity:f.masked?.5:1});
    const midWords=[10021,40023,20025,51007],topWords=[50027,10029,30031,41003];
    const base=layer('base',f.base),before=layer('before',f.r),middle=layer('middle',midWords),above=layer('above',topWords);
    middle.opacity=.5;above.opacity=.5;
    const a=layer('a raster',f.a,'a'),b=layer('b raster',f.b,'b');
    const target={before,middle,above}[position];target.blendMode=mode;
    if(f.masked)Object.assign(target,{opacity:.75,mask:{enabled:true,invert:true,density:.25}});
    if(f.hidden)target.visible=false;
    if(f.zero)target.opacity=0;
    doc.layers=topology==='nested'?[base,before,a,b,middle,above]:[base,before,...(f.reverse?[b,middle,a]:[a,middle,b]),above];
    doc.groups.reverse();
    const step=(back,l)=>over(back,l===base?f.base:l===a?f.a:l===b?f.b:l===middle?midWords:l===above?topWords:f.r,l.blendMode,l.visible===false?0:l.opacity*(l.mask?191/255:1));
    const aSurface=over(empty,f.a,'source-over',1),bSurface=over(empty,f.b,'source-over',1);
    const ka=f.zero?0:f.masked?.75*128/255:1,kb=f.masked?.5:1;
    let expected=step(step(empty,base),before);
    if(topology==='nested'){
      expected=over(expected,over(aSurface,bSurface,bm,kb),am,ka);
      expected=step(expected,middle);
    }else if(f.reverse){
      expected=over(step(over(expected,bSurface,bm,kb),middle),aSurface,am,ka);
    }else{
      expected=over(step(over(expected,aSurface,am,ka),middle),bSurface,bm,kb);
    }
    expected=step(expected,above);
    const label=topology+'/'+mode+'/'+position+'/'+am+'/'+bm+' '+JSON.stringify(f),original=JSON.stringify(doc);
    const preview=await prepareNativeRgb16GroupPreview(doc,{prepareMask:(item,bounds)=>prepareNativeRasterMaskPixels(item,bounds,rendering)});
    if(topology==='nested'&&mode==='source-over'&&am==='source-over')assert.equal(preview,null,label);
    else {assert.ok(preview,'typed preview '+label);assert.deepEqual([...preview.data],expected,'preview '+label);}
    const out=await exporter.prepareDocument(doc);
    assert.equal(out.composite,null,label);
    assert.deepEqual([...out.compositePixelBuffer.data],expected,label);
    const words={base:f.base,before:f.r,middle:midWords,above:topWords,'a raster':f.a,'b raster':f.b};
    const maskWords={A:128,[position]:191};
    for(const encode of [encodePsd,encodePsb]){
      const bytes=new Uint8Array(encode({width:1,height:1,bitsPerChannel:16,colorMode:3,layers:out.layers,groups:out.groups,compositePixelBuffer:out.compositePixelBuffer}));
      const raw=new DataView(bytes.buffer,bytes.byteOffset+bytes.byteLength-10,10),alpha=expected[3]/M;
      assert.deepEqual([0,2,4,6,8].map(i=>raw.getUint16(i,false)),[0,...expected.slice(0,3).map(v=>alpha>0&&alpha<1?Math.round(v*alpha+M*(1-alpha)):v),expected[3]],label);
      assertIndependentRgb16Wire(bytes,doc,words,maskWords,label);
      const parsed=await decodePsd(bytes,{maxPixels:16,maxLayers:16});
      assert.equal(parsed.groups.length,2,label);
      for(const src of doc.groups){
        const dst=parsed.groups.find(g=>g.name===src.name);
        assert.equal(dst.parentKey||null,src.parentGroupId?parsed.groups.find(g=>g.name===src.parentGroupId.toUpperCase()).key:null,label);
      }
      for(const src of doc.layers){
        const dst=parsed.layers.find(l=>l.name===src.name);
        assert.equal(dst.blendMode,src.blendMode,label);
        assert.equal(dst.groupKey||null,src.groupId?parsed.groups.find(g=>g.name===src.groupId.toUpperCase()).key:null,label);
        assert.deepEqual([...dst.pixelBuffer.data],words[src.name],label);
      }
    }
    assert.equal(JSON.stringify(doc),original,label);cases++;
  }
  assert.equal(cases,2*modes.length*3*2*fixtures.length);
});

test('root separable RGB16 request with two Normal isolated groups fails closed outside native contract',async()=>{
  for(const change of [
    d=>d.layers[3].clipping=true,
    d=>d.layers[3].rotation=15,
    d=>d.layers[3].highDepthSource.colorSpace='linear-rgb-unmanaged',
    d=>d.colorProfile={kind:'icc'},
    d=>d.groups[1].vectorMask={enabled:true,subpaths:[{}]},
    d=>d.layers.push(layer('split',[1,2,3,65535],'a')),
    d=>{d.width=100000;d.height=100000;},
  ]){
    const doc=independentGroups();doc.groups.forEach(g=>g.blendMode='source-over');doc.layers[2].blendMode='multiply';change(doc);
    const before=JSON.stringify(doc);
    assert.equal(await prepareNativeRgb16GroupPreview(doc,{prepareMask(){throw Error('unexpected mask');}}),null);
    await assert.rejects(controller().prepareDocument(doc),/native high-depth/);
    assert.equal(JSON.stringify(doc),before);
  }
});


const topologyGroup=(id,parentGroupId=null,blendMode='source-over',opacity=1)=>({id,name:id,parentGroupId,blendMode,opacity,visible:true});
const topologyWords={root:[20001,30003,40005,65535],a:[40007,20009,10011,49001],b:[16383,32769,60011,53003],c:[32769,32768,32767,42007],top:[50019,10021,30023,51001],mid:[10013,40015,20017,43005],d:[60001,10003,20007,57011]};
const topologyRendering={createCanvas(){return {getContext(){return {fillRect(){},getImageData(){return {data:Uint8ClampedArray.of(255,255,255,255)};}};}};},renderLayer(){throw Error('unexpected rasterization');},renderDocument(){throw Error('unexpected display composite');}};
const topologyExporter=()=>createPsdExportController({vectors:{exportPsdVectorMask:()=>null},rendering:topologyRendering});
function topologyDoc(mode='source-over',shape='chain'){
  const group=(id,parent,blend,opacity)=>topologyGroup(id,parent,blend,opacity);
  const groups=[group('A',null,mode,.75),group('B',shape==='roots'?null:'A','multiply',.8),group('C',shape==='chain'?'B':shape==='siblings'?'A':null,'screen',.5),group('D',null,'hue',.65)];
  groups[2].mask={enabled:true,invert:true,density:.5};
  const layers=[layer('root',topologyWords.root),layer('a',topologyWords.a,'A'),layer('b',topologyWords.b,'B'),layer('c',topologyWords.c,'C'),layer('top',topologyWords.top,shape==='chain'?'B':shape==='siblings'?'A':'C',mode),layer('mid',topologyWords.mid,null,'overlay'),layer('d',topologyWords.d,'D')];
  return {width:1,height:1,background:'transparent',paths:[],groups:groups.reverse(),layers};
}
test('generalized RGB16 independent numerical and Lr16 wire oracle',async()=>{
  const E=[0,0,0,0],w=topologyWords,o=independentWordOver;
  for(const shape of ['chain','siblings','roots'])for(const mode of ['source-over','multiply','screen','overlay','hard-light','darken','lighten','difference','exclusion','soft-light','color-dodge','color-burn',...nonSeparableModes]){
    const doc=topologyDoc(mode,shape),before=JSON.stringify(doc),label=shape+'/'+mode;
    let a=o(E,w.a,'source-over',1),b=o(E,w.b,'source-over',1),c=o(E,w.c,'source-over',1),expected=w.root;
    if(shape==='chain'){
      b=o(o(b,c,'screen',.5*128/255),w.top,mode,1);a=o(a,b,'multiply',.8);expected=o(expected,a,mode,.75);
    }else if(shape==='siblings'){
      a=o(o(o(a,b,'multiply',.8),c,'screen',.5*128/255),w.top,mode,1);expected=o(expected,a,mode,.75);
    }else{
      c=o(c,w.top,mode,1);expected=o(o(o(expected,a,mode,.75),b,'multiply',.8),c,'screen',.5*128/255);
    }
    expected=o(o(expected,w.mid,'overlay',1),w.d,'hue',.65);
    const preview=await prepareNativeRgb16GroupPreview(doc,{prepareMask:async()=>Uint8ClampedArray.of(255,255,255,128)});
    assert.ok(preview,label);assert.deepEqual([...preview.data],expected,label);
    const out=await topologyExporter().prepareDocument(doc);
    assert.deepEqual([...out.compositePixelBuffer.data],expected,label);assert.equal(out.composite,null);
    for(const encode of [encodePsd,encodePsb]){
      const bytes=new Uint8Array(encode({width:1,height:1,bitsPerChannel:16,colorMode:3,layers:out.layers,groups:out.groups,compositePixelBuffer:out.compositePixelBuffer}));
      const raw=new DataView(bytes.buffer,bytes.byteOffset+bytes.byteLength-10,10);
      assert.deepEqual([0,2,4,6,8].map(i=>raw.getUint16(i,false)),[0,...expected],label);
      assertIndependentRgb16Wire(bytes,doc,w,{C:128},label);
      const decoded=await decodePsd(bytes,{maxPixels:16,maxLayers:32});
      assert.equal(decoded.groups.length,4,label);
      for(const src of doc.groups){
        const g=decoded.groups.find(x=>x.name===src.name);
        assert.equal(g.parentKey||null,src.parentGroupId?decoded.groups.find(x=>x.name===src.parentGroupId).key:null,label);
      }
    }
    assert.equal(JSON.stringify(doc),before);
  }
});
test('generalized RGB16 hidden ancestor skips descendant preview masks',async()=>{
  for(const change of [g=>g.visible=false,g=>g.opacity=0]){
    const doc=topologyDoc(),a=doc.groups.find(g=>g.id==='A');change(a);
    doc.layers.find(l=>l.id==='c').mask={enabled:true};
    const before=JSON.stringify(doc);
    const preview=await prepareNativeRgb16GroupPreview(doc,{prepareMask(){throw Error('hidden descendant mask must not be prepared');}});
    const out=await topologyExporter().prepareDocument(doc);
    const expected=independentWordOver(independentWordOver(topologyWords.root,topologyWords.mid,'overlay',1),topologyWords.d,'hue',.65);
    assert.deepEqual([...preview.data],expected);assert.deepEqual([...out.compositePixelBuffer.data],expected);
    assert.equal(JSON.stringify(doc),before);
  }
});
test('generalized RGB16 graph, count, depth, intervals and budget reject before preparation',async()=>{
  const normal=()=>{const doc=topologyDoc();for(const g of doc.groups)g.blendMode='source-over';for(const l of doc.layers)l.blendMode='source-over';return doc;};
  for(const change of [
    d=>d.groups.find(g=>g.id==='A').parentGroupId='C',
    d=>d.groups.find(g=>g.id==='C').parentGroupId='missing',
    d=>d.groups.find(g=>g.id==='C').parentGroupId='C',
    d=>d.groups[0].id=d.groups[1].id,
    d=>d.layers[0].id='A',
    d=>d.layers[0].id=d.layers[1].id,
    d=>d.layers[0].groupId='missing',
    d=>d.layers.splice(3,0,layer('gap',[1,2,3,65535])),
    d=>d.groups.push(topologyGroup('empty')),
    d=>{d.width=100000;d.height=100000;},
    d=>{d.groups.find(g=>g.id==='B').blendMode='pass-through';},
    d=>{for(let i=0;i<33;i++){d.groups.push(topologyGroup('extra'+i));d.layers.push(layer('r'+i,[1,2,3,65535],'extra'+i));}},
    d=>{let parent='C';for(let i=0;i<8;i++){const id='deep'+i;d.groups.push(topologyGroup(id,parent));parent=id;}d.layers[3].groupId=parent;},
  ]){
    const doc=normal();change(doc);const before=JSON.stringify(doc);
    assert.equal(nativeRgb16IsolatedGroup(doc),null);
    assert.equal(await prepareNativeRgb16GroupPreview(doc,{prepareMask(){throw Error('unexpected mask');}}),null);
    await assert.rejects(controller().prepareDocument(doc),/native high-depth/);
    assert.equal(JSON.stringify(doc),before);
  }
});

test('generalized RGB16 exact count and depth boundaries',async()=>{
  for(const [count,chain] of [[32,false],[8,true]]){
    const groups=[],layers=[];
    for(let i=0;i<count;i++){
      groups.unshift(topologyGroup('g'+i,chain&&i?'g'+(i-1):null));
      layers.push(layer('l'+i,[20001,30003,40005,65535],'g'+i));
    }
    const doc={width:1,height:1,background:'transparent',paths:[],groups,layers};
    assert.ok(nativeRgb16IsolatedGroup(doc));
    const out=await controller().prepareDocument(doc);
    assert.deepEqual([...out.compositePixelBuffer.data],[20001,30003,40005,65535]);
    const preview=await prepareNativeRgb16GroupPreview(doc,{prepareMask(){throw Error('unexpected mask');}});
    assert.deepEqual([...preview.data],[20001,30003,40005,65535]);
  }
});
test('generalized RGB16 working byte preflight includes source and disabled export masks',async()=>{
  const doc=topologyDoc();
  assert.equal(nativeRgb16GroupWorkingBytes(doc),40+16+7*16);
  doc.groups.find(g=>g.id==='C').mask.enabled=false;
  assert.equal(nativeRgb16GroupWorkingBytes(doc),40+16+7*16);
  assert.equal(nativeRgb16GroupWorkingBytes(doc,{preview:true}),48+7*16);
  // Large declared source makes the total exceed the cap without allocating it.
  const source=doc.layers[0].highDepthSource;
  Object.assign(source,{width:8192,height:4096,rawBytes:8192*4096*8});
  assert.ok(nativeRgb16GroupWorkingBytes(doc)>256*1024*1024);
  await assert.rejects(controller().prepareDocument(doc),/native high-depth/);
  assert.equal(await prepareNativeRgb16GroupPreview(doc,{prepareMask(){throw Error('unexpected mask');}}),null);
  source.rawBytes=1;assert.equal(nativeRgb16GroupWorkingBytes(doc),Infinity);
});
