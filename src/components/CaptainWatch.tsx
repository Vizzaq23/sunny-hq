import {useMemo,useRef,useState,type ReactNode} from 'react';
import {ArrowUpRight,CheckCircle2,Compass} from 'lucide-react';
import type {LocalCouncil,Mission,Snapshot} from '../shared';
import {CREW,CREW_BY_ID,formatRelative} from '../data';
import {captainWatch,type WatchItem,type WatchLane} from '../captainWatch';
import {CrewBadge,CrewPortrait} from './Chrome';
import './captain-watch.css';
const lanes=[{id:'attention',name:'Needs you'},{id:'active',name:'Working'},{id:'review',name:'To review'}] as const;
export function CaptainWatch({world,returnJobId,snapshot,onOpen,onMission,onPipeline,onCouncil}:{world?:(activity:ReactNode,decisions:ReactNode)=>ReactNode;returnJobId?:string;snapshot:Snapshot;onCouncil?:(projectId:string,councilId:string)=>void;onPipeline?:(projectId:string,pipelineId:string)=>void;onOpen:(selection:{crewId?:string;taskId?:string;projectId?:string;missionId?:string;attemptId?:string})=>void;onMission?:(mission:Mission)=>void}){
 const items=useMemo(()=>captainWatch(snapshot),[snapshot]);
 const jobs=useMemo(()=>[
  ...items.filter(item=>item.lane==='active'),
  ...items.filter(item=>item.lane!=='active'),
 ],[items]);
 const [lane,setLane]=useState<WatchLane|'all'>('all');
 const [limit,setLimit]=useState(()=>Math.max(3,jobs.findIndex(item=>item.id===returnJobId)+1));
 const [projectId,setProjectId]=useState(''),[query,setQuery]=useState('');
 const [owner,setOwner]=useState('');
 const queue=useRef<HTMLElement>(null);
 const drawer=useRef<HTMLDetailsElement>(null);
 const crewFor=(item:WatchItem):string[]=>{
  if(item.crewId)return [item.crewId];
  const council=item.councilId?snapshot.localCrew?.councils?.find(c=>c.id===item.councilId):undefined;
  if(!council)return [];
  return [...new Set([...(council.turns??[]).filter(t=>t.outcome==='prepared').map(t=>t.crewId),...council.contributions.filter(c=>c.status==='working').map(c=>c.crewId)])];
 };
 const assigned=new Map<string,WatchItem[]>();
 for(const job of jobs){for(const id of crewFor(job)){const group=assigned.get(id)??[];group.push(job);assigned.set(id,group);}}
 const aboard=[...CREW,...Array.from(assigned.keys()).filter(id=>!CREW.some(c=>c.id===id)).flatMap(id=>CREW_BY_ID.get(id)??[])];
 const showQueue=(member:string,nextLane:WatchLane|'all')=>{
  if(drawer.current)drawer.current.open=true;
  setOwner(member);setLane(nextLane);setProjectId('');setQuery('');setLimit(3);
  queue.current?.querySelector<HTMLElement>('h3')?.focus({preventScroll:true});
  queue.current?.scrollIntoView({block:'start',behavior:'instant'});
 };
 const scoped=jobs.filter(item=>(!owner||assigned.get(owner)?.includes(item))&&(!projectId||item.projectId===projectId)&&(!query.trim()||[item.title,item.label,item.crewId,snapshot.projects.find(p=>p.id===item.projectId)?.name].join(' ').toLowerCase().includes(query.trim().toLowerCase())));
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
 const onDuty=aboard.filter(member=>assigned.get(member.id)?.some(job=>job.lane==='active'));
 const remaining=aboard.filter(member=>!onDuty.includes(member));
 const berth=(member:typeof CREW[number])=>{
  const work=assigned.get(member.id)??[],job=work[0];
  const open=()=>{if(work.length>1)showQueue(member.id,'all');else if(job)openJob(job);else onOpen({crewId:member.id});};
  return <button type="button" key={member.id} className="bridge-berth" data-crew-owner={member.id} data-state={job?.lane??'idle'}
    aria-label={job?`${member.name}, ${job.label}, ${job.title}`:`Open ${member.name}’s workspace`} onClick={open}>
    <CrewPortrait crew={member}/><span className="berth-copy"><strong>{member.name}</strong>{job&&<small title={job.title}>{job.title}</small>}</span>
  </button>;
 };
 const activity=(<>
  <section className="bridge-roster" aria-label="Crew on board">
   <header><h2>On duty</h2>{onDuty.length>0&&<span>{onDuty.length}</span>}</header>
   {onDuty.length?<div className="bridge-berths">{onDuty.map(berth)}</div>:<p className="off-duty">No assigned crew jobs running.</p>}
   {remaining.length>0&&<details className="other-crew"><summary>More crew ({remaining.length})</summary><div className="bridge-berths">{remaining.map(berth)}</div></details>}
  </section>
  <details className="bridge-job-drawer" ref={drawer} open={returnJobId?true:undefined}><summary>All jobs ({jobs.length})</summary>
  <section ref={queue} className="captain-watch" aria-label="Captain’s watch"><header><h3 tabIndex={-1}><Compass size={22} aria-hidden="true"/> Crew activity</h3>{owner&&<button className="owner-filter" onClick={()=>setOwner('')}>{CREW_BY_ID.get(owner)?.name??owner} ×</button>}</header>
  <details className="watch-controls"><summary>Search &amp; filter{projectId||query?' · filtered':''}</summary>
   <div className="watch-search"><label>Project<select aria-label="Watch project" value={projectId} onChange={event=>{setProjectId(event.target.value);setLimit(3);}}><option value="">All projects</option>{snapshot.projects.map(project=><option key={project.id} value={project.id}>{project.name}</option>)}</select></label><label>Find work<input type="search" aria-label="Search crew work" placeholder="Job, crew or status…" value={query} onChange={event=>{setQuery(event.target.value);setLimit(3);}}/></label></div>
  </details>
  <div className="watch-lanes" role="group" aria-label="Work status">
   {[{id:'all',name:'All work'} as const,...lanes].map(group=><button type="button" key={group.id} data-watch-lane={group.id} aria-pressed={lane===group.id} onClick={()=>{setLane(group.id);setLimit(3);}}>{group.name} <b>{group.id==='all'?scoped.length:scoped.filter(item=>item.lane===group.id).length}</b></button>)}
  </div>
  {visible.length?<ul className="watch-list">{visible.slice(0,limit).map(item=><li key={item.id} data-watch-id={item.id} data-state={item.lane}><div className="watch-copy"><div className="watch-owner">{item.crewId&&CREW_BY_ID.get(item.crewId)?<CrewBadge crew={CREW_BY_ID.get(item.crewId)!} size="small"/>:<Compass size={24} aria-hidden="true"/>}<span>{item.crewId?CREW_BY_ID.get(item.crewId)?.name??item.crewId:item.councilId?'Crew':'Mission'}</span></div><span className="watch-label">{item.label}{item.requestCount>1?` · ${item.requestCount} requests`:''}</span><h4 title={item.title}>{item.title}</h4><small>{snapshot.projects.find(p=>p.id===item.projectId)?.name??'Project unavailable'} · {item.updatedAt?formatRelative(item.updatedAt):'Time not recorded'}</small><p>{item.detail}</p></div><button className="watch-open" disabled={Boolean((item.pipelineId&&!onPipeline)||(item.councilId&&!onCouncil))} aria-label={`${item.action}: ${item.title}`} onClick={()=>openJob(item)}>{item.action}<ArrowUpRight size={15} aria-hidden="true"/></button></li>)}</ul>:<p className="watch-empty">{items.length?'No work matches these filters.':recentCouncil?'All quiet on deck.':'All quiet on deck. Talk to Luffy to start a job.'}</p>}
  {recentCouncil&&<button className="watch-recent" onClick={()=>onCouncil?.(recentCouncil.projectId,recentCouncil.id)}><span>Last crew session</span><strong>{recentCouncil.objective}</strong><small>{snapshot.projects.find(project=>project.id===recentCouncil.projectId)?.name??'Project unavailable'}</small><ArrowUpRight size={16} aria-hidden="true"/></button>}
  {visible.length>limit?<button className="watch-more" onClick={()=>setLimit(n=>n+6)}>Show more ({visible.length-limit} remaining)</button>:null}

 </section></details></>);
 const decisions=<aside className="decision-desk" aria-label="Your next decision">
   {urgent?<button className="deck-alert" data-crew-alert={urgent.id} onClick={()=>openJob(urgent)}>
    <span className="decision-state">{urgent.lane==='review'?'To review':'Needs you'}</span>
    <strong>{urgent.label}</strong><span className="decision-detail">{urgent.detail}</span>
    <span className="decision-action">{urgent.action}<ArrowUpRight size={16}/></span>
   </button>:<div className="decision-clear"><CheckCircle2 size={20}/><strong>No decisions waiting</strong></div>}
 </aside>;
 return world?<div className="overview-main"><div className="overview-world">{world(activity,decisions)}</div></div>:<>{decisions}{activity}</>;
}
