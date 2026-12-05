import test from 'node:test';
import assert from 'node:assert/strict';
import {createLearningCenterController} from '../src/ui/learning-center-controller.js';
import {createBackgroundModels} from '../src/ai/background-models.js';
import {createEditorSettingsController} from '../src/ui/editor-settings-controller.js';

async function withBlockedStorage(run){
  const before=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  let reads=0;
  Object.defineProperty(globalThis,'localStorage',{configurable:true,get(){
    reads++;throw new DOMException('Storage is disabled','SecurityError');
  }});
  try{await run(()=>reads);}
  finally{
    if(before)Object.defineProperty(globalThis,'localStorage',before);
    else delete globalThis.localStorage;
  }
}
function settingsHarness(){
  const nodes=new Map();
  const node=id=>{if(!nodes.has(id))nodes.set(id,{value:'',textContent:'',hidden:false,disabled:false});return nodes.get(id);};
  const dialog={querySelector:s=>node(s.slice(1)),querySelectorAll:()=>[]};
  const engine={isReady:()=>false,isStored:()=>false,isBusy:()=>false,prepare:async()=>{throw Error('not installed');}};
  const brushes=[];
  return {node,brushes,options:{dialog,engine,preferences:{setBrush:v=>brushes.push(v),getSnap:()=>true}}};
}
test('startup: Learning Center handles a throwing Storage getter; explicit injected storage remains authoritative',async()=>{
  await withBlockedStorage(async reads=>{
    let html='';
    const options={showInfoModal:(_title,content)=>{html=content;},documentTarget:{querySelector:()=>null},windowTarget:{}};
    createLearningCenterController(options).show();
    assert.match(html,/0 \/ 10 уроков/);
    const count=reads();
    createLearningCenterController({...options,storage:{getItem:()=>JSON.stringify({version:2,completed:['start']})}}).show();
    assert.match(html,/1 \/ 10 уроков/);
    assert.equal(reads(),count);
    createLearningCenterController({...options,storage:null}).show();
    assert.match(html,/0 \/ 10 уроков/);
    assert.equal(reads(),count);
  });
});
test('startup: SAM catalog handles a throwing Storage getter; injected storage still persists selection',async()=>{
  await withBlockedStorage(async reads=>{
    const factory=()=>({});
    const fallback=createBackgroundModels({engineFactory:factory});
    assert.equal(fallback.selectedId(),'sam2');fallback.select('sam2');
    const count=reads(),writes=[];
    const injected=createBackgroundModels({engineFactory:factory,storage:{getItem:()=>null,setItem:(...args)=>writes.push(args)}});
    injected.select('sam2');
    assert.deepEqual(writes,[['zeter-background-removal-choice-v1','sam2']]);
    assert.equal(reads(),count);
  });
});
test('startup: editor settings handle a throwing Storage getter and retain temporary changes; injected storage persists',async()=>{
  await withBlockedStorage(async reads=>{
    const h=settingsHarness(),settings=createEditorSettingsController(h.options);
    await new Promise(resolve=>setImmediate(resolve));
    assert.deepEqual(h.brushes,[24]);assert.equal(settings.useGpu(),true);
    h.node('processingMode').value='cpu';h.node('processingMode').onchange();
    assert.equal(settings.useGpu(),false);
    assert.match(h.node('settingsNotice').textContent,/Браузер не разрешил сохранить настройки/);
    const count=reads(),writes=[],k=settingsHarness();
    const loaded=createEditorSettingsController({...k.options,storage:{getItem:()=>JSON.stringify({processing:'cpu',brush:42}),setItem:(key,value)=>writes.push([key,JSON.parse(value)])}});
    await new Promise(resolve=>setImmediate(resolve));
    assert.deepEqual(k.brushes,[42]);assert.equal(loaded.useGpu(),false);
    k.node('defaultBrushSize').value='64';k.node('defaultBrushSize').onchange();
    assert.deepEqual(k.brushes,[42,64]);
    assert.deepEqual(writes,[['zeter-editor-settings-v1',{processing:'cpu',brush:64}]]);
    assert.equal(reads(),count);
  });
});
