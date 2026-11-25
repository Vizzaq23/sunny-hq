const providers=['ollama','codex'];
const bounded=(s,n)=>typeof s==='string'&&s.trim().length>0&&s.length<=n;
function binding(value,policy){return value&&providers.includes(value.provider)&&(policy==='hybrid'||value.provider==='ollama')&&bounded(value.model,200);}
function route(record,crewId){
 const initial=crewId==='luffy'?{provider:record.coordinator,model:record.coordinatorModel}:record.plan?.assignments.find(a=>a.crewId===crewId);
 const decision=record.modelDecisions?.findLast(d=>d.crewId===crewId&&d.status==='approved');
 return decision?{...initial,...decision.to,reason:decision.decisionReason}:initial;
}
function matches(record,event,assignment){
 if(!record.modelRouting)return event.provider===assignment.provider;
 const model=assignment.crewId==='luffy'?record.coordinatorModel:assignment.model;
 return event.provider===assignment.provider&&event.model===model||record.modelDecisions?.some(d=>d.status==='approved'&&d.crewId===event.crewId&&d.revision<=event.revision&&d.to.provider===event.provider&&d.to.model===event.model);
}
function validate(record){
 if(record.modelRouting===undefined){if(record.modelDecisions!==undefined||record.coordinatorModel!==undefined)throw Error('Model routing metadata needs recovery.');return;}
 if(record.modelRouting!=='luffy-v1'||!Array.isArray(record.modelDecisions)||record.modelDecisions.length>3)throw Error('Invalid model routing policy.');
 const validLeader=record.coordinator==='claude'
  ? record.routingPolicy==='hybrid'&&bounded(record.coordinatorModel,200)
  : binding({provider:record.coordinator,model:record.coordinatorModel},record.routingPolicy);
 if(record.plan&&(!validLeader||record.plan.assignments.some(a=>!binding(a,record.routingPolicy))))throw Error('Exact assignment models are required.');
 const seen=new Set();for(const d of record.modelDecisions){
  if(!d||Object.keys(d).some(k=>!['crewId','stage','from','to','reason','status','decisionReason','revision'].includes(k))||seen.has(d.crewId)||!['luffy',...(record.plan?.assignments.map(a=>a.crewId)||[])].includes(d.crewId)||!bounded(d.stage,60)||!binding(d.from,record.routingPolicy)||!binding(d.to,record.routingPolicy)||!bounded(d.reason,300)||!['pending','approved','denied'].includes(d.status)||d.status!=='pending'&&!bounded(d.decisionReason,300)||!Number.isSafeInteger(d.revision)||d.revision<0||d.revision>record.revision)throw Error('Invalid model-switch decision.');
  seen.add(d.crewId);
  const initial=d.crewId==='luffy'?{provider:record.coordinator,model:record.coordinatorModel}:record.plan.assignments.find(a=>a.crewId===d.crewId);
  if(Object.keys(d.from).sort().join(',')!=='model,provider'||Object.keys(d.to).sort().join(',')!=='model,provider'||d.from.provider!==initial.provider||d.from.model!==initial.model||d.to.provider===d.from.provider&&d.to.model===d.from.model||!['planning','specifying','preparing-tests','preparing-implementation','reviewing','evidence-review','summarizing','repairing','consulting','reporting'].includes(d.stage)||['accepted','awaiting-acceptance'].includes(record.stage)&&d.status==='pending')throw Error('Model-switch provenance needs recovery.');
 }
}
module.exports={binding,route,matches,validate};
