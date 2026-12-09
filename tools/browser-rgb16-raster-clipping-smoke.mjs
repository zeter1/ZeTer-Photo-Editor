
import {createPixelBuffer,deserializePixelBufferSource} from '../src/core/pixel-buffer.js';
import {encodePsd,decodePsd} from '../src/formats/psd.js';

// Real file:// Chromium. Opaque native lower backdrop exposes leaks from a
// partially transparent or zero-alpha clipping base without display premultiply ambiguity.
export async function verifyNativeRgb16RasterClippingUi(client,harness){
 for(const nested of [false,true])await verifyCase(client,harness,nested);
}
export async function verifyNativeRgb16GroupBaseClippingUi(client,harness){
 for(const nested of [false,true])await verifyCase(client,harness,nested,true);
}
async function verifyCase(client,{evaluate,waitFor,assert},nested,groupBase=false){
 const M=65535,run=(fn,...args)=>evaluate(client,'('+fn.toString()+')(...'+JSON.stringify(args)+')');
 const bottom=[14001,27003,38007,M],base=[10001,32003,55007,40011],clip=[58013,4001,29017,33019];
 const baseOpacity=192/255,clipOpacity=128/255;
 const basePixels=[base,[10001,32003,55007,0],base,[10001,32003,55007,M]].flat();
 const clipPixels=Array.from({length:4},()=>clip).flat(),backPixels=Array.from({length:4},()=>bottom).flat();
 const pixels=words=>createPixelBuffer({width:2,height:2,model:'rgb',channels:4,bitsPerChannel:16,colorSpace:'srgb',data:Uint16Array.from(words)});
 const layer=(name,words,groupKey=null,opacity=1,clipping=false)=>({name,groupKey,x:0,y:0,width:2,height:2,pixelBuffer:pixels(words),blendMode:'source-over',opacity,visible:true,clipping});
 const expected=mode=>Array.from({length:4},(_,i)=>{
  const b=basePixels.slice(i*4,i*4+4),a=b[3]/M*baseOpacity,c=clip[3]/M*clipOpacity;
  const stack=b.slice(0,3).map((v,j)=>Math.round(v+( (mode==='multiply'?v*clip[j]/M:clip[j])-v)*c));
  // Isolated group stores rounded alpha before compositing against root.
  const alpha=nested?Math.round(a*M)/M:a;
  return bottom.slice(0,3).map((v,j)=>Math.round(v*(1-alpha)+stack[j]*alpha)).concat(M);
 }).flat();
 const groups=groupBase?[...(nested?[{key:'outer',name:'Clipping outer',blendMode:'source-over',opacity:1,visible:true}]:[]),{key:'baseGroup',name:'Clipping base group',parentKey:nested?'outer':null,blendMode:'source-over',opacity:baseOpacity,visible:true}]:nested?[{key:'outer',name:'Clipping outer',blendMode:'source-over',opacity:1,visible:true},{key:'inner',name:'Clipping inner',parentKey:'outer',blendMode:'source-over',opacity:1,visible:true}]:[];
 const fixture=encodePsd({width:2,height:2,bitsPerChannel:16,colorMode:3,groups,layers:[layer('Native clip',clipPixels,groupBase?(nested?'outer':null):(nested?'inner':null),clipOpacity,true),layer('Native base',basePixels,groupBase?'baseGroup':(nested?'inner':null),groupBase?1:baseOpacity),layer('Native backdrop',backPixels)],compositePixelBuffer:pixels(expected('source-over'))});
 const importBytes=()=>run(b64=>{
  const bytes=Uint8Array.from(atob(b64),c=>c.charCodeAt(0)),dt=new DataTransfer();
  dt.items.add(new File([bytes],'native-rgb16-clipping.psd',{type:'image/vnd.adobe.photoshop'}));
  const input=document.querySelector('#fileInput');input.files=dt.files;window.confirm=()=>true;input.dispatchEvent(new Event('change',{bubbles:true}));return true;
 },Buffer.from(fixture).toString('base64'));
 assert(await importBytes(),'RGB16 clipping actual PSD import');
 const preview=async mode=>JSON.stringify(await evaluate(client,"Array.from(document.querySelector('#editorCanvas').getContext('2d').getImageData(0,0,2,2).data)"))===JSON.stringify(expected(mode).map(v=>Math.round(v/257)));
 const selectClip=()=>run(()=>{const row=[...document.querySelectorAll('.layer-row')].find(x=>x.textContent.includes('Native clip'));if(!row)return false;row.click();return true;});
 const mode=()=>evaluate(client,"document.querySelector('#blendMode')?.value || ''");
 await waitFor('native RGB16 clipping import/preview',async()=>await evaluate(client,"document.querySelector('#statusText')?.textContent?.startsWith('PSD/PSB импортирован') && document.querySelector('#editorCanvas').width===2")&&await preview('source-over'),16000);
 assert(await selectClip(),'select clipped native raster');
 await waitFor('clipped raster Normal',async()=>await mode()==='source-over',12000);
 assert(await run(()=>{const field=document.querySelector('#blendMode');if(!field||field.disabled)return false;field.value='multiply';field.dispatchEvent(new Event('change',{bubbles:true}));return true;}),'actual clip Properties Multiply');
 await waitFor('RGB16 clipped Multiply',async()=>await mode()==='multiply'&&await preview('multiply'),12000);
 await evaluate(client,"document.querySelector('#undoBtn').click()");
 await waitFor('RGB16 clipping Undo',async()=>await mode()==='source-over'&&await preview('source-over'),12000);
 await evaluate(client,"document.querySelector('#redoBtn').click()");
 await waitFor('RGB16 clipping Redo',async()=>await mode()==='multiply'&&await preview('multiply'),12000);
 assert(await run(()=>{
  const state={downloads:[],urls:new Map(),url:URL.createObjectURL,click:HTMLAnchorElement.prototype.click};
  window.__rgb16ClipCapture=state;URL.createObjectURL=function(blob,...args){const url=state.url.call(URL,blob,...args);if(blob instanceof Blob)state.urls.set(url,blob);return url;};
  HTMLAnchorElement.prototype.click=function(...args){const blob=state.urls.get(this.href);if(blob&&this.download)state.downloads.push({blob,name:this.download});return state.click.apply(this,args);};return true;
 }),'capture actual RGB16 clip downloads');
 const sources=[['Native clip',clipPixels,true],['Native base',basePixels,false],['Native backdrop',backPixels,false]];
 try{
  assert(await run(()=>{document.querySelector('[data-menu="file"]').click();const action=[...document.querySelectorAll('#menuPopover .menu-item')].find(x=>x.textContent.includes('Сохранить проект'));if(!action||action.disabled)return false;action.click();return true;}),'actual save ZPE');
  const saved=()=>run(async()=>{const item=window.__rgb16ClipCapture.downloads.find(d=>d.name.toLowerCase().endsWith('.zpe'));return item?JSON.parse(await item.blob.text()):null;});
  await waitFor('native clipping ZPE',async()=>Boolean(await saved()),12000);
  const project=await saved();
  assert(project.groups.length===groups.length,'ZPE group count');
  if(groupBase){const g=project.groups.find(x=>x.name==='Clipping base group');assert(g&&project.layers.find(x=>x.name==='Native base').groupId===g.id&&(project.layers.find(x=>x.name==='Native clip').groupId||null)===(g.parentGroupId||null),'ZPE group base topology');}
  for(const [name,words,clipping] of sources){
   const l=project.layers.find(x=>x.name===name);
   assert(Boolean(l?.clipping)===clipping&&l?.blendMode===(clipping?'multiply':'source-over')&&JSON.stringify([...deserializePixelBufferSource(l.highDepthSource).data])===JSON.stringify(words),'ZPE exact '+name);
  }
  assert(await run(()=>{const item=window.__rgb16ClipCapture.downloads.find(d=>d.name.toLowerCase().endsWith('.zpe'));if(!item)return false;const dt=new DataTransfer();dt.items.add(new File([item.blob],'native-clip-reopen.zpe',{type:'application/json'}));const input=document.querySelector('#projectInput');input.files=dt.files;input.dispatchEvent(new Event('change',{bubbles:true}));return true;}),'actual reopen ZPE');
  await waitFor('native clipping ZPE reopened',async()=>await evaluate(client,"document.querySelector('#statusText')?.textContent==='Проект открыт'")&&await preview('multiply'),16000);
  for(const [format,version] of [['psd',1],['psb',2]]){
   assert(await run(format=>{document.querySelector('#exportQuickBtn').click();const modal=document.querySelector('form.modal'),field=modal?.elements?.format;if(!field)return false;field.value=format==='psd'?'image/vnd.adobe.photoshop':'psb';modal.requestSubmit();return true;},format),'actual '+format+' export');
   const download=()=>run(async format=>{const item=window.__rgb16ClipCapture.downloads.find(d=>d.name.toLowerCase().endsWith('.'+format));return item?btoa(String.fromCharCode(...new Uint8Array(await item.blob.arrayBuffer()))):null;},format);
   await waitFor('native clipping '+format+' download',async()=>Boolean(await download()),16000);
   const bytes=Uint8Array.from(Buffer.from(await download(),'base64'));
   const parsed=await decodePsd(bytes,{maxPixels:64,maxLayers:16});
   assert(parsed.version===version&&parsed.bitsPerChannel===16&&parsed.layers.length===3&&parsed.groups.length===groups.length,'editable '+format+' RGB16 structure');
   if(groupBase){const g=parsed.groups.find(x=>x.name==='Clipping base group');assert(g&&parsed.layers.find(x=>x.name==='Native base').groupKey===g.key&&(parsed.layers.find(x=>x.name==='Native clip').groupKey||null)===(g.parentKey||null)&&Math.abs(g.opacity-baseOpacity)<1e-8,'editable group base topology and opacity');}
   for(const [name,words,clipping] of sources){
    const l=parsed.layers.find(x=>x.name===name);
    assert(Boolean(l?.clipping)===clipping&&l?.blendMode===(clipping?'multiply':'source-over')&&JSON.stringify([...l.pixelBuffer.data])===JSON.stringify(words),'exact '+format+' '+name);
   }
   const words=expected('multiply'),raw=new DataView(bytes.buffer,bytes.byteOffset+bytes.byteLength-34,34);
   const planar=[0,...Array.from({length:4},(_,c)=>Array.from({length:4},(_,i)=>words[i*4+c])).flat()];
   assert(planar.every((v,i)=>raw.getUint16(i*2,false)===v),'exact '+format+' merged raw words');
   assert(await run(format=>{const item=window.__rgb16ClipCapture.downloads.find(d=>d.name.toLowerCase().endsWith('.'+format));if(!item)return false;const dt=new DataTransfer();dt.items.add(new File([item.blob],'native-clip-roundtrip.'+format,{type:'application/octet-stream'}));const input=document.querySelector('#fileInput');input.files=dt.files;input.dispatchEvent(new Event('change',{bubbles:true}));return true;},format),'actual '+format+' reimport');
   await waitFor('native clipping '+format+' reopened',async()=>await evaluate(client,"document.querySelector('#statusText')?.textContent?.startsWith('PSD/PSB импортирован')")&&await preview('multiply'),16000);
   console.log(format.toUpperCase()+' '+(nested?'nested':'flat')+(groupBase?' RGB16 group-base clipping: exact':' RGB16 raster clipping: exact')+' merged/editable words, Properties, History, ZPE, reimport PASS');
  }
 }finally{
  await run(()=>{const state=window.__rgb16ClipCapture;if(state){URL.createObjectURL=state.url;HTMLAnchorElement.prototype.click=state.click;delete window.__rgb16ClipCapture;}return true;});
 }
}
