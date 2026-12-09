import {useEffect,useState} from 'react';
import type {AcceptedWorkEntry,AcceptedWorkPage,AcceptedWorkPreview,Project} from '../shared';
import './accepted-work-shelf.css';
type Invoke=<T=unknown>(action:string,args?:unknown)=>Promise<T>;
export function AcceptedWorkShelf({projects,activeProjectId,invoke,onReview,uncertain=false}:{projects:Project[];activeProjectId?:string;uncertain?:boolean;invoke:Invoke;onReview:(entry:AcceptedWorkEntry)=>void}){
 const [projectId,setProjectId]=useState(activeProjectId??''),[query,setQuery]=useState(''),[offset,setOffset]=useState(0),[refresh,setRefresh]=useState(0);
 const [result,setResult]=useState<{key:string;page?:AcceptedWorkPage;error?:string}>();
 const key=JSON.stringify([projectId,query,offset]);
 useEffect(()=>{if(!projectId)return;let active=true;const timer=window.setTimeout(()=>{void invoke<AcceptedWorkPage>('shelf:search',{projectId,query,offset}).then(page=>{if(active)setResult({key,page});},error=>{if(active)setResult({key,error:String(error)});});},200);return()=>{active=false;window.clearTimeout(timer);};},[projectId,query,offset,refresh,key,invoke]);
 const current=result?.key===key?result:undefined;
 if(uncertain)return <section className="accepted-work-shelf panel" role="alert"><h2>Accepted-work shelf unavailable</h2><p>Storage outcome unresolved. Recover saved work before opening accepted results.</p></section>;
 return <section className="accepted-work-shelf panel" aria-label="Robin’s accepted-work shelf"><header><div><span className="eyebrow">Robin’s archive</span><h2>Accepted-work shelf</h2></div><button onClick={()=>setRefresh(v=>v+1)}>Refresh shelf</button></header><p>Captain-accepted results, bound to their original hashes. Open a preview to verify the retained content.</p>
 <div className="shelf-filters"><label>Project<select aria-label="Shelf project" value={projectId} onChange={e=>{setProjectId(e.target.value);setOffset(0);}}><option value="">Choose a project</option>{projects.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label><label>Search accepted work<input type="search" aria-label="Search accepted work" maxLength={200} value={query} onChange={e=>{setQuery(e.target.value);setOffset(0);}} placeholder="Title, decision or result identity"/></label></div>
 {!projectId?<p>Choose a project to browse its accepted work.</p>:!current?<p role="status">Reading accepted work…</p>:current.error?<p role="alert">Shelf unavailable: {current.error}</p>:current.page?<><p role="status">{current.page.total} matching accepted results · {current.page.excluded} legacy or unverified records excluded{current.page.limited?' · Search coverage limit reached':''}</p>{!current.page.entries.length?<p>No accepted results match this project and search.</p>:<div className="shelf-entries">{current.page.entries.map(entry=><ShelfEntry key={key+entry.acceptanceId} entry={entry} invoke={invoke} onReview={onReview} refreshShelf={()=>setRefresh(v=>v+1)}/>)}</div>}<nav aria-label="Accepted-work pages"><button disabled={!offset} onClick={()=>setOffset(v=>Math.max(0,v-50))}>Previous</button><button disabled={current.page.nextOffset===null} onClick={()=>setOffset(current.page!.nextOffset!)}>Next</button></nav></>:null}
 </section>;
}
function DecisionEditor({entry,invoke,refreshShelf}:{entry:AcceptedWorkEntry;invoke:Invoke;refreshShelf:()=>void}){
 const saved=entry.projectDecision!;
 const [text,setText]=useState(saved.text),[reason,setReason]=useState(saved.reason);
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 useEffect(()=>{setText(saved.text);setReason(saved.reason);},[saved.version,saved.text,saved.reason]);
 async function save(withdraw:boolean){
  if(busy)return;
  setBusy(true);setError('');setNotice('');
  const {projectId,missionId,revision,acceptanceId,resultId,resultSha256}=entry;
  try{
   await invoke('shelf:correctDecision',{projectId,missionId,revision,acceptanceId,resultId,resultSha256,
    expectedVersion:saved.version,replacement:withdraw?null:{text,reason}});
   setNotice(withdraw?'Decision withdrawn.':'Project decision saved.');refreshShelf();
  }catch(e){setError(String(e));}finally{setBusy(false);}
 }
 return <section aria-label="Saved project decision"><strong>Captain’s decision · v{saved.version}{saved.withdrawn?' · Withdrawn':''}</strong>
 <p>{saved.text}</p><p>{saved.reason}</p><details><summary>Correct project decision</summary>
 <label>Decision<input maxLength={320} value={text} disabled={busy} onChange={e=>setText(e.target.value)}/></label>
 <label>Reason<input maxLength={320} value={reason} disabled={busy} onChange={e=>setReason(e.target.value)}/></label>
 <div className="shelf-entry-actions"><button disabled={busy||!text.trim()||!reason.trim()} onClick={()=>void save(false)}>{saved.withdrawn?'Restore decision':'Save correction'}</button>
 <button disabled={busy||saved.withdrawn} onClick={()=>void save(true)}>Withdraw from future jobs</button></div></details>
 {notice?<p role="status">{notice}</p>:null}{error?<p role="alert">{error}</p>:null}</section>;
}
function ShelfEntry({entry,invoke,onReview,refreshShelf}:{refreshShelf:()=>void;entry:AcceptedWorkEntry;invoke:Invoke;onReview:(entry:AcceptedWorkEntry)=>void}){
 const [open,setOpen]=useState(false),[refresh,setRefresh]=useState(0),[result,setResult]=useState<{report?:AcceptedWorkPreview;error?:string}>();
 useEffect(()=>{if(!open)return;let active=true;setResult(undefined);const {projectId,missionId,revision,acceptanceId,resultId,resultSha256}=entry;void invoke<AcceptedWorkPreview>('shelf:preview',{projectId,missionId,revision,acceptanceId,resultId,resultSha256}).then(report=>{if(active)setResult({report});},error=>{if(active)setResult({error:String(error)});});return()=>{active=false;};},[open,refresh,entry,invoke]);
 return <article className="shelf-entry"><h3>{entry.title}</h3>{entry.projectDecision?<DecisionEditor entry={entry} invoke={invoke} refreshShelf={refreshShelf}/>:null}<p>Accepted {new Date(entry.acceptedAt).toLocaleString()} · {entry.kind}</p><p>Attempt <code>{entry.attemptId}</code></p><details><summary>Accepted result identity</summary><p>Acceptance {entry.acceptanceId}</p><p>Result {entry.resultId}</p><p>SHA-256 <code>{entry.resultSha256}</code></p></details><div className="shelf-entry-actions"><button aria-expanded={open} onClick={()=>setOpen(v=>!v)}>{open?'Close preview':'Verify accepted preview'}</button><button disabled={!entry.decisionId} onClick={()=>onReview(entry)}>Open exact captain review</button></div>{!entry.decisionId?<p>Exact review decision link unavailable.</p>:null}{open?<section aria-label="Accepted snapshot preview">{!result?<p role="status">Verifying accepted bytes…</p>:result.error?<p role="alert">Preview unavailable: {result.error}</p>:result.report?<><strong>{result.report.status==='changed'?'Changed since acceptance':result.report.status==='verified'?'Accepted content verified':'Unavailable / unverified'}</strong><p>{result.report.reason}</p>{result.report.preview!==null?<pre>{result.report.preview}</pre>:null}<p>Recorded source: {result.report.sourceCommit??'Not recorded'}</p></>:null}<button onClick={()=>setRefresh(v=>v+1)}>Recheck preview</button></section>:null}</article>;
}
