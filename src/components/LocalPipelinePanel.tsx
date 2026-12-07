import {useState} from 'react';
import {storageOutcomeUncertain} from '../workContext';
import {pipelineContributions} from '../pipelineContributions';
import {pipelineStatus,pipelineStageLabel,pipelineCrewName,pipelineJobLabel} from '../pipelinePresentation';
import '../pipeline.css';
import type {Snapshot} from '../shared';
import {useWorkspaceDraft} from '../useDraft';
import {emptyPipelineInputs,parsePipelineInputs,type PipelineInputs} from '../pipelineDraft';
type Invoke=<T=unknown>(action:string,args?:unknown)=>Promise<T>;
const waiting=new Set(['awaiting-apply','awaiting-check','needs-repair','needs-user','awaiting-acceptance','accepted','failed','interrupted','unknown']);
export function LocalPipelinePanel({projectId,objective,snapshot,invoke,beforeStart,recordId,inspectOnly=false}:{recordId?:string;inspectOnly?:boolean;beforeStart?:()=>Promise<unknown>;projectId:string;objective:string;snapshot:Snapshot;invoke:Invoke}){
 const seed={...emptyPipelineInputs};try{seed.paths=sessionStorage.getItem('sunny:draft:v1:pipeline:'+projectId+':paths')??'';seed.newPaths=sessionStorage.getItem('sunny:draft:v1:pipeline:'+projectId+':new')??'';seed.tests=sessionStorage.getItem('sunny:draft:v1:pipeline:'+projectId+':tests')??'';}catch{/* Saved workspace remains authoritative. */}
 const draft=useWorkspaceDraft('pipeline-inputs:'+projectId,{kind:'message',projectId,text:JSON.stringify(seed)},snapshot.workspace??{version:1,revision:0,context:null,drafts:[],seenAcceptanceIds:[]},invoke,!inspectOnly&&Boolean(seed.paths||seed.newPaths||seed.tests));
 let inputs=emptyPipelineInputs,inputError='';try{inputs=parsePipelineInputs(draft.draft.text);}catch(e){inputError=e instanceof Error?e.message:String(e);}
 const {paths,newPaths,tests}=inputs,routingPolicy=inputs.policy;
 const edit=(changes:Partial<PipelineInputs>)=>draft.edit({text:JSON.stringify({...inputs,...changes})});
 const setPaths=(paths:string)=>edit({paths}),setNewPaths=(newPaths:string)=>edit({newPaths}),setTests=(tests:string)=>edit({tests}),setRoutingPolicy=(policy:PipelineInputs['policy'])=>edit({policy});
 const [bugSetup,setBugSetup]=useState({projectId,enabled:false,context:'',investigate:false,blocks:false,isolated:false});
 const configuredBugMode=bugSetup.projectId===projectId&&bugSetup.enabled;
 const [claudeProject,setClaudeProject]=useState<string|null>(null);
 const useClaude=routingPolicy==='hybrid'&&claudeProject===projectId;
 const [busy,setBusy]=useState(false),[error,setError]=useState('');
 const records=(snapshot.localCrew?.pipelines??[]).filter(r=>r.projectId===projectId),r=recordId?records.find(record=>record.id===recordId):records.at(-1),execution=snapshot.localCrew?.execution?.find(e=>e.id===r?.executionId&&e.projectId===projectId&&e.pipelineId===r?.id);
 const historical=Boolean(recordId&&r&&records.at(-1)?.id!==r.id);
 const recovery=storageOutcomeUncertain(snapshot);
 const unavailable=!snapshot.projects.some(project=>project.id===projectId);
 const contributions=r?.participation?pipelineContributions(r):[];
 const pending=r&&!['accepted','failed','interrupted','needs-user'].includes(r.stage);const running=r&&!waiting.has(r.stage),ref=r?{id:r.id,revision:r.revision}:{};
 const bugMode=pending?r?.mode==='bugfix-v1':configuredBugMode;
 const lines=(s:string)=>s.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
 const action=async(name:string,args:unknown=ref)=>{setBusy(true);setError('');try{if(historical||unavailable||recovery||recordId&&!r)throw Error('This saved run is not available for actions.');if(name==='start'){if(inputError)throw Error(inputError);await beforeStart?.();await draft.save();}await invoke('localPipeline:'+name,args);if(name==='start')setClaudeProject(null);}catch(e){setError(e instanceof Error?e.message:String(e));}finally{setBusy(false);}};
 const status=r?pipelineStatus(r):null;
 return <details className="local-execution-panel pipeline-workflow" open={Boolean(r)||inspectOnly}><summary>Build and test with the crew</summary>
  {!inspectOnly?<>{!bugMode?<p>Choose the files and checks. Review edits, approve tests, then accept the result.</p>:null}
  <label><input type="checkbox" aria-label="Fix an existing bug" checked={bugMode} disabled={busy||Boolean(pending)} onChange={e=>setBugSetup({...bugSetup,projectId,enabled:e.target.checked,context:bugSetup.projectId===projectId?bugSetup.context:''})}/> Fix an existing bug with local models</label>
  {bugMode?<p>Franky reads the current source and real failures; Zoro reviews each patch. First approve a baseline test. Up to three patch attempts preserve existing tests and package commands. Select an isolated project checkout for experiments. You approve each write and test run.</p>:null}
  <label>Who powers the crew?<select aria-label="Pipeline provider policy" value={bugMode?'local':pending?(r.routingPolicy??'local'):routingPolicy} onChange={e=>{setClaudeProject(null);setRoutingPolicy(e.target.value as 'local'|'hybrid');}} disabled={bugMode||busy||Boolean(pending)}><option value="hybrid">Luffy decides · Ollama + Codex when needed</option><option value="local">Luffy decides · Ollama only</option></select></label>
  <p>{!bugMode&&(pending?(r.routingPolicy??'local'):routingPolicy)==='hybrid'?'Codex may receive the request, selected source and crew handoffs through your signed-in account. Each turn shows its provider and model; file and command approvals remain in Sunny.':'Requests and selected source stay with downloaded Ollama models. Unavailable local models stop the run.'}</p>
  {!bugMode&&routingPolicy==='hybrid'&&!pending?<label className="pipeline-coordinator"><input type="checkbox" checked={useClaude} disabled={busy} onChange={e=>setClaudeProject(e.target.checked?projectId:null)}/> Use Claude as Luffy for this run</label>:null}
  {!bugMode&&useClaude&&!pending?<p>Starting this run sends the brief and crew evidence to the configured Anthropic API account for billed coordinator calls. Workers use the available Codex and Ollama models.</p>:null}
  {!bugMode?<details><summary>How model choices work</summary><p>Luffy chooses each starting model. Crewmates can request a change with a specific reason; Luffy must approve. Maximum one request per character and three per run. No automatic provider-error retries or purchases.</p></details>:<p>Uses Franky’s configured local model for patches, Zoro’s for review, and Luffy’s for the final summary. Change bindings in Crew → Local profile.</p>}
  <p>Uses your request above (up to 1,200 characters). Select three to six files, including package.json and a separate test file. Keep the project small; each handoff has a bounded context.</p>
  <div className="pipeline-setup"><label>Existing files<textarea aria-label="Pipeline existing files" value={paths} onChange={e=>setPaths(e.target.value)} disabled={busy||Boolean(running)} maxLength={6000}/></label>
  <label>New files<textarea aria-label="Pipeline new files" value={newPaths} onChange={e=>setNewPaths(e.target.value)} disabled={bugMode||busy||Boolean(running)} maxLength={6000} placeholder={'app.cjs\napp.test.cjs\npackage.json'}/></label>
  <label>Independent test files · subset of the files above<textarea aria-label="Pipeline test files" value={tests} onChange={e=>setTests(e.target.value)} disabled={busy||Boolean(running)} maxLength={6000} placeholder="app.test.cjs"/></label></div>
  {bugMode?<label>Read-only dependency files · subset of existing files<textarea aria-label="Bug loop dependencies" value={pending?(r?.contextPaths??[]).join("\n"):bugSetup.context} disabled={busy||Boolean(pending)} onChange={e=>setBugSetup({...bugSetup,context:e.target.value})} maxLength={6000}/></label>:null}
  {bugMode?<fieldset disabled={busy||Boolean(pending)}><legend>Focused worker options</legend>
   <label><input type="checkbox" checked={pending?Boolean(r?.investigate):bugSetup.investigate} onChange={e=>setBugSetup({...bugSetup,investigate:e.target.checked})}/> Investigate tracked source before proposing a patch</label>
   <label><input type="checkbox" checked={pending?r?.editFormat==='blocks':bugSetup.blocks} onChange={e=>setBugSetup({...bugSetup,blocks:e.target.checked})}/> Allow multiple exact replacement blocks</label>
   <label><input type="checkbox" checked={pending?Boolean(r?.workspace):bugSetup.isolated} onChange={e=>setBugSetup({...bugSetup,isolated:e.target.checked})}/> Create an isolated task worktree</label>
   <p>Investigation is read-only and bounded to three operations. Worktrees require a clean committed Git project; dependencies and setup commands are not installed or run automatically.</p>
  </fieldset>:null}
  {bugMode&&!pending?<button disabled={busy} onClick={()=>{setBugSetup({...bugSetup,enabled:false});setRoutingPolicy('hybrid');}}>Use supported hybrid workflow</button>:null}
  <button className="pipeline-primary" disabled={busy||Boolean(pending)||Boolean(inputError)||Boolean(draft.error)||!projectId||!objective.trim()||objective.length>1200||!tests.trim()} onClick={()=>void action('start',bugMode?{projectId,objective,paths:lines(paths),testPaths:lines(tests),contextPaths:lines(bugSetup.context),mode:'bugfix-v1',investigate:bugSetup.investigate,editFormat:bugSetup.blocks?'blocks':'single',isolated:bugSetup.isolated}:{projectId,objective,paths:lines(paths),newPaths:lines(newPaths),testPaths:lines(tests),routingPolicy,...(useClaude?{coordinator:'claude'}:{})})}>{bugMode?'Start bug reproduction':'Start build and test'}</button>
  </>:null}
  {recordId&&!r?<p role="alert">This crew run is unavailable. Your selected run has not been replaced.</p>:null}
  {historical?<p role="status">Historical run · inspect its saved evidence. Actions are available only on the current run.</p>:null}
  {recovery?<p role="alert">Saved state needs recovery. Reconcile storage before approving changes or accepting work.</p>:null}
  {unavailable?<p role="alert">Project unavailable. Saved evidence is read-only.</p>:null}
  {running&&!historical&&!unavailable?<button onClick={()=>void invoke('localPipeline:stop',ref).catch(e=>setError(String(e)))}>Stop pipeline</button>:null}
  {r&&status?<section className="pipeline-result" aria-label="Crew pipeline result" data-pipeline-id={r.id} data-stage={r.stage}>
   <div className="pipeline-status" data-tone={status.tone} role="status"><h3>{status.label}</h3><p>{status.next}</p></div>
   <p>{r.objective}</p><div className="pipeline-meta"><span>{r.routingPolicy==='hybrid'?'Ollama + Codex when needed':'Ollama only'}</span><span>{r.mode==='bugfix-v1'?'Patch attempts':'Repair attempts'} {r.repairs}/{r.mode==='bugfix-v1'?3:2}</span></div>
   <p>Workspace: {r.workspace?r.workspace.canonicalRoot:snapshot.projects.find(p=>p.id===projectId)?.path??'Unavailable'}{r.workspace?` · ${r.workspace.branch} · ${r.workspace.state}`:''}</p>
   {execution?.investigation?.length?<details><summary>Investigation evidence · {execution.investigation.length} {execution.investigation.length===1?'operation':'operations'}</summary>{execution.investigation.map((item,i)=><p key={i}>{item.action==='read'?`Read ${item.path} · lines ${item.startLine}–${item.endLine}`:`Search “${item.query}” · ${item.scanned} files · limited preview`}</p>)}</details>:null}
   {r.pendingProvider&&running?<p>{pipelineCrewName(r.pendingProvider.crewId)} · {r.pendingProvider.provider} · {r.pendingProvider.model} — {r.pendingProvider.reason}</p>:null}
   {r.error?<p className="pipeline-error" role="alert">{r.error}</p>:null}
   <section className="pipeline-evidence" aria-label="Files and verification">
    {r.criteria?<details open={r.stage==='awaiting-acceptance'}><summary>Acceptance criteria</summary><p>{r.criteria}</p></details>:null}
    {execution?<details open={r.stage==='awaiting-apply'}><summary>File changes · {execution.edits.length} files</summary>{execution.edits.map(edit=><details key={edit.path} open={r.stage==='awaiting-apply'}><summary>{edit.kind==='create'?'Create':'Edit'} · {edit.path}</summary>{edit.before?<><h4>Before</h4><pre>{edit.before}</pre></>:null}<h4>Proposed content</h4><pre>{edit.after}</pre></details>)}</details>:null}
    {r.events.filter(e=>e.stage==='reviewing'||e.stage==='evidence-review').slice(-1).map((e,i)=><details key={i} open={e.approved===false}><summary>Latest independent review · {e.approved===true?'approved':e.approved===false?'changes requested':'recorded'}</summary><small>{pipelineCrewName(e.crewId)} · {e.provider||'ollama'} · {e.model}</small><pre>{e.text}</pre></details>)}
    {execution?.check?<details open><summary>Test command output</summary><pre>{execution.check.output}</pre></details>:null}
    <div className="pipeline-actions">
     {!historical&&!unavailable&&!recovery?<>
     {r.stage==='awaiting-apply'&&execution?<button className="pipeline-primary" disabled={busy} onClick={()=>void action('apply')}>Approve pipeline file changes</button>:null}
     {r.stage==='awaiting-check'?<button className="pipeline-primary" disabled={busy} onClick={()=>void action('check')}>{r.mode==='bugfix-v1'&&r.executionId===r.baselineExecutionId?'Review and run baseline test':'Review and run pipeline tests'}</button>:null}
     {r.stage==='needs-repair'?<button className="pipeline-primary" disabled={busy} onClick={()=>void action('repair')}>{r.mode==='bugfix-v1'&&r.repairs===0?'Diagnose failure and prepare first patch':'Prepare repair · preserve independent tests'}</button>:null}
     {r.stage==='awaiting-acceptance'?<button className="pipeline-primary" disabled={busy} onClick={()=>void action('accept')}>Accept this crew result</button>:null}
     {['awaiting-apply','awaiting-check','needs-repair','awaiting-acceptance','needs-user'].includes(r.stage)?<button disabled={busy} onClick={()=>void action('cancel')}>Cancel pipeline · keep files</button>:null}
     </>:null}
    </div>
   </section>
   {r.participation?<section className="pipeline-roster" aria-label="Crew contributions"><h3>{contributions.filter(c=>c.complete).length} / 15 responsibilities complete</h3><p className="pipeline-note">Open a crewmate to inspect their deliverable. Plans and sprites alone do not count.</p><div className="pipeline-crew-grid">{contributions.map(c=>{const state=c.complete?'complete':running&&r.pendingProvider?.crewId===c.crewId?'working':['failed','interrupted','needs-user','unknown'].includes(r.stage)?'incomplete':'pending';return <details className="pipeline-crew-card" key={c.crewId}><summary><span className="pipeline-crew-heading"><b>{pipelineCrewName(c.crewId)}</b><small>{pipelineJobLabel(c.job)}</small></span><span className="pipeline-contribution-state" data-state={state}>{state}</span></summary><p>{c.objective}</p>{c.events.map((e,i)=><div className="pipeline-contribution" key={i}><h4>{pipelineStageLabel(e.stage)}</h4><small>{e.provider} · {e.model}</small>{e.reason?<p>{e.reason}</p>:null}<pre>{e.text}</pre>{e.contribution?<><pre>{e.contribution.deliverable}</pre><p>Used for: {e.contribution.application}</p><p>Limits: {e.contribution.limitations}</p></>:null}{e.executionId?<p>File proposal: {e.executionId}</p>:null}</div>)}</details>;})}</div></section>:null}
   {r.plan?<details><summary>Luffy’s crew assignments</summary><p>{r.plan.summary}</p><ul>{r.plan.assignments.map(a=><li key={a.crewId}><b>{pipelineCrewName(a.crewId)} · {pipelineJobLabel(a.job)} · {a.provider} · {a.model}</b><p>{a.objective}</p><p>{a.reason}</p></li>)}</ul></details>:null}
   {r.modelRouting?<details aria-label="Model routing decisions"><summary>Model routing · {r.modelDecisions?.length??0}/3 requests</summary><p>Luffy starts with {r.coordinator} · {r.coordinatorModel}.</p>{r.modelDecisions?.map((d,i)=><details key={i} open><summary>{pipelineCrewName(d.crewId)} · model request · {d.status}</summary><p>{d.from.provider} · {d.from.model} → {d.to.provider} · {d.to.model}</p><p>Request: {d.reason}</p><p>Luffy: {d.decisionReason||"Decision pending; no switch authorized."}</p></details>)}</details>:null}
   <details className="pipeline-history"><summary>Crew log · {r.events.length} entries</summary>{r.events.map((event,index)=><details key={index}><summary>{pipelineCrewName(event.crewId)} · {pipelineStageLabel(event.stage)}{event.approved===false?' · changes requested':''}</summary><small>{event.provider||'ollama'} · {event.model}</small>{event.usage?<p>{event.usage.inputTokens} input tokens · {event.usage.outputTokens} output tokens</p>:null}{event.reason?<p>{event.reason}</p>:null}<pre>{event.text}</pre></details>)}</details>
  </section>:null}
  <details><summary>Recorded local bug outcomes</summary><p>These are saved attempts in this project, not a capability qualification. Passing checks and captain acceptance are separate.</p>{(snapshot.localCrew?.execution??[]).filter(e=>e.projectId===projectId&&e.purpose!=='baseline'&&records.some(p=>p.mode==='bugfix-v1'&&p.id===e.pipelineId)).map(e=><p key={e.id}>{e.model} · {e.status} · {e.check?.completedAt?(e.check.exitCode===0&&!e.check.timedOut&&!e.check.signal?'checks passed':'checks failed'):'not verified'} · {records.some(p=>p.executionId===e.id&&p.stage==='accepted')?'captain accepted':'not accepted'}</p>)}<p>Unrecorded models: unknown.</p></details>
  {!inspectOnly&&records.length>1?<details><summary>Earlier local pipelines</summary>{records.slice(0,-1).reverse().map(old=><section key={old.id}><p>{old.objective} · {old.stage}</p>{old.events.map((event,index)=><details key={index}><summary>{event.crewId} · {event.stage}</summary><p>{event.text}</p></details>)}</section>)}</details>:null}
  {!inspectOnly?<><p role="status">{draft.saving?'Saving pipeline inputs…':draft.dirty?'Pipeline inputs are not saved yet.':draft.draft.revision?'Pipeline inputs are saved with this project.':'Pipeline inputs save with this project.'}</p>
  {draft.error||inputError?<div role="alert"><p>{draft.error||inputError} Your input is retained.</p><button onClick={()=>draft.export()}>Export pipeline draft</button>{!inputError?<><button onClick={()=>void draft.save().catch(e=>setError(String(e)))}>Save my pipeline inputs</button><button onClick={()=>void draft.refresh().catch(e=>setError(String(e)))}>Refresh saved revision</button></>:<button onClick={()=>draft.edit({text:JSON.stringify(emptyPipelineInputs)})}>Reset these pipeline inputs</button>}</div>:null}
  </>:null}
  {error?<p role="alert">{error}</p>:null}
 </details>;
}
