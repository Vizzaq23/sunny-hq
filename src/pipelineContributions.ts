import type {LocalPipelineRecord} from './shared';
const stages:Record<string,string[]>={coordinator:['planning','summarizing'],criteria:['specifying'],tests:['preparing-tests'],implementation:['preparing-implementation'],review:['reviewing','evidence-review'],specialist:['consulting'],reporter:['reporting']};
export function pipelineContributions(record:LocalPipelineRecord){
 const assignments=[{crewId:'luffy',job:'coordinator',objective:'Coordinate all assignments and summarize verified results.',provider:record.coordinator},...(record.plan?.assignments??[])];
 return assignments.map(a=>{const required=stages[a.job]??[],events=record.events.filter(e=>e.crewId===a.crewId&&e.provider===a.provider&&e.model&&e.text.trim()&&required.includes(e.stage));
 const complete=required.length>0&&required.every(stage=>{const event=[...events].reverse().find(e=>e.stage===stage);return event&&(stage!=='consulting'||!record.participation||Boolean(event.contribution?.deliverable.trim()&&event.contribution.application.trim()&&event.contribution.limitations.trim()))&&(!['reviewing','evidence-review'].includes(stage)||event.approved===true)&&(!['preparing-tests','preparing-implementation'].includes(stage)||Boolean(event.executionId&&record.executions.includes(event.executionId)));});
 return {...a,events,complete};});
}
