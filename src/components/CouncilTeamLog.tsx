import {useState} from 'react';
import type {CouncilTurn, CrewId, LocalCouncil} from '../shared';
import {CREW_BY_ID} from '../data';
import {CrewPortrait} from './Chrome';


const stages:Record<CouncilTurn['stage'],string>={plan:'Plan assignments',specialist:'Specialist report',review:'Cross-review',synthesis:'Combine reports',bulletin:'Sanitized bulletin'};
const outcomes:Record<CouncilTurn['outcome'],string>={prepared:'Awaiting reply',returned:'Reply received',rejected:'Quote rejected',failed:'Failed',interrupted:'Interrupted',unknown:'Outcome unknown'};
const name=(id:string)=>CREW_BY_ID.get(id as CrewId)?.name??id;

function retainedReply(council:LocalCouncil,turn:CouncilTurn){
 if(turn.outcome!=='returned'||council.turns?.filter(t=>t.crewId===turn.crewId&&t.stage===turn.stage).at(-1)?.id!==turn.id)return;
 if(turn.stage==='specialist')return council.contributions.find(c=>c.crewId===turn.crewId&&c.status==='ready')?.text;
 if(turn.stage==='review'&&council.review?.status==='ready')return council.review.text;
 if(turn.stage==='bulletin'&&council.report?.status==='ready')return council.report.text;
 if(turn.stage==='synthesis'&&['ready','partial'].includes(council.status)&&!council.synthesisLimited)return council.summary;
 if(turn.stage==='plan')return council.contributions.length?council.plan:council.summary;
}

export function CouncilTeamLog({councils,crewId,onProfile,initiallyOpen}:{initiallyOpen?:boolean;councils:LocalCouncil[];crewId?:string;onProfile?:(crewId:string,projectId:string)=>void}){
 const [selection,setSelection]=useState('');
 const history=crewId?councils.filter(c=>c.turns?.some(t=>t.crewId===crewId)):councils;
 const council=history.find(c=>c.id===selection)??history.at(-1);
 if(!council)return null;
 const turns=(council.turns??[]).filter(t=>!crewId||t.crewId===crewId);
 return <details className="council-team-log" open={initiallyOpen}>
  <summary>Crew work log <small>{turns.length} {turns.length===1?'turn':'turns'}</small></summary>
  {history.length>1?<label>Council<select aria-label="Council to inspect" value={council.id} onChange={e=>setSelection(e.target.value)}>{[...history].reverse().map(c=><option key={c.id} value={c.id}>{new Date(c.createdAt).toLocaleString()} · {c.id.slice(0,8)} · {c.objective.slice(0,100)}</option>)}</select></label>:<p>{council.objective}</p>}
  {!turns.length?<p>{council.turns?'No model request has been recorded for this council yet.':'This council predates the work log. Its saved replies are still available.'}</p>:null}
  <ol>{turns.map(turn=><li key={turn.id}><details>
   <summary><span className="council-turn-row"><TurnPortrait crewId={turn.crewId}/><span><strong>{name(turn.crewId)}</strong><span className="council-turn-stage">{stages[turn.stage]}{turn.correction?' · Correction':''}</span></span><small data-outcome={turn.outcome}>{outcomes[turn.outcome]}</small></span></summary>
   <dl>
    <dt>Model</dt><dd>{turn.model}</dd>
    <dt>Prepared</dt><dd><time dateTime={new Date(turn.startedAt).toISOString()}>{new Date(turn.startedAt).toLocaleTimeString()}</time></dd>
    {turn.endedAt!==undefined?<><dt>Elapsed</dt><dd>{Math.max(0,(turn.endedAt-turn.startedAt)/1000).toFixed(1)} s</dd></>:null}
    {turn.sources.length>0?<><dt>Reports received from</dt><dd>{turn.sources.map(name).join(', ')}</dd></>:null}
    <dt>Memory supplied</dt><dd>{turn.lessons} pinned {turn.lessons===1?'lesson':'lessons'}{turn.previousSummary?' · Previous council context':''}{turn.ownReport?' · Own previous report':''}</dd>
    {turn.instructions?<><dt>Instructions and voice</dt><dd><code title={turn.instructions}>{turn.instructions.slice(0,12)}</code></dd></>:null}
   </dl>
   <SavedReply text={retainedReply(council,turn)}/>
   {onProfile&&turn.crewId!=='morgans'?<button type="button" onClick={()=>onProfile(turn.crewId,council.projectId)}>Open {name(turn.crewId)}’s profile</button>:null}
  </details></li>)}</ol>
 </details>;
}

function TurnPortrait({crewId}:{crewId:string}){
 const crew=CREW_BY_ID.get(crewId);
 return <span className="council-turn-portrait" aria-hidden="true">{crew?<CrewPortrait crew={crew}/>:null}</span>;
}

function SavedReply({text}:{text?:string}){
 if(!text)return null;
 return <details className="council-saved-reply"><summary>Read saved output</summary><p>{text}</p></details>;
}
