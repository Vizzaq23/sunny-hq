import {PaperSurface} from '../components/ShipMaterials';
import {AcceptedResultSave} from '../components/AcceptedResultSave';
import {CriterionEvidence} from '../components/CriterionEvidence';
import {MissionImages} from '../components/MissionImages';
import {projectEvidence} from '../projectEvidence';
import {DeploymentObservation} from '../components/DeploymentObservation';
import {useEffect,useRef,useState} from 'react';
import type {Mission,MissionArtifact,SkillChoice,Snapshot,TaskSummary as Task} from '../shared';
import {SkillPicker} from '../components/SkillPicker';
import {CREW} from '../data';
import {updateWorkspace,useWorkspaceDraft} from '../useDraft';
import {missionPhase,taskIsBusy} from '../taskFlow';
import {useTaskTranscript} from '../useTaskTranscript';
import {boundResultStatus,storageOutcomeUncertain} from '../workContext';
import {requestMissionResultStatus} from '../useMissionResultStatus';
import './mission-board.css';
type Invoke=<T=unknown>(action:string,args?:unknown)=>Promise<T>;
const labels:Record<string,string>={DRAFT:'Draft',RUNNING:'Running',NEEDS_USER:'Needs your attention',WAITING_FOR_REVIEW:'Ready for review',FAILED:'Failed',CANCELLED:'Stopped',BLOCKED:'Blocked',COMPLETE:'Complete'};
function reaEvidenceIds(result:unknown){
 const ids=new Set<string>();let remaining=2000;
 const visit=(value:unknown,depth=0)=>{
  if(depth>16||remaining--<=0||!value||typeof value!=='object')return;
  for(const [key,item] of Object.entries(value)){
   if((key==='evidence_id'||key==='parent_evidence_id')&&typeof item==='string'&&item.length<=200)ids.add(item);
   else if(key==='text'&&typeof item==='string'&&item.length<=512*1024){try{visit(JSON.parse(item),depth+1);}catch{/* Plain text is not a structured evidence reference. */}}
   else if(typeof item==='object')visit(item,depth+1);
   if(remaining<=0||ids.size>=100)break;
  }
 };
 visit(result);return [...ids];
}
function ReaRecordDetails({artifact}:{artifact:MissionArtifact}){
 return <details><summary>Saved evidence details</summary><p style={{overflowWrap:'anywhere'}}>SHA-256: <code>{artifact.sha256??'Unavailable'}</code></p><small>Recorded {new Date(artifact.recordedAt).toLocaleString()} · {artifact.bytes??0} bytes</small></details>;
}
function ReaInvestigationEvidence({mission}:{mission:Mission}){
 const records=mission.artifacts.filter(artifact=>artifact.kind==='rea-evidence');
 if(!records.length)return null;
 return <section className="mission-evidence" aria-label="REA investigation findings"><h4>REA investigation findings</h4>
  <p>Mappings describe the evidence available to this investigation. Implementation proposals do not change the target.</p>
  {records.map(artifact=>{
   const evidence=artifact.evidence;
   return <article key={artifact.id} className="mission-attempt">
    {artifact.attemptId!==mission.activeAttemptId?<small>Earlier attempt</small>:null}
    {evidence?.type==='feature-to-code-mapping'?<><h4>Feature-to-code mapping</h4>{evidence.findings.map((finding,index)=><section key={index}>
     <h5>{finding.feature}</h5><p style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{finding.code}</p>
     <p><b>Confidence:</b> {finding.confidence}</p><p><b>Limitations:</b> {finding.limitations}</p>
     <p style={{overflowWrap:'anywhere'}}><b>Evidence references:</b> {finding.evidenceIds.join(' · ')}</p>
    </section>)}</>:evidence?.type==='rea-analysis'?<><h4>REA analysis · {evidence.tool}</h4><p style={{overflowWrap:'anywhere'}}>Evidence references: {reaEvidenceIds(evidence.result).join(' · ')||'See the saved task receipt for evidence and coverage.'}</p></>:<p>REA evidence is saved. Open the producing task to inspect its receipt.</p>}
    <ReaRecordDetails artifact={artifact}/>
   </article>;
  })}
 </section>;
}
export function MissionBoard({snapshot,invoke,onOpen,focusMission,onSelectMission,focusDecision,briefOnly=false}:{snapshot:Snapshot;invoke:Invoke;onOpen:(taskId:string,selection?:{projectId:string;missionId:string;attemptId:string})=>void;focusMission?:{id:string;sequence:number};focusDecision?:{id:string;sequence:number};onSelectMission?:(mission:Mission)=>void;briefOnly?:boolean}){
 useEffect(()=>{if(focusDecision){const timer=requestAnimationFrame(()=>{const target=document.getElementById('captain-review-'+focusDecision.id);target?.scrollIntoView({block:'center'});target?.focus({preventScroll:true});});return()=>cancelAnimationFrame(timer);}},[focusDecision]);
 const [projectId,setProjectId]=useState(snapshot.workspace?.context?.projectId??'');
 const brief=useWorkspaceDraft('brief:'+projectId,{kind:'brief',projectId,title:'',text:'',criteria:[],completionBoundary:'review'},snapshot.workspace,invoke);
 const title=brief.draft.title??'',objective=brief.draft.text,criteria=(brief.draft.criteria??[]).join('\n'),boundary=brief.draft.completionBoundary??'review';
 const setTitle=(title:string)=>brief.edit({title}),setObjective=(text:string)=>brief.edit({text}),setCriteria=(text:string)=>brief.edit({criteria:text.split('\n')}),setBoundary=(completionBoundary:'review'|'merge')=>brief.edit({completionBoundary});
 const [selectedId,setSelectedId]=useState<string>(),[crewId,setCrewId]=useState('luffy'),[roleId,setRoleId]=useState('coordinator'),[prNumber,setPrNumber]=useState('');
 const [selectedSkills,setSelectedSkills]=useState<SkillChoice[]>([]);
 const [resultKind,setResultKind]=useState<'reply'|'playable'>('reply'),[descriptorPath,setDescriptorPath]=useState('');
 const [skillsReady,setSkillsReady]=useState(false);
 useEffect(()=>{if(focusMission)setSelectedId(focusMission.id);},[focusMission]);
 const [busy,setBusy]=useState(false),[error,setError]=useState('');const busyRef=useRef(false);
 const missions=snapshot.missions??[],selected=missions.find(m=>m.id===(focusMission?.id??selectedId));
 useEffect(()=>{if(selected)requestMissionResultStatus(selected.id);},[selected?.id]);
 const changes=useWorkspaceDraft('revision:'+(selected?.id??'unselected'),{kind:'message',projectId:selected?.projectId??'',text:''},snapshot.workspace,invoke);
 const [confirmedLaunch,setConfirmedLaunch]=useState(false);
 useEffect(()=>setConfirmedLaunch(false),[selected?.id,selected?.activeAttemptId]);
 useEffect(()=>{setSelectedSkills([]);setSkillsReady(false);},[selected?.id]);
 const selectedResultStatus=selected?boundResultStatus(snapshot,selected):undefined;
 const missionLabel=(mission:Mission)=>storageOutcomeUncertain(snapshot)?'Storage outcome uncertain; restart to recover saved work':mission.status==='COMPLETE'?(missionPhase(mission,snapshot)==='accepted'?'Accepted by captain':mission.acceptance?.legacy?'Historical completion':boundResultStatus(snapshot,mission)?.available===false?'Selected result unavailable':'Verifying selected result...'):labels[mission.status]??mission.status;
 const deploymentEvidence=selected?projectEvidence([selected],selected.projectId)[0]:undefined;
 const project=snapshot.projects.find(p=>p.id===projectId);
 const publicationKey=selected?JSON.stringify(['publish',selected.id,selected.activeAttemptId,selected.prPublication?.id,selected.prPublication?.commit,selected.prPublication?.fingerprint,selected.prPublication?.repository,selected.prPublication?.branch,selected.prPublication?.base]):undefined;

 const [checkCapabilities,setCheckCapabilities]=useState<{missionId:string;revision:number;scripts:string[];error?:string}>();
 useEffect(()=>{
  let current=true;setCheckCapabilities(undefined);
  if(selected?.status==='WAITING_FOR_REVIEW'){
   const {id:missionId,revision}=selected;
   void invoke<string[]>('mission:checks',{missionId}).then(scripts=>{if(current)setCheckCapabilities({missionId,revision,scripts});}).catch(e=>{if(current)setCheckCapabilities({missionId,revision,scripts:[],error:e instanceof Error?e.message:String(e)});});
  }
  return()=>{current=false;};
 },[selected?.id,selected?.revision,selected?.status,invoke]);
 const checksReady=checkCapabilities?.missionId===selected?.id&&checkCapabilities?.revision===selected?.revision;
 const run=async(action:()=>Promise<void>)=>{if(busyRef.current)return;busyRef.current=true;setBusy(true);setError('');try{await action();}catch(e){setError(e instanceof Error?e.message:String(e));}finally{busyRef.current=false;setBusy(false);}};
 const create=()=>run(async()=>{const submitted=await brief.save();const result=await invoke<{mission:Mission;started:boolean;error?:string}>('goal:start',{projectId:project?.id,title:submitted.title,objective:submitted.text,acceptanceCriteria:(submitted.criteria??[]).map(c=>c.trim()).filter(Boolean),completionBoundary:submitted.completionBoundary,...(resultKind==='playable'?{result:{kind:'playable',descriptorPath:descriptorPath.trim()}}:{})});const mission=result.mission;if(!result.started)setError(`Goal saved; execution blocked: ${result.error??'inspect the run'}`);setSelectedId(mission.id);onSelectMission?.(mission);try{await brief.clear(submitted);}catch(e){setError('Mission brief saved. Draft cleanup failed; keep or export the draft. '+String(e));}});
 const launch=()=>run(async()=>{if(!selected||!skillsReady||!confirmedLaunch)return;const submitted=changes.draft.text.trim()?await changes.save():undefined;const task=await invoke<Task>('mission:start',{missionId:selected.id,revision:selected.revision,roleId:'coordinator',selectedSkills,...(submitted?{requestedChanges:submitted.text}:{})});setConfirmedLaunch(false);if(submitted)try{await changes.clear(submitted);}catch(e){setError('New attempt started. Revision draft cleanup failed; do not launch it again. '+String(e));}const fresh=await invoke<Snapshot>('snapshot');const current=fresh.missions?.find(m=>m.id===selected.id);const attempt=current?.attempts.find(a=>a.taskIds.includes(task.id));if(!attempt){setError('Attempt started. Its saved task link is unavailable; inspect the mission before continuing.');return;}onOpen(task.id,{projectId:selected.projectId,missionId:selected.id,attemptId:attempt.id});});
 const collect=(args:object)=>run(async()=>{if(selected)await invoke('mission:evidence',{missionId:selected.id,revision:selected.revision,...args});});
 return <section className={`page mission-board ${briefOnly?'mission-board-brief-only':''}`} aria-label="Mission board">
  <header className="page-intro"><div><h2>Mission board</h2><p>Define the result, then review the crew’s work.</p></div></header>
  <div className="mission-board-layout">
   <details className="mission-brief panel" open={!missions.length||briefOnly}><summary>New mission</summary><PaperSurface/>
    <label>Project<select aria-label="Mission project" disabled={busy} value={project?.id??''} onChange={e=>{const id=e.target.value;setProjectId(id);if(briefOnly&&id)void updateWorkspace(invoke,{context:{projectId:id,surface:'deck',returnTo:{view:'ship',projectId:id}}}).catch(error=>setError('Project selection is unsaved: '+String(error)));}}><option value="">Choose a project</option>{snapshot.projects.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
    <label>Result<select aria-label="Goal result kind" disabled={busy} value={resultKind} onChange={e=>setResultKind(e.target.value as 'reply'|'playable')}><option value="reply">Reviewed reply</option><option value="playable">Playable build</option></select></label>{resultKind==='playable'?<label className="brief-descriptor">Committed playable descriptor<input aria-label="Playable descriptor path" disabled={busy} maxLength={1000} value={descriptorPath} onChange={e=>setDescriptorPath(e.target.value)} placeholder="playable.json"/></label>:null}
    <label className="brief-title">Mission title<input aria-label="Mission title" disabled={busy} maxLength={200} value={title} onChange={e=>setTitle(e.target.value)} placeholder="Build the inventory screen"/></label>
    <label className="brief-objective">Objective<textarea aria-label="Mission objective" disabled={busy} maxLength={12000} value={objective} onChange={e=>setObjective(e.target.value)} placeholder="Describe the change and who it helps."/></label>
    <label className="brief-criteria">Acceptance criteria<textarea aria-label="Acceptance criteria" disabled={busy} value={criteria} onChange={e=>setCriteria(e.target.value)} placeholder={'One observable result per line\nItems survive a reload'}/></label>
    <label>Mission finishes after<select aria-label="Completion boundary" disabled={busy} value={boundary} onChange={e=>setBoundary(e.target.value as 'review'|'merge')}><option value="review">Captain reviews the result</option><option value="merge">Pull request merged and checked</option></select></label><button className="primary-button mission-create" disabled={busy||!project||!title.trim()||!objective.trim()||!criteria.trim()||resultKind==='playable'&&!descriptorPath.trim()} onClick={()=>void create()}>Save goal and start crew</button>
    <p>Local grant: 3 workers, 32 launches, 3 repairs, 60 active minutes and 100,000 reported tokens. Improvement sweeps are disabled. Your captain review is required.</p><DraftStatus draft={brief}/>{!project?<p>Choose or import a project before creating a mission.</p>:null}
   </details>
   {!briefOnly?<section className="mission-log panel"><h3>Voyages</h3>
    {missions.length?<div className="mission-entries">{missions.map(m=><button key={m.id} aria-pressed={selected?.id===m.id} onClick={()=>{setSelectedId(m.id);onSelectMission?.(m);}}><strong>{m.title}</strong><span>{missionLabel(m)}</span></button>)}</div>:<p>No missions yet. Start with a brief and a result you can verify.</p>}
    {selected?<article className="mission-detail" data-revision={selected.revision} key={selected.id}>
     <span className="eyebrow">{snapshot.projects.find(p=>p.id===selected.projectId)?.name??'Unavailable project'}</span><h3>{selected.title}</h3><p>{selected.objective}</p>
     <p className="mission-current" role="status">{missionLabel(selected)}{selected.connection==='reconciling'?' · Check the crew task to reconcile its connection.':''}</p>
     {selected.checkExecution?<CheckRecovery key={selected.checkExecution.id} mission={selected} busy={busy} invoke={invoke} run={run}/>:null}
     {selected.branch?<p>Mission branch: <b>{selected.branch.name}</b> · {selected.branch.state}</p>:null}{selected.status==='DRAFT'?<button className="mission-prepare-branch small-button" disabled={busy} onClick={()=>void run(async()=>{await invoke('mission:prepareBranch',{missionId:selected.id,revision:selected.revision});})}>{selected.branch?'Recheck prepared branch':'Prepare a mission branch'}</button>:null}
     {['DRAFT','FAILED','CANCELLED','WAITING_FOR_REVIEW'].includes(selected.status)?<><label className="mission-launch-confirmation"><input type="checkbox" checked={confirmedLaunch} disabled={busy} onChange={e=>setConfirmedLaunch(e.target.checked)}/>I confirm starting a new coordinator attempt with the saved brief and selected skills.</label><div className="mission-launch-controls"><label>Lead role<select aria-label="Mission lead" disabled value={snapshot.missionRoles?.length?roleId:crewId} onChange={e=>snapshot.missionRoles?.length?setRoleId(e.target.value):setCrewId(e.target.value)}>{snapshot.missionRoles?.length?snapshot.missionRoles.map(r=><option key={r.id} value={r.id}>{r.label} · {CREW.find(c=>c.id===r.crewId)?.name??r.crewId}</option>):CREW.map(c=><option key={c.id} value={c.id}>{c.name} · {c.role}</option>)}</select></label><button className="small-button mission-launch" disabled={busy||!skillsReady||!confirmedLaunch||Boolean(selected.checkExecution)||selected.connection==='reconciling'||snapshot.tasks.some(t=>selected.taskIds.includes(t.id)&&taskIsBusy(t))} onClick={()=>void launch()}>{selected.attempts.length?'Start a new attempt':'Send the crew'}</button></div><SkillPicker key={selected.id} projectId={selected.projectId} brief={`${selected.title}\n${selected.objective}\n${selected.acceptanceCriteria.join('\n')}\n${changes.draft.text}`} roleId={snapshot.missionRoles?.length?roleId:crewId} disabled={busy} invoke={invoke} value={selectedSkills} onChange={setSelectedSkills} onReadyChange={setSkillsReady}/></>:null}
     {selected.attempts.map((attempt,index)=><section className="mission-attempt" key={attempt.id}><b>Attempt {index+1} · {attempt.status}</b>{attempt.routing?<p>{attempt.routing.roleId} · {attempt.routing.provider}<small>{attempt.routing.reason}</small></p>:null}{attempt.selectedSkills?.length?<p>Confirmed skills: {attempt.selectedSkills.map(skill=>skill.name).join(', ')}</p>:null}{attempt.workflow?<ol aria-label="Coordinated stages">{attempt.workflow.stages.map(stage=><li key={stage.id}>{stage.id} · {stage.status}{stage.taskId?<button className="text-button" onClick={()=>onOpen(stage.taskId!)}>Inspect result</button>:null}</li>)}</ol>:null}{attempt.error?<p role="alert">{attempt.error}</p>:null}<div>{attempt.taskIds.map(id=>{const task=snapshot.tasks.find(t=>t.id===id);return task?<button className="text-button" key={id} onClick={()=>onOpen(id)}>{task.title} · {task.status} →</button>:null;})}</div></section>)}
     {selected.status==='WAITING_FOR_REVIEW'?<section className="mission-request-changes"><h4>Request a new attempt</h4><p>Describe bounded changes. Starting requires the confirmation and skills review above.</p><textarea aria-label="Requested changes" maxLength={50000} value={changes.draft.text} disabled={busy} onChange={e=>changes.edit({text:e.target.value})}/><DraftStatus draft={changes}/></section>:null}
     <ReaInvestigationEvidence mission={selected}/>
     <MissionResultSelection onOpen={onOpen} mission={selected} snapshot={snapshot} busy={busy} invoke={invoke} run={run}/>
     <details className="mission-engineering"><summary>Engineering checks, publishing and merge review</summary>
     {selected.status==='WAITING_FOR_REVIEW'?<MissionPublish key={publicationKey} mission={selected} busy={busy} invoke={invoke} run={run}/>:null}
     {selected.status==='WAITING_FOR_REVIEW'?<MissionMergeControl key={`merge:${selected.id}:${selected.revision}`} mission={selected} busy={busy} invoke={invoke} run={run}/>:null}
     <MissionImages key={`images:${selected.id}:${selected.revision}`} mission={selected} busy={busy} invoke={invoke} run={run} collect={collect}/>
     <MissionDeliverables key={`deliverables:${selected.id}:${selected.revision}`} mission={selected} busy={busy} invoke={invoke} run={run} collect={collect}/>
     <section className="mission-deployments"><h4>Deployment observations</h4><p>Read up to five GitHub deployment records for the project's current commit. This never starts a deployment.</p>{['WAITING_FOR_REVIEW','COMPLETE'].includes(selected.status)?<button className="mission-inspect-deployments" disabled={busy} onClick={()=>void collect({deployment:true})}>Inspect GitHub deployments</button>:null}<DeploymentObservation artifact={deploymentEvidence?.deployment} olderSource={deploymentEvidence?.deploymentOlderSource}/></section>
     <section className="mission-evidence"><h4>Source, checks & pull request</h4>
      {selected.status==='WAITING_FOR_REVIEW'?<><p>Run the project’s existing npm scripts in its mission execution workspace. Results belong to this attempt and this version of the source.</p><p className="mission-check-capabilities" role="status">{!checksReady?"Checking available project scripts...":checkCapabilities?.error?`Project checks unavailable: ${checkCapabilities.error}`:`Unavailable scripts: ${(["test","build","typecheck","lint"]).filter(script=>!checkCapabilities?.scripts.includes(script)).join(", ")||"none"}. Disabled checks do not count as failed evidence.`}</p><div className="mission-evidence-actions"><button disabled={busy} onClick={()=>void collect({})}>Inspect Git</button>{(['test','build','typecheck','lint'] as const).map(script=><button className={`mission-run-${script}`} key={script} disabled={busy||!checksReady||!checkCapabilities?.scripts.includes(script)} title={checksReady&&!checkCapabilities?.scripts.includes(script)?`The ${script} script is unavailable in this project.`:undefined} onClick={()=>void collect({script})}>Run npm {script}</button>)}</div><label>Pull-request number<input aria-label="Pull-request number" type="number" min="1" value={prNumber} disabled={busy} onChange={e=>setPrNumber(e.target.value)}/></label><button className="mission-inspect-pr" disabled={busy||!Number.isSafeInteger(Number(prNumber))||Number(prNumber)<1} onClick={()=>void collect({prNumber:Number(prNumber)})}>Inspect pull request</button></>:null}
      {busy?<p role="status">Working…</p>:null}
      {selected.artifacts.some(a=>a.kind!=='deliverable'&&a.kind!=='deployment'&&a.kind!=='image'&&a.kind!=='playable'&&a.kind!=='rea-evidence')?<ul>{selected.artifacts.filter(a=>a.kind!=='deliverable'&&a.kind!=='deployment'&&a.kind!=='image'&&a.kind!=='playable'&&a.kind!=='rea-evidence').map(artifact=><li key={artifact.id}><strong>{artifact.kind==='check'?`${artifact.command} · ${artifact.status}`:artifact.kind==='pull-request'?`PR #${artifact.number} · ${artifact.state}`:`Git · ${artifact.branch}`}</strong><small>{artifact.commit?.slice(0,12)} · {new Date(artifact.recordedAt).toLocaleString()}{artifact.attemptId!==selected.activeAttemptId?' · Earlier attempt':''}{artifact.kind==='check'?` · exit ${artifact.exitCode??'unavailable'}`:''}</small>{artifact.kind==='pull-request'?<span>Checks: {artifact.checkStatus} · Review: {artifact.reviewDecision}<button className="text-button" onClick={()=>void run(async()=>{await invoke('dialog:openExternal',{url:artifact.url});})}>Open pull request →</button></span>:null}{artifact.kind==='git'?<span>{artifact.dirty?`${artifact.paths?.length??0} changed files`:'Clean working tree'}</span>:null}</li>)}</ul>:<p>No check evidence collected yet.</p>}
     </section>
     </details>
     <CriterionEvidence mission={selected} invoke={invoke} onOpen={onOpen}/>
     {selected.reviewDecisions?.length?<section aria-label="Captain review history"><h4>Captain review history</h4>{selected.reviewDecisions.map(d=><p id={'captain-review-'+d.id} tabIndex={-1} key={d.id}>{d.decision} · {d.note||'Criteria accepted'} · {new Date(d.time).toLocaleString()}</p>)}</section>:null}{selected.status==='COMPLETE'?<AcceptedResultSave onOpen={onOpen} mission={selected} snapshot={snapshot} invoke={invoke}/>:null}
     {selected.status==='WAITING_FOR_REVIEW'?<MissionAcceptance key={`acceptance:${selected.id}:${selected.revision}`} mission={selected} busy={busy||storageOutcomeUncertain(snapshot)||selectedResultStatus?.available!==true||Boolean(selected.checkExecution)||!selected.selectedResult||selected.selectedResult.attemptId!==selected.activeAttemptId} onAccept={(checks,projectDecision)=>run(async()=>{await invoke('mission:accept',{missionId:selected.id,revision:selected.revision,resultId:selected.selectedResult?.id,resultSha256:selected.selectedResult?.ref.sha256,criteria:checks,...(projectDecision?{projectDecision}:{})});})}/>:<ul>{selected.acceptanceCriteria.map((c,i)=><li key={i}>{c}</li>)}</ul>}
     <details><summary>Mission history</summary><ol>{selected.events.slice(-15).reverse().map(event=><li key={event.id}>{event.type.replaceAll('_',' ').toLowerCase()} · {new Date(event.time).toLocaleString()}</li>)}</ol></details>
    </article>:null}
   </section>:null}
  </div>
  {error?<p className="mission-error" role="alert">{error}</p>:null}
 </section>;
}
function MissionAcceptance({mission,busy,onAccept}:{mission:Mission;busy:boolean;onAccept:(checks:boolean[],decision?:{text:string;reason:string})=>Promise<void>}){
 const [checks,setChecks]=useState(mission.acceptanceCriteria.map(()=>false));
 const [text,setText]=useState(''),[reason,setReason]=useState('');
 const savingDecision=Boolean(text.trim()||reason.trim());
 return <section className="mission-criteria"><h4>Captain’s acceptance</h4><p>Open the crew’s result and verify each item. Checking these records your review; it does not run tests.</p>{mission.acceptanceCriteria.map((criterion,index)=><label key={index}><input type="checkbox" checked={checks[index]} disabled={busy} onChange={e=>setChecks(previous=>previous.map((value,i)=>i===index?e.target.checked:value))}/><span>{criterion}</span></label>)}<details><summary>Remember a decision for this project</summary><label>Decision<input maxLength={320} disabled={busy} value={text} onChange={e=>setText(e.target.value)}/></label><label>Reason<input maxLength={320} disabled={busy} value={reason} onChange={e=>setReason(e.target.value)}/></label></details><button className="primary-button mission-accept" disabled={busy||!checks.every(Boolean)||savingDecision&&(!text.trim()||!reason.trim())} onClick={()=>void onAccept(checks,savingDecision?{text,reason}:undefined)}>Accept completed mission</button>{mission.completionBoundary==='merge'?<p>Acceptance rechecks the inspected pull request. It must match this source, be merged, and have passing checks. Use the separate merge review above to open GitHub for approval. Acceptance never submits a merge.</p>:null}</section>;
}

function CheckRecovery({mission,busy,invoke,run}:{mission:Mission;busy:boolean;invoke:Invoke;run:(action:()=>Promise<void>)=>Promise<void>}){
 const [confirmed,setConfirmed]=useState(false);const check=mission.checkExecution!;
 return <section className="mission-check-recovery" aria-label="Unresolved project check"><h4>Project check has not been resolved</h4><p>The {check.script} check started {new Date(check.startedAt).toLocaleString()}. Sunny is keeping this project reserved. If the check is still running, wait. After a restart or uncertain cleanup, inspect the check and its child processes before releasing the reservation.</p><label><input type="checkbox" checked={confirmed} disabled={busy} onChange={e=>setConfirmed(e.target.checked)}/>I verified that this check and all its child processes have stopped.</label><button className="small-button" disabled={busy||!confirmed} onClick={()=>void run(async()=>{await invoke('mission:reconcileCheck',{missionId:mission.id,revision:mission.revision,executionId:check.id,confirmedStopped:true});})}>Record stopped check</button><p>This records your confirmation, not an automated process check. The check will be marked failed; run it again before accepting the mission.</p></section>;
}

function MissionPublish({mission,busy,invoke,run}:{mission:Mission;busy:boolean;invoke:Invoke;run:(action:()=>Promise<void>)=>Promise<void>}){
 const preview=mission.prPublication;
 const [base,setBase]=useState(preview?.base??(mission.branch?.baseBranch==='(detached)'?'':mission.branch?.baseBranch??'')),[confirmed,setConfirmed]=useState(false),[number,setNumber]=useState('');
 const [prTitle,setPrTitle]=useState(preview?.title??mission.title),[prBody,setPrBody]=useState(preview?.body??'');
 const dirty=preview?.state==='prepared'&&(prTitle!==preview.title||prBody!==preview.body);
 const targetDirty=preview?.state==='prepared'&&base!==preview.base;
 const textValid=Boolean(prTitle.trim()&&prTitle.length<=200&&!/[\r\n\0]/.test(prTitle)&&prBody.trim()&&prBody.length<=60000&&!prBody.includes('\0'));
 useEffect(()=>{setConfirmed(false);},[mission.revision]);
 const act=(action:string,args:object)=>run(async()=>{await invoke(action,{missionId:mission.id,revision:mission.revision,...args});});
 return <section className="mission-publication"><h4>Draft pull request</h4>{!preview||preview.state==='prepared'?<><label>Target branch<input aria-label="PR target branch" value={base} disabled={busy} onChange={e=>{setBase(e.target.value);setConfirmed(false);}}/></label><button className="mission-prepare-pr" disabled={busy||!base.trim()||dirty} onClick={()=>void act('mission:preparePr',{base})}>Prepare PR preview</button></>:null}
 {preview?<><p>{preview.repository} · {preview.branch} → {preview.base}</p><p>Commit {preview.commit.slice(0,12)} · {preview.state}</p>{preview.state==='prepared'?<>{!textValid?<p role="status">Use a nonempty title of up to 200 characters on one line and a nonempty description of up to 60000 characters. Edit this preview before publication.</p>:null}<label>PR title<input aria-label="PR title" maxLength={200} disabled={busy} value={prTitle} onChange={e=>{setPrTitle(e.target.value);setConfirmed(false);}}/></label><label>PR description<textarea className="mission-pr-body" aria-label="PR description" maxLength={60000} disabled={busy} value={prBody} onChange={e=>{setPrBody(e.target.value);setConfirmed(false);}}/></label>{dirty?<><p role="status">Save your edits as a new preview, then review and confirm the exact text before publication.</p><button className="mission-save-pr-preview" disabled={busy||!textValid} onClick={()=>void act('mission:editPr',{previewId:preview.id,title:prTitle,body:prBody})}>Save revised PR preview</button><button disabled={busy} onClick={()=>{setPrTitle(preview.title);setPrBody(preview.body);setConfirmed(false);}}>Discard unsaved PR edits</button></>:null}</>:<><h5>{preview.title}</h5><pre className="mission-pr-body">{preview.body}</pre></>}{preview.state==='prepared'?<>{targetDirty?<p role="status">Prepare a new preview for the changed target branch before confirming publication. The saved preview targets {preview.base}.</p>:null}<label><input type="checkbox" checked={confirmed} disabled={busy||dirty||targetDirty||!textValid} onChange={e=>setConfirmed(e.target.checked)}/>I approve pushing this commit and publishing this draft PR to the repository shown above.</label><button className="mission-publish-pr" disabled={busy||dirty||targetDirty||!textValid||!confirmed} onClick={()=>void act('mission:publishPr',{previewId:preview.id,confirmed:true})}>Publish approved draft PR</button></>:<><p>{preview.url??'Publication may have reached GitHub. Inspect the repository before continuing.'}</p><label>Published PR number<input aria-label="Published PR number" type="number" min="1" value={number} onChange={e=>setNumber(e.target.value)}/></label><button disabled={busy||!Number.isSafeInteger(Number(number))||Number(number)<1} onClick={()=>void act('mission:reconcilePr',{prNumber:Number(number)})}>Verify published PR</button></>}</>:<p>Requires a clean, committed mission branch. Previewing does not publish anything.</p>}</section>;
}

function MissionMergeControl({mission,busy,invoke,run}:{mission:Mission;busy:boolean;invoke:Invoke;run:(action:()=>Promise<void>)=>Promise<void>}){
 const request=mission.mergeRequest;
 const act=(action:string,args:object={})=>run(async()=>{await invoke(action,{missionId:mission.id,revision:mission.revision,...args});});
 return <section className="mission-merge-control"><h4>Captain’s merge review</h4>{!request||['prepared','open','closed'].includes(request.state)?<button className="mission-prepare-merge" disabled={busy} onClick={()=>void act('mission:prepareMerge')}>Prepare merge review</button>:null}{request?<><p>PR #{request.number} · {request.repository}</p><p>Commit {request.commit.slice(0,12)} into {request.baseBranch} · {request.state}</p>{request.state!=='merged'?<><p>Review the target branch and approve the merge in GitHub. Then return here to verify the result.</p><button className="mission-open-merge" disabled={busy} onClick={()=>void run(async()=>{await invoke('dialog:openExternal',{url:request.url});})}>Open GitHub for merge approval</button><button className="mission-recheck-merge" disabled={busy} onClick={()=>void act('mission:recheckMerge')}>Recheck merge result</button></>:<p>Merge verified. Review the mission criteria below to complete the voyage.</p>}</>:<p>Inspect the PR first. It must be ready for review with passing checks.</p>}</section>;
}

function MissionDeliverables({mission,busy,invoke,run,collect}:{mission:Mission;busy:boolean;invoke:Invoke;run:(action:()=>Promise<void>)=>Promise<void>;collect:(args:object)=>Promise<void>}){
 const [filePath,setFilePath]=useState(''),[preview,setPreview]=useState<{filePath:string;sha256:string;text:string}>();
 const artifacts=mission.artifacts.filter(a=>a.kind==='deliverable');
 return <section className="mission-deliverables"><h4>Written deliverables</h4><p>Attach a project-local .md or .txt file (up to 256 KB). Preview shows plain text; attachment verifies the file, not its quality. Acceptance rechecks the latest attached version.</p>{mission.status==='WAITING_FOR_REVIEW'?<><label>Project-relative file<input aria-label="Deliverable path" value={filePath} disabled={busy} onChange={e=>setFilePath(e.target.value)} placeholder="deliverables/welcome.md"/></label><button className="mission-attach-deliverable" disabled={busy||!filePath.trim()} onClick={()=>void collect({filePath})}>Attach written deliverable</button></>:null}
 {artifacts.length?<ul>{artifacts.map(a=><li key={a.id}><strong>{a.filePath}</strong><small>{a.bytes} bytes · SHA256 {a.sha256?.slice(0,12)} · {new Date(a.recordedAt).toLocaleString()}{a.attemptId!==mission.activeAttemptId?' · Earlier attempt':''}</small><button className="mission-preview-deliverable" disabled={busy} onClick={()=>void run(async()=>{setPreview(undefined);setPreview(await invoke('mission:previewDeliverable',{missionId:mission.id,revision:mission.revision,artifactId:a.id}));})}>Preview recorded file</button></li>)}</ul>:<p>No written deliverables attached.</p>}
 {preview?<div className="mission-deliverable-preview"><h5>{preview.filePath}</h5><p>Verified file SHA256: {preview.sha256}</p><pre>{preview.text}</pre><button onClick={()=>setPreview(undefined)}>Close preview</button></div>:null}</section>;
}
function DraftStatus({draft}:{draft:ReturnType<typeof useWorkspaceDraft>}){
 return <div className="workspace-draft-status" role={draft.error?'alert':'status'}>{draft.error?`Draft is unsaved: ${draft.error}`:draft.saving?'Saving draft…':draft.dirty?'Draft has unsaved edits':draft.draft.revision?'Draft saved':'Write a brief to save your draft'}{draft.error?<><button onClick={()=>void draft.refresh().catch(()=>{})}>Refresh saved revision</button><button onClick={()=>void draft.save().catch(()=>{})}>Save my edits</button><button onClick={draft.export}>Export my draft</button></>:null}</div>;
}
const subscribeTranscript=(handler:Parameters<NonNullable<Window['sunny']>['subscribe']>[0])=>window.sunny?.subscribe?.(handler)??(()=>{});
export function MissionResultSelection({mission,snapshot,busy,invoke,run,onOpen}:{mission:Mission;snapshot:Snapshot;busy:boolean;invoke:Invoke;run:(action:()=>Promise<void>)=>Promise<void>;onOpen:(taskId:string)=>void}){
 const attempt=mission.attempts.find(a=>a.id===mission.activeAttemptId);
 const tasks=snapshot.tasks.filter(t=>attempt?.taskIds.includes(t.id)&&t.projectId===mission.projectId&&!t.external&&t.status==='finished');
 const [producer,setProducer]=useState(''),[replyTaskId,setReplyTaskId]=useState(tasks[0]?.id??'');
 useEffect(()=>setReplyTaskId(tasks[0]?.id??''),[mission.id,mission.activeAttemptId]);
 const replyTask=tasks.find(t=>t.id===replyTaskId);
 const transcript=useTaskTranscript({projectId:replyTask?.projectId,taskId:replyTask?.id,epoch:snapshot.epoch,revision:replyTask?.transcriptRevision,sequence:snapshot.sequence,invoke,subscribe:subscribeTranscript});
 const seen=new Set<string>();
 const replies=transcript.segments.filter(segment=>{const ref=segment.replyRef;if(!replyTask||segment.role!=='assistant'||!ref||ref.kind!=='reply'||ref.taskId!==replyTask.id||ref.messageId!==segment.messageId||!/^[a-f0-9]{64}$/.test(ref.sha256)||seen.has(ref.messageId))return false;seen.add(ref.messageId);return true;});
 const files=mission.artifacts.filter(a=>(a.kind==='deliverable'||a.kind==='playable')&&a.attemptId===mission.activeAttemptId&&a.sha256);
 const status=boundResultStatus(snapshot,mission),entry=snapshot.resultStatuses?.[mission.id],uncertain=storageOutcomeUncertain(snapshot);
 busy=busy||uncertain;
 return <section className="mission-results" aria-label="Mission result selection"><h4>Review a result</h4>{uncertain?<p role="status">Storage outcome is uncertain. Keep this window open to copy or export drafts, then restart Sunny to recover saved work.</p>:null}{mission.selectedResult?<><p className="mission-selected-result">Selected {mission.selectedResult.ref.kind} <code>{mission.selectedResult.ref.sha256}</code>{mission.selectedResult.attemptId!==mission.activeAttemptId?' Earlier attempt':''}</p>{!status?.available?<p role="status">{status?.unavailable??entry?.error??'Verifying selected result...'}</p>:null}{!status?.available&&entry?.retry?<button type="button" disabled={entry.state==='loading'} onClick={entry.retry}>Retry result verification</button>:null}</>:<p>Select a finished crew reply or a verified recorded file. The backend verifies its active attempt and exact content.</p>}
  {mission.status==='WAITING_FOR_REVIEW'?<>
   <label>Reply task<select aria-label="Reply producer task" value={replyTaskId} onChange={event=>setReplyTaskId(event.target.value)}><option value="">Choose a finished crew task</option>{tasks.map(task=><option key={task.id} value={task.id}>{task.crewId} - {task.title}</option>)}</select></label>
   {replyTask?<button type="button" disabled={transcript.loading} onClick={transcript.reload}>Refresh replies</button>:null}
   {transcript.loading?<p role="status">Loading reply history...</p>:null}{transcript.error?<div role="alert"><p>{transcript.error}</p><button type="button" onClick={transcript.retry}>Retry reply history</button></div>:null}
   {transcript.hasOlder?<button type="button" disabled={transcript.loading} onClick={transcript.loadOlder}>Load older replies</button>:null}
   <div>{replies.map(segment=><article className="mission-result-option" key={segment.messageId}><b>{replyTask?.crewId} - {replyTask?.title}</b><p>Reply excerpt. Selection verifies the complete reply in Sunny.</p><pre>{segment.text.slice(0,2000)}</pre><button type="button" onClick={()=>replyTask&&onOpen(replyTask.id)}>Open full reply</button><button className="mission-result-select mission-select-reply" disabled={busy} data-task-id={replyTask?.id} data-message-id={segment.messageId} onClick={()=>void run(async()=>{await invoke('mission:selectResult',{missionId:mission.id,revision:mission.revision,ref:segment.replyRef});})}>Select this reply</button></article>)}</div>
   {transcript.hasNewer?<button type="button" disabled={transcript.loading} onClick={transcript.loadNewer}>Load newer replies</button>:null}
   {files.length?<label>File producer task<select aria-label="Deliverable producer task" value={producer} onChange={e=>setProducer(e.target.value)}><option value="">Choose the producing crew task</option>{tasks.map(t=><option key={t.id} value={t.id}>{t.crewId} - {t.title}</option>)}</select></label>:null}
   {files.map(file=><article className="mission-result-option" key={file.id}><b>{file.filePath}</b><p>SHA256 {file.sha256}</p><button className="mission-result-select mission-select-file" data-artifact-id={file.id} disabled={busy||!producer} onClick={()=>void run(async()=>{await invoke('mission:selectResult',{missionId:mission.id,revision:mission.revision,producerTaskId:producer,ref:{kind:file.kind==='playable'?'playable':'deliverable',artifactId:file.id,sha256:file.sha256}});})}>{file.kind==='playable'?'Select playable build':'Select recorded file'}</button></article>)}
   {!replies.length&&!files.length&&!transcript.loading&&!transcript.error?<p>No eligible reply in this page. Browse older history or refresh after the task finishes.</p>:null}
  </>:null}
 </section>;
}

