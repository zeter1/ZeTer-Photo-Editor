// #289 held-only diagnostic; NOT a lifecycle acceptance or receipt.
import {spawn} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {appendFileSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {cleanupBrowserProfile} from './browser-smoke-process.mjs';
import {findChrome,devtoolsUrl,describeControlTargetIdentities,probePageHeldWorkerNonce} from './browser-worker-control-smoke.mjs';

const out=process.argv[2];
const pageFirst=process.argv[3]==='--page-first';
const pageCandidate=process.argv[3]==='--page-candidate';
if(!out||(process.argv.length!==3&&!(process.argv.length===4&&(pageFirst||pageCandidate))))throw Error('usage: node tools/browser-worker-held-diagnostic.mjs NEW_LOG.jsonl [--page-first|--page-candidate]');
writeFileSync(out,'',{flag:'wx'});
const log=(phase,data={})=>{const line=JSON.stringify({phase,...data});appendFileSync(out,line+'\n');console.log(line);};
log('diagnostic-order',{order:pageCandidate?'page-candidate':pageFirst?'page-first':'browser-first'});
const pause=ms=>new Promise(r=>setTimeout(r,ms));
const workerTypes=new Set(['worker','service_worker','shared_worker']);
function fail(kind){return Object.assign(Error(kind),{kind});}
class Wire {
  constructor(ws,route){
    this.ws=ws;this.route=route;this.seq=0;this.pending=new Map();this.contexts=new Map();this.attached=[];this.listeners=new Set();
    ws.addEventListener('message',e=>{
      const m=JSON.parse(String(e.data));
      if(m.method==='Runtime.executionContextCreated'){
        const c=m.params.context,s=m.sessionId??null;
        const entry={id:c.id,uniqueId:c.uniqueId??null,isDefault:c.auxData?.isDefault??null};
        if(!this.contexts.has(s))this.contexts.set(s,[]);
        this.contexts.get(s).push(entry);
        log('execution-context',{route,session:s,...entry});
      }
      if(m.method==='Runtime.executionContextsCleared')this.contexts.delete(m.sessionId??null);
      if(m.method==='Runtime.executionContextDestroyed'){
        const s=m.sessionId??null;
        this.contexts.set(s,(this.contexts.get(s)||[]).filter(c=>c.id!==m.params.executionContextId));
      }
      if(m.method==='Target.attachedToTarget'){
        const {sessionId,targetInfo}=m.params;
        const entry={sessionId,id:targetInfo.targetId,type:targetInfo.type,parentSession:m.sessionId??null};
        this.attached.push(entry);log('attached-event',{route,...entry});
      }
      const p=this.pending.get(m.id);if(!p){if(typeof m.method==='string')for(const listener of this.listeners)listener(m);return;}
      this.pending.delete(m.id);clearTimeout(p.timer);
      const actual=m.sessionId??null;
      log('response',{route,method:p.method,expectedSession:p.session,actualSession:actual,protocolCode:m.error?.code??null});
      if(actual!==p.session)p.reject(fail('session-mismatch'));
      else if(m.error)p.reject(fail('protocol-error'));
      else p.resolve(m.result);
    });
    ws.addEventListener('close',()=>{for(const p of this.pending.values()){clearTimeout(p.timer);p.reject(fail('disconnected'));}this.pending.clear();});
  }
  static async connect(url,route){
    const ws=new WebSocket(url);
    await new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(fail('connect-timeout')),8000);
      ws.addEventListener('open',()=>{clearTimeout(timer);resolve();},{once:true});
      ws.addEventListener('error',()=>{clearTimeout(timer);reject(fail('connect-error'));},{once:true});
    });
    return new Wire(ws,route);
  }
  send(method,params={},session=null){
    return new Promise((resolve,reject)=>{
      const id=++this.seq;
      const timer=setTimeout(()=>{this.pending.delete(id);reject(fail('timeout'));},10000);
      this.pending.set(id,{method,session,resolve,reject,timer});
      log('request',{route:this.route,method,session});
      this.ws.send(JSON.stringify({id,method,params,...(session===null?{}:{sessionId:session})}));
    });
  }
  onEvent(listener){this.listeners.add(listener);return ()=>this.listeners.delete(listener);}
  close(){this.listeners.clear();this.ws.close();}
}
async function observe(wire,session,expression,label,extra={}){
  try{
    const x=await wire.send('Runtime.evaluate',{expression,returnByValue:true,...extra},session);
    const v=x?.result?.value;
    const value=typeof v==='boolean'?v:null;
    log('evaluation',{route:wire.route,session,label,value,type:x?.result?.type??null,exception:!!x?.exceptionDetails});
    return !x?.exceptionDetails&&value===true;
  }catch(e){log('evaluation-failure',{route:wire.route,session,label,kind:e.kind??'unknown'});return false;}
}
const dir=await mkdtemp(path.join(tmpdir(),'zpe-289-held-'));
let browser,root,page;
try{
  const html=path.join(dir,'held.html');
  await writeFile(html,'<!doctype html><meta charset="utf-8"><title>Held control</title>');
  const chrome=findChrome();
  browser=spawn(chrome,['--headless=new','--no-sandbox','--disable-gpu','--disable-dev-shm-usage','--disable-background-networking','--no-first-run','--no-default-browser-check','--no-extensions','--remote-debugging-port=0','--user-data-dir='+path.join(dir,'profile'),pathToFileURL(html).href],{stdio:['ignore','ignore','pipe']});
  const ws=await devtoolsUrl(browser);
  root=await Wire.connect(ws,'browser');
  const version=await root.send('Browser.getVersion');
  log('browser-version',{product:version.product,protocolVersion:version.protocolVersion,platform:process.platform,node:process.version});
  const endpoint=new URL(ws);
  const listUrl='http://'+endpoint.host+'/json/list';
  let target;
  for(let i=0;i<60&&!target;i++){
    const list=await (await fetch(listUrl)).json();
    target=list.find(t=>t.type==='page'&&t.url===pathToFileURL(html).href&&t.webSocketDebuggerUrl);
    if(!target)await pause(50);
  }
  if(!target)throw fail('controller-missing');
  page=await Wire.connect(target.webSocketDebuggerUrl,'page');
  await page.send('Runtime.enable');
  let ready=false;
  for(let i=0;i<60&&!ready;i++){ready=await observe(page,null,'document.readyState==="complete"','page-ready');if(!ready)await pause(50);}
  if(!ready)throw fail('page-not-ready');
  const base=(await root.send('Target.getTargets')).targetInfos;
  if(!Array.isArray(base))throw fail('baseline-missing');
  const baseline=new Map(base.filter(t=>workerTypes.has(t.type)).map(t=>[t.targetId,t.type]));
  const controller=base.find(t=>t.targetId===target.id&&t.type==='page');
  if(!controller?.browserContextId)throw fail('controller-context-unknown');
  const seen={short:new Set(),held:new Set()},nonceIds=new Set();
  let scriptUrl=null;
  function snapshot(label,infos){
    try{
      const data=describeControlTargetIdentities(infos,baseline,target.id,{heldScriptUrl:scriptUrl,matchedIds:seen,nonceMatchedIds:nonceIds});
      log('snapshot',{label,status:'validated',...data});return true;
    }catch{log('snapshot',{label,status:'invalid'});return false;}
  }
  if(!snapshot('baseline',base))throw fail('invalid-baseline');
  async function census(label,wire=root,params={}){
    try{const infos=(await wire.send('Target.getTargets',params)).targetInfos;return snapshot(label,infos)?infos:null;}
    catch(e){log('snapshot',{label,status:'unavailable',kind:e.kind??'unknown'});return null;}
  }
  const nonce=randomUUID();
  const script='self.__zpeHeldNonce='+JSON.stringify(nonce)+';self.postMessage(self.__zpeHeldNonce);setInterval(()=>{},1000)';
  const create='(()=>{const u=URL.createObjectURL(new Blob(['+JSON.stringify(script)+'],{type:"text/javascript"}));const w=new Worker(u);window.__held={w,u,ack:null};w.onmessage=e=>window.__held.ack=e.data;return u})()';
  const created=await page.send('Runtime.evaluate',{expression:create,returnByValue:true});
  scriptUrl=created?.result?.value;
  if(typeof scriptUrl!=='string'||!scriptUrl.startsWith('blob:'))throw fail('worker-create');
  let ack=false;
  const ackExpr='window.__held?.ack==='+JSON.stringify(nonce);
  for(let i=0;i<60&&!ack;i++){ack=await observe(page,null,ackExpr,'nonce-page-ack');if(!ack)await pause(50);}
  if(!ack)throw fail('ack-missing');
  const expr='(typeof DedicatedWorkerGlobalScope !== "undefined" && self instanceof DedicatedWorkerGlobalScope) ? self.__zpeHeldNonce === '+JSON.stringify(nonce)+' : null';
  const infos=await census('held-live-default');
  if(!infos)throw fail('missing-live-snapshot');
  const candidates=infos.filter(t=>t.type==='worker'&&!baseline.has(t.targetId)&&t.browserContextId===controller.browserContextId);
  log('scope',{candidateIds:candidates.map(t=>t.targetId),controllerId:target.id});
  if(candidates.length>8)throw fail('scope-too-many');
  async function probeBrowser(){
  for(const candidate of candidates){
    let session=null;
    try{
      session=(await root.send('Target.attachToTarget',{targetId:candidate.targetId,flatten:true})).sessionId;
      if(typeof session!=='string'||!session)throw fail('attach-invalid');
      // Exact old evaluation first; Runtime.enable then explicit context is a separate contrast.
      if(await observe(root,session,expr,'original-default'))nonceIds.add(candidate.targetId);
      try{await root.send('Runtime.enable',{},session);}catch(e){log('runtime-enable-failure',{session,kind:e.kind??'unknown'});}
      const contexts=root.contexts.get(session)||[];
      log('context-inventory',{route:'browser',session,contexts});
      for(const context of contexts.slice(0,8)){
        if(await observe(root,session,expr,'explicit-context',{contextId:context.id}))nonceIds.add(candidate.targetId);
      }
    }catch(e){log('attach-failure',{id:candidate.targetId,kind:e.kind??'unknown'});}
    finally{if(session){try{await root.send('Target.detachFromTarget',{sessionId:session});log('detach',{session,ok:true});}catch(e){log('detach',{session,ok:false,kind:e.kind??'unknown'});}}}
  }
  }
  // Contrast: page-owned auto-attachment, no arbitrary targets.
  async function probePage(){
  try{
    await page.send('Target.setAutoAttach',{autoAttach:true,waitForDebuggerOnStart:false,flatten:true,filter:[{type:'worker',exclude:false},{exclude:true}]});
    await pause(100);
    const attachments=page.attached.filter(a=>a.type==='worker'&&a.parentSession===null);
    log('page-scope',{attachments:attachments.map(a=>a.id),eligible:attachments.filter(a=>candidates.some(t=>t.targetId===a.id)).map(a=>a.id)});
    if(attachments.length>8)throw fail('scope-too-many');
    for(const a of attachments.filter(a=>candidates.some(t=>t.targetId===a.id))){
      const match=await observe(page,a.sessionId,expr,'page-autoattached-default');
      if(match)nonceIds.add(a.id);
      try{await page.send('Runtime.enable',{},a.sessionId);}catch(e){log('runtime-enable-failure',{session:a.sessionId,kind:e.kind??'unknown'});}
      const contexts=page.contexts.get(a.sessionId)||[];
      log('context-inventory',{route:'page',session:a.sessionId,contexts});
      for(const c of contexts.slice(0,8))if(await observe(page,a.sessionId,expr,'page-explicit-context',{contextId:c.id}))nonceIds.add(a.id);
    }
  }catch(e){log('page-route-failure',{kind:e.kind??'unknown'});}
  finally{try{await page.send('Target.setAutoAttach',{autoAttach:false,waitForDebuggerOnStart:false,flatten:true});}catch(e){log('page-detach-failure',{kind:e.kind??'unknown'});}}
  }
  if(pageCandidate){
    const result=await probePageHeldWorkerNonce(page,infos,baseline,target.id,nonce);
    log('page-candidate-result',result);
    if(!result.complete||!result.ownedId)throw fail('page-candidate-unresolved');
    nonceIds.add(result.ownedId);
  }else if(pageFirst){await probePage();await probeBrowser();}else{await probeBrowser();await probePage();}
  const before=await census('before-terminate');
  if(pageCandidate&&(!before||![...nonceIds].every(id=>before.some(t=>t.targetId===id))))throw fail('page-candidate-live-missing');
  const terminated=await observe(page,null,'(()=>{window.__held.w.terminate();URL.revokeObjectURL(window.__held.u);return true})()','terminate-request');
  const after=await census('immediate-after-terminate');
  await pause(100);
  const later=await census('later-after-terminate');
  if(pageCandidate&&(!terminated||!after||!later||[after,later].some(s=>s.some(t=>nonceIds.has(t.targetId)))))throw fail('page-candidate-absence-unproven');
  log('diagnostic-result',{ack,terminateRequest:terminated,matchedIds:[...nonceIds],identity:nonceIds.size===1?'singleton-observed':'unknown',workerPidMapping:'unknown',acceptance:false});
}catch(e){log('diagnostic-error',{kind:e.kind??'unknown'});process.exitCode=1;}
finally{
  page?.close();root?.close();
  try{
    // #118 shared shutdown contract: confirm exit before removing the profile,
    // including an already-exited launcher. Discovery failure owns no child.
    if(browser){
      await cleanupBrowserProfile(browser,dir);
      log('launcher-exit-observed',{ok:true});
    }else await rm(dir,{recursive:true,force:true,maxRetries:4,retryDelay:100});
  }catch{
    const running=browser&&browser.exitCode===null&&browser.signalCode===null;
    if(running)log('launcher-exit-observed',{ok:false});
    log('profile-retained',{reason:running?'launcher-exit-not-observed':'cleanup-error'});
    process.exitCode=1;
  }
}
