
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
    return document.querySelector('#documentTitle')?.textContent===window.__rgb16RecoveryCapture.gate.ownerName&&row?.classList.contains('group-hidden')&&!g.image&&c.width===2&&c.height===2&&JSON.stringify(Array.from(c.getContext('2d').getImageData(0,0,2,2).data))===JSON.stringify(words);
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
   g.restoreOverlayObserver?.();CanvasRenderingContext2D.prototype.clearRect=g.clear;window.Image=g.NativeImage;g.observer?.disconnect();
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
