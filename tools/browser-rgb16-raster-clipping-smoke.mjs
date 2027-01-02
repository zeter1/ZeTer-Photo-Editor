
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
export async function verifyNativeRgb16ClippedGroupUi(client,harness){
 for(const nested of [false,true])await verifyCase(client,harness,nested,false,true);
 for(const nested of [false,true])await verifyCase(client,harness,nested,true,true);
}
async function verifyCase(client,{evaluate,waitFor,assert},nested,groupBase=false,groupClip=false){
 const M=65535,run=(fn,...args)=>evaluate(client,'('+fn.toString()+')(...'+JSON.stringify(args)+')');
 const bottom=[14001,27003,38007,M],base=[10001,32003,55007,40011],clip=[58013,4001,29017,33019];
 // Group Properties edits integer percentages; use exactly representable 60%.
 const baseOpacity=192/255,clipOpacity=groupClip?153/255:128/255;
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
 if(groupClip)groups.push({key:'clipGroup',name:'Native clipped folder',parentKey:nested?(groupBase?'outer':'inner'):null,blendMode:'source-over',opacity:clipOpacity,visible:true,clipping:true});
 const fixture=encodePsd({width:2,height:2,bitsPerChannel:16,colorMode:3,groups,layers:[layer('Native clip',clipPixels,groupClip?'clipGroup':groupBase?(nested?'outer':null):(nested?'inner':null),groupClip?1:clipOpacity,!groupClip),layer('Native base',basePixels,groupBase?'baseGroup':(nested?'inner':null),groupBase?1:baseOpacity),layer('Native backdrop',backPixels)],compositePixelBuffer:pixels(expected('source-over'))});
 const fixtureName=groupClip?'native-rgb16-clipped-group-'+(groupBase?'group-base-':'')+(nested?'nested':'flat'):'native-rgb16-clipping';
 const importBytes=()=>run((b64,name)=>{
  const bytes=Uint8Array.from(atob(b64),c=>c.charCodeAt(0)),dt=new DataTransfer();
  dt.items.add(new File([bytes],name+'.psd',{type:'image/vnd.adobe.photoshop'}));
  const input=document.querySelector('#fileInput');input.files=dt.files;window.confirm=()=>true;input.dispatchEvent(new Event('change',{bubbles:true}));return true;
 },Buffer.from(fixture).toString('base64'),fixtureName);
 assert(await importBytes(),'RGB16 clipping actual PSD import');
 const preview=async mode=>JSON.stringify(await evaluate(client,"Array.from(document.querySelector('#editorCanvas').getContext('2d').getImageData(0,0,2,2).data)"))===JSON.stringify(expected(mode).map(v=>Math.round(v/257)));
 const selectClip=()=>run(()=>{const row=[...document.querySelectorAll('.layer-row')].find(x=>x.textContent.includes('Native clip'));if(!row)return false;row.click();return true;});
 const mode=()=>groupClip?run(()=>[...document.querySelectorAll('.layer-group-name')].find(x=>x.textContent.includes('Native clipped folder'))?.title||''):evaluate(client,"document.querySelector('#blendMode')?.value || ''");
 const hasMode=async value=>groupClip?(await mode()).includes(' · '+value+' · '):(await mode())===value;
 const entryUi=(name,blend)=>run((name,blend,count)=>{const label=[...document.querySelectorAll('.layer-group-name')].find(x=>x.textContent==='\u21b3 Native clipped folder');return document.querySelector('#documentTitle')?.textContent===name&&document.querySelectorAll('.layer-group-row').length===count&&label?.title.includes(' \u00b7 '+blend+' \u00b7 ');},name,blend,groups.length);
 await waitFor('native RGB16 clipping import/preview',async()=>await evaluate(client,"document.querySelector('#statusText')?.textContent?.startsWith('PSD/PSB импортирован') && document.querySelector('#editorCanvas').width===2")&&(!groupClip||await entryUi(fixtureName,'source-over'))&&await preview('source-over'),16000);
 if(!groupClip)assert(await selectClip(),'select clipped native raster');
 await waitFor('clipped entry Normal',()=>hasMode('source-over'),12000);
 if(groupClip)assert(await run(()=>{const row=[...document.querySelectorAll('.layer-group-row')].find(x=>x.querySelector('.layer-group-name')?.textContent.includes('Native clipped folder'));if(!row)return false;row.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,clientX:30,clientY:30}));const action=[...document.querySelectorAll('#menuPopover .menu-item')].find(x=>x.textContent.includes('\u041f\u0430\u0440\u0430\u043c\u0435\u0442\u0440\u044b \u0433\u0440\u0443\u043f\u043f\u044b'));if(!action||action.disabled)return false;action.click();const form=document.querySelector('.modal[aria-label=\"\u041f\u0430\u0440\u0430\u043c\u0435\u0442\u0440\u044b \u0433\u0440\u0443\u043f\u043f\u044b\"]');if(form?.elements?.clipping?.value!=='enabled'||form.elements.blendMode.value!=='source-over')return false;form.elements.blendMode.value='multiply';form.requestSubmit();return true;}),'actual clipped group Properties Multiply');
 else
 assert(await run(()=>{const field=document.querySelector('#blendMode');if(!field||field.disabled)return false;field.value='multiply';field.dispatchEvent(new Event('change',{bubbles:true}));return true;}),'actual clip Properties Multiply');
 await waitFor('RGB16 clipped Multiply',async()=>await hasMode('multiply')&&await preview('multiply'),12000);
 await evaluate(client,"document.querySelector('#undoBtn').click()");
 await waitFor('RGB16 clipping Undo',async()=>await hasMode('source-over')&&await preview('source-over'),12000);
 await evaluate(client,"document.querySelector('#redoBtn').click()");
 await waitFor('RGB16 clipping Redo',async()=>await hasMode('multiply')&&await preview('multiply'),12000);
 assert(await run(()=>{
  const state={downloads:[],urls:new Map(),url:URL.createObjectURL,click:HTMLAnchorElement.prototype.click};
  window.__rgb16ClipCapture=state;URL.createObjectURL=function(blob,...args){const url=state.url.call(URL,blob,...args);if(blob instanceof Blob)state.urls.set(url,blob);return url;};
  HTMLAnchorElement.prototype.click=function(...args){const blob=state.urls.get(this.href);if(blob&&this.download)state.downloads.push({blob,name:this.download});return state.click.apply(this,args);};return true;
 }),'capture actual RGB16 clip downloads');
 const sources=[['Native clip',clipPixels,!groupClip],['Native base',basePixels,false],['Native backdrop',backPixels,false]];
 try{
  assert(await run(()=>{document.querySelector('[data-menu="file"]').click();const action=[...document.querySelectorAll('#menuPopover .menu-item')].find(x=>x.textContent.includes('Сохранить проект'));if(!action||action.disabled)return false;action.click();return true;}),'actual save ZPE');
  const saved=()=>run(async()=>{const item=window.__rgb16ClipCapture.downloads.find(d=>d.name.toLowerCase().endsWith('.zpe'));return item?JSON.parse(await item.blob.text()):null;});
  await waitFor('native clipping ZPE',async()=>Boolean(await saved()),12000);
  const project=await saved();
  assert(project.groups.length===groups.length,'ZPE group count');
  if(groupClip)assert(project.name===fixtureName,'ZPE exact owner name');
  if(groupBase){const g=project.groups.find(x=>x.name==='Clipping base group');assert(g&&project.layers.find(x=>x.name==='Native base').groupId===g.id&&((groupClip?project.groups.find(x=>x.name==='Native clipped folder').parentGroupId:project.layers.find(x=>x.name==='Native clip').groupId)||null)===(g.parentGroupId||null)&&Math.abs(g.opacity-baseOpacity)<1e-8,'ZPE group base topology');}
  if(groupClip){const g=project.groups.find(x=>x.name==='Native clipped folder'),b=project.layers.find(x=>x.name==='Native base');assert(g?.clipping===true&&g.blendMode==='multiply'&&Math.abs(g.opacity-clipOpacity)<1e-8&&project.layers.find(x=>x.name==='Native clip').groupId===g.id&&((groupBase?project.groups.find(x=>x.name==='Clipping base group').parentGroupId:b.groupId)||null)===(g.parentGroupId||null),'ZPE clipped group topology and opacity');}
  for(const [name,words,clipping] of sources){
   const l=project.layers.find(x=>x.name===name);
   assert(Boolean(l?.clipping)===clipping&&l?.blendMode===(clipping?'multiply':'source-over')&&JSON.stringify([...deserializePixelBufferSource(l.highDepthSource).data])===JSON.stringify(words),'ZPE exact '+name);
  }
  assert(await run(()=>{const item=window.__rgb16ClipCapture.downloads.find(d=>d.name.toLowerCase().endsWith('.zpe'));if(!item)return false;const dt=new DataTransfer();dt.items.add(new File([item.blob],'native-clip-reopen.zpe',{type:'application/json'}));const input=document.querySelector('#projectInput');input.files=dt.files;input.dispatchEvent(new Event('change',{bubbles:true}));return true;}),'actual reopen ZPE');
  await waitFor('native clipping ZPE reopened',async()=>await evaluate(client,"document.querySelector('#statusText')?.textContent==='Проект открыт'")&&(!groupClip||await entryUi(fixtureName,'multiply'))&&await preview('multiply'),16000);
  for(const [format,version] of [['psd',1],['psb',2]]){
   assert(await run(format=>{document.querySelector('#exportQuickBtn').click();const modal=document.querySelector('form.modal'),field=modal?.elements?.format;if(!field)return false;field.value=format==='psd'?'image/vnd.adobe.photoshop':'psb';modal.requestSubmit();return true;},format),'actual '+format+' export');
   const download=()=>run(async format=>{const item=window.__rgb16ClipCapture.downloads.find(d=>d.name.toLowerCase().endsWith('.'+format));return item?btoa(String.fromCharCode(...new Uint8Array(await item.blob.arrayBuffer()))):null;},format);
   await waitFor('native clipping '+format+' download',async()=>Boolean(await download()),16000);
   const bytes=Uint8Array.from(Buffer.from(await download(),'base64'));
   const parsed=await decodePsd(bytes,{maxPixels:64,maxLayers:16});
   assert(parsed.version===version&&parsed.bitsPerChannel===16&&parsed.layers.length===3&&parsed.groups.length===groups.length,'editable '+format+' RGB16 structure');
   if(groupBase){const g=parsed.groups.find(x=>x.name==='Clipping base group');assert(g&&parsed.layers.find(x=>x.name==='Native base').groupKey===g.key&&((groupClip?parsed.groups.find(x=>x.name==='Native clipped folder').parentKey:parsed.layers.find(x=>x.name==='Native clip').groupKey)||null)===(g.parentKey||null)&&Math.abs(g.opacity-baseOpacity)<1e-8,'editable group base topology and opacity');}
   if(groupClip){const g=parsed.groups.find(x=>x.name==='Native clipped folder'),b=parsed.layers.find(x=>x.name==='Native base');assert(g?.clipping===true&&g.blendMode==='multiply'&&Math.abs(g.opacity-clipOpacity)<1e-8&&parsed.layers.find(x=>x.name==='Native clip').groupKey===g.key&&((groupBase?parsed.groups.find(x=>x.name==='Clipping base group').parentKey:b.groupKey)||null)===(g.parentKey||null),'editable clipped group topology and opacity');}
   for(const [name,words,clipping] of sources){
    const l=parsed.layers.find(x=>x.name===name);
    assert(Boolean(l?.clipping)===clipping&&l?.blendMode===(clipping?'multiply':'source-over')&&JSON.stringify([...l.pixelBuffer.data])===JSON.stringify(words),'exact '+format+' '+name);
   }
   const words=expected('multiply'),raw=new DataView(bytes.buffer,bytes.byteOffset+bytes.byteLength-34,34);
   const planar=[0,...Array.from({length:4},(_,c)=>Array.from({length:4},(_,i)=>words[i*4+c])).flat()];
   assert(planar.every((v,i)=>raw.getUint16(i*2,false)===v),'exact '+format+' merged raw words');
   const reopenedName=groupClip?fixtureName+'-roundtrip-'+format:'native-clip-roundtrip';
   assert(await run((format,name)=>{const item=window.__rgb16ClipCapture.downloads.find(d=>d.name.toLowerCase().endsWith('.'+format));if(!item)return false;const dt=new DataTransfer();dt.items.add(new File([item.blob],name+'.'+format,{type:'application/octet-stream'}));const input=document.querySelector('#fileInput');input.files=dt.files;input.dispatchEvent(new Event('change',{bubbles:true}));return true;},format,reopenedName),'actual '+format+' reimport');
   await waitFor('native clipping '+format+' reopened',async()=>await evaluate(client,"document.querySelector('#statusText')?.textContent?.startsWith('PSD/PSB импортирован')")&&(!groupClip||await entryUi(reopenedName,'multiply'))&&await preview('multiply'),16000);
   console.log(format.toUpperCase()+' '+(nested?'nested':'flat')+(groupClip?(groupBase?' RGB16 clipped-group over group-base: exact':' RGB16 clipped-group entry: exact'):groupBase?' RGB16 group-base clipping: exact':' RGB16 raster clipping: exact')+' merged/editable words, Properties, History, ZPE, reimport PASS');
  }
 }finally{
  await run(()=>{const state=window.__rgb16ClipCapture;if(state){URL.createObjectURL=state.url;HTMLAnchorElement.prototype.click=state.click;delete window.__rgb16ClipCapture;}return true;});
 }
}

 // Actual file:// recovery: the previous document is visibly nonempty at the
 // same dimensions. A deliberately unsupported clipped Pass Through folder
 // in a saved ZPE must not display those old pixels as its own preview.
export async function verifyUnavailableClippedGroupRecoveryUi(client,{evaluate,waitFor,assert}){
 const run=(fn,...args)=>evaluate(client,'('+fn.toString()+')(...'+JSON.stringify(args)+')');
 const pixels=rgba=>createPixelBuffer({width:2,height:2,model:'rgb',channels:4,bitsPerChannel:16,colorSpace:'srgb',data:Uint16Array.from(Array.from({length:4},()=>rgba).flat())});
 const base=[65535,0,0,65535],top=[0,65535,0,65535];
 const fixture=encodePsd({width:2,height:2,bitsPerChannel:16,colorMode:3,
  groups:[{key:'clipGroup',name:'Recovery group',blendMode:'source-over',opacity:1,visible:true}],
  layers:[{name:'Recovery top',groupKey:'clipGroup',x:0,y:0,width:2,height:2,pixelBuffer:pixels(top),blendMode:'source-over',opacity:1,visible:true},
   {name:'Recovery base',x:0,y:0,width:2,height:2,pixelBuffer:pixels(base),blendMode:'source-over',opacity:1,visible:true}],
  compositePixelBuffer:pixels(top)});
 const sample=()=>run(()=>{const c=document.querySelector('#editorCanvas');return c.width===2&&c.height===2?Array.from(c.getContext('2d').getImageData(0,0,2,2).data):null;});
 const green=Array.from({length:4},()=>[0,255,0,255]).flat();
 const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 assert(await run(b64=>{
  const dt=new DataTransfer();dt.items.add(new File([Uint8Array.from(atob(b64),c=>c.charCodeAt(0))],'recovery-native.psd'));
  const input=document.querySelector('#fileInput');window.confirm=()=>true;input.files=dt.files;input.dispatchEvent(new Event('change',{bubbles:true}));return true;
 },Buffer.from(fixture).toString('base64')),'import valid RGB16 recovery control');
 await waitFor('valid recovery control pixels',async()=>equal(await sample(),green)&&await run(()=>[...document.querySelectorAll('.layer-group-name')].some(n=>n.textContent==='Recovery group')),16000);
 try{
 assert(await run(()=>{
  const state={downloads:[],urls:new Map(),url:URL.createObjectURL,click:HTMLAnchorElement.prototype.click};
  // This journey intentionally exercises a handled render failure. Keep the
  // harness strict for every other console error, and prove each expected log.
  state.consoleError=console.error;state.expectedPhase=null;state.expectedErrors=[];
  window.__rgb16RecoveryCapture=state;
  console.error=function(...args){
   const error=args[0];
   if(state.expectedPhase&&args.length===1&&error instanceof Error&&
      error.message==='Clipped group preview requires supported native RGB16 sources'&&
      String(error.stack).includes('renderDocument')){
    state.expectedErrors.push(state.expectedPhase);return;
   }
   return state.consoleError.apply(this,args);
  };
  URL.createObjectURL=function(blob,...args){const url=state.url.call(URL,blob,...args);if(blob instanceof Blob)state.urls.set(url,blob);return url;};
  HTMLAnchorElement.prototype.click=function(...args){const blob=state.urls.get(this.href);if(blob&&this.download)state.downloads.push({blob,name:this.download});return state.click.apply(this,args);};return true;
 }),'capture actual ZPE save for recovery fixture');
  assert(await run(()=>{document.querySelector('[data-menu="file"]').click();const action=[...document.querySelectorAll('#menuPopover .menu-item')].find(x=>x.textContent.includes('Сохранить проект'));if(!action||action.disabled)return false;action.click();return true;}),'save valid recovery control');
  await waitFor('saved recovery control ZPE',()=>run(()=>window.__rgb16RecoveryCapture.downloads.some(d=>d.name.toLowerCase().endsWith('.zpe'))),12000);
  assert(await run(async()=>{
   const saved=window.__rgb16RecoveryCapture.downloads.find(d=>d.name.toLowerCase().endsWith('.zpe'));
   const project=JSON.parse(await saved.blob.text()),group=project.groups.find(g=>g.name==='Recovery group');
   if(!group||group.clipping===true)return false;
   group.clipping=true;group.blendMode='pass-through';
   window.__rgb16RecoveryCapture.expectedPhase='unsupported-open';
   const dt=new DataTransfer();dt.items.add(new File([JSON.stringify(project)],'unsupported-clipped-recovery.zpe',{type:'application/json'}));
   const input=document.querySelector('#projectInput');input.files=dt.files;input.dispatchEvent(new Event('change',{bubbles:true}));return true;
  }),'open unsupported clipped group in ZPE');
  await waitFor('unsupported group visible in layer panel and explicit render error',()=>run(()=>{
   const name=[...document.querySelectorAll('.layer-group-name')].find(n=>n.textContent==='↳ Recovery group');
   return name?.title.includes('Обтравочная группа')&&document.querySelector('#statusText')?.textContent.includes('Clipped group preview requires supported native RGB16 sources');
  }),16000);
  const unavailable=await sample();
  assert(unavailable&&unavailable.every(v=>v===0),'unsupported current document must clear old visible pixels');
  assert(await run(()=>window.__rgb16RecoveryCapture.expectedErrors.includes('unsupported-open')),'actual handled render failure logged for unsupported open');
  assert(await run(()=>{const c=document.querySelector('#overlayCanvas');return c.width===2&&c.height===2&&Array.from(c.getContext('2d').getImageData(0,0,2,2).data).every(v=>v===0);}), 'unsupported current document must clear overlay pixels');
  assert(await run(()=>{
   const row=[...document.querySelectorAll('.layer-group-row')].find(x=>x.textContent.includes('Recovery group'));
   if(!row)return false;row.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,clientX:30,clientY:30}));
   const action=[...document.querySelectorAll('#menuPopover .menu-item')].find(x=>x.textContent.includes('Параметры группы'));
   if(!action||action.disabled)return false;action.click();
   const form=document.querySelector('.modal[aria-label="Параметры группы"]');
   if(form?.elements?.clipping?.value!=='enabled')return false;
   window.__rgb16RecoveryCapture.expectedPhase=null;
   form.elements.clipping.value='disabled';form.requestSubmit();return true;
  }),'disable existing unsupported clipping through actual Properties');
  await waitFor('recovered preview and marker cleared',async()=>equal(await sample(),green)&&await run(()=>{
   const name=[...document.querySelectorAll('.layer-group-name')].find(n=>n.textContent==='Recovery group');
   return name&&!name.title.includes('Обтравочная группа');
  }),16000);
  assert(await run(()=>{
   const undo=document.querySelector('#undoBtn');if(!undo||undo.disabled)return false;
   window.__rgb16RecoveryCapture.expectedPhase='undo';undo.click();return true;
  }),'actual History Undo of clipping recovery');
  await waitFor('History Undo restores unavailable clipped group',async()=>await run(()=>{
   const name=[...document.querySelectorAll('.layer-group-name')].find(n=>n.textContent==='↳ Recovery group');
   return name?.title.includes('Обтравочная группа')&&document.querySelector('#statusText')?.textContent.includes('Clipped group preview requires supported native RGB16 sources');
  })&&equal(await sample(),Array(16).fill(0)),16000);
  assert(await run(()=>window.__rgb16RecoveryCapture.expectedErrors.includes('undo')),'actual handled render failure logged for History Undo');
  assert(await run(()=>{
   const redo=document.querySelector('#redoBtn');if(!redo||redo.disabled)return false;
   window.__rgb16RecoveryCapture.expectedPhase=null;redo.click();return true;
  }),'actual History Redo of clipping recovery');
  await waitFor('History Redo restores valid preview',async()=>equal(await sample(),green)&&await run(()=>{
   const name=[...document.querySelectorAll('.layer-group-name')].find(n=>n.textContent==='Recovery group');
   return name&&!name.title.includes('Обтравочная группа');
  }),16000);
  console.log('RGB16 clipped group current-owner unavailable preview, Properties and History recovery PASS');
  await verifyDeferredClippedGroupFailure(client,{evaluate,waitFor,assert},true);
  await verifyDeferredClippedGroupFailure(client,{evaluate,waitFor,assert},true,true);
  await verifyDeferredClippedGroupFailure(client,{evaluate,waitFor,assert},true,false,true);
  await verifyDeferredClippedGroupFailure(client,{evaluate,waitFor,assert});
  assert(await run(()=>{const b=document.querySelector('[data-tool="text"]');if(!b||b.disabled)return false;b.click();return b.classList.contains('active');}),'positive activate text');
  const textPoint=await run(()=>{const c=document.querySelector('#overlayCanvas'),r=c.getBoundingClientRect();const x=r.left+r.width/4,y=r.top+r.height/4;return document.elementFromPoint(x,y)===c?{x,y}:null;});
  assert(textPoint,'positive actual text pointer target');
  for(const type of ['mousePressed','mouseReleased'])await client.send('Input.dispatchMouseEvent',{type,x:textPoint.x,y:textPoint.y,button:'left',buttons:type==='mousePressed'?1:0,clickCount:1});
  await waitFor('supported actual text preview contains red background',()=>run(()=>{
   const c=document.querySelector('.text-modal .text-preview canvas');if(!c)return false;
   const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
   for(let i=0;i<d.length;i+=4)if(d[i]===255&&d[i+1]===0&&d[i+2]===0&&d[i+3]===255)return true;
   return false;
  }),16000);
  assert(await run(()=>{const b=document.querySelector('.text-modal [data-cancel]');if(!b)return false;b.click();return !document.querySelector('.text-modal');}),'positive actual text cancel');
  console.log('TEXT_DRAFT_POSITIVE actual supported modal red background PASS');
  // A real project read can complete while a text dialog is open.
  // Hold only the real FileReader load callback for this unique file.
  try{
   assert(await run(async()=>{
    const capture=window.__rgb16RecoveryCapture;
    const saved=capture.downloads.find(d=>d.name.toLowerCase().endsWith('.zpe'));
    const next=JSON.parse(await saved.blob.text());
    next.name='Recovery text replacement owner';
    next.groups[0].name='Recovery text replacement group';
    const native=FileReader.prototype.readAsText;
    const gate={native,next,ready:false,release:null,restored:false};
    capture.textOwnerGate=gate;
    FileReader.prototype.readAsText=function(file,...args){
     if(file.name==='text-replacement-unique.zpe'){
      const actual=this.onload;
      this.onload=function(event){gate.ready=true;gate.release=()=>actual.call(this,event);};
     }
     return native.call(this,file,...args);
    };
    const dt=new DataTransfer();dt.items.add(new File([JSON.stringify(next)],'text-replacement-unique.zpe',{type:'application/json'}));
    const input=document.querySelector('#projectInput');input.files=dt.files;input.dispatchEvent(new Event('change',{bubbles:true}));return true;
   }),'start actual async ZPE replacement');
   await waitFor('actual project FileReader held before publication',()=>run(()=>window.__rgb16RecoveryCapture.textOwnerGate?.ready&&document.querySelector('#documentTitle')?.textContent==='Recovery next owner'),16000);
   const p=await run(()=>{const c=document.querySelector('#overlayCanvas'),r=c.getBoundingClientRect();const x=r.left+r.width/4,y=r.top+r.height/4;return document.elementFromPoint(x,y)===c?{x,y}:null;});
   assert(p,'actual old owner text pointer target');
   for(const type of ['mousePressed','mouseReleased'])await client.send('Input.dispatchMouseEvent',{type,x:p.x,y:p.y,button:'left',buttons:type==='mousePressed'?1:0,clickCount:1});
   await waitFor('old owner text modal has real red background',()=>run(()=>{
    const c=document.querySelector('.text-modal .text-preview canvas');if(!c)return false;
    const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
    for(let i=0;i<d.length;i+=4)if(d[i]===255&&d[i+1]===0&&d[i+2]===0&&d[i+3]===255)return true;
    return false;
   }),16000);
   assert(await run(()=>{const g=window.__rgb16RecoveryCapture.textOwnerGate;g.modal=document.querySelector('.text-modal');g.errorStart=window.__rgb16RecoveryCapture.expectedErrors.length;FileReader.prototype.readAsText=g.native;g.restored=true;g.release();g.release=null;return true;}),'release actual FileReader callback while text modal open');
   await waitFor('replacement owner green frame while original modal still open',async()=>equal(await sample(),green)&&await run(()=>{
    const g=window.__rgb16RecoveryCapture.textOwnerGate;
    return g.modal.isConnected&&document.querySelector('.text-modal')===g.modal&&document.querySelector('#documentTitle')?.textContent===g.next.name&&document.querySelector('#statusText')?.textContent==='\u041f\u0440\u043e\u0435\u043a\u0442 \u043e\u0442\u043a\u0440\u044b\u0442';
   }),16000);

   // Capture the canonical state immediately after actual open, before stale input.
   const beforeStart=await run(()=>window.__rgb16RecoveryCapture.downloads.length);
   assert(await run(()=>{document.querySelector('[data-menu="file"]').click();const action=[...document.querySelectorAll('#menuPopover .menu-item')].find(x=>x.textContent.includes('\u0421\u043e\u0445\u0440\u0430\u043d\u0438\u0442\u044c \u043f\u0440\u043e\u0435\u043a\u0442'));if(!action||action.disabled)return false;action.click();return true;}),'actual canonical replacement owner save before stale input');
   const canonical=await waitFor('fresh canonical replacement owner snapshot before stale input',()=>run(async start=>{const c=window.__rgb16RecoveryCapture;const items=c.downloads.slice(start).filter(d=>d.name.toLowerCase().endsWith('.zpe'));return items.length===1?{actual:JSON.parse(await items[0].blob.text()),expected:c.textOwnerGate.next}:null;},beforeStart),12000);
   assert(canonical.actual.name===canonical.expected.name&&canonical.actual.layers.length===2&&canonical.actual.groups.length===1&&canonical.actual.groups[0].name==='Recovery text replacement group'&&canonical.actual.groups[0].visible&&!canonical.actual.groups[0].clipping,'actual canonical replacement owner topology');
   for(const [name,rgba] of [['Recovery base',[65535,0,0,65535]],['Recovery top',[0,65535,0,65535]]]){
    const layer=canonical.actual.layers.find(l=>l.name===name);
    assert(layer?.highDepthSource&&equal([...deserializePixelBufferSource(layer.highDepthSource).data],Array.from({length:4},()=>rgba).flat()),'replacement owner exact native words '+name);
   }
   const fieldDiff=(a,b)=>Object.keys({...a,...b}).filter(k=>!equal(a[k],b[k]));
   console.log('TEXT_OWNER_OPEN_NORMALIZATION '+JSON.stringify({layers:canonical.actual.layers.map((l,i)=>({name:l.name,fields:fieldDiff(l,canonical.expected.layers[i])})),groups:canonical.actual.groups.map((g,i)=>({name:g.name,fields:fieldDiff(g,canonical.expected.groups[i])}))}));
   const before=await run(()=>({history:document.querySelector('#historyList')?.textContent,layers:document.querySelector('#layersList')?.textContent,status:document.querySelector('#statusText')?.textContent}));
   assert(await run(()=>{const g=window.__rgb16RecoveryCapture.textOwnerGate,f=g.modal.querySelector('textarea'),b=g.modal.querySelector('button[type="submit"]');if(!f||!b||b.disabled)return false;f.value='stale owner text must not apply';f.dispatchEvent(new Event('input',{bubbles:true}));b.click();return b.disabled;}),'actual stale text input and submit reached handler');
   await waitFor('stale text submit refused by owner guard',()=>run(()=>{const g=window.__rgb16RecoveryCapture.textOwnerGate;return g.modal.isConnected&&!g.modal.querySelector('button[type="submit"]').disabled;}),16000);
   assert(equal(await sample(),green),'stale draft cannot replace current owner green pixels');
   assert(equal(before,await run(()=>({history:document.querySelector('#historyList')?.textContent,layers:document.querySelector('#layersList')?.textContent,status:document.querySelector('#statusText')?.textContent}))),'stale submit preserves replacement owner History, layers and status');
   assert(await run(()=>{const g=window.__rgb16RecoveryCapture.textOwnerGate;g.modal.querySelector('[data-cancel]').click();return !g.modal.isConnected;}),'actual stale modal cancel');
   const start=await run(()=>window.__rgb16RecoveryCapture.downloads.length);
   assert(await run(()=>{document.querySelector('[data-menu="file"]').click();const action=[...document.querySelectorAll('#menuPopover .menu-item')].find(x=>x.textContent.includes('\u0421\u043e\u0445\u0440\u0430\u043d\u0438\u0442\u044c \u043f\u0440\u043e\u0435\u043a\u0442'));if(!action||action.disabled)return false;action.click();return true;}),'actual replacement owner ZPE save');
   const saved=await waitFor('replacement owner fresh saved state',()=>run(async start=>{const c=window.__rgb16RecoveryCapture;const items=c.downloads.slice(start).filter(d=>d.name.toLowerCase().endsWith('.zpe'));return items.length===1?{actual:JSON.parse(await items[0].blob.text()),expected:c.textOwnerGate.next,errors:c.expectedErrors.slice(c.textOwnerGate.errorStart)}:null;},start),12000);
   assert(saved.actual.name===canonical.actual.name&&equal(saved.actual.layers,canonical.actual.layers)&&equal(saved.actual.groups,canonical.actual.groups),'stale submit preserves complete replacement owner native layers and groups');
   assert(equal(saved.errors,[])&&equal(await sample(),green),'replacement owner remains valid without stale errors');
   console.log('TEXT_DRAFT_OWNER actual delayed ZPE replacement refuses stale submit and preserves native state PASS');
  }finally{
   await run(()=>{const c=window.__rgb16RecoveryCapture,g=c?.textOwnerGate;if(g){if(!g.restored)FileReader.prototype.readAsText=g.native;if(g.release)g.release();if(g.modal?.isConnected)g.modal.querySelector('[data-cancel]')?.click();delete c.textOwnerGate;}return true;});
  }

  // Adjustment Select & Mask consumes the published composite, unlike raster.
  const maskMenu=async (menu,label)=>assert(await run((menu,label)=>{const b=document.querySelector('[data-menu="'+menu+'"]');if(!b)return false;b.click();const a=[...document.querySelectorAll('#menuPopover .menu-item')].find(x=>x.textContent.includes(label));if(!a||a.disabled)return false;a.click();return true;},menu,label),'actual menu '+label);
  const maskSave=async label=>{
   const start=await run(()=>window.__rgb16RecoveryCapture.downloads.length);
   await maskMenu('file','\u0421\u043e\u0445\u0440\u0430\u043d\u0438\u0442\u044c \u043f\u0440\u043e\u0435\u043a\u0442');
   return waitFor('fresh mask ZPE '+label,()=>run(async start=>{const ds=window.__rgb16RecoveryCapture.downloads.slice(start).filter(d=>d.name.toLowerCase().endsWith('.zpe'));return ds.length===1?JSON.parse(await ds[0].blob.text()):null;},start),12000);
  };
  const maskCancel=async()=>assert(await run(()=>{const b=document.querySelector('.selection-refine-modal [data-cancel]');if(!b)return false;b.click();return !document.querySelector('.selection-refine-modal');}),'actual Select & Mask cancel');
  const selectAll=()=>maskMenu('select','\u0412\u044b\u0434\u0435\u043b\u0438\u0442\u044c \u0432\u0441\u0451');
  const openMask=()=>maskMenu('select','\u0423\u0442\u043e\u0447\u043d\u0438\u0442\u044c \u0432\u044b\u0434\u0435\u043b\u0435\u043d\u0438\u0435');
  await maskMenu('layer','\u041d\u043e\u0432\u044b\u0439 \u043a\u043e\u0440\u0440\u0435\u043a\u0442\u0438\u0440\u0443\u044e\u0449\u0438\u0439 \u0441\u043b\u043e\u0439');
  assert(await run(()=>{const f=document.querySelector('.modal[aria-label="\u041d\u043e\u0432\u044b\u0439 \u043a\u043e\u0440\u0440\u0435\u043a\u0442\u0438\u0440\u0443\u044e\u0449\u0438\u0439 \u0441\u043b\u043e\u0439"]');if(!f||f.elements.kind.value!=='levels')return false;f.querySelector('button[type="submit"]').click();return true;}),'actual neutral adjustment create');
  await waitFor('neutral adjustment committed on supported document',async()=>equal(await sample(),green)&&await run(()=>!document.querySelector('.modal')&&document.querySelector('#statusText')?.textContent.includes('\u041d\u0435\u0440\u0430\u0437\u0440\u0443\u0448\u0430\u044e\u0449\u0430\u044f \u043a\u043e\u0440\u0440\u0435\u043a\u0446\u0438\u044f')),16000);
  const supportedAdjustment=await maskSave('supported adjustment');
  assert(supportedAdjustment.layers.length===3&&supportedAdjustment.layers.filter(l=>l.type==='adjustment').length===1&&!supportedAdjustment.groups[0].clipping,'supported adjustment fixture');
  await selectAll();
  await openMask();
  await waitFor('supported adjustment real mask preview ready',()=>run(()=>{const c=document.querySelector('.selection-refine-modal .selection-refine-preview canvas');return c?.width===4&&c.height===4;}),16000);
  assert(await run(()=>{const f=document.querySelector('.selection-refine-modal');if(!f)return false;f.elements.smooth.value='0';f.elements.feather.value='0';f.elements.viewMode.value='black';f.elements.viewMode.dispatchEvent(new Event('change',{bubbles:true}));return true;}),'actual adjustment mask view options');
  await waitFor('supported adjustment mask uses exact green composite',()=>run(()=>{const c=document.querySelector('.selection-refine-modal .selection-refine-preview canvas');return c&&Array.from(c.getContext('2d').getImageData(0,0,c.width,c.height).data).join(',')===Array.from({length:16},()=>[0,255,0,255]).flat().join(',');}),16000);
  await maskCancel();
  const afterMaskCancel=await maskSave('supported adjustment cancel');
  assert(equal(afterMaskCancel.layers,supportedAdjustment.layers)&&equal(afterMaskCancel.groups,supportedAdjustment.groups),'supported adjustment mask cancel preserves complete saved state');
  const invalidAdjustment=structuredClone(afterMaskCancel);
  invalidAdjustment.name='Recovery Select Mask unavailable owner';
  invalidAdjustment.groups[0].clipping=true;
  const maskErrorStart=await run(()=>window.__rgb16RecoveryCapture.expectedErrors.length);
  let unavailableAdjustment;
  try{
   assert(await run(project=>{
    const cap=window.__rgb16RecoveryCapture,native=FileReader.prototype.readAsText;
    const gate={native,ready:false,release:null,restored:false};cap.maskOwnerGate=gate;
    FileReader.prototype.readAsText=function(file,...args){
     if(file.name==='adjustment-mask-unavailable.zpe'){const actual=this.onload;this.onload=function(event){gate.ready=true;gate.release=()=>actual.call(this,event);};}
     return native.call(this,file,...args);
    };
    const dt=new DataTransfer();dt.items.add(new File([JSON.stringify(project)],'adjustment-mask-unavailable.zpe',{type:'application/json'}));const input=document.querySelector('#projectInput');input.files=dt.files;input.dispatchEvent(new Event('change',{bubbles:true}));return true;
   },invalidAdjustment),'actual delayed adjustment owner ZPE open');
   await waitFor('native adjustment FileReader held before publication',()=>run(()=>window.__rgb16RecoveryCapture.maskOwnerGate?.ready),16000);
   await openMask();
   await waitFor('old owner adjustment mask preview ready',()=>run(()=>{const c=document.querySelector('.selection-refine-modal .selection-refine-preview canvas');return c?.width===4&&c.height===4;}),16000);
   assert(await run(()=>{const f=document.querySelector('.selection-refine-modal');f.elements.smooth.value='0';f.elements.feather.value='0';f.elements.viewMode.value='black';f.elements.viewMode.dispatchEvent(new Event('change',{bubbles:true}));return true;}),'old owner actual mask view');
   await waitFor('old owner adjustment mask green before replacement',()=>run(()=>{const c=document.querySelector('.selection-refine-modal .selection-refine-preview canvas');return c&&Array.from(c.getContext('2d').getImageData(0,0,c.width,c.height).data).join(',')===Array.from({length:16},()=>[0,255,0,255]).flat().join(',');}),16000);
   assert(await run(()=>{const cap=window.__rgb16RecoveryCapture,g=cap.maskOwnerGate;g.modal=document.querySelector('.selection-refine-modal');FileReader.prototype.readAsText=g.native;g.restored=true;cap.expectedPhase='adjustment-mask-open';g.release();g.release=null;return true;}),'release actual FileReader with adjustment mask modal open');
  await waitFor('actual unsupported adjustment owner no published pixels',async()=>equal(await sample(),Array(16).fill(0))&&await run(()=>document.querySelector('#documentTitle')?.textContent==='Recovery Select Mask unavailable owner'&&window.__rgb16RecoveryCapture.expectedErrors.includes('adjustment-mask-open')),16000);
  assert(equal(await run(start=>window.__rgb16RecoveryCapture.expectedErrors.slice(start),maskErrorStart),['adjustment-mask-open']),'exact adjustment open error delta');
  unavailableAdjustment=await maskSave('unavailable adjustment before');
  const adjust=unavailableAdjustment.layers.find(l=>l.type==='adjustment');
  assert(adjust&&unavailableAdjustment.groups[0].clipping,'actual unsupported adjustment canonical fixture');
   assert(await run(()=>{const g=window.__rgb16RecoveryCapture.maskOwnerGate;return g.modal.isConnected&&document.querySelector('.selection-refine-modal')===g.modal;}),'old adjustment modal remains connected after owner replacement');
   const maskState=await run(()=>({history:document.querySelector('#historyList')?.textContent,layers:document.querySelector('#layersList')?.textContent,status:document.querySelector('#statusText')?.textContent}));
   assert(await run(()=>{const g=window.__rgb16RecoveryCapture.maskOwnerGate,f=g.modal,b=f.querySelector('button[type="submit"]');if(!b||b.disabled)return false;f.elements.viewMode.value='mask';f.elements.viewMode.dispatchEvent(new Event('change',{bubbles:true}));b.click();return b.disabled;}),'actual stale adjustment mask input and submit');
   await waitFor('stale adjustment mask submit refused',()=>run(()=>{const g=window.__rgb16RecoveryCapture.maskOwnerGate;return g.modal.isConnected&&!g.modal.querySelector('button[type="submit"]').disabled;}),16000);
   assert(equal(maskState,await run(()=>({history:document.querySelector('#historyList')?.textContent,layers:document.querySelector('#layersList')?.textContent,status:document.querySelector('#statusText')?.textContent})))&&equal(await sample(),Array(16).fill(0)),'stale adjustment mask preserves replacement state');
   const oldMaskPixels=await run(async()=>{await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));const c=window.__rgb16RecoveryCapture.maskOwnerGate.modal.querySelector('canvas');return Array.from(c.getContext('2d').getImageData(0,0,c.width,c.height).data);});
   assert(equal(oldMaskPixels,Array.from({length:16},()=>[0,255,0,255]).flat()),'stale mask change must not redraw old-owner preview');
   await maskCancel();
   const afterStaleMask=await maskSave('replacement after stale adjustment mask');
   assert(equal(afterStaleMask.layers,unavailableAdjustment.layers)&&equal(afterStaleMask.groups,unavailableAdjustment.groups),'stale adjustment submit preserves complete replacement layers/groups');
   console.log('RGB16_SELECT_MASK_OWNER actual delayed ZPE replacement refuses stale adjustment submit PASS');
  }finally{
   await run(()=>{const cap=window.__rgb16RecoveryCapture,g=cap?.maskOwnerGate;if(g){if(!g.restored)FileReader.prototype.readAsText=g.native;if(g.release)g.release();if(g.modal?.isConnected)g.modal.querySelector('[data-cancel]')?.click();delete cap.maskOwnerGate;}return true;});
  }

  await selectAll();
  await openMask();
  const unavailablePreview=await run(async()=>{await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));const f=document.querySelector('.selection-refine-modal'),c=f?.querySelector('.selection-refine-preview canvas');if(!c)return null;return {width:c.width,height:c.height,pixels:Array.from(c.getContext('2d').getImageData(0,0,c.width,c.height).data),status:f.querySelector('.selection-refine-preview small')?.textContent};});
  assert(unavailablePreview?.width===1&&unavailablePreview.height===1&&equal(unavailablePreview.pixels,[0,0,0,0]),'unavailable adjustment mask does not consume stale composite: '+JSON.stringify(unavailablePreview));
  await maskCancel();
  const unavailableAfter=await maskSave('unavailable adjustment after cancel');
  assert(equal(unavailableAfter.layers,unavailableAdjustment.layers)&&equal(unavailableAfter.groups,unavailableAdjustment.groups),'unavailable adjustment mask cancel preserves complete saved state');
  assert(equal(await run(start=>window.__rgb16RecoveryCapture.expectedErrors.slice(start),maskErrorStart),['adjustment-mask-open']),'no additional adjustment mask errors');
  console.log('RGB16_SELECT_MASK adjustment supported composite, unavailable source refusal and persisted Cancel PASS');
  // Raster Select & Mask deliberately uses independent layer rendering even when
  // the document composite is unavailable.
  const rasterErrorStart=await run(()=>{const cap=window.__rgb16RecoveryCapture;cap.expectedPhase='raster-mask-select';return cap.expectedErrors.length;});
  assert(await run(()=>{const row=[...document.querySelectorAll('.layer-row')].find(x=>x.querySelector('.layer-name')?.textContent==='Recovery base');if(!row)return false;row.click();return document.querySelector('.layer-row.selected .layer-name')?.textContent==='Recovery base';}),'actual raster layer selection on unavailable document');
  await waitFor('raster selection still has unavailable composite',async()=>equal(await sample(),Array(16).fill(0))&&await run(()=>window.__rgb16RecoveryCapture.expectedErrors.includes('raster-mask-select')),16000);
  await selectAll();
  await openMask();
  await waitFor('independent raster mask preview ready',()=>run(()=>{const c=document.querySelector('.selection-refine-modal .selection-refine-preview canvas');return c?.width===4&&c.height===4;}),16000);
  assert(await run(()=>{const f=document.querySelector('.selection-refine-modal');f.elements.smooth.value='0';f.elements.feather.value='0';f.elements.viewMode.value='black';f.elements.viewMode.dispatchEvent(new Event('change',{bubbles:true}));return true;}),'actual raster mask view options');
  await waitFor('independent raster mask exact red pixels despite unavailable composite',()=>run(()=>{const c=document.querySelector('.selection-refine-modal .selection-refine-preview canvas');return c&&Array.from(c.getContext('2d').getImageData(0,0,c.width,c.height).data).join(',')===Array.from({length:16},()=>[255,0,0,255]).flat().join(',');}),16000);
  await maskCancel();
  const afterRasterMask=await maskSave('unavailable raster mask cancel');
  assert(equal(afterRasterMask.layers,unavailableAdjustment.layers)&&equal(afterRasterMask.groups,unavailableAdjustment.groups),'independent raster mask cancel preserves complete persisted state');
  assert(equal(await run(start=>window.__rgb16RecoveryCapture.expectedErrors.slice(start),rasterErrorStart),['raster-mask-select']),'exact raster selection error delta');
  console.log('RGB16_SELECT_MASK_RASTER independent native raster preview remains available PASS');
  // Actual contrast source (32x32, large enough for the magnetic edge search).
  const edgeWords=Array.from({length:1024},(_,i)=>i%32<16?[0,0,0,65535]:[65535,65535,65535,65535]).flat();
  const solidWords=Array.from({length:1024},()=>[65535,0,0,65535]).flat();
  const contrastBuffer=words=>createPixelBuffer({width:32,height:32,model:'rgb',channels:4,bitsPerChannel:16,colorSpace:'srgb',data:Uint16Array.from(words)});
  const edgeFixture=encodePsd({width:32,height:32,bitsPerChannel:16,colorMode:3,
   groups:[{key:'edgeClip',name:'Magnetic diagnostic group',blendMode:'source-over',opacity:1,visible:false,clipping:true}],
   layers:[{name:'Diagnostic top',groupKey:'edgeClip',x:0,y:0,width:32,height:32,pixelBuffer:contrastBuffer(solidWords),blendMode:'source-over',opacity:1,visible:true},
    {name:'Diagnostic base',x:0,y:0,width:32,height:32,pixelBuffer:contrastBuffer(edgeWords),blendMode:'source-over',opacity:1,visible:true}],
   compositePixelBuffer:contrastBuffer(edgeWords)});
  const contrastSample=()=>run(()=>{const c=document.querySelector('#editorCanvas');return c.width===32&&c.height===32?Array.from(c.getContext('2d').getImageData(0,0,32,32).data):null;});
  const edgeRgba=edgeWords.map(v=>v/257),redRgba=solidWords.map(v=>v/257);
  assert(await run(b64=>{const cap=window.__rgb16RecoveryCapture;cap.expectedPhase=null;const dt=new DataTransfer();dt.items.add(new File([Uint8Array.from(atob(b64),c=>c.charCodeAt(0))],'magnetic-diagnostic.psd'));const input=document.querySelector('#fileInput');input.files=dt.files;input.dispatchEvent(new Event('change',{bubbles:true}));return true;},Buffer.from(edgeFixture).toString('base64')),'actual contrast RGB16 PSD import');
  await waitFor('contrast 32x32 native frame',async()=>equal(await contrastSample(),edgeRgba)&&await run(()=>document.querySelector('#documentTitle')?.textContent==='magnetic-diagnostic'),16000);
  const contrastState=await maskSave('contrast baseline');
  assert(contrastState.groups.length===1&&contrastState.groups[0].clipping&&!contrastState.groups[0].visible,'contrast fixture exact hidden clipped group');
  for(const [name,words] of [['Diagnostic base',edgeWords],['Diagnostic top',solidWords]]){
   const l=contrastState.layers.find(l=>l.name===name);
   assert(l?.highDepthSource&&equal([...deserializePixelBufferSource(l.highDepthSource).data],words),'contrast exact native words '+name);
  }
  const realPoint=async(tool,px,py)=>{
   assert(await run(tool=>{const b=document.querySelector('[data-tool="'+tool+'"]');if(!b||b.disabled)return false;b.click();return b.classList.contains('active');},tool),'activate actual '+tool);
   const p=await run((px,py)=>{const c=document.querySelector('#overlayCanvas'),r=c.getBoundingClientRect();const x=r.left+r.width*px/32,y=r.top+r.height*py/32;return c.width===32&&c.height===32&&document.elementFromPoint(x,y)===c?{x,y}:null;},px,py);
   assert(p,'actual 32x32 overlay hit '+tool);
   for(const type of ['mousePressed','mouseReleased'])await client.send('Input.dispatchMouseEvent',{type,x:p.x,y:p.y,button:'left',buttons:type==='mousePressed'?1:0,clickCount:1});
  };
  const magnetic=async(available)=>{
   try{
    assert(await run(()=>{const cap=window.__rgb16RecoveryCapture;const arc=CanvasRenderingContext2D.prototype.arc;const g={arc,points:[]};cap.magneticDiagnostic=g;
     CanvasRenderingContext2D.prototype.arc=function(x,y,...args){if(this.canvas===document.querySelector('#overlayCanvas')&&String(new Error().stack).includes('drawMagneticDraft'))g.points.push({x,y});return arc.call(this,x,y,...args);};return true;}),'observe actual magnetic overlay geometry');
    await realPoint('magnetic',12,16);
    const points=await run(()=>window.__rgb16RecoveryCapture.magneticDiagnostic.points);
    assert(points.length>0&&points.every(p=>Math.abs(p.y-16)<0.6&&Math.abs(p.x-(available?15:12))<0.6),'magnetic '+(available?'snaps to contrast edge':'uses raw pointer without composite')+' actual='+JSON.stringify(points));
    for(const type of ['keyDown','keyUp'])await client.send('Input.dispatchKeyEvent',{type,key:'Escape',code:'Escape',windowsVirtualKeyCode:27,nativeVirtualKeyCode:27});
    assert(await run(()=>document.querySelector('#statusText')?.textContent.includes('\u043e\u0442\u043c\u0435\u043d\u0435\u043d\u043e')),'actual magnetic Escape cancels draft');
   }finally{await run(()=>{const cap=window.__rgb16RecoveryCapture,g=cap?.magneticDiagnostic;if(g){CanvasRenderingContext2D.prototype.arc=g.arc;delete cap.magneticDiagnostic;}return true;});}
  };
  await magnetic(true);
  const groupEye=()=>run(()=>{const row=[...document.querySelectorAll('.layer-group-row')].find(r=>r.querySelector('.layer-group-name')?.textContent.includes('Magnetic diagnostic group'));const b=row?.querySelector('.layer-group-eye');if(!b||b.disabled)return false;b.click();return true;});
  // Fail only after the actual render queue has published the new frame.
  const diagnosticMessage='RGB16 unique post-publication overlay diagnostic';
  try{
   assert(await run(message=>{const cap=window.__rgb16RecoveryCapture,clear=CanvasRenderingContext2D.prototype.clearRect,previous=console.error;
    const g={clear,previous,fires:0,errors:0};cap.overlayDiagnostic=g;
    console.error=function(...args){const e=args[0];if(args.length===1&&e instanceof Error&&e.message===message&&String(e.stack).includes('drainRenderQueue')&&String(e.stack).includes('drawOverlay')){g.errors++;return;}return previous.apply(this,args);};
    CanvasRenderingContext2D.prototype.clearRect=function(...args){if(!g.fires&&this.canvas===document.querySelector('#overlayCanvas')&&String(new Error().stack).includes('drainRenderQueue')&&String(new Error().stack).includes('drawOverlay')){g.fires++;throw new Error(message);}return clear.apply(this,args);};return true;},diagnosticMessage),'install scoped overlay fault and strict console filter');
   assert(await groupEye(),'actual reveal clipped group');
   await waitFor('published red frame survives actual overlay fault',async()=>equal(await contrastSample(),redRgba)&&await run(message=>{const g=window.__rgb16RecoveryCapture.overlayDiagnostic;return g.fires===1&&g.errors===1&&document.querySelector('#statusText')?.textContent===('\u041e\u0448\u0438\u0431\u043a\u0430 \u043e\u0431\u043d\u043e\u0432\u043b\u0435\u043d\u0438\u044f \u043f\u0440\u0435\u0434\u043f\u0440\u043e\u0441\u043c\u043e\u0442\u0440\u0430: '+message);},diagnosticMessage),16000);
   assert(await run(()=>{const g=window.__rgb16RecoveryCapture.overlayDiagnostic;CanvasRenderingContext2D.prototype.clearRect=g.clear;const f=document.querySelector('#primaryColor');f.value='#285078';return f.value==='#285078';}),'restore overlay method and set distinct eyedropper sentinel');
   await realPoint('eyedropper',12,16);
   assert(await run(()=>document.querySelector('#primaryColor')?.value==='#ff0000')&&equal(await contrastSample(),redRgba),'published source remains usable by actual eyedropper after overlay error');
   const afterOverlay=await maskSave('after overlay error');
   const expectedOverlay=structuredClone(contrastState.groups);expectedOverlay[0].visible=true;
   assert(equal(afterOverlay.layers,contrastState.layers)&&equal(afterOverlay.groups,expectedOverlay),'post-publication diagnostic preserves complete persisted state except intended visibility');
   assert(await run(()=>window.__rgb16RecoveryCapture.overlayDiagnostic.errors===1),'exact one overlay error');
  }finally{await run(()=>{const cap=window.__rgb16RecoveryCapture,g=cap?.overlayDiagnostic;if(g){CanvasRenderingContext2D.prototype.clearRect=g.clear;console.error=g.previous;delete cap.overlayDiagnostic;}return true;});}
  assert(await groupEye(),'actual hide clipped group after diagnostic');
  await waitFor('next actual native render after overlay diagnostic',async()=>equal(await contrastSample(),edgeRgba),16000);
  const recoveredContrast=await maskSave('overlay recovery');
  assert(equal(recoveredContrast.layers,contrastState.layers)&&equal(recoveredContrast.groups,contrastState.groups),'next valid render restores original persisted state');
  console.log('RGB16_OVERLAY_DIAGNOSTIC actual published frame, eyedropper, persisted state and subsequent render PASS');
  // Native painting creates a transient raster override until the actual stroke
  // is persisted. Reject that display-only intermediate without losing RGB16.
  assert(await run(()=>{const row=[...document.querySelectorAll('.layer-row')].find(x=>x.querySelector('.layer-name')?.textContent==='Diagnostic base');if(!row)return false;row.click();return document.querySelector('.layer-row.selected .layer-name')?.textContent==='Diagnostic base';}),'select actual native base for paint');
  await waitFor('native base selected with intact frame',async()=>equal(await contrastSample(),edgeRgba),16000);
  const prePaint=await maskSave('native brush baseline');
  assert(equal(prePaint.layers,recoveredContrast.layers)&&equal(prePaint.groups,recoveredContrast.groups),'native brush initial persisted state');
  const paintErrorStart=await run(()=>{const b=document.querySelector('[data-tool="brush"]');b.click();const size=document.querySelector('#brushSize'),opacity=document.querySelector('#toolOpacity'),color=document.querySelector('#primaryColor');size.value='6';size.dispatchEvent(new Event('input',{bubbles:true}));opacity.value='100';opacity.dispatchEvent(new Event('input',{bubbles:true}));color.value='#00ff00';const cap=window.__rgb16RecoveryCapture;cap.expectedPhase='native-brush-transient';return b.classList.contains('active')?cap.expectedErrors.length:-1;});
  assert(paintErrorStart>=0,'actual native brush controls');
  const brushPoint=await run(()=>{const c=document.querySelector('#overlayCanvas'),r=c.getBoundingClientRect();const x=r.left+r.width*12/32,y=r.top+r.height*16/32;return document.elementFromPoint(x,y)===c?{x,y}:null;});
  assert(brushPoint,'actual native brush overlay hit');
  let brushReleased=false;
  try{
   await client.send('Input.dispatchMouseEvent',{type:'mousePressed',x:brushPoint.x,y:brushPoint.y,button:'left',buttons:1,clickCount:1});
   await waitFor('actual native brush transient override safely refuses composite',async()=>equal(await contrastSample(),Array(4096).fill(0))&&await run(start=>{const c=window.__rgb16RecoveryCapture;return c.expectedErrors.length===start+1&&c.expectedErrors[start]==='native-brush-transient'&&document.querySelector('#statusText')?.textContent.includes('Clipped group preview requires supported native RGB16 sources');},paintErrorStart),16000);
   await run(()=>{window.__rgb16RecoveryCapture.expectedPhase=null;return true;});
   await client.send('Input.dispatchMouseEvent',{type:'mouseReleased',x:brushPoint.x,y:brushPoint.y,button:'left',buttons:0,clickCount:1});brushReleased=true;
   await waitFor('actual native brush persists and restores current frame',async()=>{const p=await contrastSample(),i=(16*32+12)*4;return p&&equal(p.slice(i,i+4),[0,255,0,255])&&await run(()=>document.querySelector('#statusText')?.textContent==='\u0413\u043e\u0442\u043e\u0432\u043e');},16000);
   const painted=await maskSave('native brush committed');
   const originalBase=prePaint.layers.find(l=>l.name==='Diagnostic base'),paintedBase=painted.layers.find(l=>l.name==='Diagnostic base');
   assert(paintedBase?.highDepthSource?.bitsPerChannel===16&&paintedBase.highDepthSource.model==='rgb','native brush retains RGB16 source');
   const raw=[...deserializePixelBufferSource(paintedBase.highDepthSource).data];
   assert(raw.length===edgeWords.length&&equal(raw.slice((16*32+12)*4,(16*32+12)*4+4),[0,65535,0,65535]),'native brush exact independent green center words');
   for(let y=0;y<32;y++)for(let x=0;x<32;x++)if(Math.hypot(x-12,y-16)>4){const i=(y*32+x)*4;assert(equal(raw.slice(i,i+4),edgeWords.slice(i,i+4)),'native brush leaves distant words exact '+x+','+y);}
   assert(equal(painted.layers.filter(l=>l.id!==originalBase.id),prePaint.layers.filter(l=>l.id!==originalBase.id))&&equal(painted.groups,prePaint.groups),'native brush preserves other complete layers/groups');
   assert(equal(await contrastSample(),raw.map(v=>Math.round(v/257))),'published brush frame matches persisted native words');
   assert(await run(()=>{const b=document.querySelector('#undoBtn');if(!b||b.disabled)return false;b.click();return true;}),'actual native brush Undo');
   await waitFor('native brush Undo restores exact original frame',async()=>equal(await contrastSample(),edgeRgba),16000);
   const undone=await maskSave('native brush undone');
   assert(equal(undone.layers,prePaint.layers)&&equal(undone.groups,prePaint.groups),'native brush Undo restores complete persisted state');
   assert(equal(await run(start=>window.__rgb16RecoveryCapture.expectedErrors.slice(start),paintErrorStart),['native-brush-transient']),'exact native brush transient error delta');
   console.log('RGB16_RASTER_OVERRIDE actual transient rejection, native brush commit and persisted Undo PASS');
  }finally{
   await run(()=>{window.__rgb16RecoveryCapture.expectedPhase=null;return true;});
   if(!brushReleased)await client.send('Input.dispatchMouseEvent',{type:'mouseReleased',x:brushPoint.x,y:brushPoint.y,button:'left',buttons:0,clickCount:1});
  }

  // Topology edits use actual layer panel command handlers and fresh ZPE saves.
  const topologyFixture=structuredClone(recoveredContrast);
  topologyFixture.name='RGB16 topology control';
  const topoBase=topologyFixture.layers.find(l=>l.name==='Diagnostic base');
  const topoChild=topologyFixture.layers.find(l=>l.name==='Diagnostic top');
  const topoClip=topologyFixture.groups[0];
  topoClip.visible=true;topoClip.collapsed=false;
  const topoBaseGroup={...structuredClone(topoClip),id:'topology-base-group',name:'Topology base group',clipping:false};
  const topoOtherGroup={...structuredClone(topoBaseGroup),id:'topology-other-group',name:'Topology other group'};
  topoBase.groupId=topoBaseGroup.id;
  topologyFixture.groups.push(topoBaseGroup,topoOtherGroup);
  const topoOther={...structuredClone(topoChild),id:'topology-other-layer',name:'Topology hidden child',groupId:topoOtherGroup.id,visible:false};
  topologyFixture.layers.push(topoOther);
  const topologyErrors=await run(()=>{const c=window.__rgb16RecoveryCapture;c.expectedPhase=null;return c.expectedErrors.length;});
  assert(await run(project=>{const dt=new DataTransfer();dt.items.add(new File([JSON.stringify(project)],'topology-control.zpe',{type:'application/json'}));const input=document.querySelector('#projectInput');input.files=dt.files;input.dispatchEvent(new Event('change',{bubbles:true}));return true;},topologyFixture),'actual topology ZPE open');
  const blankTopology=Array(4096).fill(0);
  const topologyWait=(label,rgba)=>waitFor(label,async()=>equal(await contrastSample(),rgba),16000);
  await waitFor('topology valid group-base frame',async()=>equal(await contrastSample(),redRgba)&&await run(()=>document.querySelector('#documentTitle')?.textContent==='RGB16 topology control'),16000);
  const topologyBefore=await maskSave('topology canonical group base');
  assert(topologyBefore.groups.length===3&&topologyBefore.layers.length===3,'topology canonical member count');
  const topologyLayer=(s,id)=>s.layers.find(l=>l.id===id);
  const topologyGroup=(s,id)=>s.groups.find(g=>g.id===id);
  const sameTopology=(a,b)=>equal(a.layers,b.layers)&&equal(a.groups,b.groups);
  assert(equal([...deserializePixelBufferSource(topologyLayer(topologyBefore,topoBase.id).highDepthSource).data],edgeWords),'topology independent native base words');
  assert(equal([...deserializePixelBufferSource(topologyLayer(topologyBefore,topoChild.id).highDepthSource).data],solidWords),'topology independent native child words');
  assert(topologyGroup(topologyBefore,topoClip.id).clipping===true&&topologyLayer(topologyBefore,topoBase.id).groupId===topoBaseGroup.id,'topology canonical clipped group and base group');

  const topologyGroupButton=(name,selector)=>run((name,selector)=>{const r=[...document.querySelectorAll('.layer-group-row')].find(x=>x.querySelector('.layer-group-name')?.textContent.includes(name));const b=r?.querySelector(selector);if(!b||b.disabled)return false;b.click();return true;},name,selector);
  const topologyLayerMenu=(name,label)=>run((name,label)=>{
   const row=[...document.querySelectorAll('.layer-row')].find(x=>!x.classList.contains('layer-group-row')&&x.querySelector('.layer-name')?.textContent===name);
   if(!row)return false;
   row.click();row.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,clientX:30,clientY:30}));
   const action=[...document.querySelectorAll('#menuPopover .menu-item')].find(x=>x.firstElementChild?.textContent===label);
   if(!action||action.disabled)return false;action.click();return true;
  },name,label);
  const topologyHistory=(selector,phase=null)=>run((selector,phase)=>{const b=document.querySelector(selector);if(!b||b.disabled)return false;window.__rgb16RecoveryCapture.expectedPhase=phase;b.click();return true;},selector,phase);
  const topologyUndo=async(label,expected)=>{
   assert(await topologyHistory('#undoBtn'),'actual topology Undo '+label);
   await topologyWait('topology Undo '+label,redRgba);
   assert(sameTopology(await maskSave('undo '+label),expected),'topology Undo preserves complete persisted state '+label);
  };
  assert(await topologyGroupButton('Topology base group','.layer-group-eye'),'actual base group visibility off');
  await topologyWait('hidden base group suppresses clipped group',blankTopology);
  const hiddenTopo=structuredClone(topologyBefore);topologyGroup(hiddenTopo,topoBaseGroup.id).visible=false;
  assert(sameTopology(await maskSave('hidden topology base'),hiddenTopo),'hidden base changes only group visibility');
  await topologyUndo('base visibility',topologyBefore);

  assert(await topologyLayerMenu('Diagnostic top','\u0414\u0443\u0431\u043b\u0438\u0440\u043e\u0432\u0430\u0442\u044c'),'actual duplicate native group child');
  await topologyWait('duplicated native child preserves red frame',redRgba);
  const copiedTopo=await maskSave('duplicated topology child');
  const copy=copiedTopo.layers.find(l=>!topologyBefore.layers.some(old=>old.id===l.id));
  const canonicalChild=topologyLayer(topologyBefore,topoChild.id);
  assert(copiedTopo.layers.length===4&&copy?.groupId===topoClip.id&&copy.x===canonicalChild.x+18&&copy.y===canonicalChild.y+18,'duplicate identity, membership and offset');
  assert(equal([...deserializePixelBufferSource(copy.highDepthSource).data],solidWords),'duplicate independent native words');
  assert(equal(copiedTopo.layers.filter(l=>l.id!==copy.id),topologyBefore.layers)&&equal(copiedTopo.groups,topologyBefore.groups),'duplicate preserves all original persisted layers and groups');
  await topologyUndo('duplicate',topologyBefore);

  assert(await topologyGroupButton('Topology base group','.layer-group-remove'),'actual remove base group without removing child');
  await topologyWait('ungrouped raster base keeps clipped frame',redRgba);
  const rootTopo=structuredClone(topologyBefore);rootTopo.groups=rootTopo.groups.filter(g=>g.id!==topoBaseGroup.id);topologyLayer(rootTopo,topoBase.id).groupId=null;
  assert(sameTopology(await maskSave('raster base topology'),rootTopo),'base group removal preserves native source and other persisted metadata');
  console.log('RGB16_TOPOLOGY_GROUP_BASE actual visibility, duplicate and ungroup with persisted Undo PASS');

  const topologyRefused=async(phase,expected)=>{
   await waitFor('topology explicit refusal '+phase,async()=>equal(await contrastSample(),blankTopology)&&await run(phase=>{const c=window.__rgb16RecoveryCapture;return c.expectedErrors.includes(phase)&&document.querySelector('#statusText')?.textContent.includes('Clipped group preview requires supported native RGB16 sources');},phase),16000);
   assert(sameTopology(await maskSave(phase),expected),'topology exact persisted mutation '+phase);
   await run(()=>{window.__rgb16RecoveryCapture.expectedPhase=null;return true;});
  };
  const topologyPhase=phase=>run(phase=>{window.__rgb16RecoveryCapture.expectedPhase=phase;return true;},phase);
  const topoMove=structuredClone(rootTopo);
  const idx=topoMove.layers.findIndex(l=>l.id===topoBase.id);
  const [movedBase]=topoMove.layers.splice(idx,1);
  topoMove.layers.splice(topoMove.layers.findIndex(l=>l.id===topoChild.id)+1,0,movedBase);
  // Selection is established before the failing edit so only the edit's
  // actual render is expected to emit the diagnostic.
  await run(()=>{const r=[...document.querySelectorAll('.layer-row')].find(x=>x.querySelector('.layer-name')?.textContent==='Diagnostic base');r.click();return true;});
  await topologyWait('selected raster base before move',redRgba);
  await topologyPhase('topology-move');
  assert(await topologyLayerMenu('Diagnostic base','\u041f\u043e\u0434\u043d\u044f\u0442\u044c \u0441\u043b\u043e\u0439'),'actual move base above its clipped group');
  await topologyRefused('topology-move',topoMove);
  await topologyUndo('move',rootTopo);
  assert(await topologyHistory('#redoBtn','topology-move-redo'),'actual topology Redo');
  await topologyRefused('topology-move-redo',topoMove);
  await topologyUndo('move redo',rootTopo);

  await topologyPhase('topology-delete-base');
  assert(await topologyLayerMenu('Diagnostic base','\u0423\u0434\u0430\u043b\u0438\u0442\u044c'),'actual delete raster base');
  const deletedTopo=structuredClone(rootTopo);deletedTopo.layers=deletedTopo.layers.filter(l=>l.id!==topoBase.id);
  await topologyRefused('topology-delete-base',deletedTopo);
  await topologyUndo('base delete',rootTopo);

  // Dispatch DOM drag events through the real layer panel listeners; no
  // direct state or command calls and no claim of physical mouse dragging.
  const topologyDrag=(source,target)=>run((source,target)=>{
   const rows=[...document.querySelectorAll('.layer-row,.layer-group-row')];
   const from=rows.find(r=>r.querySelector('.layer-name')?.textContent.includes(source));
   const to=rows.find(r=>r.querySelector('.layer-group-name')?.textContent.includes(target));
   if(!from||!to||!from.draggable)return false;
   const dataTransfer=new DataTransfer();
   from.dispatchEvent(new DragEvent('dragstart',{bubbles:true,cancelable:true,dataTransfer}));
   to.dispatchEvent(new DragEvent('dragover',{bubbles:true,cancelable:true,dataTransfer}));
   const marked=to.classList.contains('drop-into');
   to.dispatchEvent(new DragEvent('drop',{bubbles:true,cancelable:true,dataTransfer}));
   from.dispatchEvent(new DragEvent('dragend',{bubbles:true,cancelable:true,dataTransfer}));
   return marked;
  },source,target);
  await topologyPhase('topology-reparent-base');
  assert(await topologyDrag('Diagnostic base','Topology other group'),'actual layer panel reparent base');
  const reparentedBase=structuredClone(rootTopo);
  const [rb]=reparentedBase.layers.splice(reparentedBase.layers.findIndex(l=>l.id===topoBase.id),1);
  rb.groupId=topoOtherGroup.id;reparentedBase.layers.push(rb);
  await topologyRefused('topology-reparent-base',reparentedBase);
  await topologyUndo('base reparent',rootTopo);
  await topologyPhase('topology-reparent-group');
  assert(await topologyDrag('Magnetic diagnostic group','Topology other group'),'actual layer panel reparent clipped group');
  const reparentedGroup=structuredClone(rootTopo);topologyGroup(reparentedGroup,topoClip.id).parentGroupId=topoOtherGroup.id;
  await topologyRefused('topology-reparent-group',reparentedGroup);
  await topologyUndo('group reparent',rootTopo);
  assert(equal(await run(start=>window.__rgb16RecoveryCapture.expectedErrors.slice(start),topologyErrors),['topology-move','topology-move-redo','topology-delete-base','topology-reparent-base','topology-reparent-group']),'exact topology render error phases');
  assert(await topologyGroupButton('Magnetic diagnostic group','.layer-group-remove'),'actual remove clipped group');
  await topologyWait('removed clipped folder exposes independent child',redRgba);
  const ungroupedTopo=structuredClone(rootTopo);ungroupedTopo.groups=ungroupedTopo.groups.filter(g=>g.id!==topoClip.id);topologyLayer(ungroupedTopo,topoChild.id).groupId=null;
  assert(sameTopology(await maskSave('removed clipped folder'),ungroupedTopo),'removing clipped folder keeps all native layer words and only changes membership');
  await topologyUndo('clipped group delete',rootTopo);
  console.log('RGB16_TOPOLOGY actual move, delete, reparent, explicit refusal, persisted Undo/Redo and group removal PASS');

  const invalidContrast=structuredClone(recoveredContrast);invalidContrast.name='Magnetic unavailable owner';invalidContrast.groups[0].visible=true;invalidContrast.groups[0].blendMode='pass-through';
  const magneticStart=await run(()=>{const c=window.__rgb16RecoveryCapture;c.expectedPhase='magnetic-unavailable';return c.expectedErrors.length;});
  assert(await run(project=>{const dt=new DataTransfer();dt.items.add(new File([JSON.stringify(project)],'magnetic-unavailable.zpe',{type:'application/json'}));const input=document.querySelector('#projectInput');input.files=dt.files;input.dispatchEvent(new Event('change',{bubbles:true}));return true;},invalidContrast),'actual unsupported contrast ZPE open');
  await waitFor('unavailable contrast owner explicit failure',async()=>equal(await contrastSample(),Array(4096).fill(0))&&await run(()=>document.querySelector('#documentTitle')?.textContent==='Magnetic unavailable owner'&&window.__rgb16RecoveryCapture.expectedErrors.includes('magnetic-unavailable')),16000);
  const unavailableContrast=await maskSave('magnetic unavailable baseline');
  await magnetic(false);
  const afterMagnetic=await maskSave('magnetic unavailable after cancel');
  assert(equal(afterMagnetic.layers,unavailableContrast.layers)&&equal(afterMagnetic.groups,unavailableContrast.groups)&&equal(await contrastSample(),Array(4096).fill(0)),'magnetic fallback preserves complete persisted state and unavailable frame');
  assert(equal(await run(start=>window.__rgb16RecoveryCapture.expectedErrors.slice(start),magneticStart),['magnetic-unavailable']),'exact magnetic unavailable error delta');
  console.log('RGB16_MAGNETIC actual contrast snapping and unavailable raw pointer fallback PASS');



 }finally{
  await run(()=>{const state=window.__rgb16RecoveryCapture;if(state){console.error=state.consoleError;URL.createObjectURL=state.url;HTMLAnchorElement.prototype.click=state.click;delete window.__rgb16RecoveryCapture;}return true;});
 }
}


// The native mask decoder is a real async boundary of the bundled renderer.
// Hold only the unique fixture image, then deliver its error after the actual
// project-open transaction has installed a different document. No sliced
// source, synthetic queue, or production test hook is used.
async function verifyDeferredClippedGroupFailure(client,{evaluate,waitFor,assert},currentOwner=false,consumerTools=false,blendingTools=false){
 const run=(fn,...args)=>evaluate(client,'('+fn.toString()+')(...'+JSON.stringify(args)+')');
 const red=Array.from({length:4},()=>[255,0,0,255]).flat();
 const marker=Array.from({length:4},()=>[13,47,83,255]).flat();
 const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 try{
 assert(await run(async (currentOwner,consumerTools,blendingTools)=>{
  const capture=window.__rgb16RecoveryCapture;
  const saved=capture.downloads.find(d=>d.name.toLowerCase().endsWith('.zpe'));
  if(!saved||capture.expectedPhase!==null)return false;
  const original=JSON.parse(await saved.blob.text());
  const old=JSON.parse(JSON.stringify(original)),next=JSON.parse(JSON.stringify(original));
  const group=old.groups.find(g=>g.name==='Recovery group'),nextGroup=next.groups.find(g=>g.name==='Recovery group');
  if(!group||!nextGroup)return false;
  const mask=document.createElement('canvas');mask.width=2;mask.height=2;
  const maskCtx=mask.getContext('2d');maskCtx.fillStyle=blendingTools?'rgb(207,203,199)':consumerTools?'rgb(223,219,211)':currentOwner?'rgb(239,233,229)':'rgb(251,249,247)';maskCtx.fillRect(0,0,2,2);
  const target=mask.toDataURL();
  old.name=blendingTools?'Recovery blending owner':consumerTools?'Recovery pixel consumer owner':'Recovery deferred owner';group.name=blendingTools?'Recovery blending group':consumerTools?'Recovery pixel consumer group':'Recovery deferred group';
  group.clipping=true;group.blendMode='source-over';if(currentOwner)group.visible=false;group.mask={enabled:true,dataUrl:target,density:1,feather:0,linked:true};
  next.name='Recovery next owner';nextGroup.name='Recovery next group';nextGroup.visible=false;
  const open=(project,name)=>{
   const dt=new DataTransfer();dt.items.add(new File([JSON.stringify(project)],name,{type:'application/json'}));
   const input=document.querySelector('#projectInput');input.files=dt.files;input.dispatchEvent(new Event('change',{bubbles:true}));
  };
  if(document.querySelector('#documentTitle')?.textContent===old.name||[...document.querySelectorAll('.layer-group-name')].some(n=>n.textContent==='↳ '+group.name))return false;
  const ctxProto=CanvasRenderingContext2D.prototype,clear=ctxProto.clearRect,NativeImage=window.Image;
  const src=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,'src');
  const status=document.querySelector('#statusText');
  if(!src?.set||!src.get||!status)return false;
  const sample=canvas=>Array.from(canvas.getContext('2d').getImageData(0,0,2,2).data);
  const gate={clear,NativeImage,next,open,ownerName:old.name,groupLabel:'↳ '+group.name,armed:!currentOwner,lastBuffer:null,buffer:null,image:null,stack:null,released:false,beforeNext:null,statuses:[],observer:null};
  capture.gate=gate;
  if(consumerTools){
   // Matching pixels can belong to the previous owner until the queued render publishes.
   const draw=ctxProto.drawImage;
   gate.ownerFramePublished=false;
   ctxProto.drawImage=function(...args){
    const result=draw.apply(this,args);
    if(this.canvas===document.querySelector("#editorCanvas")&&document.querySelector("#documentTitle")?.textContent===gate.ownerName&&String(new Error().stack).includes("drainRenderQueue"))gate.ownerFramePublished=true;
    return result;
   };
   gate.restoreOwnerFrameObserver=()=>{ctxProto.drawImage=draw;};
  }
  const readStatusRecords=records=>{for(const record of records)for(const node of record.addedNodes)gate.statuses.push(node.textContent);};
  gate.observer=new MutationObserver(readStatusRecords);gate.observer.observe(status,{childList:true});
  gate.flushStatus=()=>readStatusRecords(gate.observer.takeRecords());
  ctxProto.clearRect=function(...args){
   const stack=String(new Error().stack);
   if(gate.armed&&this.canvas.width===2&&this.canvas.height===2&&!this.canvas.isConnected&&stack.includes('renderDocument')&&stack.includes('drainRenderQueue')){
    gate.lastBuffer=this.canvas;
    if(gate.released&&!gate.beforeNext&&this.canvas===gate.buffer){
     gate.beforeNext={buffer:sample(this.canvas),visible:sample(document.querySelector('#editorCanvas')),status:status.textContent};
    }
   }
   return clear.apply(this,args);
  };
  function GatedImage(...args){
   const img=new NativeImage(...args);
   Object.defineProperty(img,'src',{configurable:true,get(){return src.get.call(this);},set(value){
    if(gate.armed&&value===target&&!gate.image){
     gate.image=this;gate.stack=String(new Error().stack);gate.buffer=gate.lastBuffer;return;
    }
    src.set.call(this,value);
   }});
   return img;
  }
  GatedImage.prototype=NativeImage.prototype;Object.setPrototypeOf(GatedImage,NativeImage);
  window.Image=GatedImage;
  open(old,consumerTools?'recovery-pixel-consumer-owner.zpe':'recovery-deferred-owner.zpe');return true;
 },currentOwner,consumerTools,blendingTools),'install unique mask decode gate and open owner through actual project input');
  if(currentOwner){
   await waitFor('hidden clipped group has valid red frame before reveal',()=>run(words=>{
    const g=window.__rgb16RecoveryCapture.gate,c=document.querySelector('#editorCanvas');
    const row=[...document.querySelectorAll('.layer-group-row')].find(r=>r.querySelector('.layer-group-name')?.textContent===window.__rgb16RecoveryCapture.gate.groupLabel);
    return document.querySelector('#documentTitle')?.textContent===window.__rgb16RecoveryCapture.gate.ownerName&&row?.classList.contains('group-hidden')&&(!g.restoreOwnerFrameObserver||g.ownerFramePublished)&&!g.image&&c.width===2&&c.height===2&&JSON.stringify(Array.from(c.getContext('2d').getImageData(0,0,2,2).data))===JSON.stringify(words);
   },red),16000);
   if(consumerTools)await verifyRgb16PixelConsumers(client,{evaluate,assert},'valid before pending');
   if(blendingTools)await verifyRgb16BlendingConsumer(client,{evaluate,waitFor,assert},'valid before pending',true);
   assert(await run(()=>{
    const g=window.__rgb16RecoveryCapture.gate;
    const row=[...document.querySelectorAll('.layer-group-row')].find(r=>r.querySelector('.layer-group-name')?.textContent===window.__rgb16RecoveryCapture.gate.groupLabel);
    const eye=row?.querySelector('.layer-group-eye');if(!row?.classList.contains('group-hidden')||!eye||eye.disabled)return false;
    g.armed=true;eye.click();return true;
   }),'reveal clipped group through actual group visibility control');
  }
  await waitFor('old owner reaches native prepareMask with render buffer',()=>run(()=>{
   const g=window.__rgb16RecoveryCapture.gate;
   return Boolean(g.image&&g.buffer&&g.stack.includes('getImage')&&g.stack.includes('prepareMask')&&
    document.querySelector('#documentTitle')?.textContent===window.__rgb16RecoveryCapture.gate.ownerName&&
    [...document.querySelectorAll('.layer-group-name')].some(n=>n.textContent===window.__rgb16RecoveryCapture.gate.groupLabel));
  }),16000);
  if(currentOwner){
   if(consumerTools)await verifyRgb16PixelConsumers(client,{evaluate,assert},'pending');
   if(blendingTools)await verifyRgb16BlendingConsumer(client,{evaluate,waitFor,assert},'pending');
   const marked=await run((words,blendingTools)=>{
    const capture=window.__rgb16RecoveryCapture,g=capture.gate;
    const visible=document.querySelector('#editorCanvas'),overlay=document.querySelector('#overlayCanvas');
    const row=[...document.querySelectorAll('.layer-group-row')].find(r=>r.querySelector('.layer-group-name')?.textContent===window.__rgb16RecoveryCapture.gate.groupLabel);
    if(!row||row.classList.contains('group-hidden')||!g.buffer||!g.image||g.released||overlay.width!==2||overlay.height!==2)return null;
    const sample=c=>Array.from(c.getContext('2d').getImageData(0,0,2,2).data);
    // Test-only sentinels in the scratch and overlay; leave the real visible frame intact.
    for(const c of [g.buffer,overlay]){const ctx=c.getContext('2d'),image=ctx.createImageData(2,2);image.data.set(words);ctx.putImageData(image,0,0);}
    const observed={scratch:sample(g.buffer),overlay:sample(overlay),visible:sample(visible)};
    if(blendingTools){const c=document.querySelector('.blending-canvas-preview canvas');if(!c)return null;const ctx=c.getContext('2d');ctx.fillStyle='#0d2f53';ctx.fillRect(0,0,c.width,c.height);observed.modal=Array.from(ctx.getImageData(0,0,1,1).data);}
    // A selected raster layer can redraw independent transform decorations on
    // pointerleave after the failure. Observe the actual renderer reset synchronously.
    if(blendingTools){
     g.overlayResets=[];
     for(const key of ['width','height']){
      const descriptor=Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype,key);
      Object.defineProperty(overlay,key,{configurable:true,get(){return descriptor.get.call(this);},set(value){
       const rendererReset=g.released&&String(new Error().stack).includes('drainRenderQueue');
       const before=rendererReset?sample(this):null;
       descriptor.set.call(this,value);
       if(rendererReset)g.overlayResets.push({key,before,after:sample(this)});
      }});
     }
     g.restoreOverlayObserver=()=>{delete overlay.width;delete overlay.height;};
    }
    g.errorLogStart=capture.expectedErrors.length;capture.expectedPhase='current-mask';g.released=true;g.image.dispatchEvent(new Event('error'));
    return observed;
   },marker,blendingTools);
   if(blendingTools)assert(equal(marked?.modal,[13,47,83,255]),'nonempty stale modal sentinel before actual error');
   assert(marked&&equal(marked.scratch,marker)&&equal(marked.overlay,marker)&&equal(marked.visible,red),'current owner must have nonempty scratch, overlay and real visible frame before failure');
   await waitFor('current mask failure clears all three surfaces',()=>run(()=>{
    const capture=window.__rgb16RecoveryCapture,g=capture.gate;
    const row=[...document.querySelectorAll('.layer-group-row')].find(r=>r.querySelector('.layer-group-name')?.textContent===window.__rgb16RecoveryCapture.gate.groupLabel);
    const zero=c=>c?.width===2&&c.height===2&&Array.from(c.getContext('2d').getImageData(0,0,2,2).data).every(v=>v===0);
    return document.querySelector('#documentTitle')?.textContent===window.__rgb16RecoveryCapture.gate.ownerName&&row&&!row.classList.contains('group-hidden')&&
     document.querySelector('#statusText')?.textContent.includes('Ошибка рендера: Clipped group preview requires supported native RGB16 sources')&&zero(g.buffer)&&zero(document.querySelector('#editorCanvas'))&&(g.overlayResets?g.overlayResets.length===2:zero(document.querySelector('#overlayCanvas')));
   }),16000);
   if(blendingTools){
    const reset=await run(()=>window.__rgb16RecoveryCapture.gate.overlayResets);
    const zeros=Array(16).fill(0);
    assert(equal(reset,[{key:'width',before:marker,after:zeros},{key:'height',before:zeros,after:zeros}]),'renderer synchronously clears all stale overlay pixels before independent decorations; actual='+JSON.stringify(reset));
    const redraw=await run(()=>{
     const overlay=document.querySelector('#overlayCanvas');
     const sample=()=>Array.from(overlay.getContext('2d').getImageData(0,0,2,2).data);
     overlay.dispatchEvent(new PointerEvent('pointerleave'));
     const first=sample();
     overlay.dispatchEvent(new PointerEvent('pointerleave'));
     return {first,second:sample()};
    });
    assert(redraw.first.some(v=>v!==0)&&!equal(redraw.first,marker)&&equal(redraw.first,redraw.second),'actual pointerleave redraws stable selected-layer decorations without stale overlay pixels');
   }
   const logged=await run(()=>{const capture=window.__rgb16RecoveryCapture,g=capture.gate;return capture.expectedErrors.slice(g.errorLogStart);});
   assert(equal(logged,['current-mask']),'actual current native mask error was logged for this fixture; actual='+JSON.stringify(logged));
   if(consumerTools)await verifyRgb16PixelConsumers(client,{evaluate,assert},'failed');
   if(blendingTools)await verifyRgb16BlendingConsumer(client,{evaluate,waitFor,assert},'failed');
   assert(await run(blendingTools=>{
    const capture=window.__rgb16RecoveryCapture;
    if(blendingTools){const cancel=document.querySelector('.blending-modal [data-cancel]');if(!cancel)return false;cancel.click();}
    const row=[...document.querySelectorAll('.layer-group-row')].find(r=>r.querySelector('.layer-group-name')?.textContent===window.__rgb16RecoveryCapture.gate.groupLabel);
    const eye=row?.querySelector('.layer-group-eye');if(!row||row.classList.contains('group-hidden')||!eye||eye.disabled)return false;
    capture.expectedPhase=null;eye.click();return true;
   },blendingTools),'hide failed group through actual visibility control without replacing owner');
   // Separate pixel/topology recovery from the status assertion for precise diagnostics.
   const recovered=await waitFor('same owner recovers correct red frame and retains clipping metadata',()=>run(words=>{
    const row=[...document.querySelectorAll('.layer-group-row')].find(r=>r.querySelector('.layer-group-name')?.textContent===window.__rgb16RecoveryCapture.gate.groupLabel);
    const c=document.querySelector('#editorCanvas');
    return document.querySelector('#documentTitle')?.textContent===window.__rgb16RecoveryCapture.gate.ownerName&&row?.classList.contains('group-hidden')&&
     c.width===2&&c.height===2&&JSON.stringify(Array.from(c.getContext('2d').getImageData(0,0,2,2).data))===JSON.stringify(words) ? {status:document.querySelector('#statusText')?.textContent} : null;
   },red),16000);
   if(consumerTools){
    assert(recovered.status==='Предпросмотр недоступен','successful render must preserve newer consumer status; actual='+JSON.stringify(recovered.status));
    await verifyRgb16PixelConsumers(client,{evaluate,assert},'valid after recovery');
    console.log('RGB16 pending and failed pixel consumers: eyedropper, wand, no History mutation, valid recovery and newer status PASS');
   }else if(blendingTools){
    await verifyRgb16BlendingConsumer(client,{evaluate,waitFor,assert},'valid after recovery',true);
    console.log('RGB16 blending modal: valid background, pending blank, failure clears stale modal pixels, valid recovery PASS');
    // Actual text draft rejection, stale reset and persisted-state cancellation regression.
    const saveTextSnapshot=async (label,layerCount=2)=>{
      const start=await run(()=>window.__rgb16RecoveryCapture.downloads.length);
      assert(await run(()=>{document.querySelector('[data-menu="file"]').click();const action=[...document.querySelectorAll('#menuPopover .menu-item')].find(x=>x.textContent.includes('\u0421\u043e\u0445\u0440\u0430\u043d\u0438\u0442\u044c \u043f\u0440\u043e\u0435\u043a\u0442'));if(!action||action.disabled)return false;action.click();return true;}),'actual ZPE save '+label);
      const project=await waitFor('fresh ZPE snapshot '+label,()=>run(async start=>{const items=window.__rgb16RecoveryCapture.downloads.slice(start).filter(d=>d.name.toLowerCase().endsWith('.zpe'));return items.length===1?JSON.parse(await items[0].blob.text()):null;},start),12000);
      assert(project.name==='Recovery blending owner'&&project.layers.length===layerCount&&project.groups.length===1&&project.groups[0].clipping===true&&!project.groups[0].visible,'native owner topology '+label);
      for(const [name,rgba] of [['Recovery base',[65535,0,0,65535]],['Recovery top',[0,65535,0,65535]]]){
       const l=project.layers.find(x=>x.name===name);
       assert(l?.highDepthSource&&equal([...deserializePixelBufferSource(l.highDepthSource).data],Array.from({length:4},()=>rgba).flat()),'persisted native words '+name+' '+label);
      }
      return {layers:project.layers,groups:project.groups};
     };
    // Real blending opacity draft: default style object is unsupported by native
    // clipped preview, but Apply must persist only opacity and retain RGB16.
    const blendBefore=await saveTextSnapshot('before blending apply');
    const blendErrorStart=await run(()=>window.__rgb16RecoveryCapture.expectedErrors.length);
    await verifyRgb16BlendingConsumer(client,{evaluate,waitFor,assert},'valid before opacity apply');
    assert(await run(()=>{const capture=window.__rgb16RecoveryCapture;const inputs=document.querySelectorAll('.blending-modal .blending-fields input[type="range"]');if(inputs.length!==2||inputs[0].value!=='100')return false;capture.expectedPhase='blending-opacity-draft';inputs[0].value='50';inputs[0].dispatchEvent(new Event('input',{bubbles:true}));return true;}),'actual blending opacity input');
    await waitFor('blending opacity draft explicit unsupported preview',()=>run(()=>{const cap=window.__rgb16RecoveryCapture;const c=document.querySelector('.blending-modal .blending-canvas-preview canvas'),v=document.querySelector('#editorCanvas');return c&&cap.expectedErrors.includes('blending-opacity-draft')&&[c,v].every(k=>k.getContext('2d').getImageData(0,0,k.width,k.height).data.every(x=>x===0));}),16000);
    assert(await run(()=>{const cap=window.__rgb16RecoveryCapture,b=document.querySelector('.blending-modal button[type="submit"]');if(!b||b.disabled)return false;cap.expectedPhase=null;b.click();return !document.querySelector('.blending-modal');}),'actual blending opacity apply');
    await waitFor('applied native opacity correct red frame',()=>run(()=>{const c=document.querySelector('#editorCanvas');return c.width===2&&c.height===2&&Array.from(c.getContext('2d').getImageData(0,0,2,2).data).join(',')===Array.from({length:4},()=>[255,0,0,128]).flat().join(',');}),16000);
    const blendAfter=await saveTextSnapshot('after blending apply');
    const blendExpected=structuredClone(blendBefore);
    const base=blendExpected.layers.find(l=>l.name==='Recovery base');
    assert(base&&base.opacity===1,'original base opacity');
    base.opacity=.5;
    assert(equal(blendAfter,blendExpected),'blending apply changes only persisted base opacity');
    assert(equal(await run(start=>window.__rgb16RecoveryCapture.expectedErrors.slice(start),blendErrorStart),['blending-opacity-draft']),'exact blending opacity error delta');
    assert(await run(()=>{const b=document.querySelector('#undoBtn');if(!b||b.disabled)return false;b.click();return true;}),'actual blending opacity undo');
    await waitFor('blending undo restores red',()=>run(words=>{const c=document.querySelector('#editorCanvas');return c.width===2&&c.height===2&&Array.from(c.getContext('2d').getImageData(0,0,2,2).data).join(',')===words.join(',');},red),16000);
    assert(equal(await saveTextSnapshot('after blending opacity undo'),blendBefore),'blending undo restores complete persisted state');
    console.log('RGB16_BLENDING_APPLY actual opacity draft, native Apply and persisted Undo PASS');

     const persistedBeforeText=await saveTextSnapshot('before text draft');
     const textErrorStart=await run(()=>window.__rgb16RecoveryCapture.expectedErrors.length);
     const beforeText=await run(()=>({history:document.querySelector('#historyList')?.textContent,layers:document.querySelector('#layersList')?.textContent}));
    assert(await run(()=>{const capture=window.__rgb16RecoveryCapture;capture.expectedPhase='text-draft-diagnostic';const b=document.querySelector('[data-tool="text"]');if(!b||b.disabled)return false;b.click();return b.classList.contains('active');}),'diagnostic activate real text tool');
    const point=await run(()=>{const c=document.querySelector('#overlayCanvas'),r=c.getBoundingClientRect();const x=r.left+r.width/4,y=r.top+r.height/4;return document.elementFromPoint(x,y)===c?{x,y}:null;});
    assert(point,'diagnostic actual text pointer target');
    for(const type of ['mousePressed','mouseReleased'])await client.send('Input.dispatchMouseEvent',{type,x:point.x,y:point.y,button:'left',buttons:type==='mousePressed'?1:0,clickCount:1});
    await waitFor('diagnostic actual text draft rejects mixed native sources',()=>run(()=>{
     const capture=window.__rgb16RecoveryCapture,c=document.querySelector('.text-modal .text-preview canvas'),v=document.querySelector('#editorCanvas');
     return c&&capture.expectedErrors.includes('text-draft-diagnostic')&&document.querySelector('#statusText')?.textContent.includes('Clipped group preview requires supported native RGB16 sources')&&[c,v].every(k=>k.getContext('2d').getImageData(0,0,k.width,k.height).data.every(x=>x===0));
    }),16000);
    assert(equal(await run(start=>window.__rgb16RecoveryCapture.expectedErrors.slice(start),textErrorStart),['text-draft-diagnostic']),'exact initial text error delta');
     console.log('TEXT_DRAFT_UNSUPPORTED actual modal and editor blank on unsupported mixed source PASS');
    const seeded=await run(()=>{
     const capture=window.__rgb16RecoveryCapture,c=document.querySelector('.text-modal .text-preview canvas'),field=document.querySelector('.text-modal textarea');
     if(!c||!field)return null;
     const ctx=c.getContext('2d');ctx.fillStyle='#0d2f53';ctx.fillRect(0,0,c.width,c.height);
     const words=Array.from(ctx.getImageData(0,0,1,1).data);
     capture.expectedPhase='text-draft-update';
     field.value+=' X';field.dispatchEvent(new Event('input',{bubbles:true}));
     return words;
    });
    assert(equal(seeded,[13,47,83,255]),'text draft update stale sentinel');
    await waitFor('actual text draft update clears stale modal pixels',()=>run(()=>{
     const capture=window.__rgb16RecoveryCapture,c=document.querySelector('.text-modal .text-preview canvas');
     return c&&capture.expectedErrors.includes('text-draft-update')&&c.getContext('2d').getImageData(0,0,c.width,c.height).data.every(x=>x===0);
    }),16000);
    assert(equal(await run(start=>window.__rgb16RecoveryCapture.expectedErrors.slice(start),textErrorStart),['text-draft-diagnostic','text-draft-update']),'exact text draft update error delta');
     console.log('TEXT_DRAFT_STALE actual input clears sentinel on unsupported source');
    assert(await run(()=>{const capture=window.__rgb16RecoveryCapture;capture.expectedPhase=null;const b=document.querySelector('.text-modal [data-cancel]');if(!b)return false;b.click();return !document.querySelector('.text-modal');}),'diagnostic actual text cancel');
    await waitFor('diagnostic cancel restores red native frame',()=>run(()=>{const c=document.querySelector('#editorCanvas');return c.width===2&&c.height===2&&Array.from(c.getContext('2d').getImageData(0,0,2,2).data).join(',')===Array.from({length:4},()=>[255,0,0,255]).flat().join(',');}),16000);
    const afterText=await run(()=>({history:document.querySelector('#historyList')?.textContent,layers:document.querySelector('#layersList')?.textContent}));
    assert(equal(beforeText,afterText),'diagnostic cancel preserves visible history/layers');
    const persistedAfterText=await saveTextSnapshot('after text cancel');
     assert(equal(persistedBeforeText,persistedAfterText),'actual cancel preserves complete saved layers and groups');
     console.log('TEXT_DRAFT_CANCEL actual cancel restores red, History, layers and persisted native state PASS');
     const applyStart=await run(()=>{const capture=window.__rgb16RecoveryCapture;capture.expectedPhase='text-apply-open';return capture.expectedErrors.length;});
     const applyPoint=await run(()=>{const c=document.querySelector('#overlayCanvas'),r=c.getBoundingClientRect();const x=r.left+r.width/4,y=r.top+r.height/4;return document.elementFromPoint(x,y)===c?{x,y}:null;});
     assert(applyPoint,'actual text apply pointer target');
     for(const type of ['mousePressed','mouseReleased'])await client.send('Input.dispatchMouseEvent',{type,x:applyPoint.x,y:applyPoint.y,button:'left',buttons:type==='mousePressed'?1:0,clickCount:1});
     await waitFor('actual text apply modal reaches unavailable preview',()=>run(()=>!!document.querySelector('.text-modal textarea')&&window.__rgb16RecoveryCapture.expectedErrors.includes('text-apply-open')),16000);
     assert(await run(()=>{const capture=window.__rgb16RecoveryCapture,field=document.querySelector('.text-modal textarea');capture.expectedPhase='text-apply-input';field.value='RGB16 apply control';field.dispatchEvent(new Event('input',{bubbles:true}));return true;}),'actual text apply input');
     await waitFor('actual updated text draft reaches unavailable preview',()=>run(()=>window.__rgb16RecoveryCapture.expectedErrors.includes('text-apply-input')),16000);
     assert(await run(()=>{const capture=window.__rgb16RecoveryCapture,b=document.querySelector('.text-modal button[type="submit"]');if(!b||b.disabled)return false;capture.expectedPhase='text-apply-commit';b.click();return true;}),'actual text submit');
     await waitFor('committed mixed source explicitly unavailable',()=>run(()=>{
      const capture=window.__rgb16RecoveryCapture,c=document.querySelector('#editorCanvas');
      return !document.querySelector('.text-modal')&&capture.expectedErrors.includes('text-apply-commit')&&document.querySelector('#statusText')?.textContent.includes('Clipped group preview requires supported native RGB16 sources')&&c.getContext('2d').getImageData(0,0,c.width,c.height).data.every(x=>x===0);
     }),16000);
     assert(equal(await run(start=>window.__rgb16RecoveryCapture.expectedErrors.slice(start),applyStart),['text-apply-open','text-apply-input','text-apply-commit']),'exact text apply error delta');
     const applied=await saveTextSnapshot('after text apply',3);
     const added=applied.layers.filter(l=>l.type==='text');
     assert(added.length===1&&added[0].text==='RGB16 apply control'&&!added[0].highDepthSource,'actual committed text remains editable and is not disguised as native');
     assert(equal(applied.layers.filter(l=>l.type!=='text'),persistedBeforeText.layers)&&equal(applied.groups,persistedBeforeText.groups),'text apply preserves original native layers and groups');
     assert(await run(()=>{const capture=window.__rgb16RecoveryCapture,b=document.querySelector('#undoBtn');if(!b||b.disabled)return false;capture.expectedPhase=null;b.click();return true;}),'actual undo text apply');
     await waitFor('actual undo restores valid red native frame',()=>run(words=>{const c=document.querySelector('#editorCanvas');return c.width===2&&c.height===2&&Array.from(c.getContext('2d').getImageData(0,0,2,2).data).join(',')===words.join(',');},red),16000);
     assert(equal(await saveTextSnapshot('after text apply undo'),persistedBeforeText),'undo restores original persisted native layers and groups');
     console.log('TEXT_DRAFT_APPLY actual commit reports unsupported preview, preserves native data and Undo restores persisted state PASS');

   }else{
    assert(recovered.status==='Предпросмотр восстановлен','same-owner successful render must replace only its stale error status; actual='+JSON.stringify(recovered.status));
    console.log('RGB16 current-owner deferred mask error clears scratch, visible and overlay; same-owner visibility recovery PASS');
   }
   return;
  }
  assert(await run(words=>{
   const g=window.__rgb16RecoveryCapture.gate;
   // Mark only the unpublished scratch surface, never the visible document.
   const ctx=g.buffer.getContext('2d'),image=ctx.createImageData(2,2);image.data.set(words);ctx.putImageData(image,0,0);
   g.open(g.next,'recovery-next-owner.zpe');return true;
  },marker),'replace old owner while native mask decode remains pending');
  await waitFor('next owner installed before old failure',()=>run(()=>{
   const g=window.__rgb16RecoveryCapture.gate;
   return !g.released&&document.querySelector('#documentTitle')?.textContent==='Recovery next owner'&&
    document.querySelector('#statusText')?.textContent==='Проект открыт'&&
    [...document.querySelectorAll('.layer-group-name')].some(n=>n.textContent==='Recovery next group');
  }),16000);
  const pending=await run(()=>{
   const g=window.__rgb16RecoveryCapture.gate,c=document.querySelector('#editorCanvas');
   const visible=Array.from(c.getContext('2d').getImageData(0,0,2,2).data);
   g.observer.takeRecords();g.statuses.length=0;g.released=true;
   // getImage resolves null, native mask preparation refuses the frame,
   // and the production renderDocument guard rejects the old request.
   g.image.dispatchEvent(new Event('error'));
   return visible;
  });
  assert(Array.isArray(pending)&&pending.length===16&&!equal(pending,marker),'partial scratch must not have reached the visible canvas');
  await waitFor('next owner renders correct red frame after old failure',()=>run(words=>{
   const c=document.querySelector('#editorCanvas'),g=window.__rgb16RecoveryCapture.gate;
   return Boolean(g.beforeNext)&&JSON.stringify(Array.from(c.getContext('2d').getImageData(0,0,2,2).data))===JSON.stringify(words);
  },red),16000);
  const observed=await run(()=>{
   const g=window.__rgb16RecoveryCapture.gate;g.flushStatus();
   return {beforeNext:g.beforeNext,status:document.querySelector('#statusText').textContent,statuses:g.statuses};
  });
  assert(equal(observed.beforeNext.buffer,marker),'superseded failure must not clear scratch before next render starts');
  assert(equal(observed.beforeNext.visible,pending),'superseded failure must not change pending owner visible pixels');
  assert(observed.beforeNext.status==='Проект открыт'&&observed.status==='Проект открыт'&&
   !observed.statuses.some(t=>t.includes('Ошибка рендера')||t.includes('Clipped group preview requires')),'superseded failure must not publish even a transient error status');
  console.log('RGB16 deferred native mask error after actual owner replacement: status, scratch, visible frame and next successful render PASS');
 }finally{
  await run(()=>{
   const capture=window.__rgb16RecoveryCapture,g=capture?.gate;if(!g)return true;
   g.restoreOwnerFrameObserver?.();g.restoreOverlayObserver?.();CanvasRenderingContext2D.prototype.clearRect=g.clear;window.Image=g.NativeImage;g.observer?.disconnect();
   if(g.image&&!g.released){g.released=true;g.image.dispatchEvent(new Event('error'));}
   capture.expectedPhase=null;delete capture.gate;return true;
  });
 }
}


// Real pointer events against the overlay, plus the production Selection menu
// as an independent observable of selection state. No direct calls to tools.
async function verifyRgb16PixelConsumers(client,{evaluate,assert},phase){
 const run=(fn,...args)=>evaluate(client,'('+fn.toString()+')(...'+JSON.stringify(args)+')');
 const available=phase.startsWith('valid'),sentinel='#285078';
 const snapshot=()=>run(()=>({
  title:document.querySelector('#documentTitle')?.textContent,
  history:document.querySelector('#historyList')?.textContent,
  layers:document.querySelector('#layersList')?.textContent,
  color:document.querySelector('#primaryColor')?.value,
  status:document.querySelector('#statusText')?.textContent,
  visible:Array.from(document.querySelector('#editorCanvas').getContext('2d').getImageData(0,0,2,2).data),
 }));
 const selection=async clear=>run(clear=>{
  const button=document.querySelector('[data-menu="select"]');
  if(!button||button.getAttribute('aria-expanded')==='true')return null;
  button.click();
  const action=[...document.querySelectorAll('#menuPopover .menu-item')].find(x=>x.textContent.includes('Снять выделение'));
  const enabled=action?!action.disabled:null;
  if(clear&&enabled)action.click();else button.click();
  return enabled;
 },clear);
 const click=async tool=>{
  assert(await run(tool=>{
   const button=document.querySelector('[data-tool="'+tool+'"]');
   if(!button||button.disabled)return false;
   button.click();return button.classList.contains('active');
  },tool),phase+' activate '+tool);
  for(const type of ['mousePressed','mouseReleased']){
   const p=await run(()=>{
    const c=document.querySelector('#overlayCanvas'),r=c.getBoundingClientRect();
    const x=r.left+r.width/4,y=r.top+r.height/4;
    return c.width===2&&c.height===2&&r.width>0&&r.height>0&&document.elementFromPoint(x,y)===c?{x,y}:null;
   });
   assert(p,phase+' real overlay hit target '+tool);
   await client.send('Input.dispatchMouseEvent',{type,x:p.x,y:p.y,button:'left',buttons:type==='mousePressed'?1:0,clickCount:1});
  }
 };
 assert(await selection(false)===false,phase+' begins without selection');
 assert(await run(value=>{const input=document.querySelector('#primaryColor');if(!input)return false;input.value=value;return input.value===value;},sentinel),phase+' distinct test color');
 const before=await snapshot(),expected=Array.from({length:4},()=>phase==='failed'?[0,0,0,0]:[255,0,0,255]).flat();
 assert(before.title==='Recovery pixel consumer owner'&&JSON.stringify(before.visible)===JSON.stringify(expected),phase+' exact visible control');
 await click('eyedropper');
 const picked=await snapshot();
 assert(picked.color===(available?'#ff0000':sentinel)&&picked.status===(available?'Цвет: #ff0000':'Предпросмотр недоступен'),phase+' eyedropper color/status '+JSON.stringify(picked));
 await click('wand');
 const selected=await snapshot();
 assert(selected.status===(available?'Волшебная палочка: выделено 4 px':'Предпросмотр недоступен'),phase+' wand status '+JSON.stringify(selected));
 assert(await selection(available)===available,phase+' actual selection availability');
 assert(await selection(false)===false,phase+' no selection left behind');
 for(const observed of [picked,selected]){
  assert(observed.title===before.title&&observed.history===before.history&&observed.layers===before.layers&&JSON.stringify(observed.visible)===JSON.stringify(before.visible),phase+' consumer must not mutate document/history/frame');
 }
}

// Actual layer context menu and production blending preview canvas.
async function verifyRgb16BlendingConsumer(client,{evaluate,waitFor,assert},phase,close=false){
 const run=(fn,...args)=>evaluate(client,'('+fn.toString()+')(...'+JSON.stringify(args)+')');
 const available=phase.startsWith('valid');
 if(phase!=='failed')assert(await run(()=>{
  const row=[...document.querySelectorAll('.layer-row')].find(x=>x.textContent.includes('Recovery base'));
  if(!row)return false;
  row.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,clientX:30,clientY:30}));
  const action=[...document.querySelectorAll('#menuPopover .menu-item')].find(x=>x.textContent.includes('\u041f\u0430\u0440\u0430\u043c\u0435\u0442\u0440\u044b \u043d\u0430\u043b\u043e\u0436\u0435\u043d\u0438\u044f'));
  if(!action||action.disabled)return false;action.click();return true;
 }),phase+' actual blending context menu');
 await waitFor(phase+' actual blending preview pixels',()=>run(available=>{
  const c=document.querySelector('.blending-modal .blending-canvas-preview canvas');
  if(document.querySelector('#documentTitle')?.textContent!=='Recovery blending owner'||!c||c.width<2||c.height<2)return false;
  const ctx=c.getContext('2d'),pixels=ctx.getImageData(0,0,c.width,c.height).data;
  if(!available)return pixels.every(v=>v===0);
  const center=ctx.getImageData(Math.floor(c.width/2),Math.floor(c.height/2),1,1).data;
  return center[0]===255&&center[1]===0&&center[2]===0&&center[3]===255;
 },available),12000);
 if(close)assert(await run(()=>{const cancel=document.querySelector('.blending-modal [data-cancel]');if(!cancel)return false;cancel.click();return !document.querySelector('.blending-modal');}),phase+' actual blending cancel');
}
