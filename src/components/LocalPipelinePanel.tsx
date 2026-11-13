import {useState} from 'react';
import {pipelineContributions} from '../pipelineContributions';
import type {Snapshot} from '../shared';
import {useWorkspaceDraft} from '../useDraft';
import {emptyPipelineInputs,parsePipelineInputs,type PipelineInputs} from '../pipelineDraft';
type Invoke=<T=unknown>(action:string,args?:unknown)=>Promise<T>;
const waiting=new Set(['awaiting-apply','awaiting-check','needs-repair','needs-user','awaiting-acceptance','accepted','failed','interrupted','unknown']);
export function LocalPipelinePanel({projectId,objective,snapshot,invoke,beforeStart}:{beforeStart?:()=>Promise<unknown>;projectId:string;objective:string;snapshot:Snapshot;invoke:Invoke}){
 const seed={...emptyPipelineInputs};try{seed.paths=sessionStorage.getItem('sunny:draft:v1:pipeline:'+projectId+':paths')??'';seed.newPaths=sessionStorage.getItem('sunny:draft:v1:pipeline:'+projectId+':new')??'';seed.tests=sessionStorage.getItem('sunny:draft:v1:pipeline:'+projectId+':tests')??'';}catch{/* Saved workspace remains authoritative. */}
 const draft=useWorkspaceDraft('pipeline-inputs:'+projectId,{kind:'message',projectId,text:JSON.stringify(seed)},snapshot.workspace??{version:1,revision:0,context:null,drafts:[],seenAcceptanceIds:[]},invoke,Boolean(seed.paths||seed.newPaths||seed.tests));
 let inputs=emptyPipelineInputs,inputError='';try{inputs=parsePipelineInputs(draft.draft.text);}catch(e){inputError=e instanceof Error?e.message:String(e);}
 const {paths,newPaths,tests}=inputs,routingPolicy=inputs.policy;
 const edit=(changes:Partial<PipelineInputs>)=>draft.edit({text:JSON.stringify({...inputs,...changes})});
 const setPaths=(paths:string)=>edit({paths}),setNewPaths=(newPaths:string)=>edit({newPaths}),setTests=(tests:string)=>edit({tests}),setRoutingPolicy=(policy:PipelineInputs['policy'])=>edit({policy});
 const [busy,setBusy]=useState(false),[error,setError]=useState('');
 const records=(snapshot.localCrew?.pipelines??[]).filter(r=>r.projectId===projectId),r=records.at(-1),execution=snapshot.localCrew?.execution?.find(e=>e.id===r?.executionId);
 const contributions=r?.participation?pipelineContributions(r):[];
 const pending=r&&!['accepted','failed','interrupted','needs-user'].includes(r.stage);const running=r&&!waiting.has(r.stage),ref=r?{id:r.id,revision:r.revision}:{};
 const lines=(s:string)=>s.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
 const action=async(name:string,args:unknown=ref)=>{setBusy(true);setError('');try{if(name==='start'){if(inputError)throw Error(inputError);await beforeStart?.();await draft.save();}await invoke('localPipeline:'+name,args);}catch(e){setError(e instanceof Error?e.message:String(e));}finally{setBusy(false);}};
 return <details className="local-execution-panel" open><summary>Build and test with the crew</summary>
  <p>Luffy gives all 15 characters meaningful responsibilities, with each crewmate’s own personality. He coordinates independent tests, implementation, review, concrete specialist briefs and reporting. You approve file changes and the test command, then accept the result.</p>
  <label>Who powers the crew?<select aria-label="Pipeline provider policy" value={pending?(r.routingPolicy??'local'):routingPolicy} onChange={e=>setRoutingPolicy(e.target.value as 'local'|'hybrid')} disabled={busy||Boolean(pending)}><option value="hybrid">Luffy decides · Ollama + Codex when needed</option><option value="local">Luffy decides · Ollama only</option></select></label>
  <p>{(pending?(r.routingPolicy??'local'):routingPolicy)==='hybrid'?'Codex may receive the request, selected source and crew handoffs through your signed-in account. Each turn shows its provider and model; file and command approvals remain in Sunny.':'Requests and selected source stay with downloaded Ollama models. Unavailable local models stop the run.'}</p>
  <p>Luffy chooses each starting model. Crewmates can request a change with a specific reason; Luffy must approve. Maximum one request per character and three per run. No automatic provider-error retries or purchases.</p>
  <p>Uses your request above (up to 1,200 characters). Select three to six files, including package.json and a separate test file. Keep the project small; each handoff has a bounded context.</p>
  <label>Existing files<textarea aria-label="Pipeline existing files" value={paths} onChange={e=>setPaths(e.target.value)} disabled={busy||Boolean(running)} maxLength={6000}/></label>
  <label>New files<textarea aria-label="Pipeline new files" value={newPaths} onChange={e=>setNewPaths(e.target.value)} disabled={busy||Boolean(running)} maxLength={6000} placeholder={'app.cjs\napp.test.cjs\npackage.json'}/></label>
  <label>Independent test files · subset of the files above<textarea aria-label="Pipeline test files" value={tests} onChange={e=>setTests(e.target.value)} disabled={busy||Boolean(running)} maxLength={6000} placeholder="app.test.cjs"/></label>
  <button disabled={busy||Boolean(pending)||Boolean(inputError)||Boolean(draft.error)||!projectId||!objective.trim()||objective.length>1200||!tests.trim()} onClick={()=>void action('start',{projectId,objective,paths:lines(paths),newPaths:lines(newPaths),testPaths:lines(tests),routingPolicy})}>Start build and test</button>
  {running?<button onClick={()=>void invoke('localPipeline:stop',ref).catch(e=>setError(String(e)))}>Stop pipeline</button>:null}
  {r?<section aria-label="Crew pipeline result" aria-live="polite"><p><b>Pipeline: {r.stage}</b> · repair attempts {r.repairs}/2</p><p>{r.objective}</p>
   <p>Provider policy: {r.routingPolicy==='hybrid'?'Ollama + Codex when needed':'Ollama only'}</p>
   {r.pendingProvider&&running?<p>{r.pendingProvider.crewId} · {r.pendingProvider.provider} · {r.pendingProvider.model} — {r.pendingProvider.reason}</p>:null}
   {r.plan?<details open><summary>Luffy’s crew assignments</summary><p>{r.plan.summary}</p><ul>{r.plan.assignments.map(a=><li key={a.crewId}><b>{a.crewId} · {a.job} · {a.provider}{a.model?` · ${a.model}`:""}</b><p>{a.objective}</p><p>{a.reason}</p></li>)}</ul></details>:null}
   {r.modelRouting?<section aria-label="Model routing decisions"><h3>Model routing · {r.modelDecisions?.length??0}/3 requests</h3><p>Luffy starts with {r.coordinator} · {r.coordinatorModel}.</p>{r.modelDecisions?.map((d,i)=><details key={i} open><summary>{d.crewId} · model request · {d.status}</summary><p>{d.from.provider} · {d.from.model} → {d.to.provider} · {d.to.model}</p><p>Request: {d.reason}</p><p>Luffy: {d.decisionReason||"Decision pending; no switch authorized."}</p></details>)}</section>:null}
   {r.participation?<section aria-label="Crew contributions"><h3>{contributions.filter(c=>c.complete).length} / 15 responsibilities complete</h3><p>Completion requires each assigned deliverable. Plans and sprites alone do not count.</p>{contributions.map(c=><details key={c.crewId}><summary>{c.crewId} · {c.job} · {c.complete?'complete':running&&r.pendingProvider?.crewId===c.crewId?'working':['failed','interrupted','needs-user','unknown'].includes(r.stage)?'incomplete':'pending'}</summary><p>{c.objective}</p>{c.events.map((e,i)=><div key={i}><small>{e.stage} · {e.provider} · {e.model}</small><pre style={{whiteSpace:'pre-wrap'}}>{e.text}</pre>{e.contribution?<><pre style={{whiteSpace:'pre-wrap'}}>{e.contribution.deliverable}</pre><p>Used for: {e.contribution.application}</p><p>Limits: {e.contribution.limitations}</p></>:null}{e.executionId?<p>File proposal: {e.executionId}</p>:null}</div>)}</details>)}</section>:null}
   {r.criteria?<details><summary>Acceptance criteria</summary><p>{r.criteria}</p></details>:null}
   {r.events.map((event,index)=><details key={index}><summary>{event.crewId} · {event.stage}{event.approved===false?' · changes requested':''}</summary><small>{event.provider||'ollama'} · {event.model}</small>{event.reason?<p>{event.reason}</p>:null}<pre style={{whiteSpace:'pre-wrap'}}>{event.text}</pre></details>)}
   {r.stage==='awaiting-apply'&&execution?<><p>Review every proposed file before applying.</p>{execution.edits.map(edit=><details open key={edit.path}><summary>{edit.kind==='create'?'Create':'Edit'} · {edit.path}</summary>{edit.before?<pre style={{whiteSpace:'pre-wrap',maxHeight:200,overflow:'auto'}}>{edit.before}</pre>:null}<pre style={{whiteSpace:'pre-wrap',maxHeight:240,overflow:'auto'}}>{edit.after}</pre></details>)}<button disabled={busy} onClick={()=>void action('apply')}>Approve pipeline file changes</button></>:null}
   {r.stage==='awaiting-check'?<button disabled={busy} onClick={()=>void action('check')}>Review and run pipeline tests</button>:null}
   {execution?.check?<pre style={{whiteSpace:'pre-wrap',maxHeight:300,overflow:'auto'}}>{execution.check.output}</pre>:null}
   {r.stage==='needs-repair'?<button disabled={busy} onClick={()=>void action('repair')}>Prepare repair · preserve independent tests</button>:null}
   {r.stage==='awaiting-acceptance'?<><p>Review the criteria, source changes, independent review and test output before accepting.</p><button disabled={busy} onClick={()=>void action('accept')}>Accept this crew result</button></>:null}
   {r.stage==='unknown'?<p role="alert">An effect needs reconciliation. The checkout stays reserved; nothing is automatically replayed.</p>:null}
   {['awaiting-apply','awaiting-check','needs-repair','awaiting-acceptance','needs-user'].includes(r.stage)?<button disabled={busy} onClick={()=>void action('cancel')}>Cancel pipeline · keep files</button>:null}
   {r.error?<p role="alert">{r.error}</p>:null}
  </section>:null}
  {records.length>1?<details><summary>Earlier local pipelines</summary>{records.slice(0,-1).reverse().map(old=><section key={old.id}><p>{old.objective} · {old.stage}</p>{old.events.map((event,index)=><details key={index}><summary>{event.crewId} · {event.stage}</summary><p>{event.text}</p></details>)}</section>)}</details>:null}
  <p role="status">{draft.saving?'Saving pipeline inputs…':draft.dirty?'Pipeline inputs are not saved yet.':draft.draft.revision?'Pipeline inputs are saved with this project.':'Pipeline inputs save with this project.'}</p>
  {draft.error||inputError?<div role="alert"><p>{draft.error||inputError} Your input is retained.</p><button onClick={()=>draft.export()}>Export pipeline draft</button>{!inputError?<><button onClick={()=>void draft.save().catch(e=>setError(String(e)))}>Save my pipeline inputs</button><button onClick={()=>void draft.refresh().catch(e=>setError(String(e)))}>Refresh saved revision</button></>:<button onClick={()=>draft.edit({text:JSON.stringify(emptyPipelineInputs)})}>Reset these pipeline inputs</button>}</div>:null}
  {error?<p role="alert">{error}</p>:null}
 </details>;
}
