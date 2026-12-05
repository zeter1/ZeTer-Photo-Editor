import { createPixelBuffer, deserializePixelBufferSource } from '../src/core/pixel-buffer.js';
import { encodePsd, decodePsd } from '../src/formats/psd.js';
import { referenceNonSeparable } from './rgb16-non-separable-oracle.mjs';

// Live Chromium file://, actual UI import, blend control, History, save and export.
// The synthetic fixture has native words not representable by an 8-bit expansion.
export async function verifyRgb16GroupModesUi(client, ports) {
  await verifyGroupModesUi(client,ports,false);
  await verifyGroupModesUi(client,ports,true);
  await verifyGroupModesUi(client,ports,'contrast');
  await verifyGroupModesUi(client,ports,'remaining');
  await verifyGroupModesUi(client,ports,'dodge-burn');
  await verifyGroupModesUi(client,ports,'burn-dodge');
  await verifyGroupModesUi(client,ports,'normal-only');
  await verifyGroupModesUi(client,ports,'nested-normal');
  await verifyGroupModesUi(client,ports,'nested-screen');
  await verifyGroupModesUi(client,ports,'nested-multiply');
  await verifyGroupModesUi(client,ports,'nested-overlay');
  await verifyGroupModesUi(client,ports,'nested-hard-light');
  await verifyGroupModesUi(client,ports,'nested-darken');
  await verifyGroupModesUi(client,ports,'nested-lighten');
  await verifyGroupModesUi(client,ports,'nested-difference');
  await verifyGroupModesUi(client,ports,'nested-exclusion');
  await verifyGroupModesUi(client,ports,'nested-soft-light');
  await verifyGroupModesUi(client,ports,'nested-inner-soft-light');
  await verifyGroupModesUi(client,ports,'nested-dodge-burn');
  await verifyGroupModesUi(client,ports,'nested-burn-dodge');
  for(const mode of ['nested-color-hue','nested-hue-color','nested-saturation-luminosity','nested-luminosity-saturation'])await verifyGroupModesUi(client,ports,mode);
}
async function verifyGroupModesUi(client, {evaluate,waitFor,assert}, separable) {
  const nonsepPair={
    'nested-color-hue':['color','hue'], 'nested-hue-color':['hue','color'],
    'nested-saturation-luminosity':['saturation','luminosity'], 'nested-luminosity-saturation':['luminosity','saturation'],
  }[separable];
  const nestedContrast=Boolean(nonsepPair)||['nested-overlay','nested-hard-light','nested-darken','nested-lighten','nested-difference','nested-exclusion','nested-soft-light','nested-inner-soft-light','nested-dodge-burn','nested-burn-dodge'].includes(separable);
  const nested=nestedContrast||['nested-normal','nested-screen','nested-multiply'].includes(separable);
  const innerMode=nonsepPair?nonsepPair[1]:separable==='nested-overlay'?'hard-light':separable==='nested-hard-light'?'overlay':separable==='nested-darken'?'lighten':separable==='nested-lighten'?'darken':separable==='nested-difference'?'exclusion':separable==='nested-exclusion'?'difference':separable==='nested-soft-light'?'overlay':separable==='nested-inner-soft-light'?'soft-light':separable==='nested-dodge-burn'?'color-burn':separable==='nested-burn-dodge'?'color-dodge':'source-over';
  const outerContrast=nonsepPair?nonsepPair[0]:separable==='nested-overlay'?'overlay':separable==='nested-darken'?'darken':separable==='nested-lighten'?'lighten':separable==='nested-difference'?'difference':separable==='nested-exclusion'?'exclusion':separable==='nested-soft-light'?'soft-light':separable==='nested-inner-soft-light'?'overlay':separable==='nested-dodge-burn'?'color-dodge':separable==='nested-burn-dodge'?'color-burn':'hard-light';
  const soft=separable==='nested-soft-light'||separable==='nested-inner-soft-light';
  const dodge=separable==='nested-dodge-burn'||separable==='nested-burn-dodge';
  const bottom=nonsepPair?[0,65535,65534,65535]:dodge?[1,65534,32768,65535]:soft?[16383,16384,16385,65535]:nestedContrast?[18000,45000,27000,65535]:[1000,2000,3000,65535];
  const top=nonsepPair?[65535,1,32769,65535]:dodge?[65534,1,32767,65535]:soft?[65534,32767,32769,65535]:nestedContrast?[50000,10000,50001,65535]:[50000,10000,30000,65535];
  const outer=nonsepPair?[32767,1,65534,65535]:dodge?[0,65535,18001,65535]:soft?[16385,32768,65534,65535]:nestedContrast?[10000,42000,33000,65535]:[10000,20000,30000,65535];
  // Independent word-domain opaque reference, with a round at each group boundary.
  const blend=(b,t,m)=>{
    if(m==='source-over')return t;
    if(m==='darken')return Math.min(b,t);
    if(m==='lighten')return Math.max(b,t);
    if(m==='difference')return Math.abs(b-t);
    if(m==='exclusion')return b+t-2*b*t/65535;
    if(m==='soft-light'){
      const M=65535;
      if(2*t<=M)return b*b/M+2*t*b*(M-b)/(M*M);
      const D=4*b<=M?16*b**3/(M*M)-12*b*b/M+4*b:Math.sqrt(b*M);
      return b+(2*t/M-1)*(D-b);
    }
    if(m==='color-dodge')return b===0?0:t===65535?65535:Math.min(65535,b*65535/(65535-t));
    if(m==='color-burn')return b===65535?65535:t===0?0:Math.max(0,65535-(65535-b)*65535/t);
    const pivot=m==='overlay'?b:t;
    return pivot<32768?2*b*t/65535:65535-2*(65535-b)*(65535-t)/65535;
  };
  const over=(b,t,m,opacity)=>{
    const mixed=['color','hue','saturation','luminosity'].includes(m)?referenceNonSeparable(b,t,m):b.slice(0,3).map((v,i)=>blend(v,t[i],m));
    return b.slice(0,3).map((v,i)=>Math.round(v+opacity*(mixed[i]-v))).concat(65535);
  };
  const contrastWords=(outerMode,outerOpacity=.5,childMode=innerMode,childOpacity=.75)=>
    over(outer,over(bottom,top,childMode,childOpacity),outerMode,outerOpacity);
  const display=words=>words.map(v=>Math.round(v/257));
  const normalOnly=separable==='normal-only'||separable==='nested-normal';
  const dodgeBurn=[['color-dodge',[102,85,166,255]],['color-burn',[20,39,59,255]]];
  const modes=nestedContrast?[[innerMode,display(contrastWords(innerMode))],[outerContrast,display(contrastWords(outerContrast))]]:separable==='nested-multiply'?[['screen',[121,91,148,255]],['multiply',[34,45,85,255]]]:normalOnly?[['multiply',[34,45,85,255]],['source-over',[117,58,117,255]]]:separable==='dodge-burn'?dodgeBurn:separable==='burn-dodge'?[...dodgeBurn].reverse():separable==='remaining'?[['darken',[39,58,117,255]],['lighten',[117,78,117,255]],['difference',[97,58,58,255]],['exclusion',[106,85,122,255]],['soft-light',[55,59,114,255]]]:separable==='contrast'?[['overlay',[49,51,112,255]],['hard-light',[96,51,112,255]]]:separable?[['multiply',[34,45,85,255]],['screen',[121,91,148,255]]]:[['color',[105,46,105,255]],['hue',[80,60,99,255]],['saturation',[23,82,140,255]],['luminosity',[51,90,129,255]]];
  const [previousMode,previousPreview]=modes.at(-2),[finalMode,finalPreview]=modes.at(-1);
  const run=fn=>evaluate(client,'('+fn.toString()+')()');
  const pixels=words=>createPixelBuffer({width:2,height:2,model:'rgb',channels:4,bitsPerChannel:16,colorSpace:'srgb',data:Uint16Array.from(Array.from({length:4},()=>words).flat())});
  const fixture=encodePsd({width:2,height:2,bitsPerChannel:16,colorMode:3,
    groups:[{key:'g',name:'RGB16 group modes',blendMode:'source-over',opacity:128/255,visible:true},
      ...(nested?[{key:'h',parentKey:'g',name:'RGB16 inner folder',blendMode:'source-over',opacity:1,visible:true}]:[])],
    layers:[{groupKey:nested?'h':'g',name:'RGB16 Group Modes top',x:0,y:0,width:2,height:2,pixelBuffer:pixels(top),blendMode:'source-over',opacity:1,visible:true},
      {groupKey:'g',name:'RGB16 Group Modes base',x:0,y:0,width:2,height:2,pixelBuffer:pixels(bottom),blendMode:'source-over',opacity:1,visible:true},
      {name:'RGB16 Group Modes outer',x:0,y:0,width:2,height:2,pixelBuffer:pixels(outer),blendMode:'source-over',opacity:1,visible:true}],
    compositePixelBuffer:pixels(top)});
  assert(await evaluate(client,`(() => {
    const bytes=Uint8Array.from(atob(${JSON.stringify(Buffer.from(fixture).toString('base64'))}),c=>c.charCodeAt(0));
    const t=new DataTransfer();t.items.add(new File([bytes],'rgb16-group-modes-oracle.psd',{type:'image/vnd.adobe.photoshop'}));
    const input=document.querySelector('#fileInput');input.files=t.files;
    window.confirm=()=>true;input.dispatchEvent(new Event('change',{bubbles:true}));return true;
  })()`),'RGB16 native fixture dispatched');
  await waitFor('RGB16 Group Modes native import',()=>evaluate(client,`document.querySelector('#statusText')?.textContent?.startsWith('PSD/PSB импортирован') && [...document.querySelectorAll('.layer-row')].some(r=>r.textContent.includes('RGB16 Group Modes top')) && document.querySelector('#editorCanvas').width===2`),16000);
  const selectTop=()=>run(()=>{
    const row=[...document.querySelectorAll('.layer-row')].find(x=>x.textContent.includes('RGB16 Group Modes top'));
    if(!row)return false;row.click();return true;
  });
  const value=(groupName='RGB16 group modes')=>evaluate(client,`[...document.querySelectorAll('.layer-group-name')].find(x=>x.textContent.includes(${JSON.stringify(groupName)}))?.title || ''`);
  const preview=async(want,exact=false)=>{
    const actual=await evaluate(client,"Array.from(document.querySelector('#editorCanvas').getContext('2d').getImageData(0,0,1,1).data)");
    return actual?.length===4&&want.every((v,i)=>Math.abs(v-actual[i])<=(exact?0:2));
  };
  const normalPreview=nestedContrast?display(over(outer,top,'source-over',128/255)):[117,58,117,255];
  await waitFor('RGB16 group Normal preview',async()=> (await value()).includes('source-over')&&await preview(normalPreview),12000);
  function setGroupMode(mode,groupName='RGB16 group modes',opacity=50){
    const row=[...document.querySelectorAll('.layer-group-row')].find(x=>x.textContent.includes(groupName));
    if(!row)return false;
    row.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,clientX:30,clientY:30}));
    const action=[...document.querySelectorAll('#menuPopover .menu-item')].find(x=>x.textContent.includes('Параметры группы'));
    if(!action||action.disabled)return false;action.click();
    const form=document.querySelector('.modal[aria-label="Параметры группы"]');
    const select=form?.elements?.blendMode;
    if(!select||![...select.options].some(o=>o.value===mode))return false;
    select.value=mode;form.elements.opacity.value=String(opacity);form.requestSubmit();return true;
  }
  if(nestedContrast){
    const innerName='RGB16 inner folder';
    const innerPreview=display(contrastWords('source-over',128/255));
    assert(await evaluate(client,'('+setGroupMode.toString()+')('+JSON.stringify(innerMode)+','+JSON.stringify(innerName)+',75)'),'actual inner group Properties '+innerMode);
    await waitFor('RGB16 inner group '+innerMode,async()=> (await value(innerName)).includes(innerMode)&&await preview(innerPreview,Boolean(nonsepPair)),12000);
    await evaluate(client,"document.querySelector('#undoBtn').click()");
    await waitFor('RGB16 inner group Undo',async()=> (await value(innerName)).includes('source-over')&&await preview(normalPreview),12000);
    await evaluate(client,"document.querySelector('#redoBtn').click()");
    await waitFor('RGB16 inner group Redo',async()=> (await value(innerName)).includes(innerMode)&&await preview(innerPreview,Boolean(nonsepPair)),12000);
  }
  for(const [mode,expected] of modes){
    assert(await evaluate(client,'('+setGroupMode.toString()+')('+JSON.stringify(mode)+')'),'actual group Properties '+mode);
    await waitFor('RGB16 group '+mode,async()=> (await value()).includes(mode)&&await preview(expected,Boolean(nonsepPair)),12000);
  }
  await evaluate(client,"document.querySelector('#undoBtn').click()");
  await waitFor('RGB16 group Undo',async()=> (await value()).includes(previousMode)&&await preview(previousPreview,Boolean(nonsepPair)),12000);
  await evaluate(client,"document.querySelector('#redoBtn').click()");
  await waitFor('RGB16 group Redo',async()=> (await value()).includes(finalMode)&&await preview(finalPreview,Boolean(nonsepPair)),12000);
  assert(await run(()=>{
    const state={downloads:[],urls:new Map(),url:URL.createObjectURL,click:HTMLAnchorElement.prototype.click};
    window.__rgb16GroupModesCapture=state;
    URL.createObjectURL=function(blob,...args){const url=state.url.call(URL,blob,...args);if(blob instanceof Blob)state.urls.set(url,blob);return url;};
    HTMLAnchorElement.prototype.click=function(...args){
      const blob=state.urls.get(this.href);
      if(blob&&this.download)state.downloads.push({blob,name:this.download});
      return state.click.apply(this,args);
    };return true;
  }),'capture actual downloads');
  try {
    const save=()=>run(()=>{
      document.querySelector('[data-menu="file"]').click();
      const action=[...document.querySelectorAll('#menuPopover .menu-item')].find(x=>x.textContent.includes('Сохранить проект'));
      if(!action||action.disabled)return false;action.click();return true;
    });
    const saved=async()=>run(async()=>{
      const item=window.__rgb16GroupModesCapture.downloads.filter(d=>/\.zpe$/i.test(d.name)).at(-1);
      return item?JSON.parse(await item.blob.text()):null;
    });
    assert(await save(),'save RGB16 .zpe through File menu');
    await waitFor('RGB16 saved .zpe',async()=>Boolean(await saved()),12000);
    const project=await saved();
    const group=project.groups.find(g=>g.name==='RGB16 group modes');
    assert(group?.blendMode===finalMode&&Math.abs(group.opacity-.5)<1e-6,'saved native group opacity');
    assert(project.layers.filter(l=>l.groupId===group.id).length===(nested?1:2),'saved group membership');
    if(nested){const inner=project.groups.find(g=>g.name==='RGB16 inner folder');assert(inner?.parentGroupId===group.id&&inner.blendMode===innerMode&&Math.abs(inner.opacity-(nestedContrast?.75:1))<1e-6&&project.layers.find(l=>l.name==='RGB16 Group Modes top')?.groupId===inner.id,'saved nested hierarchy, mode and opacity');}
    for(const [name,expected,blendMode] of [['RGB16 Group Modes top',top,'source-over'],['RGB16 Group Modes base',bottom,'source-over']]){
      const l=project.layers.find(x=>x.name===name);
      assert(l?.blendMode===blendMode&&l.highDepthSource?.bitsPerChannel===16,'saved '+name+' mode and depth');
      const data=deserializePixelBufferSource(l.highDepthSource).data;
      assert(JSON.stringify([...data.slice(0,4)])===JSON.stringify(expected),'saved '+name+' exact native words');
    }
    assert(await run(()=>{
      const item=window.__rgb16GroupModesCapture.downloads.filter(d=>/\.zpe$/i.test(d.name)).at(-1);
      if(!item)return false;const t=new DataTransfer();t.items.add(new File([item.blob],'rgb16-group-modes-reopened.zpe',{type:'application/json'}));
      const input=document.querySelector('#projectInput');input.files=t.files;input.dispatchEvent(new Event('change',{bubbles:true}));return true;
    }),'reopen saved .zpe');
    await waitFor('RGB16 reopened .zpe',async()=>await evaluate(client,"document.querySelector('#statusText')?.textContent==='Проект открыт'")&&await preview(finalPreview,Boolean(nonsepPair)),16000);
    assert(await selectTop(),'select reopened top');
    await waitFor('RGB16 reopened final mode',async()=>(await value()).includes(finalMode)&&(!nestedContrast||(await value('RGB16 inner folder')).includes(innerMode)),12000);
    for(const [format,version] of [['psd',1],['psb',2]]){
      assert(await evaluate(client,`(() => {
        document.querySelector('#exportQuickBtn').click();
        const modal=document.querySelector('form.modal');const field=modal?.elements?.format;
        if(!field)return false;field.value=${JSON.stringify(format==='psd'?'image/vnd.adobe.photoshop':'psb')};modal.requestSubmit();return true;
      })()`),format+' actual Export modal');
      const download=()=>evaluate(client,`(async()=>{
        const item=window.__rgb16GroupModesCapture.downloads.filter(d=>d.name.toLowerCase().endsWith('.'+${JSON.stringify(format)})).at(-1);
        if(!item)return null;const bytes=new Uint8Array(await item.blob.arrayBuffer());
        return {name:item.name,encoded:btoa(String.fromCharCode(...bytes))};
      })()`);
      await waitFor(format+' native RGB16 binary',async()=>Boolean(await download()),16000);
      const exported=await download();
      const bytes=Uint8Array.from(Buffer.from(exported.encoded,'base64'));
      const parsed=await decodePsd(bytes,{maxPixels:64,maxLayers:8});
      assert(parsed.version===version&&parsed.bitsPerChannel===16&&parsed.layers.length===3,format+' native layered structure');
      const parsedOuter=parsed.groups.find(g=>g.name==='RGB16 group modes');
      assert(parsedOuter?.blendMode===finalMode&&Math.abs(parsedOuter.opacity-128/255)<1e-9,format+' editable group mode and encoded opacity');
      if(nested){const inner=parsed.groups.find(g=>g.name==='RGB16 inner folder');assert(inner?.parentKey===parsedOuter.key&&inner.blendMode===innerMode&&Math.abs(inner.opacity-(nestedContrast?191/255:1))<1e-9,format+' editable nested hierarchy, mode and opacity');}
      const words=new DataView(bytes.buffer,bytes.byteOffset+bytes.byteLength-34,34);
      // PSB is exported after PSD reimport: folder opacity is now the PSD byte 128/255.
      const expected=[0,...(nestedContrast?contrastWords(finalMode,version===1?.5:128/255,innerMode,version===1?.75:191/255):separable==='nested-multiply'?[...outer.slice(0,3).map((v,i)=>Math.round(v+(version===1?.5:128/255)*(v*top[i]/65535-v))),65535]:normalOnly?(version===1?[30000,15000,30000,65535]:[30078,14980,30000,65535]):separable==='dodge-burn'?(version===1?[5000,10000,15000,65535]:[4980,9961,14941,65535]):separable==='burn-dodge'?(version===1?[26093,21801,42664,65535]:[26156,21808,42713,65535]):separable==='remaining'?(version===1?[14053,15172,29313,65535]:[14069,15153,29310,65535]):separable==='contrast'?(version===1?[24603,13052,28733,65535]:[24660,13025,28728,65535]):separable?(version===1?[31185,23474,38133,65535]:[31268,23488,38165,65535]):(version===1?[13050,23050,33050,65535]:[13062,23062,33062,65535])).flatMap(v=>[v,v,v,v])];
      assert(expected.every((v,i)=>words.getUint16(i*2,false)===v),format+' exact raw composite plane words');
      for(const [name,expectedWords,blend] of [['RGB16 Group Modes top',top,'source-over'],['RGB16 Group Modes base',bottom,'source-over']]){
        const layer=parsed.layers.find(l=>l.name===name);
        assert(layer?.blendMode===blend&&JSON.stringify([...layer.pixelBuffer.data.slice(0,4)])===JSON.stringify(expectedWords),format+' editable '+name+' exact native words');
      }
      assert(await evaluate(client,`(() => {
        const item=window.__rgb16GroupModesCapture.downloads.filter(d=>d.name.toLowerCase().endsWith('.'+${JSON.stringify(format)})).at(-1);
        if(!item)return false;const t=new DataTransfer();t.items.add(new File([item.blob],'rgb16-group-modes-roundtrip.'+${JSON.stringify(format)},{type:'application/octet-stream'}));
        const input=document.querySelector('#fileInput');input.files=t.files;input.dispatchEvent(new Event('change',{bubbles:true}));return true;
      })()`),format+' reimport native export');
      await waitFor(format+' native reimport preview',async()=>await evaluate(client,"document.querySelector('#statusText')?.textContent?.startsWith('PSD/PSB импортирован')")&&await preview(nonsepPair?display(contrastWords(finalMode,128/255,innerMode,191/255)):finalPreview,Boolean(nonsepPair)),16000);
      assert(await selectTop(),format+' select reimported top');
      await waitFor(format+' reimported editable final mode',async()=>(await value()).includes(finalMode)&&(!nestedContrast||(await value('RGB16 inner folder')).includes(innerMode)),12000);
      console.log(format.toUpperCase()+' RGB16 '+(nested?'Nested '+finalMode:'Group Modes')+' exact merged and editable native words, UI import/export, History, ZPE PASS');
    }
  } finally {
    await run(()=>{const state=window.__rgb16GroupModesCapture;if(state){URL.createObjectURL=state.url;HTMLAnchorElement.prototype.click=state.click;delete window.__rgb16GroupModesCapture;}return true;});
  }
}
