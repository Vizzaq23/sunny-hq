// Run the shipped council on synthetic records using an already installed local model.
const fs = require('node:fs');
const path = require('node:path');
const {spawnSync} = require('node:child_process');
const {EventEmitter} = require('node:events');
const {Hub} = require('../desktop/hub.cjs');
const {openOrderedStore} = require('../desktop/ordered-store.cjs');
const {CREW_ROLES} = require('../desktop/crew-registry.cjs');
const {behaviorFor} = require('../desktop/crew-harness.cjs');

const example = {project:'A',displayedCount:4,rows:[['A','N-8','unread'],['B','R-1','unread'],['A','N-8','unread'],['A','P-6','read'],['A','Q-3','unread']]};
function benchmark(data) {
 const id=value=>typeof value==='string' && /^[A-Za-z0-9_-]{1,32}$/.test(value);
 if (!data || !id(data.project) || !Number.isSafeInteger(data.displayedCount) || data.displayedCount<0 ||
     !Array.isArray(data.rows) || data.rows.length>40 ||
     !data.rows.every(row=>Array.isArray(row) && row.length===3 && id(row[0]) && id(row[1]) && ['read','unread'].includes(row[2]))) {
  throw Error('Expected project, displayedCount and up to 40 [project, ID, read/unread] rows.');
 }
 const {project,displayedCount,rows}=data;
 const objective=`The inbox currently displays ${displayedCount}. Count distinct unread IDs for project ${project}. Columns are project, item ID, status. Rows: ${JSON.stringify(rows)}. Begin your answer with a single line in this exact format: ${project} count = NUMBER, qualifying IDs = LIST. Then give one brief contribution from your specialty. No tests or release have been observed.`;
 return {project,rows,objective};
}
function grade({project,rows}, answer) {
 const python = process.platform === 'win32' ? 'python' : 'python3';
 const result = spawnSync(python, [path.join(__dirname,'check_crew_count.py')], {
  encoding:'utf8', input:JSON.stringify({project,rows,answer})
 });
 if (result.error || ![0,1].includes(result.status)) throw Error('Python count checker unavailable or failed.');
 return JSON.parse(result.stdout);
}

async function evaluate(model, onlyCrew, scenario) {
 const {rows,objective}=scenario;
 if (!model) throw Error('Usage: node scripts/evaluate-crew-harness.cjs INSTALLED_LOCAL_MODEL [SPECIALIST_ID] [--case FILE]');
 const specialists=CREW_ROLES.filter(r=>r.access==='specialist' && (!onlyCrew || r.crewId===onlyCrew)).map(r=>r.crewId);
 if (!specialists.length) throw Error('Choose a registered specialist. The council already includes its reviewer, captain and reporter.');
 grade(scenario,''); // Check the independent grader before starting inference.
 const base=path.join(__dirname,'../.sunny-dev');
 fs.mkdirSync(base,{recursive:true});
 const output=fs.mkdtempSync(path.join(base,'crew-harness-'));
 const store=await openOrderedStore({kind:'json',file:path.join(output,'state.json'),backupDir:path.join(output,'backups')});
 const client=new EventEmitter();
 client.connected=false;
 client.close=()=>{};
 const catalog={discoverProjects:()=>[{id:'case',name:'Synthetic inbox',path:output}],discoverTools:()=>[],discoverAutomations:()=>[]};
 const hub=new Hub({home:output,store,catalog,fixtureDependencies:{client,islandFactory:()=>({close(){}})}});
 const report={model,specialists,isolated:true,output,project:scenario.project,rows,objective,results:[],finished:false};
 const save=()=>fs.writeFileSync(path.join(output,'evaluation.json'),JSON.stringify(report,null,2));
 console.log(output);
 try {
  await hub.initializeRecovery();
  for (const resident of hub.state.world.residents) resident.recruited=true;
  await hub.localCouncil.setup({model});
  for (let i=0;i<specialists.length;i+=4) {
   const crewIds=specialists.slice(i,i+4);
   const prior=hub.localCouncil.records.at(-1)?.id;
   let council;
   try {council=await hub.localCouncil.start({projectId:'case',objective,crewIds,concurrency:1});}
   catch (error) {
    council=hub.localCouncil.records.at(-1);
    if (!council || council.id===prior || council.status!=='failed') throw error;
   }
   for (const item of council.contributions) {
    const boundary='\n\n'+behaviorFor(item.crewId).label+': ';
    const answer=item.text.split(boundary)[0];
    report.results.push({crewId:item.crewId,stage:'specialist',councilId:council.id,status:item.status,
     error:item.error,output:item.text,grade:grade(scenario,answer)});
   }
   const review=council.review;
   report.results.push({crewId:'zoro',stage:'review',status:review?.status??'missing',output:review?.text??'',error:review?.error});
   report.results.push({crewId:'luffy',stage:'synthesis',status:council.status,output:council.summary,
    error:council.error,grade:grade(scenario,council.summary),councilId:council.id});
   if (i===0) {
    try {
     const bulletin=await hub.localCouncil.report({id:council.id});
     const leakedCaseData=rows.some(([,id])=>bulletin.text.includes(id));
     report.results.push({crewId:'morgans',stage:'bulletin',status:bulletin.status,output:bulletin.text,leakedCaseData});
    } catch (error) {report.results.push({crewId:'morgans',stage:'bulletin',status:'failed',error:error.message});}
   }
   save();
   console.log(crewIds.join(', ')+' / '+council.status);
  }
  report.finished=true;
  const passed=report.results.every(r=>r.status==='ready' && r.grade?.passed!==false && !r.leakedCaseData);
  report.passed=passed;
  return passed;
 } finally {save();await hub.close();}
}
async function main(args) {
 const {positionals,values}=require('node:util').parseArgs({args,allowPositionals:true,options:{case:{type:'string'}}});
 if (positionals.length>2) throw Error('Supply one model and at most one specialist ID.');
 let input=example;
 if (values.case) {
  if (fs.statSync(values.case).size>16000) throw Error('Evaluation case exceeds 16 KB.');
  input=JSON.parse(fs.readFileSync(values.case,'utf8'));
 }
 return evaluate(positionals[0],positionals[1],benchmark(input));
}
module.exports={benchmark};
if (require.main===module) main(process.argv.slice(2)).then(passed=>{if(!passed)process.exitCode=1;})
 .catch(error=>{console.error(error.message);process.exitCode=1;});
