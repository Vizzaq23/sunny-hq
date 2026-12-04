import {useEffect,useRef,useState} from 'react';
import type {LocalExecutionRecord,LocalPipelineRecord} from '../shared';
type Invoke=<T=unknown>(action:string,args?:unknown)=>Promise<T>;
type Cursor={projectId:string;revision:number;offset:number};
type Item={id:string;projectId:string;title:string;status:string;archivedAt:number;readOnly:true};
type Page={items:Item[];nextCursor:Cursor|null};
type Entry={id:string;projectId:string;readOnly:true;pipeline:LocalPipelineRecord|null;executions:LocalExecutionRecord[]};
// A keyed child keeps both selection and in-flight responses inside one project.
export function LocalWorkHistory(props:{projectId:string;invoke:Invoke}){return <ProjectHistory key={props.projectId} {...props}/>;}
function ProjectHistory({projectId,invoke}:{projectId:string;invoke:Invoke}){
 const [page,setPage]=useState<Page|null>(null),[entry,setEntry]=useState<Entry|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const generation=useRef(0);useEffect(()=>()=>{generation.current++;},[]);
 async function load(cursor?:Cursor){const current=++generation.current;setBusy(true);setError('');setEntry(null);try{const next=await invoke<Page>('localWorkHistory:list',{projectId,...(cursor?{cursor}:{})});if(current===generation.current)setPage(next);}catch(e){if(current===generation.current)setError(String(e));}finally{if(current===generation.current)setBusy(false);}}
 async function read(id:string){const current=++generation.current;setBusy(true);setError('');setEntry(null);try{const next=await invoke<Entry>('localWorkHistory:read',{projectId,id});if(next.projectId!==projectId||next.id!==id||!next.readOnly)throw Error('Saved work does not match this project.');if(current===generation.current)setEntry(next);}catch(e){if(current===generation.current)setError(String(e));}finally{if(current===generation.current)setBusy(false);}}
 return <details className="local-work-history" onToggle={e=>{if(e.currentTarget.open&&!page&&!busy)void load();}}><summary>Earlier local work</summary>
 <p>Completed local work is preserved here when the active log fills up. These records are read-only.</p>
 {error?<p role="alert">{error}</p>:null}{busy?<p role="status">Loading saved work…</p>:null}
 <button disabled={busy||!projectId} onClick={()=>void load()}>Refresh history</button>
 {page&&!page.items.length?<p>No archived work in this project yet.</p>:null}
 <ul>{page?.items.map(item=><li key={item.id}><button disabled={busy} onClick={()=>void read(item.id)}>{item.title} · {item.status}</button></li>)}</ul>
 {page?.nextCursor?<button disabled={busy} onClick={()=>void load(page.nextCursor!)}>Next page</button>:null}
 {entry?<section aria-label="Saved local work"><h3>{entry.pipeline?.objective??entry.executions[0]?.prompt??'Saved local work'}</h3><p>Read-only · {entry.pipeline?.stage??entry.executions[0]?.status}</p>
 {entry.pipeline?.criteria?<p>Acceptance criteria: {entry.pipeline.criteria}</p>:null}
 {entry.pipeline?.acceptance?<p>Accepted by {entry.pipeline.acceptance.actor} at revision {entry.pipeline.acceptance.revision}.</p>:null}
 {entry.pipeline?.error?<p>{entry.pipeline.error}</p>:null}
 {entry.pipeline?.events.map((event,i)=><details key={i}><summary>{event.crewId} · {event.stage}</summary><pre>{event.text}</pre></details>)}
 {entry.executions.map(execution=><article key={execution.id}><h4>{execution.crewId} · {execution.status}</h4><p>{execution.summary||execution.error||execution.prompt}</p>{execution.check?<details><summary>Saved check · exit {execution.check.exitCode??'unknown'}</summary><pre>{execution.check.output}</pre></details>:null}{execution.edits.map((edit,i)=><details key={i}><summary>{edit.path}</summary><p>Before</p><pre>{edit.before}</pre><p>After</p><pre>{edit.after}</pre></details>)}</article>)}
 </section>:null}</details>;
}
