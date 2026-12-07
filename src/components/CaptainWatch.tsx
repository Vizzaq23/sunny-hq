import {useMemo,useState,type ReactNode} from 'react';
import {ArrowUpRight,Bell,Compass} from 'lucide-react';
import type {LocalCouncil,Mission,Snapshot} from '../shared';
import {CREW_BY_ID,formatRelative} from '../data';
import {captainWatch,type WatchItem,type WatchLane} from '../captainWatch';
import {CrewBadge} from './Chrome';
import './captain-watch.css';
const lanes=[{id:'attention',name:'Needs you'},{id:'active',name:'Working'},{id:'review',name:'To review'}] as const;
export function CaptainWatch({world,returnJobId,snapshot,onOpen,onMission,onPipeline,onCouncil}:{world?:(activity:ReactNode)=>ReactNode;returnJobId?:string;snapshot:Snapshot;onCouncil?:(projectId:string,councilId:string)=>void;onPipeline?:(projectId:string,pipelineId:string)=>void;onOpen:(selection:{taskId?:string;projectId?:string;missionId?:string;attemptId?:string})=>void;onMission?:(mission:Mission)=>void}){
 const items=useMemo(()=>captainWatch(snapshot),[snapshot]);
 const jobs=useMemo(()=>[
  ...items.filter(item=>item.lane==='active'),
  ...items.filter(item=>item.lane!=='active'),
 ],[items]);
 const [lane,setLane]=useState<WatchLane|'all'>('all');
 const [limit,setLimit]=useState(()=>Math.max(3,jobs.findIndex(item=>item.id===returnJobId)+1));
 const [projectId,setProjectId]=useState(''),[query,setQuery]=useState('');
 const scoped=jobs.filter(item=>(!projectId||item.projectId===projectId)&&(!query.trim()||[item.title,item.label,item.crewId,snapshot.projects.find(p=>p.id===item.projectId)?.name].join(' ').toLowerCase().includes(query.trim().toLowerCase())));
 const visible=scoped.filter(item=>lane==='all'||item.lane===lane);
 const urgent=items.find(item=>item.lane==='attention'&&item.requestCount>0)
  ??items.find(item=>item.lane==='attention'||item.lane==='review');
 const openJob=(item:WatchItem)=>{
  if(item.councilId){onCouncil?.(item.projectId,item.councilId);return;}
  if(item.pipelineId){onPipeline?.(item.projectId,item.pipelineId);return;}
  const mission=snapshot.missions?.find(m=>m.id===item.missionId);
  if(!item.taskId&&mission&&onMission){onMission(mission);return;}
  onOpen({taskId:item.taskId,projectId:item.projectId,missionId:item.missionId,attemptId:item.attemptId});
 };
 const recentCouncil=!items.length&&lane==='all'&&!query.trim()&&onCouncil
  ?(snapshot.localCrew?.councils??[]).filter(c=>(!projectId||c.projectId===projectId)&&['ready','partial','interrupted','failed'].includes(c.status)).reduce<LocalCouncil|undefined>((recent,c)=>!recent||c.updatedAt>=recent.updatedAt?c:recent,undefined)
  :undefined;
 const activity=(
  <section className="captain-watch" aria-label="Captain’s watch"><header><h3 tabIndex={-1}><Compass size={22} aria-hidden="true"/> Crew activity</h3></header>
  <details className="watch-controls"><summary>Search &amp; filter{projectId||query?' · filtered':''}</summary>
   <div className="watch-search"><label>Project<select aria-label="Watch project" value={projectId} onChange={event=>{setProjectId(event.target.value);setLimit(3);}}><option value="">All projects</option>{snapshot.projects.map(project=><option key={project.id} value={project.id}>{project.name}</option>)}</select></label><label>Find work<input type="search" aria-label="Search crew work" placeholder="Job, crew or status…" value={query} onChange={event=>{setQuery(event.target.value);setLimit(3);}}/></label></div>
  </details>
  <div className="watch-lanes" role="group" aria-label="Work status">
   {[{id:'all',name:'All work'} as const,...lanes].map(group=><button type="button" key={group.id} data-watch-lane={group.id} aria-pressed={lane===group.id} onClick={()=>{setLane(group.id);setLimit(3);}}>{group.name} <b>{group.id==='all'?scoped.length:scoped.filter(item=>item.lane===group.id).length}</b></button>)}
  </div>
  {visible.length?<ul className="watch-list">{visible.slice(0,limit).map(item=><li key={item.id} data-watch-id={item.id} data-state={item.lane}><div className="watch-copy"><div className="watch-owner">{item.crewId&&CREW_BY_ID.get(item.crewId)?<CrewBadge crew={CREW_BY_ID.get(item.crewId)!} size="small"/>:<Compass size={24} aria-hidden="true"/>}<span>{item.crewId?CREW_BY_ID.get(item.crewId)?.name??item.crewId:item.councilId?'Crew':'Mission'}</span></div><span className="watch-label">{item.label}{item.requestCount>1?` · ${item.requestCount} requests`:''}</span><h4 title={item.title}>{item.title}</h4><small>{snapshot.projects.find(p=>p.id===item.projectId)?.name??'Project unavailable'} · {item.updatedAt?formatRelative(item.updatedAt):'Time not recorded'}</small><p>{item.detail}</p></div><button className="watch-open" disabled={Boolean((item.pipelineId&&!onPipeline)||(item.councilId&&!onCouncil))} aria-label={`${item.action}: ${item.title}`} onClick={()=>openJob(item)}>{item.action}<ArrowUpRight size={15} aria-hidden="true"/></button></li>)}</ul>:<p className="watch-empty">{items.length?'No work matches these filters.':recentCouncil?'All quiet on deck.':'All quiet on deck. Talk to Luffy to start a job.'}</p>}
  {recentCouncil&&<button className="watch-recent" onClick={()=>onCouncil?.(recentCouncil.projectId,recentCouncil.id)}><span>Last crew session</span><strong>{recentCouncil.objective}</strong><small>{snapshot.projects.find(project=>project.id===recentCouncil.projectId)?.name??'Project unavailable'}</small><ArrowUpRight size={16} aria-hidden="true"/></button>}
  {visible.length>limit?<button className="watch-more" onClick={()=>setLimit(n=>n+6)}>Show more ({visible.length-limit} remaining)</button>:null}

 </section>);
 return <>
  {urgent&&<button className="deck-alert" data-crew-alert={urgent.id} onClick={()=>openJob(urgent)}>
   <Bell size={18} aria-hidden="true"/><span><strong>{urgent.lane==='review'?'Ready for review':'Needs you'} · {urgent.crewId?CREW_BY_ID.get(urgent.crewId)?.name??urgent.crewId:urgent.title}</strong>
   <span>{urgent.label} · {urgent.detail}</span></span><ArrowUpRight size={17} aria-hidden="true"/>
  </button>}
  {world?<div className="overview-main"><div className="overview-world">{world(activity)}</div></div>:activity}
 </>;
}
