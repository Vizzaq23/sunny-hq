import {useEffect,useMemo,useRef,useState} from 'react';
import {ArrowUpRight,Compass} from 'lucide-react';
import type {Mission,Snapshot} from '../shared';
import {CREW_BY_ID,formatRelative} from '../data';
import {captainWatch,type WatchLane} from '../captainWatch';
import {CrewBadge} from './Chrome';
import './captain-watch.css';
const lanes=[{id:'attention',name:'Needs you'},{id:'active',name:'Crew at work'},{id:'review',name:'Captain review'}] as const;
export function CaptainWatch({request,snapshot,onOpen,onMission,onPipeline}:{request?:{lane:WatchLane|'all';sequence:number};snapshot:Snapshot;onPipeline?:(projectId:string,pipelineId:string)=>void;onOpen:(selection:{taskId?:string;projectId?:string;missionId?:string;attemptId?:string})=>void;onMission?:(mission:Mission)=>void}){
 const items=useMemo(()=>captainWatch(snapshot),[snapshot]),[lane,setLane]=useState<WatchLane|'all'>('all'),[limit,setLimit]=useState(3);
 const [projectId,setProjectId]=useState(''),[query,setQuery]=useState('');
 const heading=useRef<HTMLHeadingElement>(null);
 useEffect(()=>{if(!request)return;setLane(request.lane);setProjectId('');setQuery('');setLimit(3);heading.current?.focus({preventScroll:true});heading.current?.scrollIntoView({block:'start',behavior:'instant'});},[request]);
 const scoped=items.filter(item=>(!projectId||item.projectId===projectId)&&(!query.trim()||[item.title,item.label,item.crewId,snapshot.projects.find(p=>p.id===item.projectId)?.name].join(' ').toLowerCase().includes(query.trim().toLowerCase())));
 const visible=scoped.filter(item=>lane==='all'||item.lane===lane);
 return <section className="captain-watch" aria-label="Captain’s watch"><header><div><h3 ref={heading} tabIndex={-1}><Compass size={24} aria-hidden="true"/> Captain’s watch</h3></div></header>
  <details className="watch-controls"><summary>Filter work · {lane==='all'?'All':lanes.find(group=>group.id===lane)?.name}{projectId||query?' · filtered':''}</summary><div className="watch-search"><label>Project<select aria-label="Watch project" value={projectId} onChange={event=>{setProjectId(event.target.value);setLimit(3);}}><option value="">All projects</option>{snapshot.projects.map(project=><option key={project.id} value={project.id}>{project.name}</option>)}</select></label><label>Find work<input type="search" aria-label="Search crew work" placeholder="Goal, crew or status…" value={query} onChange={event=>{setQuery(event.target.value);setLimit(3);}}/></label></div>
  <div className="watch-filters" aria-label="Filter captain’s watch"><button aria-pressed={lane==='all'} onClick={()=>{setLane('all');setLimit(3);}}>All <b>{scoped.length}</b></button>{lanes.map(group=><button key={group.id} aria-pressed={lane===group.id} onClick={()=>{setLane(group.id);setLimit(3);}}>{group.name} <b>{scoped.filter(item=>item.lane===group.id).length}</b></button>)}</div>
  </details>
  {visible.length?<ul className="watch-list">{visible.slice(0,limit).map(item=><li key={item.id} data-watch-id={item.id} data-state={item.lane}><div className="watch-copy"><div className="watch-owner">{item.crewId&&CREW_BY_ID.get(item.crewId)?<CrewBadge crew={CREW_BY_ID.get(item.crewId)!} size="small"/>:<Compass size={24} aria-hidden="true"/>}<span>{item.crewId?CREW_BY_ID.get(item.crewId)?.name??item.crewId:'Mission'}</span></div><span className="watch-label">{item.label}{item.requestCount>1?` · ${item.requestCount} requests`:''}</span><h4 title={item.title}>{item.title}</h4><small>{snapshot.projects.find(p=>p.id===item.projectId)?.name??'Project unavailable'} · {item.updatedAt?formatRelative(item.updatedAt):'Time not recorded'}</small><p>{item.detail}</p></div><button className="watch-open" disabled={Boolean(item.pipelineId&&!onPipeline)} aria-label={`${item.action}: ${item.title}`} onClick={()=>{if(item.pipelineId){onPipeline?.(item.projectId,item.pipelineId);return;}const mission=snapshot.missions?.find(m=>m.id===item.missionId);if(!item.taskId&&mission&&onMission)onMission(mission);else onOpen({taskId:item.taskId,projectId:item.projectId,missionId:item.missionId,attemptId:item.attemptId});}}>{item.action}<ArrowUpRight size={15} aria-hidden="true"/></button></li>)}</ul>:<p className="watch-empty">{items.length?'No work matches these filters.':'All quiet on deck. Start with Luffy; requests and tracked work will appear here.'}</p>}
  {visible.length>limit?<button className="watch-more" onClick={()=>setLimit(n=>n+6)}>Show more ({visible.length-limit} remaining)</button>:null}

 </section>;
}
