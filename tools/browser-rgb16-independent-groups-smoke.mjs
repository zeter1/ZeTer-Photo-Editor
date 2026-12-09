
import {createPixelBuffer,deserializePixelBufferSource} from '../src/core/pixel-buffer.js';
import {encodePsd,decodePsd} from '../src/formats/psd.js';
import {referenceNonSeparable} from './rgb16-non-separable-oracle.mjs';

// Real file:// Chromium journey using a synthetic, non-8-bit-aligned RGB16 fixture.
export async function verifyRgb16IndependentGroupsUi(client,harness){
  for(const [aMode,bMode,edited] of [['multiply','screen'],['overlay','hard-light'],['hard-light','overlay'],['darken','lighten','A'],['lighten','darken','A'],['darken','lighten','B'],['lighten','darken','B'],['difference','exclusion','A'],['exclusion','difference','A'],['difference','exclusion','B'],['exclusion','difference','B'],['soft-light','overlay','A'],['overlay','soft-light','B'],['soft-light','soft-light','A'],['soft-light','soft-light','B'],['color-dodge','color-burn','A'],['color-burn','color-dodge','B'],['color-burn','color-dodge','A'],['color-dodge','color-burn','B'],['color','hue','A'],['hue','color','A'],['color','hue','B'],['hue','color','B'],['saturation','luminosity','A'],['luminosity','saturation','A'],['saturation','luminosity','B'],['luminosity','saturation','B']]){
    await verifyPair(client,harness,aMode,bMode,edited);
  }
  for(const [aMode,bMode,edited,rasterMode] of [['multiply','screen','A','multiply'],['overlay','hard-light','B','color-dodge'],['color-dodge','screen','A','hue'],['screen','color','B','luminosity']]){
    await verifyPair(client,harness,aMode,bMode,edited,rasterMode);
  }
  for(const [aMode,bMode,mode,topology] of [['multiply','screen','multiply','independent'],['screen','overlay','hue','independent'],['color-dodge','hue','luminosity','nested'],['color-dodge','hue','color-burn','nested']]){
    await verifyPair(client,harness,aMode,bMode,'Middle',mode,topology);
  }
  for(const [aMode,bMode,mode,topology] of [['color-dodge','hue','multiply','deep'],['screen','overlay','luminosity','mixed']]){
    await verifyPair(client,harness,aMode,bMode,'Middle',mode,topology);
  }
}

async function verifyPair(client,{evaluate,waitFor,assert},aMode,bMode,edited='B',rasterMode=null,topology='independent'){
  const targetMode=rasterMode||(edited==='A'?aMode:bMode);
  const multi=topology==='deep'||topology==='mixed',nested=topology!=='independent';
  const c=[31001,52003,22005,65535],d=[41007,13009,61011,65535];
  const run=(fn,...args)=>evaluate(client,'('+fn.toString()+')(...'+JSON.stringify(args)+')');
  const soft=[aMode,bMode].includes('soft-light');
  const dodgeBurn=edited!=='Middle'&&[aMode,bMode].some(m=>m==='color-dodge'||m==='color-burn');
  const root=dodgeBurn?[0,65535,1,65535]:soft?[16383,16384,50005,65535]:[20001,30003,40005,65535];
  const a=dodgeBurn?[65535,0,65534,65535]:soft?[50007,60009,32767,65535]:[40007,20009,10011,65535];
  const mid=dodgeBurn?[0,65535,1,65535]:soft?[1001,1003,20017,65535]:[10013,40015,20017,65535];
  const b=dodgeBurn?[65535,0,65534,65535]:soft?[50019,10021,32768,65535]:[50019,10021,30023,65535];
  const aBase=[32768,20003,50007,65535],bBase=[16383,32769,60011,65535];
  // PSD stores opacity as a byte. Use 128/255 throughout to avoid pretending
  // that a file round-trip preserves a non-representable 0.5 opacity.
  const blend=(v,s,mode)=>{
    const M=65535;
    switch(mode){
      case 'multiply':return v*s/M;
      case 'screen':return v+s-v*s/M;
      case 'overlay':return v<32768?2*v*s/M:M-2*(M-v)*(M-s)/M;
      case 'hard-light':return s<32768?2*v*s/M:M-2*(M-v)*(M-s)/M;
      case 'darken':return v<s?v:s;
      case 'lighten':return v>s?v:s;
      case 'difference':return Math.abs(v-s);
      case 'exclusion':return v+s-2*v*s/M;
      case 'color-dodge':return v===0?0:s===M?M:Math.min(M,v*M/(M-s));
      case 'color-burn':return v===M?M:s===0?0:Math.max(0,M-(M-v)*M/s);
      case 'soft-light':{
        if(2*s<=M)return v*v/M+2*s*v*(M-v)/(M*M);
        const d=4*v<=M?16*v**3/(M*M)-12*v*v/M+4*v:Math.sqrt(v*M);
        return v+(2*s/M-1)*(d-v);
      }
      default:return s;
    }
  };
  const nonsep=['color','hue','saturation','luminosity'];
  const rawBlend=(back,source,mode)=>nonsep.includes(mode)?referenceNonSeparable(back,source,mode):back.slice(0,3).map((v,i)=>blend(v,source[i],mode));
  const opaqueBlend=(back,source,mode)=>rawBlend(back,source,mode).map(Math.round);
  const expected=mode=>{
    const aSurface=rasterMode&&edited==='A'?opaqueBlend(aBase,a,mode):a;
    let bSurface=rasterMode&&edited==='B'?opaqueBlend(bBase,b,mode):b;
    if(topology==='deep')bSurface=opaqueBlend(bSurface,c,'screen');
    let inner=nested?opaqueBlend(aSurface,bSurface,bMode):aSurface;
    if(topology==='mixed')inner=opaqueBlend(inner,c,'screen');
    const afterA=opaqueBlend(root,inner,!rasterMode&&edited==='A'?mode:aMode);
    const midBlend=rawBlend(afterA,mid,rasterMode&&edited==='Middle'?mode:'source-over');
    const afterMid=afterA.map((v,i)=>Math.round(v+(midBlend[i]-v)*128/255));
    const result=nested?afterMid:opaqueBlend(afterMid,bSurface,!rasterMode&&edited==='B'?mode:bMode);
    return (multi?opaqueBlend(result,d,'multiply'):result).concat(65535);
  };
  const pixels=words=>createPixelBuffer({width:2,height:2,model:'rgb',channels:4,bitsPerChannel:16,colorSpace:'srgb',data:Uint16Array.from(Array.from({length:4},()=>words).flat())});
  const raster=(name,words,groupKey=null,opacity=1)=>({name,groupKey,x:0,y:0,width:2,height:2,pixelBuffer:pixels(words),blendMode:'source-over',opacity,visible:true});
  const fixture=encodePsd({width:2,height:2,bitsPerChannel:16,colorMode:3,
    groups:[{key:'a',name:'Independent A',blendMode:!rasterMode&&edited==='A'?'source-over':aMode,opacity:1,visible:true},{key:'b',name:'Independent B',...(nested?{parentKey:'a'}:{}),blendMode:!rasterMode&&edited==='B'?'source-over':bMode,opacity:1,visible:true},...(multi?[{key:'c',name:'Independent C',parentKey:topology==='deep'?'b':'a',blendMode:'screen',opacity:1,visible:true},{key:'d',name:'Independent D',blendMode:'multiply',opacity:1,visible:true}]:[])],
    layers:[...(multi?[raster('D native',d,'d')]:[]),...(nested?[raster('Middle native',mid,null,128/255)]:[]),...(multi?[raster('C native',c,'c')]:[]),raster('B native',b,'b'),...(rasterMode?[raster('B base',bBase,'b')]:[]),...(nested?[]:[raster('Middle native',mid,null,128/255)]),raster('A native',a,'a'),...(rasterMode?[raster('A base',aBase,'a')]:[]),raster('Root native',root)],
    compositePixelBuffer:pixels(expected('source-over'))});
  assert(await evaluate(client,`(()=>{
    const bytes=Uint8Array.from(atob(${JSON.stringify(Buffer.from(fixture).toString('base64'))}),c=>c.charCodeAt(0));
    const t=new DataTransfer();t.items.add(new File([bytes],'rgb16-independent.psd',{type:'image/vnd.adobe.photoshop'}));
    const input=document.querySelector('#fileInput');input.files=t.files;window.confirm=()=>true;input.dispatchEvent(new Event('change',{bubbles:true}));return true;
  })()`),'independent RGB16 import dispatch');
  const preview=async mode=>{
    const actual=await evaluate(client,"Array.from(document.querySelector('#editorCanvas').getContext('2d').getImageData(0,0,1,1).data)");
    return JSON.stringify(actual)===JSON.stringify(expected(mode).map(v=>Math.round(v/257)));
  };
  const selectRaster=()=>run(name=>{const row=[...document.querySelectorAll('.layer-row')].find(x=>x.textContent.includes(name));if(!row)return false;row.click();return true;},edited+' native');
  const groupMode=()=>rasterMode?evaluate(client,"document.querySelector('#blendMode')?.value || ''"):run(name=>[...document.querySelectorAll('.layer-group-name')].find(x=>x.textContent.includes(name))?.title || '', 'Independent '+edited);
  await waitFor('independent groups native import',async()=>await evaluate(client,"document.querySelector('#statusText')?.textContent?.startsWith('PSD/PSB импортирован') && document.querySelectorAll('.layer-group-row').length===" +(multi?4:2)+" && document.querySelector('#editorCanvas').width===2")&&await preview('source-over'),16000);
  if(rasterMode){
    assert(await selectRaster(),'select independent native raster '+edited);
    await waitFor('independent raster Normal',async()=>await groupMode()==='source-over',12000);
    assert(await run(mode=>{const select=document.querySelector('#blendMode');if(!select||select.disabled||![...select.options].some(o=>o.value===mode))return false;select.value=mode;select.dispatchEvent(new Event('change',{bubbles:true}));return true;},targetMode),'actual raster Properties '+targetMode);
  }else assert(await run((mode,name)=>{
    const row=[...document.querySelectorAll('.layer-group-row')].find(x=>x.textContent.includes(name));
    if(!row)return false;
    row.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,clientX:30,clientY:30}));
    const action=[...document.querySelectorAll('#menuPopover .menu-item')].find(x=>x.textContent.includes('Параметры группы'));
    if(!action||action.disabled)return false;action.click();
    const form=document.querySelector('.modal[aria-label="Параметры группы"]');
    if(!form?.elements?.blendMode)return false;
    form.elements.blendMode.value=mode;form.elements.opacity.value='100';form.requestSubmit();return true;
  },targetMode,'Independent '+edited),'actual independent '+edited+' Properties '+targetMode);
  await waitFor('independent '+bMode+' preview',async()=> (await groupMode()).includes(targetMode)&&await preview(targetMode),12000);
  await evaluate(client,"document.querySelector('#undoBtn').click()");
  await waitFor('independent Undo',async()=> (await groupMode()).includes('source-over')&&await preview('source-over'),12000);
  await evaluate(client,"document.querySelector('#redoBtn').click()");
  await waitFor('independent Redo',async()=> (await groupMode()).includes(targetMode)&&await preview(targetMode),12000);
  assert(await run(()=>{
    const state={downloads:[],urls:new Map(),url:URL.createObjectURL,click:HTMLAnchorElement.prototype.click};
    window.__rgb16IndependentCapture=state;
    URL.createObjectURL=function(blob,...args){const url=state.url.call(URL,blob,...args);if(blob instanceof Blob)state.urls.set(url,blob);return url;};
    HTMLAnchorElement.prototype.click=function(...args){const blob=state.urls.get(this.href);if(blob&&this.download)state.downloads.push({blob,name:this.download});return state.click.apply(this,args);};
    return true;
  }),'capture actual downloads');
  try{
    assert(await run(()=>{
      document.querySelector('[data-menu="file"]').click();
      const action=[...document.querySelectorAll('#menuPopover .menu-item')].find(x=>x.textContent.includes('Сохранить проект'));
      if(!action||action.disabled)return false;action.click();return true;
    }),'independent save project');
    const saved=()=>run(async()=>{
      const item=window.__rgb16IndependentCapture.downloads.find(d=>d.name.toLowerCase().endsWith('.zpe'));
      return item?JSON.parse(await item.blob.text()):null;
    });
    await waitFor('independent saved ZPE',async()=>Boolean(await saved()),12000);
    const project=await saved(),ga=project.groups.find(g=>g.name==='Independent A'),gb=project.groups.find(g=>g.name==='Independent B');
    assert(ga?.blendMode===aMode&&gb?.blendMode===bMode&&!ga.parentGroupId&&(nested?gb.parentGroupId===ga.id:!gb.parentGroupId),'independent ZPE hierarchy');
    const gc=project.groups.find(g=>g.name==='Independent C'),gd=project.groups.find(g=>g.name==='Independent D');
    if(multi)assert(gc?.blendMode==='screen'&&gc.parentGroupId===(topology==='deep'?gb.id:ga.id)&&gd?.blendMode==='multiply'&&!gd.parentGroupId,'generalized ZPE hierarchy');
    const sourceWords=[...(multi?[['C native',c,'C'],['D native',d,'D']]:[]),['A native',a,'A'],['B native',b,'B'],['Middle native',mid,null],['Root native',root,null],...(rasterMode?[['A base',aBase,'A'],['B base',bBase,'B']]:[])];
    const layerMode=name=>rasterMode&&name===edited+' native'?rasterMode:'source-over';
    for(const [name,words,membership] of sourceWords){
      const groupId=membership?({A:ga,B:gb,C:gc,D:gd}[membership]).id:null;
      const layer=project.layers.find(l=>l.name===name);
      assert((layer?.groupId||null)===groupId&&layer?.blendMode===layerMode(name)&&JSON.stringify([...deserializePixelBufferSource(layer.highDepthSource).data.slice(0,4)])===JSON.stringify(words),'ZPE exact '+name);
    }
    assert(await run(()=>{
      const item=window.__rgb16IndependentCapture.downloads.find(d=>d.name.toLowerCase().endsWith('.zpe'));
      if(!item)return false;const t=new DataTransfer();t.items.add(new File([item.blob],'independent-reopened.zpe',{type:'application/json'}));
      const input=document.querySelector('#projectInput');input.files=t.files;input.dispatchEvent(new Event('change',{bubbles:true}));return true;
    }),'independent reopen ZPE');
    await waitFor('independent reopened ZPE',async()=>await evaluate(client,"document.querySelector('#statusText')?.textContent==='Проект открыт'")&&await preview(targetMode),16000);
    for(const [format,version] of [['psd',1],['psb',2]]){
      assert(await evaluate(client,`(()=>{
        document.querySelector('#exportQuickBtn').click();const modal=document.querySelector('form.modal'),field=modal?.elements?.format;
        if(!field)return false;field.value=${JSON.stringify(format==='psd'?'image/vnd.adobe.photoshop':'psb')};modal.requestSubmit();return true;
      })()`),format+' actual Export modal');
      const download=()=>evaluate(client,`(async()=>{
        const item=window.__rgb16IndependentCapture.downloads.find(d=>d.name.toLowerCase().endsWith('.'+${JSON.stringify(format)}));
        if(!item)return null;return btoa(String.fromCharCode(...new Uint8Array(await item.blob.arrayBuffer())));
      })()`);
      await waitFor(format+' independent native download',async()=>Boolean(await download()),16000);
      const bytes=Uint8Array.from(Buffer.from(await download(),'base64'));
      const parsed=await decodePsd(bytes,{maxPixels:64,maxLayers:16});
      assert(parsed.version===version&&parsed.bitsPerChannel===16&&parsed.layers.length===sourceWords.length&&parsed.groups.length===(multi?4:2),format+' independent editable structure');
      const ag=parsed.groups.find(g=>g.name==='Independent A'),bg=parsed.groups.find(g=>g.name==='Independent B');
      assert(ag?.blendMode===aMode&&bg?.blendMode===bMode&&!ag.parentKey&&(nested?bg.parentKey===ag.key:!bg.parentKey),format+' two roots');
      const cg=parsed.groups.find(g=>g.name==='Independent C'),dg=parsed.groups.find(g=>g.name==='Independent D');
      if(multi)assert(cg?.blendMode==='screen'&&cg.parentKey===(topology==='deep'?bg.key:ag.key)&&dg?.blendMode==='multiply'&&!dg.parentKey,format+' generalized hierarchy');
      for(const [name,words,membership] of sourceWords){
        const key=membership?({A:ag,B:bg,C:cg,D:dg}[membership]).key:null;
        const layer=parsed.layers.find(l=>l.name===name);
        assert((layer?.groupKey||null)===key&&layer?.blendMode===layerMode(name)&&JSON.stringify([...layer.pixelBuffer.data.slice(0,4)])===JSON.stringify(words),format+' exact '+name);
      }
      const raw=new DataView(bytes.buffer,bytes.byteOffset+bytes.byteLength-34,34);
      const merged=[0,...expected(targetMode).flatMap(v=>[v,v,v,v])];
      assert(merged.every((v,i)=>raw.getUint16(i*2,false)===v),format+' exact raw composite words');
      assert(await evaluate(client,`(()=>{
        const item=window.__rgb16IndependentCapture.downloads.find(d=>d.name.toLowerCase().endsWith('.'+${JSON.stringify(format)}));
        if(!item)return false;const t=new DataTransfer();t.items.add(new File([item.blob],'independent-roundtrip.'+${JSON.stringify(format)},{type:'application/octet-stream'}));
        const input=document.querySelector('#fileInput');input.files=t.files;input.dispatchEvent(new Event('change',{bubbles:true}));return true;
      })()`),format+' native reimport');
      await waitFor(format+' independent reimport',async()=>await evaluate(client,"document.querySelector('#statusText')?.textContent?.startsWith('PSD/PSB импортирован')")&&await preview(targetMode),16000);
      if(rasterMode){assert(await selectRaster(),format+' select reimported raster');await waitFor(format+' reimported raster mode',async()=>await groupMode()===targetMode,12000);}
      console.log(format.toUpperCase()+' '+topology+' RGB16 groups '+aMode+'/'+bMode+(rasterMode?' raster '+edited+'/'+rasterMode:'')+': exact merged/editable words, Properties, History, ZPE, reimport PASS');
    }
  }finally{
    await run(()=>{const state=window.__rgb16IndependentCapture;if(state){URL.createObjectURL=state.url;HTMLAnchorElement.prototype.click=state.click;delete window.__rgb16IndependentCapture;}return true;});
  }
}
