const {CREW_ROLES}=require('./crew-registry.cjs');
const {personalities}=require('./crew.cjs');
const specialties=require('./local-specialties.json');
const providers=['ollama','codex'];
const jobs=['criteria','tests','implementation','review','specialist','reporter'];
const required=['criteria','tests','implementation','review'];
function fits(id,job){
 const role=CREW_ROLES.find(r=>r.crewId===id);if(!role||id==='luffy')return false;
 if(id==='morgans')return job==='reporter';if(job==='reporter')return false;
 const caps={criteria:['research','planning'],tests:['verification'],implementation:['implementation'],review:['review']};
 return job==='specialist'||(caps[job]||[]).some(c=>role.capabilities.includes(c));
}
function roster(){return CREW_ROLES.map(r=>({crewId:r.crewId,specialty:specialties.crew[r.crewId].role,jobs:jobs.filter(job=>fits(r.crewId,job))}));}
function persona(id,profile={}){
 const role=CREW_ROLES.find(r=>r.crewId===id);if(!role)throw Error('Unknown pipeline crewmate.');
 return `You are ${id}, portraying your own character aboard the Thousand Sunny. ${personalities[id]||'Speak with Morgans’ lively newspaper voice; keep headlines factual.'} Working specialty: ${specialties.crew[id].role}. ${specialties.crew[id].guidelines} Keep your own voice in summaries; code and structured fields must stay exact. Never speak as another character or invent their work. Fictional flavor does not prove execution. ${profile.instructions||''}`;
}
const item={type:'object',additionalProperties:false,required:['crewId','job','provider','objective','reason'],properties:{crewId:{type:'string',enum:CREW_ROLES.filter(r=>r.crewId!=='luffy').map(r=>r.crewId)},job:{type:'string',enum:jobs},provider:{type:'string',enum:providers},objective:{type:'string',maxLength:300},reason:{type:'string',maxLength:300}}};
const planFormat={type:'object',additionalProperties:false,required:['summary','assignments'],properties:{summary:{type:'string',maxLength:1800},assignments:{type:'array',minItems:4,maxItems:14,items:item}}};
function validatePlan(plan,policy){
 if(!plan||Object.keys(plan).some(k=>!['summary','assignments'].includes(k))||typeof plan.summary!=='string'||!plan.summary.trim()||plan.summary.length>1800||!Array.isArray(plan.assignments)||plan.assignments.length<4||plan.assignments.length>14)throw Error('Luffy returned an invalid crew plan.');
 const seen=new Set();for(const a of plan.assignments){
  if(!a||Object.keys(a).length!==5||Object.keys(a).some(k=>!item.required.includes(k))||!fits(a.crewId,a.job)||seen.has(a.crewId)||!providers.includes(a.provider)||policy==='local'&&a.provider!=='ollama'||['objective','reason'].some(k=>typeof a[k]!=='string'||!a[k].trim()||a[k].length>300))throw Error('Invalid crew assignment, provider or independent role separation.');
  seen.add(a.crewId);
 }
 for(const job of required)if(plan.assignments.filter(a=>a.job===job).length!==1)throw Error('Luffy must assign one distinct criteria author, tester, builder and reviewer.');
 return plan;
}
module.exports={fits,roster,persona,planFormat,validatePlan,providers};
