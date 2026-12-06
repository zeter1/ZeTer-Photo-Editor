import test from 'node:test';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import * as control from '../tools/browser-worker-control-smoke.mjs';

const nonce='12345678-1234-4321-8123-123456789abc';
const controller={targetId:'page',type:'page',browserContextId:'main'};
const worker=(targetId,browserContextId='main')=>({targetId,type:'worker',browserContextId});
const held=worker('held'),other=worker('other');
const baseline=new Map([['old','worker']]);

function fixture({targets=[held],values={held:true,other:false},missingContext=false,
  duplicate=false,disableFailure=false,wrongSession=false,missingAttachment=false,
  unrelatedAttachment=false,unresolvedAttachment=false,contextCleared=false}={}){
  const calls=[],listeners=new Set();
  const event=(method,params,sessionId)=>{for(const f of listeners)f({method,params,...(sessionId?{sessionId}:{})});};
  const attach=t=>event('Target.attachedToTarget',{sessionId:'s-'+t.targetId,targetInfo:t});
  const page={onEvent(f){listeners.add(f);return ()=>listeners.delete(f);},
    async send(method,params={},session=null){
      calls.push({method,params,session});
      if(method==='Target.setAutoAttach'){
        if(params.autoAttach){
          assert.deepEqual(params.filter,[{type:'worker',exclude:false},{exclude:true}]);
          if(!missingAttachment)for(const t of targets)attach(t);
          if(duplicate)attach(targets[0]);
          if(unrelatedAttachment)attach(worker('foreign','outside'));
          if(unresolvedAttachment)attach(worker('unlisted'));
        }else if(disableFailure)throw Error('PRIVATE '+nonce);
        return {};
      }
      if(method==='Runtime.enable'){
        if(!missingContext)event('Runtime.executionContextCreated',{context:{id:7,uniqueId:'ctx-'+session}},wrongSession?'wrong':session);
        return {};
      }
      if(method==='Runtime.evaluate'){
        assert.ok(params.expression.includes(nonce));
        assert.ok(params.expression.includes('DedicatedWorkerGlobalScope'));
        if(params.contextId!==undefined)assert.equal(params.contextId,7);
        if(contextCleared&&params.contextId!==undefined)event('Runtime.executionContextsCleared',{},session);
        return {result:{type:'boolean',value:values[session.slice(2)]??false}};
      }
      throw Error('unexpected command '+method);
    }};
  return {page,calls,listeners};
}
async function probe(f,infos=[controller,held]){
  assert.equal(typeof control.probePageHeldWorkerNonce,'function','missing scoped page nonce probe');
  const r=await control.probePageHeldWorkerNonce(f.page,infos,baseline,'page',nonce);
  assert.equal(f.listeners.size,0,'event subscription must be removed');
  assert.equal(JSON.stringify(r).includes(nonce),false);
  assert.equal(JSON.stringify(r).includes('PRIVATE'),false);
  return r;
}

test('289 page route: explicit session/context match, unrelated targets never evaluated',async()=>{
  const f=fixture({targets:[held,other],unrelatedAttachment:true});
  const r=await probe(f,[controller,held,other,worker('old'),worker('foreign','outside'),{targetId:'service',type:'service_worker',browserContextId:'main'}]);
  assert.equal(r.ownedId,'held');
  assert.equal(r.complete,true);
  assert.equal(r.autoAttachDisabled,true);
  assert.deepEqual(r.matchedIds,['held']);
  assert.deepEqual(r.probes[0].proof,{sessionId:'s-held',contextId:7,contextUniqueId:'ctx-s-held',defaultMatch:true,explicitMatch:true,challengeSha256:createHash('sha256').update(nonce).digest('hex')});
  assert.deepEqual(f.calls.filter(c=>c.method==='Runtime.evaluate').map(c=>c.session),['s-held','s-held','s-other','s-other']);
  assert.equal(f.calls.some(c=>c.method==='Target.attachToTarget'),false);
});

test('289 page route: ambiguity, unresolved candidate and invalid event scope fail closed',async()=>{
  for(const options of [
    {targets:[held,other],values:{held:true,other:true}},
    {targets:[held],missingContext:true},
    {targets:[held],missingAttachment:true},
    {targets:[held],duplicate:true},
    {targets:[held],wrongSession:true},
    {targets:[held],contextCleared:true},
    {targets:[held],disableFailure:true},
    {targets:[held],unresolvedAttachment:true},
  ]){
    const f=fixture(options),r=await probe(f,[controller,...options.targets]);
    assert.equal(r.ownedId,null,JSON.stringify(options));
    assert.equal(r.complete,false);
  }
  const f=fixture();
  const r=await probe(f,[controller,held,other]);
  assert.equal(r.ownedId,null,'unresolved candidate cannot be ignored');
  assert.equal(r.complete,false);
});

test('289 page route: missing/duplicate census rejected and unknown-context candidates cannot certify ownership',async()=>{
  for(const infos of [null,[held],[controller,held,held]]){
    const f=fixture();
    await assert.rejects(async()=>probe(f,infos),/baseline arguments|omitted controller page|duplicated CDP target/);
    assert.equal(f.calls.length,0);
  }
  const f=fixture();
  const r=await probe(f,[controller,held,{targetId:'unscoped',type:'worker'}]);
  assert.equal(r.ownedId,null);
  assert.equal(r.complete,false);
});

test('289 page route: a false nonce never becomes a positive owned identity',async()=>{
  const f=fixture({values:{held:false}});
  const r=await probe(f);
  assert.equal(r.ownedId,null);
  assert.equal(r.complete,false);
  assert.deepEqual(r.matchedIds,[]);
});
