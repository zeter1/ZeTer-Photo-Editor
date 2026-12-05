import { createPixelBuffer, deserializePixelBufferSource } from '../src/core/pixel-buffer.js';
import { encodePsd, decodePsd } from '../src/formats/psd.js';
import { referenceNonSeparable } from './rgb16-non-separable-oracle.mjs';

// Live Chromium file://, actual UI import, blend control, History, save and export.
// The synthetic fixture has native words not representable by an 8-bit expansion.
export async function verifyRgb16NestedRasterBlendUi(client,ports){
  await verifyLevel(client,ports,'h','color-dodge','multiply');
  await verifyLevel(client,ports,'g','source-over','color');
}
async function verifyLevel(client,{evaluate,waitFor,assert},level,outerMode,finalMode){
  const run=fn=>evaluate(client,'('+fn.toString()+')()');
  const pixels=words=>createPixelBuffer({width:2,height:2,model:'rgb',channels:4,bitsPerChannel:16,colorSpace:'srgb',data:Uint16Array.from(Array.from({length:4},()=>words).flat())});
  const root=[1000,2000,3000,65535],outer=[20000,30000,40000,65535];
  const bottom=[32768,20000,10000,65535],top=[32768,40000,60000,65535];
  const expected=mode=>{
    const inner=mode==='color'?referenceNonSeparable(bottom,top,mode).map(Math.round):mode==='multiply'?bottom.slice(0,3).map((v,i)=>Math.round(v*top[i]/65535)):top.slice(0,3);
    const result=outerMode==='color-dodge'?root.slice(0,3).map((v,i)=>Math.round(v===0?0:inner[i]===65535?65535:Math.min(65535,v*65535/(65535-inner[i])))):inner;
    return [...result,65535];
  };
  const display=mode=>expected(mode).map(v=>Math.round(v/257));
  const raster=(name,words,groupKey)=>({name,groupKey,x:0,y:0,width:2,height:2,pixelBuffer:pixels(words),blendMode:'source-over',opacity:1,visible:true});
  const fixture=encodePsd({width:2,height:2,bitsPerChannel:16,colorMode:3,
    groups:[{key:'g',name:'Raster outer group',blendMode:outerMode,opacity:1,visible:true},{key:'h',name:'Raster inner group',parentKey:'g',blendMode:'source-over',opacity:1,visible:true}],
    layers:[raster('RGB16 Color top',top,level),raster('RGB16 Color base',bottom,'h'),raster('RGB16 outer base',outer,'g'),raster('RGB16 root',root,null)],
    compositePixelBuffer:pixels(expected('source-over'))});
  assert(await evaluate(client,`(() => {
    const bytes=Uint8Array.from(atob(${JSON.stringify(Buffer.from(fixture).toString('base64'))}),c=>c.charCodeAt(0));
    const t=new DataTransfer();t.items.add(new File([bytes],'rgb16-nested-raster-oracle.psd',{type:'image/vnd.adobe.photoshop'}));
    const input=document.querySelector('#fileInput');input.files=t.files;
    window.confirm=()=>true;input.dispatchEvent(new Event('change',{bubbles:true}));return true;
  })()`),'RGB16 native fixture dispatched');
  await waitFor('RGB16 Color native import',()=>evaluate(client,`document.querySelector('#statusText')?.textContent?.startsWith('PSD/PSB импортирован') && document.querySelectorAll('.layer-row').length===4 && document.querySelector('#editorCanvas').width===2`),16000);
  const selectTop=()=>run(()=>{
    const row=[...document.querySelectorAll('.layer-row')].find(x=>x.textContent.includes('RGB16 Color top'));
    if(!row)return false;row.click();return true;
  });
  const value=()=>evaluate(client,"document.querySelector('#blendMode')?.value");
  const preview=async (want,exact=true)=>{
    const actual=await evaluate(client,"Array.from(document.querySelector('#editorCanvas').getContext('2d').getImageData(0,0,1,1).data)");
    return actual?.length===4&&want.every((v,i)=>Math.abs(v-actual[i])<=(exact?0:2));
  };
  assert(await selectTop(),'select native top layer');
  await waitFor('RGB16 Normal preview',async()=>await value()==='source-over'&&await preview(display('source-over'),outerMode==='color-dodge'),12000);
  for(const mode of [finalMode==='multiply'?'color':'multiply',finalMode]){
    assert(await evaluate(client,`(()=>{const select=document.querySelector('#blendMode');if(!select||select.disabled||![...select.options].some(o=>o.value===${JSON.stringify(mode)}))return false;select.value=${JSON.stringify(mode)};select.dispatchEvent(new Event('change',{bubbles:true}));return true;})()`),'actual raster Properties '+mode);
    await waitFor('RGB16 nested raster '+mode,async()=>await value()===mode&&await preview(display(mode)),12000);
  }
  const previousMode=finalMode==='multiply'?'color':'multiply';
  await evaluate(client,"document.querySelector('#undoBtn').click()");
  await waitFor('RGB16 nested raster Undo',async()=>await value()===previousMode&&await preview(display(previousMode)),12000);
  await evaluate(client,"document.querySelector('#redoBtn').click()");
  await waitFor('RGB16 nested raster Redo',async()=>await value()===finalMode&&await preview(display(finalMode)),12000);

  assert(await run(()=>{
    const state={downloads:[],urls:new Map(),url:URL.createObjectURL,click:HTMLAnchorElement.prototype.click};
    window.__rgb16NestedRasterCapture=state;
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
      const item=window.__rgb16NestedRasterCapture.downloads.filter(d=>/\.zpe$/i.test(d.name)).at(-1);
      return item?JSON.parse(await item.blob.text()):null;
    });
    assert(await save(),'save RGB16 .zpe through File menu');
    await waitFor('RGB16 saved .zpe',async()=>Boolean(await saved()),12000);
    const project=await saved();
    const group=project.groups.find(g=>g.name==='Raster outer group'),inner=project.groups.find(g=>g.name==='Raster inner group');
    assert(inner?.parentGroupId===group?.id&&group?.blendMode===outerMode&&project.layers.find(l=>l.name==='RGB16 Color top')?.groupId===(level==='h'?inner.id:group.id),'saved nested hierarchy');
    for(const [name,expected,blendMode] of [['RGB16 Color top',top,finalMode],['RGB16 Color base',bottom,'source-over']]){
      const l=project.layers.find(x=>x.name===name);
      assert(l?.blendMode===blendMode&&l.highDepthSource?.bitsPerChannel===16,'saved '+name+' mode and depth');
      const data=deserializePixelBufferSource(l.highDepthSource).data;
      assert(JSON.stringify([...data.slice(0,4)])===JSON.stringify(expected),'saved '+name+' exact native words');
    }
    assert(await run(()=>{
      const item=window.__rgb16NestedRasterCapture.downloads.filter(d=>/\.zpe$/i.test(d.name)).at(-1);
      if(!item)return false;const t=new DataTransfer();t.items.add(new File([item.blob],'rgb16-nested-raster-reopened.zpe',{type:'application/json'}));
      const input=document.querySelector('#projectInput');input.files=t.files;input.dispatchEvent(new Event('change',{bubbles:true}));return true;
    }),'reopen saved .zpe');
    await waitFor('RGB16 reopened .zpe',async()=>await evaluate(client,"document.querySelector('#statusText')?.textContent==='Проект открыт'")&&await preview(display(finalMode)),16000);
    assert(await selectTop(),'select reopened top');
    await waitFor('RGB16 reopened Color',async()=>await value()===finalMode,12000);
    for(const [format,version] of [['psd',1],['psb',2]]){
      assert(await evaluate(client,`(() => {
        document.querySelector('#exportQuickBtn').click();
        const modal=document.querySelector('form.modal');const field=modal?.elements?.format;
        if(!field)return false;field.value=${JSON.stringify(format==='psd'?'image/vnd.adobe.photoshop':'psb')};modal.requestSubmit();return true;
      })()`),format+' actual Export modal');
      const download=()=>evaluate(client,`(async()=>{
        const item=window.__rgb16NestedRasterCapture.downloads.filter(d=>d.name.toLowerCase().endsWith('.'+${JSON.stringify(format)})).at(-1);
        if(!item)return null;const bytes=new Uint8Array(await item.blob.arrayBuffer());
        return {name:item.name,encoded:btoa(String.fromCharCode(...bytes))};
      })()`);
      await waitFor(format+' native RGB16 binary',async()=>Boolean(await download()),16000);
      const exported=await download();
      const bytes=Uint8Array.from(Buffer.from(exported.encoded,'base64'));
      const parsed=await decodePsd(bytes,{maxPixels:64,maxLayers:8});
      assert(parsed.version===version&&parsed.bitsPerChannel===16&&parsed.layers.length===4,format+' native layered structure');
      const group=parsed.groups.find(g=>g.name==='Raster outer group'),inner=parsed.groups.find(g=>g.name==='Raster inner group');
      assert(inner?.parentKey===group?.key&&group?.blendMode===outerMode&&parsed.layers.find(l=>l.name==='RGB16 Color top')?.groupKey===(level==='h'?inner.key:group.key),format+' editable nested hierarchy');
      const words=new DataView(bytes.buffer,bytes.byteOffset+bytes.byteLength-34,34);
      const merged=[0,...expected(finalMode).flatMap(v=>[v,v,v,v])];
      assert(merged.every((v,i)=>words.getUint16(i*2,false)===v),format+' exact raw composite plane words');
      for(const [name,expectedWords,blend] of [['RGB16 Color top',top,finalMode],['RGB16 Color base',bottom,'source-over']]){
        const layer=parsed.layers.find(l=>l.name===name);
        assert(layer?.blendMode===blend&&JSON.stringify([...layer.pixelBuffer.data.slice(0,4)])===JSON.stringify(expectedWords),format+' editable '+name+' exact native words');
      }
      assert(await evaluate(client,`(() => {
        const item=window.__rgb16NestedRasterCapture.downloads.filter(d=>d.name.toLowerCase().endsWith('.'+${JSON.stringify(format)})).at(-1);
        if(!item)return false;const t=new DataTransfer();t.items.add(new File([item.blob],'rgb16-nested-raster-roundtrip.'+${JSON.stringify(format)},{type:'application/octet-stream'}));
        const input=document.querySelector('#fileInput');input.files=t.files;input.dispatchEvent(new Event('change',{bubbles:true}));return true;
      })()`),format+' reimport native export');
      await waitFor(format+' native reimport preview',async()=>await evaluate(client,"document.querySelector('#statusText')?.textContent?.startsWith('PSD/PSB импортирован')")&&await preview(display(finalMode)),16000);
      assert(await selectTop(),format+' select reimported top');
      await waitFor(format+' reimported editable Color',async()=>await value()===finalMode,12000);
      console.log(format.toUpperCase()+' RGB16 nested raster '+level+'/'+finalMode+' exact merged and editable native words, UI import/export, History, ZPE PASS');
    }
  } finally {
    await run(()=>{const state=window.__rgb16NestedRasterCapture;if(state){URL.createObjectURL=state.url;HTMLAnchorElement.prototype.click=state.click;delete window.__rgb16NestedRasterCapture;}return true;});
  }
}
