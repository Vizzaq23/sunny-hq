import {ArrowUpRight, Bell, Compass, Flag, FolderPlus, ShipWheel, Users} from 'lucide-react';
import type {Snapshot} from '../shared';
import {CREW_BY_ID} from '../data';
import {captainWatch, type WatchLane} from '../captainWatch';
import {CrewPortrait} from './Chrome';

type Props = {snapshot:Snapshot; onWatch:(lane:WatchLane|'all')=>void; onPlan:()=>void; onImport:()=>void};

/** Overview counts share the same authoritative projection as the work queue. */
export function CaptainOverview({snapshot,onWatch,onPlan,onImport}:Props) {
 const items=captainWatch(snapshot);
 const summaries=[
  {lane:'attention',label:'Needs your command',detail:'Requests & recovery',icon:Bell},
  {lane:'active',label:'Crew at work',detail:'Working & waiting',icon:Users},
  {lane:'review',label:'Ready for review',detail:'Acceptance stays with you',icon:Flag},
 ] as const;
 return <>
  <header className="captain-overview">
   <div className="overview-identity"><span className="overview-portrait"><CrewPortrait crew={CREW_BY_ID.get('luffy')!}/></span><div><span className="overview-eyebrow">STRAW HAT HEADQUARTERS / OVERVIEW</span><h1>Welcome aboard, Captain.</h1><p>Your crew, your projects. One course forward.</p></div></div>
   <button className="overview-plan" onClick={onPlan}><ShipWheel size={18}/> Chart a course <ArrowUpRight size={17}/></button>
  </header>
  <section className="overview-stats" aria-label="Crew work overview">
   <button className="overview-stat overview-total" onClick={()=>onWatch('all')} data-overview-lane="all"><span className="overview-stat-label"><Compass size={18}/>On your watch<ArrowUpRight size={16}/></span><strong>{items.length}</strong><small>Tracked work needing follow-through</small></button>
   {summaries.map(({lane,label,detail,icon:Icon})=><button key={lane} className="overview-stat" data-overview-lane={lane} onClick={()=>onWatch(lane)}><span className="overview-stat-label"><Icon size={18}/>{label}<ArrowUpRight size={16}/></span><strong>{items.filter(item=>item.lane===lane).length}</strong><small>{detail}</small></button>)}
  </section>
  {!snapshot.projects.length?<div className="overview-first-port"><p>Every adventure starts with a destination. Bring your first project aboard.</p><button onClick={onImport}><FolderPlus size={17}/> Import a project</button></div>:null}
 </>;
}

export function ProjectPorts({snapshot,onProject,onImport}:{snapshot:Snapshot;onProject:(id:string)=>void;onImport:()=>void}) {
 const items=captainWatch(snapshot);
 return <aside className="overview-ports" aria-label="Project ports">
  <header><div><span className="overview-eyebrow">YOUR DESTINATIONS</span><h2>Project ports</h2></div><span className="overview-port-count">{snapshot.projects.length}</span></header>
  <p>Pick a port to plan with Luffy.</p>
  <div className="overview-port-list">{snapshot.projects.map(project=>{
   const work=items.filter(item=>item.projectId===project.id),attention=work.filter(item=>item.lane==='attention').length;
   return <button key={project.id} onClick={()=>onProject(project.id)} data-overview-project={project.id}><span className="overview-port-icon"><Compass size={19}/></span><span><b>{project.name}</b><small>{attention?`${attention} need attention`:work.length?`${work.length} tracked on watch`:'No work on watch'}</small></span><ArrowUpRight size={16}/></button>;
  })}</div>
  {!snapshot.projects.length?<p className="overview-port-empty">No ports charted yet.</p>:null}
  <button className="overview-import" onClick={onImport}><FolderPlus size={17}/> Bring a project aboard</button>
  <footer><ShipWheel size={18}/><span>Your next adventure starts with a clear destination.</span></footer>
 </aside>;
}
