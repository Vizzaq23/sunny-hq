import {useState} from 'react';
import {ArrowUpRight,ClipboardList,DoorOpen,MessageSquare} from 'lucide-react';
import type {Crew,LocalCrewSession,Snapshot} from '../shared';
import {CrewChatHistory,type Invoke} from './CrewChatHistory';
import {taskIsBusy,taskLabel} from '../taskFlow';
import {CouncilTeamLog} from './CouncilTeamLog';
import {CrewInstructions} from './CrewInstructions';

export function CrewProfileOverview({invoke,crew,snapshot,initialProjectId,onTask,onRoom}:{invoke:Invoke;crew:Crew;snapshot:Snapshot;initialProjectId?:string;onTask?:(id:string)=>void;onRoom?:()=>void}){
 const [project,setProject]=useState(initialProjectId??'');
 const tasks=snapshot.tasks.filter(t=>!t.external&&t.crewId===crew.id&&(!project||t.projectId===project)).sort((a,b)=>Number(taskIsBusy(b))-Number(taskIsBusy(a))||b.updatedAt-a.updatedAt);
 const councils=(snapshot.localCrew?.councils??[]).filter(c=>(!project||c.projectId===project)&&(crew.id==='luffy'||c.contributions.some(item=>item.crewId===crew.id)||crew.id==='zoro'&&Boolean(c.review))).sort((a,b)=>b.updatedAt-a.updatedAt);
 const sessions=(snapshot.localCrew?.profiles[crew.id]?.sessions??[]).filter(s=>(!project||s.projectId===project)&&s.messageCount);
 const available=crew.spriteRow===undefined||snapshot.world?.residents.some(r=>r.id===crew.id&&r.recruited);
 return <div className="crew-profile-overview"><div className="profile-overview-toolbar"><label>Work in<select aria-label="Profile work project" value={project} onChange={e=>setProject(e.target.value)}><option value="">All projects</option>{snapshot.projects.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>{onRoom?<button disabled={!available} onClick={onRoom}><DoorOpen size={17}/>Open {crew.name}’s room</button>:null}</div>
  {!available?<p className="profile-record-note">Recruit this specialist aboard the Sunny to open their workbench.</p>:null}
  <CrewInstructions crewId={crew.id}/>
  <section className="profile-assignment"><h4><ClipboardList size={17}/>Assignments &amp; output</h4><p className="profile-record-note">Active conversations first. Saved replies are not captain acceptance.</p>
   {!tasks.length&&!councils.length&&!sessions.length?<div className="profile-work-empty"><MessageSquare size={28}/><strong>No recorded work here yet</strong><p>Open the room for a new brief, or use Local profile to set up this crewmate.</p></div>:null}
   {tasks.slice(0,5).map((task,index)=><details className="profile-work-record" key={task.id} open={index===0}><summary><span className={`profile-state ${task.status}`}>{taskLabel(task)}</span><strong>{task.title}</strong></summary><small>{snapshot.projects.find(p=>p.id===task.projectId)?.name??'Project unavailable'} · {new Date(task.updatedAt).toLocaleString()}</small><p>{task.error||task.lastAssistantPreview||'No saved reply yet.'}</p>{onTask?<button onClick={()=>onTask(task.id)}>Open assignment evidence <ArrowUpRight size={15}/></button>:null}</details>)}
   {tasks.length>5?<p className="profile-record-note">Showing five of {tasks.length} conversations. Captain’s Orders can find the others.</p>:null}
   {councils.slice(0,3).map(c=>{const item=c.contributions.find(value=>value.crewId===crew.id);const text=crew.id==='luffy'?c.summary||c.plan:crew.id==='zoro'&&c.review?c.review.text:item?.text;return <details className="profile-work-record" key={c.id}><summary><span className="profile-state">Local council · {crew.id==='luffy'?c.status:crew.id==='zoro'&&c.review?c.review.status:item?.status??c.status}</span><strong>{item?.objective??c.objective}</strong></summary><small>{snapshot.projects.find(p=>p.id===c.projectId)?.name??'Project unavailable'} · Last updated {new Date(c.updatedAt).toLocaleString()}</small><p>{text||item?.error||c.error||'No saved contribution yet.'}</p><small>Source: {c.id}. Local advice has not executed changes.</small></details>;})}
   {sessions.slice(0,3).map(session=><ConversationRecord key={JSON.stringify([snapshot.epoch,crew.id,session.projectId])} crew={crew} session={session} projectName={snapshot.projects.find(p=>p.id===session.projectId)?.name??'Project unavailable'} invoke={invoke}/>)}
   <CouncilTeamLog key={crew.id+':'+project} crewId={crew.id} councils={(snapshot.localCrew?.councils??[]).filter(c=>!project||c.projectId===project)}/>
  </section>
 </div>;
}

function ConversationRecord({crew,session,projectName,invoke}:{crew:Crew;session:LocalCrewSession;projectName:string;invoke:Invoke}){
 const [expanded,setExpanded]=useState(false);
 return <details className="profile-work-record" onToggle={event=>setExpanded(event.currentTarget.open)}>
  <summary><span className="profile-state">Local conversation · {session.status}</span><strong>{projectName}</strong></summary>
  {session.error?<p>{session.error}</p>:expanded?<CrewChatHistory crewId={crew.id} session={session} name={crew.name} latestReplyOnly invoke={invoke}/>:null}
 </details>;
}
