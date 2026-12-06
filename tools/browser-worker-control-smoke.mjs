// 003T/2b-2: independent real Chromium file:// Worker visibility control.
// Intentionally diagnostic: target IDs are not PIDs; samples are not a RAM peak.
import {existsSync} from 'node:fs';
import {randomUUID,createHash} from 'node:crypto';
const nonceDigest=value=>createHash('sha256').update(value,'utf8').digest('hex');
import {mkdtemp,writeFile,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {spawn,spawnSync} from 'node:child_process';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {createBrowserRendererHeapSampler} from './browser-renderer-heap-sampler.mjs';
import {createBrowserWorkerTargetTracker} from './browser-worker-target-census.mjs';
import {validateBrowserSamplingTiming} from './browser-sampling-timing.mjs';
import {validateWorkerControlEvidenceV2} from './browser-worker-control-evidence-v2.mjs';
import {cleanupBrowserProfile,withBrowserCleanup} from './browser-smoke-process.mjs';

const workerTypes=new Set(['worker','shared_worker','service_worker']);
const assert=(condition,message)=>{if(!condition)throw new Error('003T Chromium control: '+message);};
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const workerCount=infos=>infos.filter(t=>workerTypes.has(t.type)).length;

// 003T/2f: only a complete CDP snapshot containing the original controller page
// can establish a clean target baseline. IDs are opaque targets, never OS PIDs.
export function workerTargetsMatchBaseline(infos,baseline,targetPageId){
  assert(Array.isArray(infos) && baseline instanceof Map &&
    typeof targetPageId==='string' && targetPageId.length>0,
    'invalid Worker target baseline arguments');
  const ids=new Set();
  for(const info of infos){
    assert(typeof info?.targetId==='string' && info.targetId &&
      typeof info.type==='string' && info.type && !ids.has(info.targetId),
      'missing or duplicated CDP target identity');
    ids.add(info.targetId);
  }
  assert(infos.some(info=>info.targetId===targetPageId && info.type==='page'),
    'CDP snapshot omitted controller page');
  const current=infos.filter(info=>workerTypes.has(info.type));
  return current.length===baseline.size &&
    current.every(info=>baseline.get(info.targetId)===info.type);
}

// #289: the disposable context is the ownership boundary, not the global
// Worker count. Keep every observed context target ID sticky even if CDP
// subsequently drops or changes its type/context metadata.
export function createShortContextLifecycle(baseline,controllerId,contextId,pageId){
  const known=v=>typeof v==='string'&&v.length>0;
  const validate=infos=>{
    workerTargetsMatchBaseline(infos,new Map(),controllerId);
    assert(infos.length<=2048,'too many short-context targets');
  };
  validate(baseline);
  const controllerContext=baseline.find(t=>t.targetId===controllerId).browserContextId;
  assert(known(controllerContext)&&known(contextId)&&contextId!==controllerContext&&
    known(pageId)&&!baseline.some(t=>t.targetId===pageId||t.browserContextId===contextId),
    'invalid isolated short-context identity');
  const originalIds=new Set(baseline.map(t=>t.targetId));
  const owned=new Set([pageId]);
  let before=false,ack=false;
  function observe(infos,requirePage){
    validate(infos);
    assert(infos.find(t=>t.targetId===controllerId).browserContextId===controllerContext,
      'controller context identity changed');
    if(requirePage)assert(infos.some(t=>t.targetId===pageId&&t.type==='page'&&
      t.browserContextId===contextId),'isolated short-context page identity missing');
    const scoped=infos.filter(t=>t.browserContextId===contextId);
    assert(scoped.every(t=>!originalIds.has(t.targetId)),'baseline ID reused by isolated context');
    for(const t of scoped)owned.add(t.targetId);
    const unresolved=infos.some(t=>!originalIds.has(t.targetId)&&!owned.has(t.targetId)&&
      !known(t.browserContextId));
    return {present:infos.some(t=>owned.has(t.targetId)),unresolved};
  }
  return {
    observeBeforeDisposal(infos){
      assert(!ack,'short-context observation after disposal ACK');
      const observed=observe(infos,true);
      assert(!observed.unresolved,'unresolved short-context target candidate');
      before=true;
    },
    acknowledgeDisposal(){
      assert(before&&!ack,'invalid short-context disposal ACK');
      ack=true;
    },
    isDisposed(infos,contextIds){
      assert(Array.isArray(contextIds)&&contextIds.every(known)&&
        new Set(contextIds).size===contextIds.length,'invalid browser context list');
      const observed=observe(infos,false);
      return before&&ack&&!contextIds.includes(contextId)&&!observed.present&&!observed.unresolved;
    },
    get observedIds(){return [...owned].sort();},
  };
}

// Diagnostic-only: correlate the unique script URLs created by this harness in
// memory, never export them. A missed identity is unknown, not absent. Once an
// identity is seen, retain it even if its URL/type changes in a later snapshot.
// This is not a Worker-to-PID join and is not an acceptance predicate.
export function describeControlTargetIdentities(infos,baseline,controllerId,{
  shortScriptUrl=null,heldScriptUrl=null,shortContextId=null,
  matchedIds={short:new Set(),held:new Set()},nonceMatchedIds=new Set(),
}={}){
  const atBaseline=workerTargetsMatchBaseline(infos,baseline,controllerId);
  const controller=infos.find(t=>t.targetId===controllerId);
  assert(shortScriptUrl===null||heldScriptUrl===null||shortScriptUrl!==heldScriptUrl,
    'diagnostic control script identities overlap');
  const contextStatus=(actual,expected)=>typeof actual!=='string'||!actual||
    typeof expected!=='string'||!expected?'unknown':actual===expected?'match':'mismatch';
  const describe=(url,context,seen)=>{
    const candidates=infos.filter(t=>t.type==='worker'&&!baseline.has(t.targetId)&&
      typeof url==='string'&&url.startsWith('blob:')&&t.url===url&&
      contextStatus(t.browserContextId,context)!=='mismatch');
    for(const t of candidates)seen.add(t.targetId);
    return {
      matches:candidates.map(t=>({id:t.targetId,context:contextStatus(t.browserContextId,context)}))
        .sort((a,b)=>a.id.localeCompare(b.id)),
      everMatched:[...seen].sort(),
      presentMatchedIds:[...seen].filter(id=>infos.some(t=>t.targetId===id)).sort(),
      observation:seen.size===0?'unknown':infos.some(t=>seen.has(t.targetId))?'present':'absent',
      ambiguous:seen.size>1,
    };
  };
  const short=describe(shortScriptUrl,shortContextId,matchedIds.short);
  const held=describe(heldScriptUrl,controller.browserContextId,matchedIds.held);
  // Fixed vocabulary only: never emit either URL or any part of it.
  const compareUrl=(actual,expected)=>{
    if(typeof expected!=='string'||!expected.startsWith('blob:'))return 'not-available';
    if(typeof actual!=='string')return 'missing';
    if(actual==='')return 'empty';
    if(actual===expected)return 'exact';
    return actual.startsWith('blob:')?'different-blob':'non-blob';
  };
  const census=infos.map(t=>({id:t.targetId,type:t.type,baseline:baseline.has(t.targetId),
      controller:t.targetId===controllerId,
      controllerContext:contextStatus(t.browserContextId,controller.browserContextId),
      shortContext:shortContextId!==null&&t.browserContextId===shortContextId,
      ...(t.type==='worker'?{
        shortUrlComparison:compareUrl(t.url,shortScriptUrl),
        heldUrlComparison:compareUrl(t.url,heldScriptUrl),
      }:{})}))
    .sort((a,b)=>a.id.localeCompare(b.id));
  const noncePresent=[...nonceMatchedIds].filter(id=>infos.some(t=>t.targetId===id)).sort();
  const heldNonce={everMatched:[...nonceMatchedIds].sort(),presentMatchedIds:noncePresent,
    observation:nonceMatchedIds.size!==1?'unknown':noncePresent.length?'present':'absent',
    ambiguous:nonceMatchedIds.size>1};
  return {atBaseline,targetCount:infos.length,short,held,heldNonce,census};
}

// Diagnostic only. Probe bounded new dedicated targets in the controller's
// explicitly known context, never arbitrary browser targets or service workers.
// The Worker nonce is generated by Node and never logged or exported.
export async function probeHeldWorkerNonce(root,infos,baseline,controllerId,nonce){
  workerTargetsMatchBaseline(infos,baseline,controllerId);
  assert(typeof nonce==='string' && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(nonce),
    'invalid diagnostic nonce');
  const context=infos.find(t=>t.targetId===controllerId).browserContextId;
  const candidates=infos.filter(t=>t.type==='worker'&&!baseline.has(t.targetId)&&
    typeof context==='string'&&context.length>0&&t.browserContextId===context);
  if(candidates.length>8)return {probes:[],matchedIds:[],ambiguous:false,scope:'too-many'};
  const probes=[];
  for(const candidate of candidates){
    let session=null,observation='unknown',detached=null,stage='attach';
    let failure=null,detachFailure=null;
    try{
      const attached=await root.send('Target.attachToTarget',{targetId:candidate.targetId,flatten:true});
      if(typeof attached?.sessionId==='string'&&attached.sessionId){
        session=attached.sessionId;
        stage='evaluate';
        const data=await root.send('Runtime.evaluate',{
          expression:'(typeof DedicatedWorkerGlobalScope !== "undefined" && self instanceof DedicatedWorkerGlobalScope) ? self.__zpeHeldNonce === '+JSON.stringify(nonce)+' : null',
          returnByValue:true,
        },session);
        if(data?.exceptionDetails)failure={stage,kind:'exception'};
        else if(data?.result?.type==='boolean'&&typeof data.result.value==='boolean')
          observation=data.result.value?'match':'mismatch';
        else failure={stage,kind:'non-boolean-result'};
      }else failure={stage,kind:'invalid-response'};
    }catch(error){failure={stage,kind:safeCdpFailure(error)};}
    finally{
      if(session!==null){
        try{await root.send('Target.detachFromTarget',{sessionId:session});detached=true;}
        catch(error){detached=false;detachFailure=safeCdpFailure(error);}
      }
    }
    probes.push({id:candidate.targetId,observation,detached,
      ...(failure?{failure}:{}),...(detachFailure?{detachFailure}:{})});
  }
  const matchedIds=probes.filter(p=>p.observation==='match').map(p=>p.id);
  return {probes,matchedIds,ambiguous:matchedIds.length>1,scope:
    typeof context==='string'&&context.length>0?'controller-context':'unknown-context'};
}

// #289: use the controller page's scoped, flattened auto-attachment route.
// A default evaluation alone is insufficient; resolve its actual execution
// context and independently repeat the comparison in that same live session.
// No URL, expression, nonce, or raw protocol error is exported.
export async function probePageHeldWorkerNonce(page,infos,baseline,controllerId,nonce){
  workerTargetsMatchBaseline(infos,baseline,controllerId);
  assert(typeof nonce==='string' && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(nonce),
    'invalid diagnostic nonce');
  const context=infos.find(t=>t.targetId===controllerId).browserContextId;
  const known=value=>typeof value==='string'&&value.length>0;
  const fresh=infos.filter(t=>t.type==='worker'&&!baseline.has(t.targetId));
  const candidates=fresh.filter(t=>t.browserContextId===context);
  const scope=!known(context)||fresh.some(t=>!known(t.browserContextId))?'unknown-context':
    candidates.length>8?'too-many':'controller-context';
  const empty={scope,probes:[],matchedIds:[],ambiguous:false,autoAttachDisabled:false,complete:false,ownedId:null};
  if(scope!=='controller-context'||!candidates.length)return empty;
  const eligible=new Set(candidates.map(t=>t.targetId));
  const attachments=new Map(),sessionOwners=new Map(),contexts=new Map(),detached=new Set();
  let malformed=false,autoAttachDisabled=false,routeFailure=null;
  const probes=[];
  const unsubscribe=page.onEvent(m=>{
    if(m.method==='Target.attachedToTarget'){
      const {sessionId,targetInfo}=m.params??{};
      const id=targetInfo?.targetId;
      if(!eligible.has(id)){
        // A newly attached dedicated target in this page scope, absent from
        // the complete candidate census, is unresolved even if it later vanishes.
        if(targetInfo?.type==='worker'&&!(baseline.get(id)==='worker')&&
          (!known(targetInfo.browserContextId)||targetInfo.browserContextId===context))malformed=true;
        return;
      }
      if(!known(sessionId)||targetInfo.type!=='worker'||(m.sessionId??null)!==null||
        (known(targetInfo.browserContextId)&&targetInfo.browserContextId!==context)||
        attachments.has(id)||sessionOwners.has(sessionId)){malformed=true;return;}
      attachments.set(id,sessionId);sessionOwners.set(sessionId,id);contexts.set(sessionId,new Map());
      return;
    }
    if(m.method==='Target.detachedFromTarget'&&sessionOwners.has(m.params?.sessionId)){
      detached.add(m.params.sessionId);return;
    }
    const current=contexts.get(m.sessionId);
    if(!current)return;
    if(m.method==='Runtime.executionContextCreated'){
      const c=m.params?.context;
      if(!Number.isSafeInteger(c?.id)||!known(c.uniqueId)||current.has(c.id)||current.size>=8){
        malformed=true;return;
      }
      current.set(c.id,c.uniqueId);
    }else if(m.method==='Runtime.executionContextsCleared')current.clear();
    else if(m.method==='Runtime.executionContextDestroyed')current.delete(m.params?.executionContextId);
  });
  const expression='(typeof DedicatedWorkerGlobalScope !== "undefined" && self instanceof DedicatedWorkerGlobalScope) ? self.__zpeHeldNonce === '+JSON.stringify(nonce)+' : null';
  const boolean=async(session,extra={})=>{
    const data=await page.send('Runtime.evaluate',{expression,returnByValue:true,...extra},session);
    if(data?.exceptionDetails||data?.result?.type!=='boolean'||typeof data.result.value!=='boolean')
      throw cdpError('protocol-error','non-boolean Worker evaluation');
    return data.result.value;
  };
  try{
    await page.send('Target.setAutoAttach',{autoAttach:true,waitForDebuggerOnStart:false,flatten:true,
      filter:[{type:'worker',exclude:false},{exclude:true}]});
    for(const id of eligible){
      let observation='unknown',stage='attach',failure=null,proof=null;
      const session=attachments.get(id);
      try{
        if(!session||malformed||detached.has(session))throw cdpError('protocol-error','invalid scoped attachment');
        stage='evaluate';
        const first=await boolean(session);
        stage='runtime-enable';
        await page.send('Runtime.enable',{},session);
        const current=contexts.get(session);
        if(current.size!==1)throw cdpError('protocol-error','ambiguous or missing Worker context');
        const [[contextId,uniqueId]]=current;
        stage='explicit-context';
        const second=await boolean(session,{contextId});
        if(first!==second||current.size!==1||current.get(contextId)!==uniqueId||detached.has(session)||malformed)
          throw cdpError('protocol-error','inconsistent Worker context');
        observation=second?'match':'mismatch';
        proof={sessionId:session,contextId,contextUniqueId:uniqueId,defaultMatch:first,explicitMatch:second,challengeSha256:nonceDigest(nonce)};
      }catch(error){failure={stage,kind:safeCdpFailure(error)};}
      probes.push({id,observation,...(proof?{proof}:{}),...(failure?{failure}:{})});
    }
  }catch(error){routeFailure=safeCdpFailure(error);}
  finally{
    try{await page.send('Target.setAutoAttach',{autoAttach:false,waitForDebuggerOnStart:false,flatten:true});
      autoAttachDisabled=true;}
    catch(error){routeFailure=safeCdpFailure(error);}
    finally{unsubscribe();}
  }
  const matchedIds=probes.filter(p=>p.observation==='match').map(p=>p.id);
  const complete=!malformed&&!routeFailure&&autoAttachDisabled&&probes.length===eligible.size&&
    probes.every(p=>p.observation!=='unknown')&&matchedIds.length===1&&
    new Set(probes.map(p=>p.proof?.contextUniqueId)).size===probes.length;
  return {scope,probes,matchedIds,ambiguous:matchedIds.length>1,autoAttachDisabled,complete,
    ownedId:complete?matchedIds[0]:null,...(routeFailure?{routeFailure}:{})};
}

export function validateIndependentWorkerControlEvidence(e){
  assert(e?.kind==='zpe-independent-chromium-worker-control-v1' && e.schemaVersion===1,
    'unknown artifact schema');
  assert(Object.keys(e).every(k=>[
    'kind','schemaVersion','origin','control','memory','injectedGap',
    'trueOperationPeakKnown','workerPidMapping','limitations',
  ].includes(k)),'unsupported artifact fields');
  assert(e.origin==='real Chromium file:// temporary page' &&
    e.trueOperationPeakKnown===false && e.workerPidMapping==='unknown' &&
    !Object.hasOwn(e,'operationPeakRssBytes') && !Object.hasOwn(e,'workerRssBytes'),
    'unsupported operation peak or Worker PID attribution');
  const c=e.control;
  assert(c && Object.keys(c).sort().join(',')===[
    'baselineWorkerTargetCount','controlledAbsentAfterTerminate','controlledLiveTargetObserved',
    'ephemeralMessageAcknowledged','gapMethod','periodicPollingDisabled',
    'workerReadyAcknowledged',
  ].sort().join(',') &&
    Number.isSafeInteger(c.baselineWorkerTargetCount) && c.baselineWorkerTargetCount>=0 &&
    c.ephemeralMessageAcknowledged===true && c.workerReadyAcknowledged===true &&
    c.controlledLiveTargetObserved===true &&
    c.controlledAbsentAfterTerminate===true &&
    c.periodicPollingDisabled===true &&
    c.gapMethod==='deliberately-skipped-cdp-target-snapshot',
    'missing independently acknowledged real Worker lifecycle or gap provenance');
  const r=e.memory;
  assert(r && r.sampleCount===5 && r.browserWorkerTargets?.availability==='sampled',
    'complete five-snapshot real Worker census required');
  validateBrowserSamplingTiming(r.samplingTiming,r.sampleCount);
  const w=r.browserWorkerTargets;
  const phases=['before-import','short-worker-missed','control-worker-live',
    'control-worker-gone','finished'];
  assert(w.sampleCount===5 && w.snapshotCoverage?.observedAtStart===true &&
    w.snapshotCoverage?.observedAtFinish===true &&
    w.snapshotCoverage?.missingSamples===0 &&
    Array.isArray(w.milestones) && w.milestones.length===5 &&
    w.milestones.every((m,i)=>m.phase===phases[i]) &&
    w.milestones[0].workerTargetCount===c.baselineWorkerTargetCount &&
    w.milestones[1].workerTargetCount===c.baselineWorkerTargetCount &&
    w.milestones[2].workerTargetCount>c.baselineWorkerTargetCount &&
    w.milestones[3].workerTargetCount===c.baselineWorkerTargetCount &&
    w.milestones[4].workerTargetCount===c.baselineWorkerTargetCount &&
    w.newTargetObservations>=1 && w.missingTargetObservations>=1 &&
    w.uniqueWorkerTargetIds>c.baselineWorkerTargetCount && w.provenWorkerTerminationCount===null &&
    w.workerPidMapping==='unknown',
    'real Worker samples do not establish live/absent transitions');
  assert(Array.isArray(w.targets) &&
    w.targets.length===w.uniqueWorkerTargetIds &&
    w.targets.every(t=>workerTypes.has(t.type) &&
      Object.keys(t).every(k=>['targetId','type','firstSeenPhase','lastSeenPhase',
        'samples','observedAtLastSnapshot'].includes(k))),
    'target IDs invalid or leaked target URLs');
  const p=r.chromiumProcessLifecycle, l=r.linuxProcessIdentity;
  assert(p?.workerPidMapping==='unknown' &&
    p.availability==='sampled' && p.sampleCount===5 &&
    l?.workerPidMapping==='unknown' && l.provenExitCount===null &&
    ['sampled','unavailable'].includes(l.availability) &&
    l.snapshotCoverage?.observedAtStart!==undefined &&
    r.linuxProcessRss && ['sampled','unavailable'].includes(r.linuxProcessRss.availability),
    'real sampled OS PID/incarnation availability or uncertainty missing');
  const g=e.injectedGap;
  assert(g?.workerPidMapping==='unknown' && g.provenWorkerTerminationCount===null &&
    g.sampleCount===2 && g.snapshotCoverage?.observedSamples===2 &&
    g.snapshotCoverage?.missingSamples===1 &&
    g.snapshotCoverage?.unknownAdjacentTransitions===2 &&
    g.snapshotCoverage?.observedAdjacentTransitions===0 &&
    g.newTargetObservations===0 &&
    g.milestones?.length===3 &&
    g.milestones[0].phase==='gap-before' &&
    g.milestones[0].workerTargetCount===c.baselineWorkerTargetCount &&
    g.milestones[1].phase==='gap-injected' &&
    g.milestones[1].workerTargetCount===null &&
    g.milestones[2].phase==='gap-after' &&
    g.milestones[2].workerTargetCount>c.baselineWorkerTargetCount &&
    g.milestones[2].newlyObservedWorkerTargets===null,
    'CDP read gap must not claim observed Worker arrivals');
  const json=JSON.stringify(e);
  assert(!json.includes('file:///') && !json.includes('blob:') &&
    !json.includes('PRIVATE'), 'private browser URL/title leaked');
  return true;
}

export function findChrome(){
  for(const bin of [process.env.CHROME_BIN,'/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable','/usr/bin/chromium','/usr/bin/chromium-browser',
    'google-chrome','chromium','chromium-browser'].filter(Boolean)){
    if(path.isAbsolute(bin) && !existsSync(bin))continue;
    const check=spawnSync(bin,['--version'],{encoding:'utf8',timeout:4000});
    if(!check.error && check.status===0)return bin;
  }
  throw new Error('003T Chromium control: Chrome not found');
}

async function until(label,fn,ms=12000){
  const end=Date.now()+ms;
  let last;
  while(Date.now()<end){
    try{const result=await fn();if(result)return result;}catch(e){last=e;}
    await sleep(50);
  }
  throw new Error('003T Chromium control: timeout '+label+(last?': '+last.message:''));
}
export function devtoolsUrl(browser){
  return new Promise((resolve,reject)=>{
    let stderr='';
    const timer=setTimeout(()=>{cleanup();reject(new Error('DevTools startup timeout: '+stderr.slice(-800)));},20000);
    function onData(bytes){
      stderr+=bytes.toString();
      const match=stderr.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if(match){cleanup();resolve(match[1]);}
    }
    function onExit(code){cleanup();reject(new Error('Chrome exited before DevTools: '+code+' '+stderr.slice(-800)));}
    function cleanup(){clearTimeout(timer);browser.stderr.off('data',onData);browser.off('exit',onExit);}
    browser.stderr.on('data',onData);
    browser.once('exit',onExit);
  });
}
// Protocol error text may contain private URLs or expressions. Export only
// locally assigned, allowlisted diagnostic categories, never raw messages.
function cdpError(kind,message){
  return Object.assign(new Error(message),{cdpFailure:kind});
}
function safeCdpFailure(error){
  return ['timeout','session-mismatch','protocol-error','disconnected'].includes(error?.cdpFailure)
    ?error.cdpFailure:'unknown-error';
}
class CDP{
  constructor(ws){
    this.ws=ws;this.next=1;this.pending=new Map();this.listeners=new Set();
    ws.addEventListener('message',event=>{
      const msg=JSON.parse(String(event.data)),item=this.pending.get(msg.id);
      if(!item){if(typeof msg.method==='string')for(const listener of this.listeners)listener(msg);return;}
      this.pending.delete(msg.id);clearTimeout(item.timer);
      if((msg.sessionId??null)!==item.sessionId)item.reject(cdpError('session-mismatch','CDP response session mismatch'));
      else if(msg.error)item.reject(cdpError('protocol-error',msg.error.message));
      else item.resolve(msg.result);
    });
    ws.addEventListener('close',()=>{
      for(const p of this.pending.values()){clearTimeout(p.timer);p.reject(cdpError('disconnected','CDP disconnected'));}
      this.pending.clear();
    });
  }
  static async connect(url){
    const ws=new WebSocket(url);
    await new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(new Error('CDP connect timeout')),8000);
      ws.addEventListener('open',()=>{clearTimeout(timer);resolve();},{once:true});
      ws.addEventListener('error',()=>{clearTimeout(timer);reject(new Error('CDP connect failed'));},{once:true});
    });
    return new CDP(ws);
  }
  send(method,params={},sessionId=null){
    return new Promise((resolve,reject)=>{
      const id=this.next++;
      const timer=setTimeout(()=>{
        this.pending.delete(id);reject(cdpError('timeout','CDP timeout: '+method));
      },10000);
      this.pending.set(id,{resolve,reject,timer,sessionId});
      this.ws.send(JSON.stringify({id,method,params,...(sessionId===null?{}:{sessionId})}));
    });
  }
  onEvent(listener){this.listeners.add(listener);return ()=>this.listeners.delete(listener);}
  close(){this.listeners.clear();this.ws.close();}
}
async function evalPage(page,expression){
  const data=await page.send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});
  if(data.exceptionDetails)throw new Error('Runtime.evaluate: '+(data.exceptionDetails.text||'exception'));
  return data.result?.value;
}
async function getTargets(browser){
  const response=await browser.send('Target.getTargets');
  assert(Array.isArray(response?.targetInfos),'missing Target.getTargets results');
  return response.targetInfos;
}
async function runControl(){
  const dir=await mkdtemp(path.join(tmpdir(),'zpe-003t-control-'));
  const html=path.join(dir,'control.html');
  let browser=null,root=null,page=null,shortPage=null,shortContextId=null;
  return withBrowserCleanup(async()=>{
    await writeFile(html,'<!doctype html><html><meta charset="utf-8"><title>003T control</title><body>Worker visibility control</body></html>');
    const chrome=findChrome();
    browser=spawn(chrome,['--headless=new','--no-sandbox','--disable-gpu',
      '--disable-dev-shm-usage','--disable-background-networking','--no-first-run',
      '--no-default-browser-check','--no-extensions','--remote-debugging-port=0',
      '--user-data-dir='+path.join(dir,'profile'),pathToFileURL(html).href],
    {stdio:['ignore','ignore','pipe']});
    const ws=await devtoolsUrl(browser);
    root=await CDP.connect(ws);
    const base=new URL(ws),origin='http://'+base.hostname+':'+base.port;
    const target=await until('file page target',async()=>{
      const res=await fetch(origin+'/json/list');
      const list=await res.json();
      return list.find(t=>t.type==='page' && t.url?.startsWith('file:') && t.webSocketDebuggerUrl);
    });
    page=await CDP.connect(target.webSocketDebuggerUrl);
    await page.send('Runtime.enable');
    await until('file:// page ready',async()=>evalPage(page,'document.readyState === "complete"'));
    // Observe the exact sampler response, not an extra Target.getTargets poll.
    // The first sample precedes the independently collected baseline.
    let samplePhase='before-import',firstSamplerTargets=null,logSamplerTargets=null;
    const sampler=createBrowserRendererHeapSampler(page,{
      processClient:{async send(method,params){
        const result=await root.send(method,params);
        if(method==='Target.getTargets'){
          if(logSamplerTargets)logSamplerTargets(samplePhase,result?.targetInfos);
          else firstSamplerTargets=result?.targetInfos;
        }
        return result;
      }},schedule:()=>0,unschedule:()=>{},intervalMs:50,
    });
    await sampler.start();
    const baselineSnapshot=await getTargets(root);
    const baselineIds=new Map(baselineSnapshot.filter(t=>workerTypes.has(t.type))
      .map(t=>[t.targetId,t.type]));
    assert(workerTargetsMatchBaseline(baselineSnapshot,baselineIds,target.id),
      'inconsistent initial Worker target baseline');
    const baselineCount=baselineIds.size;
    let lastCensus='', diagnosticShortContext=null, shortScriptUrl=null, heldScriptUrl=null;
    const matchedIds={short:new Set(),held:new Set()},nonceMatchedIds=new Set();
    const observations=[];
    function diagnose(phase,infos,contextIds){
      assert(observations.length<1024,'too many control observations');
      const safeTargets=Array.isArray(infos)?infos.map(t=>({targetId:t?.targetId,type:t?.type,
        browserContextId:t?.browserContextId??null,
        shortUrlExact:typeof shortScriptUrl==='string'&&t?.type==='worker'&&t.url===shortScriptUrl,
        heldUrlExact:typeof heldScriptUrl==='string'&&t?.type==='worker'&&t.url===heldScriptUrl})):null;
      observations.push({phase,targets:safeTargets,...(contextIds!==undefined?{contextIds}:{})});
      let census;
      try{
        census=describeControlTargetIdentities(infos,baselineIds,target.id,{
          shortScriptUrl,heldScriptUrl,shortContextId:diagnosticShortContext,matchedIds,nonceMatchedIds,
        });
      }catch{
        const key=JSON.stringify({phase,snapshot:'invalid'});
        if(key!==lastCensus)console.log('ZPE289 '+key);
        lastCensus=key;
        return;
      }
      const key=JSON.stringify({phase,snapshot:'validated',...census});
      if(key!==lastCensus){
        console.log('ZPE289 '+key);
        lastCensus=key;
      }
    }
    diagnose('sampler-before-import',firstSamplerTargets);
    firstSamplerTargets=null;
    diagnose('baseline',baselineSnapshot);
    logSamplerTargets=(phase,infos)=>diagnose('sampler-'+phase,infos);
    async function getDiagnosticTargets(phase,contextIds){
      let infos;
      try{infos=await getTargets(root);}
      catch(error){
        diagnose(phase,null,contextIds);
        const key=JSON.stringify({phase,snapshot:'unavailable'});
        if(key!==lastCensus)console.log('ZPE289 '+key);
        lastCensus=key;
        throw error;
      }
      diagnose(phase,infos,contextIds);
      return infos;
    }
    // A self-closing Worker may remain listed by CDP long after the message and
    // terminate() acknowledge. Isolate this ephemeral control in a disposable
    // browser context: disposing its owning page/context is a deterministic
    // cleanup boundary. Do NOT infer OS process termination from target absence.
    const isolated=await root.send('Target.createBrowserContext',{disposeOnDetach:true});
    assert(typeof isolated?.browserContextId==='string' && isolated.browserContextId,
      'isolated short-Worker browser context missing');
    shortContextId=isolated.browserContextId;
    diagnosticShortContext=shortContextId;
    const opened=await root.send('Target.createTarget',{
      url:pathToFileURL(html).href,browserContextId:shortContextId,
    });
    assert(typeof opened?.targetId==='string' && opened.targetId,
      'isolated short-Worker page target missing');
    const shortScope=createShortContextLifecycle(baselineSnapshot,target.id,shortContextId,opened.targetId);
    const shortTarget=await until('isolated file page target',async()=>{
      const res=await fetch(origin+'/json/list');
      const list=await res.json();
      return list.find(t=>t.id===opened.targetId && t.type==='page' &&
        t.webSocketDebuggerUrl);
    });
    shortPage=await CDP.connect(shortTarget.webSocketDebuggerUrl);
    await shortPage.send('Runtime.enable');
    await until('isolated file page ready',async()=>
      evalPage(shortPage,'document.readyState === "complete"'));
    const createdContexts=await root.send('Target.getBrowserContexts');
    assert(Array.isArray(createdContexts?.browserContextIds)&&createdContexts.browserContextIds.includes(shortContextId),
      'created short context missing from enumeration');
    shortScope.observeBeforeDisposal(await getDiagnosticTargets('short-context-created',createdContexts.browserContextIds));
    // The transient Worker is independently acknowledged, but may fall entirely
    // between samples. The original controller page stays alive throughout.
    const shortNonce=randomUUID();
    const shortScript='self.postMessage('+JSON.stringify(shortNonce)+');self.close()';
    shortScriptUrl=await evalPage(shortPage,'(() => { window.__zpeControl={shortDone:null}; const s='+JSON.stringify(shortScript)+'; const u=URL.createObjectURL(new Blob([s],{type:"text/javascript"})); const w=new Worker(u); w.onmessage=e=>{window.__zpeControl.shortDone=e.data;w.terminate();URL.revokeObjectURL(u)}; return u; })()');
    const shortAck=await until('short Worker acknowledgement',async()=>{
      const observed=await evalPage(shortPage,'window.__zpeControl?.shortDone');
      return observed===shortNonce?observed:false;
    });
    const beforeContexts=await root.send('Target.getBrowserContexts');
    assert(Array.isArray(beforeContexts?.browserContextIds)&&beforeContexts.browserContextIds.includes(shortContextId),
      'short context missing before disposal');
    shortScope.observeBeforeDisposal(await getDiagnosticTargets('before-short-context-disposal',beforeContexts.browserContextIds));
    await root.send('Target.disposeBrowserContext',{browserContextId:shortContextId});
    shortScope.acknowledgeDisposal();
    shortContextId=null;
    shortPage.close();
    shortPage=null;
    await until('short Worker context removed from CDP',async()=>{
      let contexts;
      try{contexts=await root.send('Target.getBrowserContexts');}
      catch(error){diagnose('waiting-for-short-context',null,null);throw error;}
      const infos=await getDiagnosticTargets('waiting-for-short-context',contexts?.browserContextIds);
      return shortScope.isDisposed(infos,contexts?.browserContextIds);
    });
    console.log('ZPE289 '+JSON.stringify({phase:'short-context-disposed',disposalAcknowledged:true,observedIds:shortScope.observedIds}));
    samplePhase='short-worker-missed';
    await sampler.snapshot('short-worker-missed');
    const gap=createBrowserWorkerTargetTracker();
    gap.observe(await getDiagnosticTargets('gap-before'),'gap-before');
    // Deliberately skip exactly one read: negative *injected* coverage control.
    gap.noteMissingSnapshot('gap-injected');
    observations.push({phase:'gap-injected',targets:null});
    console.log('ZPE289 '+JSON.stringify({phase:'gap-injected',snapshot:'deliberately-skipped'}));
    const heldNonce=randomUUID();
    const heldScript='self.__zpeHeldNonce='+JSON.stringify(heldNonce)+';self.payload=new Uint8Array(8*1024*1024);for(let i=0;i<self.payload.length;i+=4096)self.payload[i]=1;self.postMessage(self.__zpeHeldNonce);setInterval(()=>{},1000)';
    heldScriptUrl=await evalPage(page,'(() => {window.__zpeControl={longReady:false};const s='+JSON.stringify(heldScript)+';const u=URL.createObjectURL(new Blob([s],{type:"text/javascript"}));const w=new Worker(u);window.__zpeControl.longWorker=w;window.__zpeControl.longUrl=u;w.onmessage=e=>{window.__zpeControl.longReady=e.data};return u})()');
    const heldAck=await until('live Worker acknowledgement',async()=>{
      const observed=await evalPage(page,'window.__zpeControl?.longReady');
      return observed===heldNonce?observed:false;
    });
    await until('live real CDP Worker target',async()=>{
      const infos=await getDiagnosticTargets('waiting-for-live');
      workerTargetsMatchBaseline(infos,baselineIds,target.id);
      return infos.some(t=>t.type==='worker'&&!baselineIds.has(t.targetId)&&
        t.browserContextId===baselineSnapshot.find(t=>t.targetId===target.id).browserContextId);
    });
    gap.observe(await getDiagnosticTargets('gap-after'),'gap-after');
    samplePhase='control-worker-live';
    await sampler.snapshot('control-worker-live');
    const heldProbeTargets=await getDiagnosticTargets('before-held-terminate');
    const nonceProbe=await probePageHeldWorkerNonce(page,heldProbeTargets,baselineIds,target.id,heldNonce);
    for(const id of nonceProbe.matchedIds)nonceMatchedIds.add(id);
    console.log('ZPE289 '+JSON.stringify({phase:'held-nonce-probe',route:'page-auto-attach',...nonceProbe}));
    assert(nonceProbe.complete&&nonceProbe.ownedId!==null,'owned held Worker identity unresolved');
    const verifiedTargets=await getDiagnosticTargets('held-probe-verified');
    workerTargetsMatchBaseline(verifiedTargets,baselineIds,target.id);
    assert(verifiedTargets.some(t=>t.targetId===nonceProbe.ownedId&&t.type==='worker'&&
      t.browserContextId===baselineSnapshot.find(t=>t.targetId===target.id).browserContextId),
      'owned held Worker absent after nonce proof');
    const terminateAcknowledged=await evalPage(page,'(() => {window.__zpeControl.longWorker.terminate();URL.revokeObjectURL(window.__zpeControl.longUrl);return true})()');
    assert(terminateAcknowledged===true,'missing held terminate acknowledgement');
    await until('terminated target absent from CDP',async()=>{
      const infos=await getDiagnosticTargets('waiting-for-held-gone');
      workerTargetsMatchBaseline(infos,baselineIds,target.id);
      return !infos.some(t=>nonceMatchedIds.has(t.targetId)||matchedIds.held.has(t.targetId));
    });
    samplePhase='control-worker-gone';
    await sampler.snapshot('control-worker-gone');
    samplePhase='finished';
    const full=await sampler.stop();
    // Includes unavailable milestones even when the sampler stops querying CDP.
    console.log('ZPE289 '+JSON.stringify({phase:'sampler-report',
      milestones:full.browserWorkerTargets.milestones,
      snapshotCoverage:full.browserWorkerTargets.snapshotCoverage}));
    const memory={
      sampleCount:full.sampleCount,samplingTiming:full.samplingTiming,
      browserWorkerTargets:full.browserWorkerTargets,
      chromiumProcessLifecycle:full.chromiumProcessLifecycle,
      linuxProcessIdentity:full.linuxProcessIdentity,
      linuxProcessRss:full.linuxProcessRss,
    };
    const result={
      kind:'zpe-independent-chromium-worker-control-v2',
      schemaVersion:2,origin:'real Chromium file:// temporary page',
      control:{baselineWorkerTargetCount:baselineCount,
        ephemeralMessageAcknowledged:true,workerReadyAcknowledged:true,
        controlledLiveTargetObserved:true,controlledAbsentAfterTerminate:true,
        periodicPollingDisabled:true,gapMethod:'deliberately-skipped-cdp-target-snapshot'},
      identity:{controllerId:target.id,controllerContextId:baselineSnapshot.find(t=>t.targetId===target.id).browserContextId,
        shortPageId:opened.targetId,shortContextId:diagnosticShortContext,shortObservedIds:shortScope.observedIds,
        disposalAcknowledged:true,terminateAcknowledged,
        acknowledgements:{short:{source:'short-page-message',expectedSha256:nonceDigest(shortNonce),observedSha256:nonceDigest(shortAck)},
          held:{source:'controller-page-message',expectedSha256:nonceDigest(heldNonce),observedSha256:nonceDigest(heldAck)}},
        heldProbe:nonceProbe,observations},
      memory,injectedGap:gap.report(),trueOperationPeakKnown:false,
      workerPidMapping:'unknown',
      limitations:'Real target visibility and intentional read gap control. The short-lived Worker acknowledged execution in a disposed isolated browser context; complete sampled boundaries establish scoped target absence, not continuous absence. Target IDs do not map to Linux PIDs. /proc RSS is sequential, PID reuse and lifetime HWM are not operation peak proof.',
    };
    validateWorkerControlEvidenceV2(result);
    return result;
  },()=>withBrowserCleanup(async()=>{
    shortPage?.close();
    if(shortContextId && root){
      try{await root.send('Target.disposeBrowserContext',{browserContextId:shortContextId});}
      catch { /* Original failure remains authoritative; browser shutdown cleans up. */ }
    }
    page?.close();root?.close();
  },async()=>{
    if(browser)await cleanupBrowserProfile(browser,dir);
    else await rm(dir,{recursive:true,force:true,maxRetries:4,retryDelay:100});
  }));
}

async function main(){
  if(process.argv[2]==='--verify'){
    assert(process.argv.length===4,'expected --verify FILE');
    const evidence=JSON.parse(await readFile(process.argv[3],'utf8'));
    validateWorkerControlEvidenceV2(evidence);
    console.log('003T independent Worker control artifact PASS');
    return;
  }
  assert(process.argv.length===3,'usage: node tools/browser-worker-control-smoke.mjs ARTIFACT.json');
  const result=await runControl();
  await writeFile(process.argv[2],JSON.stringify(result,null,2)+'\n',{flag:'wx'});
  console.log('003T real Chromium file:// Worker control PASS; operation peak and Worker PID unknown');
}
if(process.argv[1] && import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href)
  main().catch(error=>{console.error(error);process.exitCode=1;});
