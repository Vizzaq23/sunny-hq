import {useState} from 'react';
import type {Snapshot} from '../shared';
import {useDraft} from '../useDraft';
type Invoke=<T=unknown>(action:string,args?:unknown)=>Promise<T>;
const waiting=new Set(['awaiting-apply','awaiting-check','needs-repair','needs-user','awaiting-acceptance','accepted','failed','interrupted','unknown']);
export function LocalPipelinePanel({projectId,objective,snapshot,invoke}:{projectId:string;objective:string;snapshot:Snapshot;invoke:Invoke}){
 const [paths,setPaths]=useDraft(`pipeline:${projectId}:paths`),[newPaths,setNewPaths]=useDraft(`pipeline:${projectId}:new`),[tests,setTests]=useDraft(`pipeline:${projectId}:tests`);
 const [busy,setBusy]=useState(false),[error,setError]=useState('');
 const [routingPolicy,setRoutingPolicy]=useState<'local'|'hybrid'>('hybrid');
 const records=(snapshot.localCrew?.pipelines??[]).filter(r=>r.projectId===projectId),r=records.at(-1),execution=snapshot.localCrew?.execution?.find(e=>e.id===r?.executionId);
 const pending=r&&!['accepted','failed','interrupted','needs-user'].includes(r.stage);const running=r&&!waiting.has(r.stage),ref=r?{id:r.id,revision:r.revision}:{};
 const lines=(s:string)=>s.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
 const action=async(name:string,args:unknown=ref)=>{setBusy(true);setError('');try{await invoke('localPipeline:'+name,args);}catch(e){setError(e instanceof Error?e.message:String(e));}finally{setBusy(false);}};
 return <details className="local-execution-panel"><summary>Build with the local crew · full pipeline</summary>
  <p>Luffy chooses from all 15 characters by specialty, with each crewmate’s own personality. He assigns independent tests, implementation and review, and brings in other specialists when useful. You approve file changes and the test command, then accept the result.</p>
  <label>Who powers the crew?<select aria-label="Pipeline provider policy" value={routingPolicy} onChange={e=>setRoutingPolicy(e.target.value as 'local'|'hybrid')} disabled={busy||Boolean(pending)}><option value="hybrid">Luffy decides · Ollama + Codex when needed</option><option value="local">Luffy decides · Ollama only</option></select></label>
  <p>{routingPolicy==='hybrid'?'Codex may receive the request, selected source and crew handoffs through your signed-in account. Each turn shows its provider and model; file and command approvals remain in Sunny.':'Requests and selected source stay with downloaded Ollama models. Unavailable local models stop the run.'}</p>
  <p>Uses your request above (up to 1,200 characters). Select three to six files, including package.json and a separate test file. Keep the project small; each handoff has a bounded context.</p>
  <label>Existing files<textarea aria-label="Pipeline existing files" value={paths} onChange={e=>setPaths(e.target.value)} disabled={busy||Boolean(running)} maxLength={6000}/></label>
  <label>New files<textarea aria-label="Pipeline new files" value={newPaths} onChange={e=>setNewPaths(e.target.value)} disabled={busy||Boolean(running)} maxLength={6000} placeholder={'app.cjs\napp.test.cjs\npackage.json'}/></label>
  <label>Independent test files · subset of the files above<textarea aria-label="Pipeline test files" value={tests} onChange={e=>setTests(e.target.value)} disabled={busy||Boolean(running)} maxLength={6000} placeholder="app.test.cjs"/></label>
  <button disabled={busy||Boolean(pending)||!projectId||!objective.trim()||objective.length>1200||!tests.trim()} onClick={()=>void action('start',{projectId,objective,paths:lines(paths),newPaths:lines(newPaths),testPaths:lines(tests),routingPolicy})}>Start local crew pipeline</button>
  {running?<button onClick={()=>void invoke('localPipeline:stop',ref).catch(e=>setError(String(e)))}>Stop pipeline</button>:null}
  {r?<section aria-label="Crew pipeline result" aria-live="polite"><p><b>Pipeline: {r.stage}</b> · repair attempts {r.repairs}/2</p><p>{r.objective}</p>
   <p>Provider policy: {r.routingPolicy==='hybrid'?'Ollama + Codex when needed':'Ollama only'}</p>
   {r.pendingProvider&&running?<p>{r.pendingProvider.crewId} · {r.pendingProvider.provider} · {r.pendingProvider.model} — {r.pendingProvider.reason}</p>:null}
   {r.plan?<details open><summary>Luffy’s crew assignments</summary><p>{r.plan.summary}</p><ul>{r.plan.assignments.map(a=><li key={a.crewId}><b>{a.crewId} · {a.job} · {a.provider}</b><p>{a.objective}</p><p>{a.reason}</p></li>)}</ul></details>:null}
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
  {error?<p role="alert">{error}</p>:null}
 </details>;
}
