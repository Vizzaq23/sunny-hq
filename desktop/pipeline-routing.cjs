const {CREW_ROLES}=require('./crew-registry.cjs');
const {personalities}=require('./crew.cjs');
const specialties=require('./local-specialties.json');
const providers=['ollama','codex'];
const jobs=['criteria','tests','implementation','review','specialist','reporter'];
const required=['criteria','tests','implementation','review'];
function coordinator(catalog,policy,preferred){
 const local=catalog.find(m=>m.provider==='ollama'&&m.model===preferred)||catalog.find(m=>m.provider==='ollama');
 return policy==='hybrid'?(catalog.find(m=>m.provider==='codex')||local):local;
}
const specialtyDeliverables={robin:'Explain one concrete API or error-contract decision from the supplied requirements; no external research.',nami:'Provide a concise scope boundary and acceptance checklist.',usopp:'Provide a concrete edge-case table with expected results.',franky:'Provide a small interface or implementation sketch, explicitly a proposal.',zoro:'Identify a specific correctness risk and a check that would detect it.',sanji:'Draft an exact caller-facing usage example and error wording; do not invent a graphical UI.',chopper:'Give concrete invalid-input examples and their expected behavior.',brook:'Write the actual short quickstart text a caller would read; do not merely repeat the crew plan.',jinbe:'Give the exact local verification command and a bounded recovery step; do not claim it ran.',law:'Explain algorithmic complexity and one numerical limitation by reasoning; no benchmark or optimization claim.',ace:'Write an exact minimal usage snippet as a proposed example; no files have been created yet.',vivi:'Give one concrete caller scenario and its expected result from the supplied goal; no survey or invented customer feedback.',perona:'Identify one ambiguity in the requested API or wording and propose exact replacement wording.'};
function fits(id,job){
 const role=CREW_ROLES.find(r=>r.crewId===id);if(!role||id==='luffy')return false;
 if(id==='morgans')return job==='reporter';if(job==='reporter')return false;
 const caps={criteria:['research','planning'],tests:['verification'],implementation:['implementation'],review:['review']};
 return job==='specialist'||(caps[job]||[]).some(c=>role.capabilities.includes(c));
}
function roster(){return CREW_ROLES.map(r=>({crewId:r.crewId,specialty:specialties.crew[r.crewId].role,jobs:jobs.filter(job=>fits(r.crewId,job))}));}
function persona(id,profile={}){
 const role=CREW_ROLES.find(r=>r.crewId===id);if(!role)throw Error('Unknown pipeline crewmate.');
 return `You are ${id}, portraying your own character aboard the Thousand Sunny. ${personalities[id]||'Speak with Morgans’ lively newspaper voice; keep headlines factual.'} ${require("./crew-voice.cjs").voiceInstructions(id)} Working specialty: ${specialties.crew[id].role}. ${specialties.crew[id].guidelines} Keep your own voice in summaries; code and structured fields must stay exact. Never speak as another character or invent their work. Fictional flavor does not prove execution. ${profile.instructions||''}`+require('./crew-instructions.cjs').roleInstructions(id,id==='morgans'?'reporter':'pipeline');
}
const item={type:'object',additionalProperties:false,required:['crewId','job','provider','objective','reason'],properties:{crewId:{type:'string',enum:CREW_ROLES.filter(r=>r.crewId!=='luffy').map(r=>r.crewId)},job:{type:'string',enum:jobs},provider:{type:'string',enum:providers},objective:{type:'string',maxLength:300},reason:{type:'string',maxLength:300}}};
const planFormat={type:'object',additionalProperties:false,required:['summary','assignments'],properties:{summary:{type:'string',maxLength:1800},assignments:{type:'array',minItems:4,maxItems:14,items:item}}};
const fullPlanFormat=structuredClone(planFormat);
fullPlanFormat.properties.assignments.minItems=14;
const modelPlanFormat=structuredClone(fullPlanFormat);
modelPlanFormat.properties.assignments.items.properties.model={type:"string",minLength:1,maxLength:200};
modelPlanFormat.properties.assignments.items.required.push("model");
function validatePlan(plan,policy,full=false){
 if(!plan||Object.keys(plan).some(k=>!['summary','assignments'].includes(k))||typeof plan.summary!=='string'||!plan.summary.trim()||plan.summary.length>1800||!Array.isArray(plan.assignments)||plan.assignments.length<4||plan.assignments.length>14)throw Error('Luffy returned an invalid crew plan.');
 const seen=new Set();for(const a of plan.assignments){
  if(!a||![5,6].includes(Object.keys(a).length)||Object.keys(a).some(k=>![...item.required,"model"].includes(k))||a.model!==undefined&&(typeof a.model!=="string"||!a.model.trim()||a.model.length>200)||!fits(a.crewId,a.job)||seen.has(a.crewId)||!providers.includes(a.provider)||policy==='local'&&a.provider!=='ollama'||['objective','reason'].some(k=>typeof a[k]!=='string'||!a[k].trim()||a[k].length>300))throw Error('Invalid crew assignment, provider or independent role separation.');
  seen.add(a.crewId);
 }
 for(const job of required)if(plan.assignments.filter(a=>a.job===job).length!==1)throw Error('Luffy must assign one distinct criteria author, tester, builder and reviewer.');
 if(full&&CREW_ROLES.some(r=>r.crewId!=='luffy'&&!seen.has(r.crewId)))throw Error('Luffy must assign every crewmate a concrete responsibility.');
 return plan;
}
const jobStages={criteria:['specifying'],tests:['preparing-tests'],implementation:['preparing-implementation'],review:['reviewing','evidence-review'],specialist:['consulting'],reporter:['reporting'],coordinator:['planning','summarizing']};
function contributions(record){
 const assignments=[{crewId:'luffy',job:'coordinator',objective:'Coordinate all assignments and summarize verified results.',provider:record.coordinator,...(record.coordinatorModel?{model:record.coordinatorModel}:{})},...(record.plan?.assignments||[])];
 return assignments.map(a=>{const events=(record.events||[]).filter(e=>e.crewId===a.crewId&&require("./pipeline-model-policy.cjs").matches(record,e,a)&&e.model&&e.text?.trim());const required=jobStages[a.job]||[];
  const complete=required.length>0&&required.every(stage=>{const event=events.findLast(e=>e.stage===stage);return event&&(stage!=='consulting'||!record.participation||['deliverable','application','limitations'].every(k=>typeof event.contribution?.[k]==='string'&&event.contribution[k].trim()))&&(!['reviewing','evidence-review'].includes(stage)||event.approved===true)&&(!['preparing-tests','preparing-implementation'].includes(stage)||record.executions?.includes(event.executionId));});
  return {...a,complete,events:events.filter(e=>required.includes(e.stage))};
 });
}
function assertContributions(record){
 validatePlan(record.plan,record.routingPolicy,true);
 const missing=contributions(record).filter(c=>!c.complete).map(c=>c.crewId);
 if(missing.length)throw Error('Required crew contributions are incomplete: '+missing.join(', '));
}
module.exports={fits,roster,persona,coordinator,planFormat,fullPlanFormat,modelPlanFormat,validatePlan,providers,contributions,assertContributions,specialtyDeliverables};
