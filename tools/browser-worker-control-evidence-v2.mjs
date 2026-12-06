// #289: offline receipt verification. No live harness predicates or claimed
// summary counters are used to decide ownership. Reconstruct membership from
// the full sanitized responses and replay the general census independently of
// the live sampler. This is consistency evidence, not cryptographic attestation.
import {isDeepStrictEqual} from 'node:util';
import {createBrowserWorkerTargetTracker} from './browser-worker-target-census.mjs';
import {validateBrowserSamplingTiming} from './browser-sampling-timing.mjs';

const require=(condition,message)=>{if(!condition)throw Error('003T Worker control v2: '+message);};
const id=v=>typeof v==='string'&&/^[a-zA-Z0-9_.:-]{1,256}$/.test(v);
const keys=(obj,expected)=>obj&&typeof obj==='object'&&!Array.isArray(obj)&&
  Object.keys(obj).sort().join(',')===expected.split(',').sort().join(',');
const uniqueIds=values=>Array.isArray(values)&&values.every(id)&&new Set(values).size===values.length;
const sameIds=(a,b)=>uniqueIds(a)&&isDeepStrictEqual([...a].sort(),[...b].sort());
const workerTypes=new Set(['worker','shared_worker','service_worker']);
const samplePhases=['before-import','short-worker-missed','control-worker-live','control-worker-gone','finished'];

function verifyIdentity(identity){
  require(keys(identity,'controllerId,controllerContextId,shortPageId,shortContextId,shortObservedIds,disposalAcknowledged,terminateAcknowledged,acknowledgements,heldProbe,observations'),
    'invalid identity record');
  const {controllerId,controllerContextId,shortPageId,shortContextId,observations,heldProbe}=identity;
  require([controllerId,controllerContextId,shortPageId,shortContextId].every(id)&&
    controllerId!==shortPageId&&controllerContextId!==shortContextId&&
    identity.disposalAcknowledged===true&&identity.terminateAcknowledged===true,'missing exact scope or command ACK');
  const ack=identity.acknowledgements;
  const validAck=(a,source)=>keys(a,'source,expectedSha256,observedSha256')&&a.source===source&&
    typeof a.expectedSha256==='string'&&/^[a-f0-9]{64}$/.test(a.expectedSha256)&&a.expectedSha256===a.observedSha256;
  require(keys(ack,'short,held')&&validAck(ack.short,'short-page-message')&&
    validAck(ack.held,'controller-page-message')&&ack.short.expectedSha256!==ack.held.expectedSha256,
    'independent page message challenge mismatch');
  require(Array.isArray(observations)&&observations.length<=1024,'invalid observation sequence');
  let cursor=0;
  const one=phase=>{
    const s=observations[cursor++];
    require(s?.phase===phase,'missing, duplicated or out-of-order snapshot: '+phase);
    const withContexts=['short-context-created','before-short-context-disposal','waiting-for-short-context'].includes(phase);
    require(keys(s,withContexts?'phase,targets,contextIds':'phase,targets'),'invalid observation fields');
    if(phase==='gap-injected'){
      require(s.targets===null,'injected gap must not contain a snapshot');
      return s;
    }
    require(Array.isArray(s.targets)&&s.targets.length<=2048,'missing or oversized snapshot');
    const ids=new Set();
    for(const t of s.targets){
      require(keys(t,'targetId,type,browserContextId,shortUrlExact,heldUrlExact')&&
        id(t.targetId)&&id(t.type)&&(t.browserContextId===null||id(t.browserContextId))&&
        typeof t.shortUrlExact==='boolean'&&typeof t.heldUrlExact==='boolean'&&
        !ids.has(t.targetId),'invalid or duplicated target identity');
      ids.add(t.targetId);
    }
    require(s.targets.some(t=>t.targetId===controllerId&&t.type==='page'&&
      t.browserContextId===controllerContextId),'controller identity omitted or changed');
    if(withContexts)require(uniqueIds(s.contextIds),'invalid context enumeration');
    return s;
  };
  const many=phase=>{
    const out=[one(phase)];
    while(observations[cursor]?.phase===phase)out.push(one(phase));
    return out;
  };
  const first=one('sampler-before-import'),baseline=one('baseline');
  const created=one('short-context-created'),before=one('before-short-context-disposal');
  const shortWait=many('waiting-for-short-context');
  const shortSample=one('sampler-short-worker-missed'),gapBefore=one('gap-before');
  const gapInjected=one('gap-injected');
  const liveWait=many('waiting-for-live');
  const gapAfter=one('gap-after'),liveSample=one('sampler-control-worker-live'),probe=one('before-held-terminate');
  const verified=one('held-probe-verified');
  const heldWait=many('waiting-for-held-gone');
  const gone=one('sampler-control-worker-gone'),finished=one('sampler-finished');
  require(cursor===observations.length,'unexpected trailing observations');

  const original=new Set([...first.targets,...baseline.targets].map(t=>t.targetId));
  require(!original.has(shortPageId)&&[first,baseline].every(s=>s.targets.every(t=>
    t.browserContextId!==shortContextId&&!t.shortUrlExact&&!t.heldUrlExact)),'short identity overlaps baseline');
  const shortOwned=new Set([shortPageId]);
  for(const s of [created,before]){
    require(s.contextIds.includes(shortContextId)&&s.targets.some(t=>t.targetId===shortPageId&&
      t.type==='page'&&t.browserContextId===shortContextId),'missing created context/page identity');
  }
  const shortBoundary=shortWait.at(-1);
  require(!shortBoundary.contextIds.includes(shortContextId),'disposed context still enumerated');
  const observeShort=(s,requireAbsent)=>{
    for(const t of s.targets){
      if(t.browserContextId===shortContextId){
        require(!original.has(t.targetId),'baseline target reused by short context');
        shortOwned.add(t.targetId);
      }
      require(!t.shortUrlExact||shortOwned.has(t.targetId),'short URL conflicts with scoped ownership');
    }
    const unresolved=s.targets.some(t=>!original.has(t.targetId)&&!shortOwned.has(t.targetId)&&t.browserContextId===null);
    if(requireAbsent)require(!unresolved&&!s.targets.some(t=>shortOwned.has(t.targetId)),
      'short identity still present or unresolved at cleanup boundary');
    else if(s===created||s===before)require(!unresolved,'unresolved short-context target');
  };
  for(const s of [created,before,...shortWait])observeShort(s,s===shortBoundary);
  for(const s of [shortSample,gapBefore,...liveWait,gapAfter,liveSample,probe,verified,...heldWait,gone,finished])observeShort(s,true);
  require(sameIds(identity.shortObservedIds,shortOwned),'forged or incomplete short observed IDs');

  require(keys(heldProbe,'scope,probes,matchedIds,ambiguous,autoAttachDisabled,complete,ownedId')&&
    heldProbe.scope==='controller-context'&&heldProbe.ambiguous===false&&heldProbe.autoAttachDisabled===true&&
    heldProbe.complete===true&&id(heldProbe.ownedId)&&Array.isArray(heldProbe.probes)&&
    heldProbe.probes.length>0&&heldProbe.probes.length<=8,'invalid held probe');
  const ownedId=heldProbe.ownedId;
  require(!original.has(ownedId)&&!shortOwned.has(ownedId),'held identity overlaps earlier scope');
  const preHeld=[first,baseline,created,before,...shortWait,shortSample,gapBefore];
  require(preHeld.every(s=>s.targets.every(t=>t.targetId!==ownedId&&!t.heldUrlExact)),'held identity present before launch');
  const candidateIds=probe.targets.filter(t=>t.type==='worker'&&!original.has(t.targetId)&&
    t.browserContextId===controllerContextId).map(t=>t.targetId);
  const resolved=new Set(),sessions=new Set(),contexts=new Set(),matches=[];
  for(const p of heldProbe.probes){
    require(keys(p,'id,observation,proof')&&id(p.id)&&!resolved.has(p.id)&&
      ['match','mismatch'].includes(p.observation),'duplicate or unresolved probe');
    const proof=p.proof;
    require(keys(proof,'sessionId,contextId,contextUniqueId,defaultMatch,explicitMatch,challengeSha256')&&
      proof.challengeSha256===ack.held.expectedSha256&&
      id(proof.sessionId)&&!sessions.has(proof.sessionId)&&Number.isSafeInteger(proof.contextId)&&
      proof.contextId>0&&id(proof.contextUniqueId)&&!contexts.has(proof.contextUniqueId)&&
      proof.defaultMatch===(p.observation==='match')&&proof.explicitMatch===proof.defaultMatch,
      'inconsistent session/context nonce proof');
    resolved.add(p.id);sessions.add(proof.sessionId);contexts.add(proof.contextUniqueId);
    if(p.observation==='match')matches.push(p.id);
  }
  require(sameIds([...resolved],candidateIds)&&sameIds(matches,[ownedId])&&
    sameIds(heldProbe.matchedIds,[ownedId]),'ambiguous or incomplete exact owned identity');
  const live=[...liveWait,gapAfter,liveSample,probe,verified],after=[...heldWait,gone,finished];
  for(const s of [...live,...after]){
    require(s.targets.every(t=>!t.heldUrlExact||t.targetId===ownedId),'conflicting held URL identity');
    require(s.targets.every(t=>t.type!=='worker'||original.has(t.targetId)||
      (t.browserContextId!==null&&t.browserContextId!==controllerContextId)||resolved.has(t.targetId)),
      'unresolved dedicated Worker candidate');
  }
  for(const s of [liveWait.at(-1),gapAfter,liveSample,probe,verified])
    require(s.targets.some(t=>t.targetId===ownedId&&t.type==='worker'&&
      t.browserContextId===controllerContextId),'exact held identity missing at live boundary');
  for(const s of [heldWait.at(-1),gone,finished])
    require(s.targets.every(t=>t.targetId!==ownedId),'sticky held identity still present after terminate');
  return {baseline, samples:[first,shortSample,liveSample,gone,finished],gapBefore,gapInjected,gapAfter};
}

// The OS summaries are observational metadata, not replayable raw PID/RSS
// evidence. Permit only the sampler's known fields, including nested records;
// otherwise unsupported attribution/peak/exit claims can hide inside a receipt.
function verifyOsSummaryFields(p,l,rss){
  const scalar=v=>v===null||typeof v==='string'||typeof v==='boolean'||Number.isFinite(v);
  const fields=(obj,allowed,nested={})=>obj&&typeof obj==='object'&&!Array.isArray(obj)&&
    Object.entries(obj).every(([k,v])=>allowed.split(',').includes(k)&&
      (Object.hasOwn(nested,k)?nested[k](v):scalar(v)));
  const records=(allowed)=>v=>Array.isArray(v)&&v.every(item=>fields(item,allowed));
  const coverage=v=>fields(v,'observedSamples,missingSamples,observedAtStart,observedAtFinish,firstObservedPhase,lastObservedPhase,observedAdjacentTransitions,unknownAdjacentTransitions,missingMilestonePhases,gaps',{
    missingMilestonePhases:v=>Array.isArray(v)&&v.every(x=>typeof x==='string'),
    gaps:records('missingSamples,firstMissingPhase,lastMissingPhase,previousObservedPhase,nextObservedPhase'),
  });
  const typeCounts=v=>v&&typeof v==='object'&&!Array.isArray(v)&&
    Object.values(v).every(n=>Number.isSafeInteger(n)&&n>=0);
  require(fields(p,'metric,snapshotCoverage,availability,unavailableReason,sampleCount,firstProcessCount,uniquePidsSeen,maxSampledPidCount,newPidObservations,missingPidObservations,maximumObservedTypes,milestones,workerPidMapping,limitations',{
    snapshotCoverage:coverage,maximumObservedTypes:typeCounts,
    milestones:records('phase,processCount,newlyObservedPids,missingPreviouslyObservedPids'),
  })&&fields(l,'metric,availability,sampleCount,uniqueProcessIdentities,newIdentityObservations,missingIdentityObservations,reusedPidObservations,lastObservationPhase,lastSnapshotObserved,observedAtLastSnapshotCount,noLongerObservedAtLastSnapshotCount,provenExitCount,processes,milestones,workerPidMapping,limitations,snapshotCoverage,unavailableReason',{
    snapshotCoverage:coverage,
    processes:records('pid,starttimeTicks,type,firstSeenPhase,lastSeenPhase,samples,maxSampledRssBytes,maxObservedLifetimeHwmBytes,observedAtLastSnapshot'),
    milestones:records('phase,processCount,newIdentityObservations,missingPreviouslyObservedIdentities,reusedPidObservations'),
  })&&fields(rss,'metric,availability,unavailableReason,sampleCount,transientProcMissingSnapshots,baselineAggregateRssBytes,sampledMaxAggregateRssBytes,endAggregateRssBytes,sampledIncreaseBytes,maxObservedIndividualProcessHwmBytes'),
  'unsupported OS summary fields or nested attribution');
}

export function validateWorkerControlEvidenceV2(e){
  require(keys(e,'kind,schemaVersion,origin,control,identity,memory,injectedGap,trueOperationPeakKnown,workerPidMapping,limitations')&&
    e.kind==='zpe-independent-chromium-worker-control-v2'&&e.schemaVersion===2&&
    e.origin==='real Chromium file:// temporary page'&&e.trueOperationPeakKnown===false&&
    e.workerPidMapping==='unknown'&&typeof e.limitations==='string','v2 receipt required; v1 cannot establish ownership');
  const c=e.control;
  require(keys(c,'baselineWorkerTargetCount,controlledAbsentAfterTerminate,controlledLiveTargetObserved,ephemeralMessageAcknowledged,gapMethod,periodicPollingDisabled,workerReadyAcknowledged')&&
    c.ephemeralMessageAcknowledged===true&&c.workerReadyAcknowledged===true&&
    c.controlledLiveTargetObserved===true&&c.controlledAbsentAfterTerminate===true&&
    c.periodicPollingDisabled===true&&c.gapMethod==='deliberately-skipped-cdp-target-snapshot',
    'independent acknowledgement or gap provenance missing');
  const raw=verifyIdentity(e.identity);
  require(c.baselineWorkerTargetCount===raw.baseline.targets.filter(t=>workerTypes.has(t.type)).length,
    'baseline summary disagrees with observation');
  const r=e.memory;
  require(keys(r,'sampleCount,samplingTiming,browserWorkerTargets,chromiumProcessLifecycle,linuxProcessIdentity,linuxProcessRss')&&
    r.sampleCount===5,'complete five-snapshot sampler evidence required');
  validateBrowserSamplingTiming(r.samplingTiming,r.sampleCount);
  require(r.samplingTiming.periodicSamples===0&&r.samplingTiming.pollsAttempted===0&&
    r.samplingTiming.pollsSkippedBusy===0,'periodic polling contradicts the five explicit sampler boundaries');
  const replay=createBrowserWorkerTargetTracker(),gap=createBrowserWorkerTargetTracker();
  try{
    raw.samples.forEach((s,i)=>replay.observe(s.targets,samplePhases[i]));
    gap.observe(raw.gapBefore.targets,'gap-before');
    gap.noteMissingSnapshot(raw.gapInjected.phase);
    gap.observe(raw.gapAfter.targets,'gap-after');
  }catch{throw Error('003T Worker control v2: invalid census replay');}
  require(isDeepStrictEqual(r.browserWorkerTargets,{...replay.report(),unavailableReason:null}),
    'sampler census differs from replay');
  require(isDeepStrictEqual(e.injectedGap,gap.report()),'gap census differs from replay');
  const p=r.chromiumProcessLifecycle,l=r.linuxProcessIdentity;
  verifyOsSummaryFields(p,l,r.linuxProcessRss);
  require(p?.workerPidMapping==='unknown'&&p.availability==='sampled'&&p.sampleCount===5&&
    l?.workerPidMapping==='unknown'&&l.provenExitCount===null&&['sampled','unavailable'].includes(l.availability)&&
    l.snapshotCoverage?.observedAtStart!==undefined&&['sampled','unavailable'].includes(r.linuxProcessRss?.availability),
    'OS PID/incarnation uncertainty missing');
  const json=JSON.stringify(e);
  require(!json.includes('file:///')&&!json.includes('blob:')&&!json.includes('PRIVATE'),'private URL/title leaked');
  return true;
}
