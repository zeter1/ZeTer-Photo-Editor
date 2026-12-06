import test from 'node:test';
import * as control from '../tools/browser-worker-control-smoke.mjs';
import assert from 'node:assert/strict';
import {validateIndependentWorkerControlEvidence,workerTargetsMatchBaseline,describeControlTargetIdentities,probeHeldWorkerNonce} from '../tools/browser-worker-control-smoke.mjs';
import {createBrowserWorkerTargetTracker} from '../tools/browser-worker-target-census.mjs';
import {summarizeBrowserSamplingTiming} from '../tools/browser-sampling-timing.mjs';

function fixture(){
  const worker=createBrowserWorkerTargetTracker();
  for(const [phase,live] of [
    ['before-import',false],['short-worker-missed',false],
    ['control-worker-live',true],['control-worker-gone',false],['finished',false],
  ])worker.observe(live?[{targetId:'real-target-1',type:'worker',url:'file:///private'}]:[],phase);
  const gap=createBrowserWorkerTargetTracker();
  gap.observe([],'gap-before');
  gap.noteMissingSnapshot('gap-injected');
  gap.observe([{targetId:'real-target-1',type:'worker'}],'gap-after');
  const stages=['before-import','short-worker-missed','control-worker-live',
    'control-worker-gone','finished'];
  const samples=stages.map((phase,i)=>({
    phase,readStartedMs:i*20,elapsedMs:i*20+2,readFinishedMs:i*20+4,
  }));
  return {
    kind:'zpe-independent-chromium-worker-control-v1',schemaVersion:1,
    origin:'real Chromium file:// temporary page',trueOperationPeakKnown:false,
    workerPidMapping:'unknown',
    limitations:'No Worker PID or operation peak evidence',
    control:{baselineWorkerTargetCount:0,
      ephemeralMessageAcknowledged:true,workerReadyAcknowledged:true,
      controlledLiveTargetObserved:true,controlledAbsentAfterTerminate:true,
      periodicPollingDisabled:true,gapMethod:'deliberately-skipped-cdp-target-snapshot'},
    memory:{sampleCount:5,samplingTiming:summarizeBrowserSamplingTiming(samples,0,0),
      browserWorkerTargets:{...worker.report(),availability:'sampled'},
      chromiumProcessLifecycle:{availability:'sampled',sampleCount:5,workerPidMapping:'unknown'},
      linuxProcessIdentity:{availability:'unavailable',workerPidMapping:'unknown',
        provenExitCount:null,snapshotCoverage:{observedAtStart:false}},
      linuxProcessRss:{availability:'unavailable'}},
    injectedGap:gap.report(),
  };
}

test('003T/2b-2: correctly limited control evidence validates without Worker PID inference',()=>{
  const e=fixture();
  assert.equal(validateIndependentWorkerControlEvidence(e),true);
  assert.equal(e.memory.browserWorkerTargets.newTargetObservations,1);
  assert.equal(e.injectedGap.newTargetObservations,0);
  assert.equal(e.injectedGap.snapshotCoverage.unknownAdjacentTransitions,2);
  assert.equal(e.memory.browserWorkerTargets.provenWorkerTerminationCount,null);
});

test('003T/2b-2: forged operation peak, PID join, read gaps and missing live control fail closed',()=>{
  const mutators=[
    e=>{e.trueOperationPeakKnown=true;},
    e=>{e.workerPidMapping='worker:123';},
    e=>{e.workerRssBytes=42;},
    e=>{e.operationPeakRssBytes=999;},
    e=>{e.control.baselineWorkerTargetCount=1;},
    e=>{e.control.ephemeralMessageAcknowledged=false;},
    e=>{e.control.gapMethod='actual-cdp-failure';},
    e=>{e.control.periodicPollingDisabled=false;},
    e=>{e.memory.browserWorkerTargets.milestones[2].workerTargetCount=0;},
    e=>{e.memory.browserWorkerTargets.provenWorkerTerminationCount=1;},
    e=>{e.memory.browserWorkerTargets.workerPidMapping='guessed';},
    e=>{e.memory.browserWorkerTargets.targets[0].url='file:///private';},
    e=>{e.memory.chromiumProcessLifecycle.sampleCount=0;},
    e=>{e.memory.linuxProcessIdentity.provenExitCount=1;},
    e=>{e.memory.samplingTiming.trueOperationPeakKnown=true;},
    e=>{e.injectedGap.newTargetObservations=1;},
    e=>{e.injectedGap.snapshotCoverage.unknownAdjacentTransitions=0;},
    e=>{e.injectedGap.milestones[2].newlyObservedWorkerTargets=1;},
    e=>{e.injectedGap.milestones[1].workerTargetCount=0;},
    e=>{e.origin='synthetic';},
  ];
  for(const mutate of mutators){
    const corrupted=structuredClone(fixture());
    mutate(corrupted);
    assert.throws(()=>validateIndependentWorkerControlEvidence(corrupted),
      /003T Chromium control|Browser sampling timing/);
  }
});

test('003T/2b-2: a skipped CDP target observation cannot establish a PID or target arrival',()=>{
  const tracker=createBrowserWorkerTargetTracker();
  tracker.observe([],'before');
  tracker.noteMissingSnapshot('gap');
  tracker.observe([{targetId:'long-lived',type:'worker'}],'after');
  const report=tracker.report();
  assert.equal(report.newTargetObservations,0);
  assert.equal(report.milestones[2].newlyObservedWorkerTargets,null);
  assert.equal(report.snapshotCoverage.missingSamples,1);
  assert.equal(report.workerPidMapping,'unknown');
  assert.equal(report.provenWorkerTerminationCount,null);
});

test('003T/2f: delayed short-Worker CDP cleanup requires an observed clean controller snapshot',()=>{
  const baseline=new Map([['initial-worker','worker']]);
  const page={targetId:'controller-page',type:'page'};
  const original={targetId:'initial-worker',type:'worker'};
  const transient={targetId:'short-worker',type:'worker'};
  assert.equal(workerTargetsMatchBaseline([page,original,transient],baseline,page.targetId),false,
    'an acknowledged Worker can remain a visible CDP target');
  assert.equal(workerTargetsMatchBaseline([page,original],baseline,page.targetId),true);
  assert.equal(workerTargetsMatchBaseline([page],baseline,page.targetId),false,
    'lost baseline Worker is not successful cleanup');
  assert.equal(workerTargetsMatchBaseline([page,{...original,type:'shared_worker'}],
    baseline,page.targetId),false,'reused target identity with different type is unknown');
  assert.throws(()=>workerTargetsMatchBaseline([],baseline,page.targetId),
    /omitted controller page/,'missing or dropped CDP observations cannot prove absence');
  assert.throws(()=>workerTargetsMatchBaseline([original],baseline,page.targetId),
    /omitted controller page/);
  assert.throws(()=>workerTargetsMatchBaseline([page,original,original],baseline,page.targetId),
    /duplicated CDP target/);
  assert.throws(()=>workerTargetsMatchBaseline([{targetId:'',type:'page'}],
    baseline,page.targetId),/CDP target identity/);
  assert.throws(()=>workerTargetsMatchBaseline(null,baseline,page.targetId),
    /baseline arguments/);
});


test('289 diagnostic: exact owned script match is distinct from unrelated census churn',()=>{
  const baseline=new Map([['old','worker']]);
  const page={targetId:'page',type:'page',browserContextId:'main'};
  const old={targetId:'old',type:'worker',url:'PRIVATE'};
  const unrelated={targetId:'other',type:'service_worker',url:'PRIVATE',browserContextId:'short'};
  const short={targetId:'short',type:'worker',url:'blob:private-short',browserContextId:'short'};
  const held={targetId:'held',type:'worker',url:'blob:private-held',browserContextId:'main'};
  const matchedIds={short:new Set(),held:new Set()};
  const options={shortScriptUrl:short.url,heldScriptUrl:held.url,shortContextId:'short',matchedIds};
  const observe=infos=>describeControlTargetIdentities(infos,baseline,page.targetId,options);
  const missed=observe([page,old,unrelated]);
  assert.equal(missed.short.observation,'unknown');
  assert.equal(missed.held.observation,'unknown');
  assert.equal(missed.atBaseline,false);
  const other={targetId:'unrelated-page',type:'page',browserContextId:'third',url:'PRIVATE'};
  const live=observe([page,old,unrelated,short,held,other]);
  assert.equal(live.targetCount,6);
  assert.equal(live.census.length,6);
  assert.equal(live.census.find(t=>t.id===other.targetId).controllerContext,'mismatch');
  assert.deepEqual(live.short.matches,[{id:'short',context:'match'}]);
  assert.deepEqual(live.held.matches,[{id:'held',context:'match'}]);
  assert.equal(live.census.find(t=>t.id==='held').heldUrlComparison,'exact');
  const shapes=observe([page,old,
    {...held,targetId:'missing',url:undefined},
    {...held,targetId:'empty',url:''},
    {...held,targetId:'other-blob',url:'blob:PRIVATE'},
    {...held,targetId:'redacted',url:'file:///PRIVATE'},
  ]);
  assert.deepEqual(Object.fromEntries(shapes.census.filter(t=>t.type==='worker')
    .map(t=>[t.id,t.heldUrlComparison])),{
    empty:'empty',missing:'missing',old:'non-blob','other-blob':'different-blob',redacted:'non-blob',
  });
  assert.equal(JSON.stringify(shapes).includes('PRIVATE'),false);
  assert.equal(JSON.stringify(shapes).includes('blob:'),false);
  const sticky=observe([page,old,unrelated,{...held,url:'PRIVATE',type:'other'}]);
  assert.equal(sticky.short.observation,'absent');
  assert.equal(sticky.held.observation,'present');
  assert.deepEqual(sticky.held.presentMatchedIds,['held']);
  const gone=observe([page,old,unrelated]);
  assert.equal(gone.held.observation,'absent');
  assert.equal(gone.atBaseline,false,'unrelated service worker still blocks unchanged baseline predicate');
  const lostBaseline=observe([page]);
  assert.equal(lostBaseline.atBaseline,false);
  assert.equal(JSON.stringify(live).includes('blob:'),false);
  assert.equal(JSON.stringify(sticky).includes('PRIVATE'),false);
  assert.equal(JSON.stringify(live).includes('browserContextId'),false);
});

test('289 diagnostic: malformed snapshots, context mismatch and ambiguity cannot imply unique identity',()=>{
  const page={targetId:'page',type:'page',browserContextId:'main'};
  const candidate={targetId:'candidate',type:'worker',url:'blob:private-held'};
  const matchedIds={short:new Set(),held:new Set()};
  const options={heldScriptUrl:candidate.url,matchedIds};
  const observe=infos=>describeControlTargetIdentities(infos,new Map(),page.targetId,options);
  assert.throws(()=>observe([candidate]),/omitted controller page/);
  assert.throws(()=>observe([page,candidate,candidate]),/duplicated CDP target/);
  assert.equal(matchedIds.held.size,0);
  assert.throws(()=>describeControlTargetIdentities([page,candidate],new Map(),page.targetId,
    {...options,shortScriptUrl:candidate.url}),/identities overlap/);
  assert.equal(matchedIds.held.size,0);
  assert.equal(observe([page,{...candidate,browserContextId:'wrong'}]).held.observation,'unknown');
  assert.equal(observe([page,{...candidate,type:'service_worker'}]).held.observation,'unknown');
  const uncertain=observe([page,candidate]);
  assert.deepEqual(uncertain.held.matches,[{id:'candidate',context:'unknown'}]);
  const multiple=observe([page,candidate,{...candidate,targetId:'second',browserContextId:'main'}]);
  assert.equal(multiple.held.ambiguous,true);
  assert.deepEqual(multiple.held.everMatched,['candidate','second']);
  assert.throws(()=>observe(null),/baseline arguments/);
  assert.deepEqual([...matchedIds.held],['candidate','second']);
  assert.equal(observe([page]).held.ambiguous,true);
});

test('289 diagnostic: scoped held nonce probes only new dedicated targets and never exports nonce',async()=>{
  const nonce='12345678-1234-4321-8123-123456789abc';
  const page={targetId:'page',type:'page',browserContextId:'main'};
  const t=(targetId,type='worker',browserContextId='main')=>({targetId,type,browserContextId});
  const baseline=new Map([['old','worker']]);
  const infos=[page,t('old'),t('held'),t('unrelated'),t('service','service_worker'),t('foreign','worker','other'),{targetId:'unknown',type:'worker'}];
  const calls=[];
  const root={async send(method,params,session){
    calls.push([method,params,session]);
    if(method==='Target.attachToTarget')return {sessionId:params.targetId};
    if(method==='Runtime.evaluate'){
      assert.ok(params.expression.includes(nonce));
      assert.ok(params.expression.includes('DedicatedWorkerGlobalScope'));
      return {result:{type:'boolean',value:session==='held'}};
    }
    assert.equal(method,'Target.detachFromTarget');
    return {};
  }};
  const result=await probeHeldWorkerNonce(root,infos,baseline,page.targetId,nonce);
  assert.deepEqual(result.probes,[
    {id:'held',observation:'match',detached:true},
    {id:'unrelated',observation:'mismatch',detached:true},
  ]);
  assert.deepEqual(result.matchedIds,['held']);
  assert.equal(result.ambiguous,false);
  const describe=(targets,ids)=>describeControlTargetIdentities(targets,baseline,page.targetId,
    {nonceMatchedIds:new Set(ids)}).heldNonce;
  assert.equal(describe(infos,[]).observation,'unknown');
  assert.equal(describe(infos,result.matchedIds).observation,'present');
  assert.equal(describe([page,t('held','other','other')],result.matchedIds).observation,'present');
  assert.equal(describe([page,t('unrelated')],result.matchedIds).observation,'absent');
  assert.equal(describe(infos,['held','unrelated']).observation,'unknown');
  assert.equal(describe(infos,['held','unrelated']).ambiguous,true);
  assert.throws(()=>describe([t('held')],result.matchedIds),/omitted controller page/);
  assert.equal(JSON.stringify(result).includes(nonce),false);
  assert.deepEqual(calls.filter(c=>c[0]==='Target.attachToTarget').map(c=>c[1].targetId),['held','unrelated']);
  assert.equal(calls.filter(c=>c[0]==='Target.detachFromTarget').length,2);
  const count=calls.length;
  await assert.rejects(probeHeldWorkerNonce(root,[page,t('held'),t('held')],baseline,page.targetId,nonce),/duplicated/);
  assert.equal(calls.length,count);
});

test('289 diagnostic: probe failure and ambiguity cannot be mistaken for an exact match',async()=>{
  const nonce='12345678-1234-4321-8123-123456789abc';
  const page={targetId:'page',type:'page',browserContextId:'main'};
  const infos=[page,...['a','b','c','d'].map(targetId=>({targetId,type:'worker',browserContextId:'main'}))];
  const root={async send(method,params,session){
    if(method==='Target.attachToTarget'){
      if(params.targetId==='c')throw new Error('PRIVATE');
      return {sessionId:params.targetId};
    }
    if(method==='Runtime.evaluate'){
      if(session==='d')return {exceptionDetails:{text:'PRIVATE'}};
      return {result:{type:'boolean',value:true}};
    }
    if(params.sessionId==='b')throw new Error('PRIVATE');
    return {};
  }};
  const result=await probeHeldWorkerNonce(root,infos,new Map(),page.targetId,nonce);
  assert.deepEqual(result.matchedIds,['a','b']);
  assert.equal(result.ambiguous,true);
  assert.deepEqual(result.probes,[
    {id:'a',observation:'match',detached:true},
    {id:'b',observation:'match',detached:false,detachFailure:'unknown-error'},
    {id:'c',observation:'unknown',detached:null,failure:{stage:'attach',kind:'unknown-error'}},
    {id:'d',observation:'unknown',detached:true,failure:{stage:'evaluate',kind:'exception'}},
  ]);
  assert.equal(JSON.stringify(result).includes('PRIVATE'),false);
});


test('289 diagnostic: sanitized probe failures distinguish attach, evaluate and detach',async()=>{
  const nonce='12345678-1234-4321-8123-123456789abc';
  const page={targetId:'page',type:'page',browserContextId:'main'};
  const ids=['attach-timeout','malformed-attach','eval-timeout','wrong-session','exception','non-boolean','detach-error','unclassified'];
  const infos=[page,...ids.map(targetId=>({targetId,type:'worker',browserContextId:'main'}))];
  const fail=kind=>Object.assign(new Error('PRIVATE '+nonce),{cdpFailure:kind});
  const root={async send(method,params,session){
    if(method==='Target.attachToTarget'){
      if(params.targetId==='attach-timeout')throw fail('timeout');
      if(params.targetId==='malformed-attach')return {};
      if(params.targetId==='unclassified')throw fail('PRIVATE');
      return {sessionId:params.targetId};
    }
    if(method==='Runtime.evaluate'){
      if(session==='eval-timeout')throw fail('timeout');
      if(session==='wrong-session')throw fail('session-mismatch');
      if(session==='exception')return {exceptionDetails:{text:'PRIVATE'}};
      if(session==='non-boolean')return {result:{type:'object',value:null}};
      return {result:{type:'boolean',value:true}};
    }
    if(params.sessionId==='detach-error')throw fail('protocol-error');
    return {};
  }};
  const result=await probeHeldWorkerNonce(root,infos,new Map(),page.targetId,nonce);
  assert.deepEqual(result.probes,[
    {id:'attach-timeout',observation:'unknown',detached:null,failure:{stage:'attach',kind:'timeout'}},
    {id:'malformed-attach',observation:'unknown',detached:null,failure:{stage:'attach',kind:'invalid-response'}},
    {id:'eval-timeout',observation:'unknown',detached:true,failure:{stage:'evaluate',kind:'timeout'}},
    {id:'wrong-session',observation:'unknown',detached:true,failure:{stage:'evaluate',kind:'session-mismatch'}},
    {id:'exception',observation:'unknown',detached:true,failure:{stage:'evaluate',kind:'exception'}},
    {id:'non-boolean',observation:'unknown',detached:true,failure:{stage:'evaluate',kind:'non-boolean-result'}},
    {id:'detach-error',observation:'match',detached:false,detachFailure:'protocol-error'},
    {id:'unclassified',observation:'unknown',detached:null,failure:{stage:'attach',kind:'unknown-error'}},
  ]);
  assert.deepEqual(result.matchedIds,['detach-error']);
  assert.equal(JSON.stringify(result).includes('PRIVATE'),false);
  assert.equal(JSON.stringify(result).includes(nonce),false);
});

test('289 short scope: disposal ACK and sticky context targets, not unrelated controller churn',()=>{
  const page={targetId:'page',type:'page',browserContextId:'main'};
  const shortPage={targetId:'short-page',type:'page',browserContextId:'short'};
  const shortService={targetId:'short-service',type:'service_worker',browserContextId:'short'};
  const other={targetId:'other-service',type:'service_worker',browserContextId:'main'};
  const scope=control.createShortContextLifecycle([page],page.targetId,'short',shortPage.targetId);
  scope.observeBeforeDisposal([page,shortPage,shortService,other]);
  assert.equal(scope.isDisposed([page,other],[]),false,'missing disposal ACK');
  scope.acknowledgeDisposal();
  assert.equal(scope.isDisposed([page,other],['short']),false,'context still listed');
  assert.equal(scope.isDisposed([page,other,{targetId:'short-service',type:'other'}],[]),false,'sticky ID despite metadata change');
  assert.equal(scope.isDisposed([page,other],[]),true);
  assert.deepEqual(scope.observedIds.sort(),['short-page','short-service']);
  assert.equal(scope.isDisposed([page,other,{...shortPage,browserContextId:'main'}],[]),false);
});
test('289 short scope: incomplete, duplicate, ambiguous or unknown context snapshots fail closed',()=>{
  const page={targetId:'page',type:'page',browserContextId:'main'};
  const shortPage={targetId:'short-page',type:'page',browserContextId:'short'};
  const make=()=>control.createShortContextLifecycle([page],page.targetId,'short',shortPage.targetId);
  assert.throws(()=>control.createShortContextLifecycle([page],page.targetId,'main',shortPage.targetId));
  assert.throws(()=>make().observeBeforeDisposal([page]));
  assert.throws(()=>make().observeBeforeDisposal([page,{...shortPage,browserContextId:'main'}]));
  const scope=make();
  scope.observeBeforeDisposal([page,shortPage]);
  scope.acknowledgeDisposal();
  assert.throws(()=>scope.isDisposed([page,page],[]));
  assert.throws(()=>scope.isDisposed([],[]));
  assert.throws(()=>scope.isDisposed([page],null));
  assert.throws(()=>scope.isDisposed([page],['foreign','foreign']));
  assert.equal(scope.isDisposed([page,{targetId:'unknown',type:'worker'}],[]),false);
  assert.equal(scope.isDisposed([page,{targetId:'late',type:'service_worker',browserContextId:'short'}],[]),false);
  assert.equal(scope.isDisposed([page,{targetId:'late',type:'other',browserContextId:'main'}],[]),false);
  assert.equal(scope.isDisposed([page],[]),true);
});
