import {ArrowUpRight,Compass,FolderPlus} from 'lucide-react';
import type {Snapshot} from '../shared';
import {captainWatch} from '../captainWatch';

export function ProjectPorts({snapshot,onProject,onImport}:{snapshot:Snapshot;onProject:(id:string)=>void;onImport:()=>void}) {
 const items=captainWatch(snapshot);
 return <details className="overview-ports dashboard-projects">
  <summary>Project shortcuts <span>{snapshot.projects.length}</span></summary>

  <div className="overview-port-list">{snapshot.projects.map(project=>{
   const work=items.filter(item=>item.projectId===project.id),attention=work.filter(item=>item.lane==='attention').length;
   return <button key={project.id} onClick={()=>onProject(project.id)} data-overview-project={project.id}><span className="overview-port-icon"><Compass size={19}/></span><span><b>{project.name}</b>{work.length?<small>{attention?`${attention} need attention`:`${work.length} tracked`}</small>:null}</span><ArrowUpRight size={16}/></button>;
  })}</div>
  {!snapshot.projects.length?<p className="overview-port-empty">No ports charted yet.</p>:null}
  <button className="overview-import" onClick={onImport}><FolderPlus size={17}/> Import project</button>

 </details>;
}
