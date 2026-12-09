// Explicit live local-model check. Isolated state; no generated code is executed.
const fs=require('node:fs');
const path=require('node:path');
const {randomUUID}=require('node:crypto');
const {EventEmitter}=require('node:events');
const {Hub}=require('../desktop/hub.cjs');
const {openOrderedStore}=require('../desktop/ordered-store.cjs');

async function check(model,briefPath){
 const objective=fs.readFileSync(briefPath,'utf8').trim();
 const output=path.resolve(__dirname,'../.sunny-dev/portfolio-council',randomUUID());
 fs.mkdirSync(output,{recursive:true});
 const client=new EventEmitter();client.connected=false;client.close=()=>{};
 const catalog={discoverProjects:()=>[{id:'portfolio-study',name:'Approved portfolio study',path:output}],discoverTools:()=>[],discoverAutomations:()=>[]};
 const store=await openOrderedStore({kind:'json',file:path.join(output,'state.json'),backupDir:path.join(output,'backups')});
 const hub=new Hub({home:output,store,catalog,fixtureDependencies:{client,islandFactory:()=>({close(){}})}});
 const result={model,output,startedAt:new Date().toISOString(),provider:'live local Ollama',executionEnabled:false,generatedCodeExecuted:false};
 try{
  await hub.initializeRecovery();await hub.localCouncil.setup({model});
  let last='';hub.on('event',()=>{const c=hub.localCouncil.active?.record;if(!c)return;const now=c.status+': '+c.contributions.map(x=>x.crewId+'='+x.status).join(', ');if(now!==last){last=now;console.log(now);}});
  result.council=await hub.localCouncil.start({projectId:'portfolio-study',objective,concurrency:1});
  // These establish completion/integrity, not semantic accuracy or user acceptance.
  result.integrityPassed=result.council.status==='ready'&&!result.council.synthesisLimited&&result.council.review?.status==='ready'&&result.council.contributions.length>0;
  if(!result.integrityPassed)process.exitCode=1;
 }catch(error){result.error=error.stack;process.exitCode=1;}
 finally{await hub.close();result.finishedAt=new Date().toISOString();fs.writeFileSync(path.join(output,'result.json'),JSON.stringify(result,null,2));console.log(JSON.stringify({output,integrityPassed:result.integrityPassed??false,error:result.error}));}
}
if(require.main===module){const [model,brief]=process.argv.slice(2);if(!model||!brief)throw Error('Supply a downloaded local model and an explicit brief file.');check(model,path.resolve(brief)).catch(error=>{console.error(error);process.exitCode=1;});}
module.exports={check};
