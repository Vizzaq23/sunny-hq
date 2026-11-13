import {useState} from 'react';
import type {Snapshot} from '../shared';
import {useDraft} from '../useDraft';

type Invoke=<T=unknown>(action:string,args?:unknown)=>Promise<T>;
export function LocalExecutionPanel({crewId,projectId,snapshot,invoke,disabled}:{crewId:string;projectId:string;snapshot:Snapshot;invoke:Invoke;disabled:boolean}){
 const key=`local-execution:${crewId}:${projectId}`;
 const [paths,setPaths]=useDraft(key+':paths');
 const [newPaths,setNewPaths]=useDraft(key+':new-paths');
 const [prompt,setPrompt]=useDraft(key+':prompt');
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[script,setScript]=useState('test');
 const records=(snapshot.localCrew?.execution??[]).filter(r=>!r.pipelineId&&r.crewId===crewId&&r.projectId===projectId);
 const record=records.at(-1);
 const running=record&&['planning','applying','checking'].includes(record.status);
 const perform=async(action:string,args:unknown)=>{setBusy(true);setError('');try{await invoke(action,args);}catch(e){setError(e instanceof Error?e.message:String(e));}finally{setBusy(false);}};
 return <details className="local-execution-panel"><summary>Work on files locally · Ollama</summary>
  <p>Your crewmate can edit existing files or create new ones, including a small project in an empty imported folder. Review and approve the contents, then run a project check. No Codex account is used.</p>
  <label>Source files · one project-relative path per line<textarea aria-label="Local execution files" value={paths} maxLength={6000} disabled={busy||Boolean(running)} onChange={e=>setPaths(e.target.value)} placeholder={'src/example.ts\ntests/example.test.ts'}/></label>
  <label>New files to create · one project-relative path per line<textarea aria-label="Local execution new files" value={newPaths} maxLength={6000} disabled={busy||Boolean(running)} onChange={e=>setNewPaths(e.target.value)} placeholder={'package.json\nsrc/app.cjs\ntests/app.test.cjs'}/></label>
  <small>Choose up to six files in total. New files must not exist; needed folders are created only after approval.</small>
  <label>Change to make<textarea aria-label="Local execution objective" value={prompt} maxLength={4000} disabled={busy||Boolean(running)} onChange={e=>setPrompt(e.target.value)} placeholder="Describe one small change and how to check it."/></label>
  <button type="button" disabled={disabled||busy||Boolean(running)||!projectId||(!paths.trim()&&!newPaths.trim())||!prompt.trim()} onClick={()=>void perform('localExecution:prepare',{crewId,projectId,prompt,paths:paths.split(/\r?\n/).map(s=>s.trim()).filter(Boolean),newPaths:newPaths.split(/\r?\n/).map(s=>s.trim()).filter(Boolean)})}>Prepare local edits</button>
  {running?<button type="button" onClick={()=>void invoke('localExecution:stop',{id:record.id}).catch(e=>setError(String(e)))}>Stop local work</button>:null}
  {record?<section aria-label="Local execution result" aria-live="polite">
   <p><b>Status: {record.status}</b> · {record.model}</p>
   {record.summary?<p>{record.summary}</p>:null}
   {record.edits.map(edit=><details key={edit.path} open={record.status==='review'}><summary>{edit.kind==='create'?'Create · ':''}{edit.path}</summary>{edit.kind==='create'?<p>New file · full contents:</p>:<><p>Replace this exact text:</p><pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere',maxHeight:240,overflow:'auto'}}>{edit.before}</pre><p>With:</p></>}<pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere',maxHeight:240,overflow:'auto'}}>{edit.after}</pre></details>)}
   {record.status==='review'?<><p>Approval changes these files on disk. Other editors are outside Sunny’s checkout lock.</p><button type="button" disabled={busy} onClick={()=>void perform('localExecution:apply',{id:record.id})}>Approve and apply these edits</button></>:null}
   {['applied','checked','check-failed'].includes(record.status)?<><p>{record.applied?.length??0} file(s) changed. Review the diff before accepting the work.</p><label>Project check<select aria-label="Local project check" value={script} onChange={e=>setScript(e.target.value)}>{['test','build','typecheck','lint'].map(s=><option key={s} value={s}>{s}</option>)}</select></label><button type="button" disabled={busy} onClick={()=>void perform('localExecution:check',{id:record.id,script})}>Review and run check</button><small>Uses an existing package.json script. You’ll approve the actual command before it runs with your account permissions.</small></>:null}
   {record.check?<><p>npm run {record.check.script} · {record.check.completedAt?`exit ${record.check.exitCode??'unknown'}${record.check.timedOut?' · stopped/timed out':''}`:'running'}</p><pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere',maxHeight:300,overflow:'auto'}}>{record.check.output||'No captured output.'}</pre></>:null}
   {record.status==='unknown'?<p role="alert">This checkout is reserved because an effect needs reconciliation. Inspect files and running processes; do not restart the task blindly.</p>:null}
   {record.error?<p role="alert">{record.error}</p>:null}
  </section>:null}
  {error?<p role="alert" className="journal-error">{error}</p>:null}
 </details>;
}
