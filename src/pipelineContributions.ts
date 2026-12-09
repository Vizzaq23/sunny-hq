import type {LocalPipelineRecord} from './shared';
const stages:Record<string,string[]>={coordinator:['planning','summarizing'],criteria:['specifying'],tests:['preparing-tests'],implementation:['preparing-implementation'],review:['reviewing','evidence-review'],specialist:['consulting'],reporter:['reporting']};
export function pipelineContributions(record:LocalPipelineRecord){
 const assignments=[{crewId:'luffy',job:'coordinator',objective:'Coordinate all assignments and summarize verified results.',provider:record.coordinator,model:record.coordinatorModel},...(record.plan?.assignments??[])];
 return assignments.map(a=>{const required=stages[a.job]??[],events=record.events.filter(e=>e.crewId===a.crewId&&(e.provider===a.provider&&(!record.modelRouting||e.model===a.model)||record.modelDecisions?.some(d=>d.status==='approved'&&d.crewId===e.crewId&&d.revision<=e.revision&&d.to.provider===e.provider&&d.to.model===e.model))&&e.model&&e.text.trim()&&required.includes(e.stage));
 const complete=required.length>0&&required.every(stage=>{const event=[...events].reverse().find(e=>e.stage===stage);return event&&(stage!=='consulting'||!record.participation||Boolean(event.contribution?.deliverable.trim()&&event.contribution.application.trim()&&event.contribution.limitations.trim()))&&(!['reviewing','evidence-review'].includes(stage)||event.approved===true)&&(!['preparing-tests','preparing-implementation'].includes(stage)||Boolean(event.executionId&&record.executions.includes(event.executionId)));});
 const {model,...legacy}=a;return {...(model===undefined?legacy:a),events,complete};});
}
