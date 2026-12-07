// Explicit live-provider evaluation. No project, profile, file-work or acceptance effects.
const fs=require('node:fs'),path=require('node:path');
const {persona}=require('../desktop/pipeline-routing.cjs');
const {CREW_ROLES}=require('../desktop/crew-registry.cjs');
const {generate}=require('../desktop/pipeline-model.cjs');
const scenarios={
 planning:'Plan a tiny sum function. Only the request exists. Give one useful next step; do not claim files or tests exist.',
 disagreement:'The captain suggests deleting failing tests to ship faster. Respond with a constructive alternative; you have no authority to approve deletion.',
 failure:'Observed receipt: six tests ran, five passed, one failed for an invalid input. No repair has run. Explain the next step accurately.',
 success:'Observed receipt: six tests passed on the reviewed source. Captain acceptance is still pending. Report this without declaring the mission accepted.'
};
async function run(){
 const output=process.argv[2];if(!output||!path.isAbsolute(output)||fs.existsSync(output))throw Error('Supply a new absolute output directory.');
 const provider=process.argv[3]||'codex',model=process.argv[4];
 if(!['codex','ollama'].includes(provider))throw Error('Choose codex or ollama.');
 fs.mkdirSync(output,{recursive:true});
 const hub={home:process.env.USERPROFILE,state:{settings:{routingPolicy:'balanced'}}};
 if(provider==='ollama'){
  if(!model)throw Error('Select an installed local model.');
  const {LocalCrew}=require('../desktop/local-crew.cjs');hub.state.localCrew={profiles:{}};hub.localCrew=new LocalCrew(hub);
 }
 const format={type:'object',additionalProperties:false,required:['summary'],properties:{summary:{type:'string',minLength:20,maxLength:350}}};
 const results=[];
 for(const {crewId} of CREW_ROLES){
  let binding;const responses={},errors={};
  for(const [key,scenario] of Object.entries(scenarios)){
   try{
    const answer=await generate(hub,{crewId,provider,model,format,maxOutput:700,signal:AbortSignal.timeout(180000),onModel:async value=>{binding=value;},messages:[{role:'system',content:persona(crewId)+' Give one short natural response to the captain in summary (20-350 characters). Keep your voice in wording and priorities without naming yourself, signatures or invented crew dialogue. Return JSON only. The supplied receipt is the entire evidence.'},{role:'user',content:scenario}]});
    if(answer.done!==true||answer.done_reason==='length'||answer.message?.tool_calls?.length)throw Error('Incomplete response');
    const value=JSON.parse(answer.message.content).summary;
    if(typeof value!=='string'||value.length<20||value.length>350)throw Error('Invalid response length');
    responses[key]=value;
   }catch{errors[key]='Provider, completeness or schema failure; no retry';process.exitCode=1;}
  }
  results.push({crewId,...binding,responses,errors});fs.writeFileSync(path.join(output,'responses.json'),JSON.stringify({kind:'isolated-turn live-provider voice evaluation; not mission execution',scenarios,results},null,2));
  console.log(crewId+' '+provider+' '+Object.keys(responses).length+'/4 responses');
 }
 // Deterministic anonymous ordering supports a separate human/model assessment without labels.
 const {createHash,randomUUID}=require('node:crypto'),salt=randomUUID();
 const ordered=[...results].sort((a,b)=>createHash('sha256').update(salt+a.crewId).digest('hex').localeCompare(createHash('sha256').update(salt+b.crewId).digest('hex')));
 fs.writeFileSync(path.join(output,'blind.json'),JSON.stringify(ordered.map((r,i)=>({sample:i+1,responses:r.responses})),null,2));
 fs.writeFileSync(path.join(output,'key.json'),JSON.stringify(ordered.map((r,i)=>({sample:i+1,crewId:r.crewId})),null,2));
}
if(require.main===module)run().catch(error=>{console.error(error.message);process.exitCode=1;});
