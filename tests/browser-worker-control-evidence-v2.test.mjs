import test from 'node:test';
import assert from 'node:assert/strict';
import {createBrowserWorkerTargetTracker} from '../tools/browser-worker-target-census.mjs';
import {summarizeBrowserSamplingTiming} from '../tools/browser-sampling-timing.mjs';
const verify=async e=>(await import('../tools/browser-worker-control-evidence-v2.mjs')).validateWorkerControlEvidenceV2(e);
const t=(targetId,type,browserContextId)=>({targetId,type,browserContextId});
const page=t('page','page','main'), short=t('short-page','page','short'),
  transient=t('short-service','service_worker','short'), other=t('unrelated','service_worker','main'),
  held=t('held','worker','main'), mismatch=t('mismatch','worker','main');
const samplePhases=['before-import','short-worker-missed','control-worker-live','control-worker-gone','finished'];
function fixture(){
  const raw=(phase,targets,contextIds)=>({phase,targets:targets?.map(v=>({...v,shortUrlExact:false,heldUrlExact:false}))??null,
    ...(contextIds?{contextIds}: {})});
  const observations=[
    raw('sampler-before-import',[page]),raw('baseline',[page]),
    raw('short-context-created',[page,short],['short']),
    raw('before-short-context-disposal',[page,short,transient,other],['short']),
    raw('waiting-for-short-context',[page,other,t('short-service','other',null)],[]),
    raw('waiting-for-short-context',[page,other],[]),
    raw('sampler-short-worker-missed',[page,other]),raw('gap-before',[page,other]),
    raw('gap-injected',null),raw('waiting-for-live',[page,other,held,mismatch]),
    raw('gap-after',[page,other,held,mismatch]),raw('sampler-control-worker-live',[page,other,held,mismatch]),
    raw('before-held-terminate',[page,other,held,mismatch]),
    raw('held-probe-verified',[page,other,held,mismatch]),
    raw('waiting-for-held-gone',[page,other,mismatch]),
    raw('sampler-control-worker-gone',[page,other,mismatch]),raw('sampler-finished',[page,other,mismatch]),
  ];
  const sample=createBrowserWorkerTargetTracker(), gap=createBrowserWorkerTargetTracker();
  for(const phase of samplePhases)sample.observe(observations.find(s=>s.phase==='sampler-'+phase).targets,phase);
  gap.observe(observations.find(s=>s.phase==='gap-before').targets,'gap-before');
  gap.noteMissingSnapshot('gap-injected');
  gap.observe(observations.find(s=>s.phase==='gap-after').targets,'gap-after');
  const proof=(id,value)=>({sessionId:'session-'+id,contextId:1,contextUniqueId:'context-'+id,defaultMatch:value,explicitMatch:value,challengeSha256:'b'.repeat(64)});
  return {
    kind:'zpe-independent-chromium-worker-control-v2',schemaVersion:2,
    origin:'real Chromium file:// temporary page',trueOperationPeakKnown:false,workerPidMapping:'unknown',
    limitations:'No Worker PID or operation peak evidence',
    control:{baselineWorkerTargetCount:0,ephemeralMessageAcknowledged:true,workerReadyAcknowledged:true,
      controlledLiveTargetObserved:true,controlledAbsentAfterTerminate:true,periodicPollingDisabled:true,
      gapMethod:'deliberately-skipped-cdp-target-snapshot'},
    identity:{controllerId:'page',controllerContextId:'main',shortPageId:'short-page',shortContextId:'short',
      shortObservedIds:['short-page','short-service'],disposalAcknowledged:true,terminateAcknowledged:true,
      acknowledgements:{short:{source:'short-page-message',expectedSha256:'a'.repeat(64),observedSha256:'a'.repeat(64)},
        held:{source:'controller-page-message',expectedSha256:'b'.repeat(64),observedSha256:'b'.repeat(64)}},
      heldProbe:{scope:'controller-context',probes:[{id:'held',observation:'match',proof:proof('held',true)},
        {id:'mismatch',observation:'mismatch',proof:proof('mismatch',false)}],
        matchedIds:['held'],ambiguous:false,autoAttachDisabled:true,complete:true,ownedId:'held'},
      observations},
    memory:{sampleCount:5,samplingTiming:summarizeBrowserSamplingTiming(samplePhases.map((phase,i)=>({
      phase,readStartedMs:i*20,elapsedMs:i*20+2,readFinishedMs:i*20+4})),0,0),
      browserWorkerTargets:{...sample.report(),unavailableReason:null},
      chromiumProcessLifecycle:{availability:'sampled',sampleCount:5,workerPidMapping:'unknown'},
      linuxProcessIdentity:{availability:'unavailable',workerPidMapping:'unknown',provenExitCount:null,
        snapshotCoverage:{observedAtStart:false}},linuxProcessRss:{availability:'unavailable'}},
    injectedGap:gap.report(),
  };
}
test('289 v2 replays actual sampler and gap census despite unrelated churn',async()=>{
  assert.equal(await verify(fixture()),true);
});
test('289 v2 refuses contradictory polling and unsupported nested OS claims',async()=>{
  for(const [name,mutate] of [
    ['periodic',e=>{e.memory.samplingTiming.periodicSamples=1;e.memory.samplingTiming.pollsAttempted=1;}],
    ['attempted poll',e=>{e.memory.samplingTiming.pollsAttempted=1;e.memory.samplingTiming.pollsSkippedBusy=1;}],
    ['Worker PID',e=>{e.memory.chromiumProcessLifecycle.workerPid=12345;}],
    ['operation peak',e=>{e.memory.linuxProcessRss.operationPeakRssBytes=12345;}],
    ['proven termination',e=>{e.memory.chromiumProcessLifecycle.provenWorkerTerminationCount=1;}],
    ['nested process claim',e=>{e.memory.linuxProcessIdentity.processes=[{pid:12345,workerPid:12345}];}],
    ['nested coverage claim',e=>{e.memory.linuxProcessIdentity.snapshotCoverage.provenWorkerTerminationCount=1;}],
    ['nested milestone claim',e=>{e.memory.chromiumProcessLifecycle.milestones=[{phase:'finished',workerPid:12345}];}],
  ]){
    const e=fixture();mutate(e);
    await assert.rejects(()=>verify(e),/003T Worker control v2|Browser sampling timing/,name);
  }
});
test('289 v2 refuses old receipts and forged ownership, coverage, scope or acknowledgement',async()=>{
  const snap=(e,phase)=>e.identity.observations.find(s=>s.phase===phase);
  const mutations=[
    e=>{e.schemaVersion=1;e.kind='zpe-independent-chromium-worker-control-v1';delete e.identity;},
    e=>{e.identity.disposalAcknowledged=false;},
    e=>{e.identity.acknowledgements.short.observedSha256='c'.repeat(64);},
    e=>{e.identity.heldProbe.probes[0].proof.challengeSha256='a'.repeat(64);},
    e=>{snap(e,'waiting-for-short-context').targets=null;},
    e=>{e.control.ephemeralMessageAcknowledged=false;},
    e=>{e.control.workerReadyAcknowledged=false;},
    e=>{e.identity.terminateAcknowledged=false;},
    e=>{e.identity.shortObservedIds=['short-page'];},
    e=>{e.identity.heldProbe.ownedId='mismatch';},
    e=>{e.identity.heldProbe.probes[0].proof.explicitMatch=false;},
    e=>{e.identity.heldProbe.probes[1].observation='unknown';},
    e=>{e.identity.heldProbe.probes[1].proof.sessionId=e.identity.heldProbe.probes[0].proof.sessionId;},
    e=>{e.identity.heldProbe.matchedIds.push('mismatch');},
    e=>{e.identity.observations.splice(e.identity.observations.findIndex(s=>s.phase==='sampler-finished'),1);},
    e=>{e.identity.observations.push(structuredClone(snap(e,'sampler-finished')));},
    e=>{snap(e,'sampler-control-worker-live').targets=null;},
    e=>{snap(e,'sampler-control-worker-live').targets.push(snap(e,'sampler-control-worker-live').targets[0]);},
    e=>{snap(e,'sampler-control-worker-gone').targets.push({...held,type:'other',browserContextId:'elsewhere',shortUrlExact:false,heldUrlExact:false});},
    e=>{snap(e,'sampler-finished').targets.push({...transient,type:'other',browserContextId:null,shortUrlExact:false,heldUrlExact:false});},
    e=>{snap(e,'before-held-terminate').targets.push({...held,targetId:'unresolved',shortUrlExact:false,heldUrlExact:false});},
    e=>{snap(e,'gap-after').targets[2].heldUrlExact=true;snap(e,'gap-after').targets[3].heldUrlExact=true;},
    e=>{snap(e,'held-probe-verified').targets=snap(e,'held-probe-verified').targets.filter(t=>t.targetId!=='held');},
    e=>{snap(e,'gap-injected').targets=[];},
    e=>{e.memory.browserWorkerTargets.milestones[2].workerTargetCount=999;},
    e=>{e.injectedGap.snapshotCoverage.unknownAdjacentTransitions=0;},
    e=>{e.memory.browserWorkerTargets.provenWorkerTerminationCount=1;},
    e=>{e.workerPidMapping='guessed';},
    e=>{snap(e,'sampler-finished').targets[0].url='file:///PRIVATE';},
  ];
  for(const [i,mutate] of mutations.entries()){
    const e=fixture();mutate(e);
    await assert.rejects(()=>verify(e),/003T Worker control v2|Browser sampling timing/,String(i));
  }
});
