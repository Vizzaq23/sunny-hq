const {createHash}=require('node:crypto');
const {createStateProjection}=require('./state-projection.cjs');
const ACTIVE_LIMIT=20,MAX_ENTRIES=1024,MAX_BYTES=64*1024*1024;
const terminalPipelines=new Set(['accepted','failed','interrupted']);
const standaloneStates=new Set(['checked','no-change','failed','interrupted']);
// A closed pipeline also owns un-applied test proposals and completed failed checks.
const closedStates=new Set([...standaloneStates,'baseline','review','applied','check-failed']);
const digest=group=>createHash('sha256').update(JSON.stringify(group)).digest('hex');
const id=value=>typeof value==='string'&&value.length>0&&value.length<=200&&!value.includes('\0');
function exact(args,keys){if(!args||typeof args!=='object'||Array.isArray(args)||Object.keys(args).some(k=>!keys.includes(k)))throw Error('Invalid history arguments.');}
function uniqueRecords(records){return Array.isArray(records)&&records.every(r=>r&&id(r.id))&&new Set(records.map(r=>r.id)).size===records.length;}
function planHistoryArchive({pipelines=[],executions=[],unresolvedIds=[],reservedIds=[]}){
 if(!uniqueRecords(pipelines)||!uniqueRecords(executions))throw Error('Local history has duplicate or invalid identities; reconcile it first.');
 const protectedIds=new Set([...unresolvedIds,...reservedIds]),groups=[],retainedIds=new Set([...pipelines,...executions].map(r=>r.id)),blockers=[];
 const owners=new Map();for(const p of pipelines)for(const eid of p.executions||[]){const refs=owners.get(eid)||[];refs.push(p.id);owners.set(eid,refs);}
 for(const p of pipelines){
  const owned=executions.filter(e=>e.pipelineId===p.id),refs=p.executions||[];
  const complete=terminalPipelines.has(p.stage)&&!protectedIds.has(p.id)&&Array.isArray(p.executions)&&
   new Set(refs).size===refs.length&&refs.every(eid=>owned.some(e=>e.id===eid))&&
   (!p.executionId||refs.includes(p.executionId))&&
   owned.every(e=>e.projectId===p.projectId&&closedStates.has(e.status)&&!protectedIds.has(e.id)&&
    (!owners.has(e.id)||owners.get(e.id).length===1&&owners.get(e.id)[0]===p.id));
  if(!complete||p.stage==='accepted'&&!owned.length){blockers.push(p.id);continue;}
  groups.push({pipeline:p,executions:owned});retainedIds.delete(p.id);for(const e of owned)retainedIds.delete(e.id);
 }
 for(const e of executions)if(!e.pipelineId&&!owners.has(e.id)&&standaloneStates.has(e.status)&&!protectedIds.has(e.id)){groups.push({pipeline:null,executions:[e]});retainedIds.delete(e.id);}
 groups.sort((a,b)=>(a.pipeline?.createdAt??a.executions[0]?.createdAt??0)-(b.pipeline?.createdAt??b.executions[0]?.createdAt??0));
 return {groups,retainedIds:[...retainedIds],blockers};
}
function validateGroup(group){
 if(!group||!Array.isArray(group.executions)||group.executions.length>20)throw Error('Invalid local history archive group.');
 const pipelines=group.pipeline?[group.pipeline]:[];
 require('./local-execution.cjs').restoreExecution(group.executions);
 require('./local-pipeline.cjs').restorePipelines(pipelines);
 const plan=planHistoryArchive({pipelines,executions:group.executions});
 if(plan.groups.length!==1||plan.retainedIds.length)throw Error('Local history archive contains unresolved ownership or work.');
 return group.pipeline||group.executions[0];
}
function restoreArchive(saved){
 if(saved===undefined)return {version:1,revision:0,entries:[]};
 if(!saved||saved.version!==1||!Number.isSafeInteger(saved.revision)||saved.revision<0||!Array.isArray(saved.entries)||saved.entries.length>MAX_ENTRIES||Buffer.byteLength(JSON.stringify(saved))>MAX_BYTES)throw Error('Local history archive is unsupported or exceeds its storage limit. Preserve it for recovery.');
 const seen=new Set();
 for(const entry of saved.entries){
  try{
   if(!entry||!id(entry.id)||!id(entry.projectId)||!Number.isFinite(entry.archivedAt)||entry.sha256!==digest(entry.group))throw Error('Invalid digest');
   const subject=validateGroup(entry.group);
   if(entry.id!==subject.id||entry.projectId!==subject.projectId)throw Error('Invalid identity');
   for(const record of [...(entry.group.pipeline?[entry.group.pipeline]:[]),...entry.group.executions]){if(seen.has(record.id))throw Error('Duplicate identity');seen.add(record.id);}
  }catch(error){throw Error('Local history archive needs recovery: '+error.message);}
 }
 return structuredClone(saved);
}
class LocalWorkHistory{
 constructor(hub,saved){this.hub=hub;this.data=restoreArchive(saved);this.saving=false;}
 async makeRoom({executions=0,pipelines=0}={}){
  if(this.saving)throw Error('Local history is saving. Try again after it settles.');
  if(![executions,pipelines].every(n=>Number.isSafeInteger(n)&&n>=0&&n<=ACTIVE_LIMIT))throw Error('Invalid local history admission.');
  this.hub.assertOpenForEffect();
  const crew=this.hub.state.localCrew,activeExecutions=this.hub.localExecution?.records||crew.execution||[],activePipelines=this.hub.localPipeline?.records||crew.pipelines||[];
  if(activeExecutions.length+executions<=ACTIVE_LIMIT&&activePipelines.length+pipelines<=ACTIVE_LIMIT)return;
  const activeIds=[this.hub.localExecution?.active?.record?.id,this.hub.localPipeline?.active?.record?.id].filter(Boolean);
  const plan=planHistoryArchive({pipelines:activePipelines,executions:activeExecutions,unresolvedIds:activeIds,reservedIds:[...(this.hub.gate?.active?.keys()||[])]});
  const selected=[];let executionCount=activeExecutions.length,pipelineCount=activePipelines.length;
  for(const group of plan.groups){
   const needsExecution=executionCount+executions>ACTIVE_LIMIT;
   const needsPipeline=pipelineCount+pipelines>ACTIVE_LIMIT;
   if(!needsExecution&&!needsPipeline)break;
   if(!(needsExecution&&group.executions.length)&&!(needsPipeline&&group.pipeline))continue;
   selected.push(group);
   executionCount-=group.executions.length;
   if(group.pipeline)pipelineCount--;
  }
  if(executionCount+executions>ACTIVE_LIMIT||pipelineCount+pipelines>ACTIVE_LIMIT)throw Error('Local history is full of protected work. Reconcile earlier work before starting more.');
  const prior=this.data,entries=[...prior.entries],removed=new Set();
  for(const group of selected){
   const subject=validateGroup(group),sha256=digest(group),existing=entries.find(e=>e.id===subject.id);
   if(existing&&existing.sha256!==sha256)throw Error('Local history archive conflicts with active evidence. Preserve both for recovery.');
   if(!existing)entries.push({id:subject.id,projectId:subject.projectId,archivedAt:Date.now(),sha256,group:structuredClone(group)});
   if(group.pipeline)removed.add(group.pipeline.id);for(const e of group.executions)removed.add(e.id);
  }
  const candidate=restoreArchive({version:1,revision:prior.revision+1,entries});
  const oldExecutions=[...activeExecutions],oldPipelines=[...activePipelines],hadExecutions=Object.hasOwn(crew,'execution'),hadPipelines=Object.hasOwn(crew,'pipelines');this.saving=true;
  try{
   this.data=candidate;crew.execution=activeExecutions;crew.pipelines=activePipelines;activeExecutions.splice(0,activeExecutions.length,...oldExecutions.filter(e=>!removed.has(e.id)));
   activePipelines.splice(0,activePipelines.length,...oldPipelines.filter(p=>!removed.has(p.id)));
   this.hub.markDirty();await this.hub.persist();
  }catch(error){this.data=prior;activeExecutions.splice(0,activeExecutions.length,...oldExecutions);activePipelines.splice(0,activePipelines.length,...oldPipelines);if(!hadExecutions)delete crew.execution;if(!hadPipelines)delete crew.pipelines;throw error;}
  finally{this.saving=false;}
  this.hub.assertOpenForEffect();this.hub.changed();
 }
 list(args){
  exact(args,['projectId','cursor','limit']);this.hub.project(args.projectId);const limit=args.limit??20;
  if(!Number.isSafeInteger(limit)||limit<1||limit>100)throw Error('History limit must be 1–100.');
  const rows=this.data.entries.filter(e=>e.projectId===args.projectId);let offset=0;
  if(args.cursor!==undefined){const c=args.cursor;exact(c,['projectId','revision','offset']);if(c.projectId!==args.projectId||c.revision!==this.data.revision||!Number.isSafeInteger(c.offset)||c.offset<0||c.offset>rows.length)throw Error('History cursor changed. Refresh the history.');offset=c.offset;}
  const items=rows.slice(offset,offset+limit).map(e=>({id:e.id,projectId:e.projectId,title:e.group.pipeline?.objective||e.group.executions[0].prompt||'Saved local work',status:e.group.pipeline?.stage||e.group.executions[0].status,archivedAt:e.archivedAt,readOnly:true}));
  return {items,nextCursor:offset+limit<rows.length?{projectId:args.projectId,revision:this.data.revision,offset:offset+limit}:null};
 }
 read(args){
  exact(args,['projectId','id']);this.hub.project(args.projectId);if(!id(args.id))throw Error('Invalid history identity.');
  const entry=this.data.entries.find(e=>e.id===args.id&&e.projectId===args.projectId);if(!entry)throw Error('Saved local work is unavailable in this project.');
  const localCrew=createStateProjection().snapshot({localCrew:{pipelines:entry.group.pipeline?[entry.group.pipeline]:[],execution:entry.group.executions},tasks:[]}).localCrew;
  return {id:entry.id,projectId:entry.projectId,readOnly:true,archivedAt:entry.archivedAt,pipeline:localCrew.pipelines[0]||null,executions:localCrew.execution};
 }
}
function historyFor(hub){return hub.localWorkHistory??=new LocalWorkHistory(hub,hub.savedProfile?.localWorkHistory);}
module.exports={LocalWorkHistory,planHistoryArchive,restoreArchive,historyFor};
