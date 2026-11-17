// Real provider + real REA + isolated persistent Sunny profile. No target execution.
const fs=require('node:fs');const path=require('node:path');const {execFileSync}=require('node:child_process');const {createHash}=require('node:crypto');
const {bootHub}=require('../desktop/persistence-lifecycle.cjs');
async function main(){
 const [node,reaScript,output]=process.argv.slice(2);if(!node||!reaScript||!output||![node,reaScript,output].every(path.isAbsolute))throw Error('Usage: node scripts/rea-live-smoke.cjs ABS_NODE ABS_REA_MJS ABS_NEW_OUTPUT_DIRECTORY');
 if(fs.existsSync(output))throw Error('Use a new smoke output directory.');fs.mkdirSync(output,{recursive:true});const target=path.join(output,'sample'),dataDir=path.join(output,'profile');fs.mkdirSync(target);fs.mkdirSync(dataDir);
 const files={'package.json':JSON.stringify({name:'rea-static-counter',version:'1.0.0',type:'module',main:'index.js'}),'index.js':"import { increment } from './counter.js';\nexport function handleIncrementClick(value) { return increment(value); }\n",'counter.js':"export function increment(value) { return value + 1; }\n"};
 for(const [file,text] of Object.entries(files))fs.writeFileSync(path.join(target,file),text);
 execFileSync('git',['init','--quiet',target],{windowsHide:true});
 const hashes=()=>Object.fromEntries(Object.keys(files).map(file=>[file,createHash('sha256').update(fs.readFileSync(path.join(target,file))).digest('hex')])),before=hashes();
 fs.writeFileSync(path.join(dataDir,'rea.json'),JSON.stringify({enabled:true,command:node,args:[reaScript,'mcp'],timeoutMs:120000}));
 const catalog={discoverProjects:()=>[{id:'rea-smoke-project',name:'REA static counter',path:target}],discoverTools:()=>[],discoverAutomations:()=>[],getExecutable:name=>name};
 const hub=await bootHub({home:process.env.USERPROFILE||process.env.HOME,dataDir,catalog});let timer;
 try{
  hub.on('event',e=>{if(e.type==='task')console.log('Task:',e.data?.status||'updated');});
  await hub.ensure();hub.client.on('request',request=>{if(request.method==='item/tool/call')fs.appendFileSync(path.join(output,'tool-requests.jsonl'),JSON.stringify(request)+'\n');});const started=await hub.startGoal({projectId:'rea-smoke-project',title:'REA feature-to-code smoke',acceptanceCriteria:['Save an evidence-linked feature mapping and explicit static-analysis limitations.'],objective:`Investigate this with REA and explain which code powers the increment interaction. Target: ${target}. Use sunny_rea only. First catalog, then call analyze_javascript_application with input_path equal to that target and detail complete. This is a tiny inert three-file sample. Do not execute it, attach to processes, change files, or request external access. Read the returned real evidence; save one feature-to-code mapping via sunny_rea operation save, citing its actual evidence IDs, confidence static observation, and limitations that runtime/UI were not observed. Code mapping must name handleIncrementClick in index.js and increment in counter.js only if the analysis supports them. Then report completion briefly. No delegation is needed.`});if(!started.started)throw Error(started.error);const task=started.task;
  const deadline=Date.now()+300000;while(['starting','working','waiting'].includes(task.status)&&Date.now()<deadline){if(hub.state.approvals.length)throw Error('Read-only smoke unexpectedly requested approval; nothing approved.');await new Promise(resolve=>{timer=setTimeout(resolve,300);});}
  if(task.status!=='finished')throw Error('Live task did not finish: '+task.status+' '+(task.error||''));await hub.awaitMissionSync();await hub.persist();
  const mission=hub.state.missions.find(m=>m.taskIds.includes(task.id)),mapping=mission?.artifacts.find(a=>a.evidence?.type==='feature-to-code-mapping');if(!mapping)throw Error('Live provider did not save a feature-to-code mapping.');if(JSON.stringify(before)!==JSON.stringify(hashes()))throw Error('Read-only target hashes changed.');
  const report={verifiedAt:new Date().toISOString(),provider:'live Codex app-server',transport:'real REA stdio MCP',target,taskId:task.id,missionId:mission.id,missionStatus:mission.status,artifacts:mission.artifacts,targetHashesUnchanged:true,hashes:before,taskMessages:task.messages};
  fs.writeFileSync(path.join(output,'report.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({taskId:task.id,missionId:mission.id,status:mission.status,artifacts:mission.artifacts.length,hashesUnchanged:true}));
 }finally{clearTimeout(timer);await hub.close();}
 // Reopen the actual persisted profile to verify evidence survives recovery.
 const restored=await bootHub({home:process.env.USERPROFILE||process.env.HOME,dataDir,catalog});try{if(!restored.state.missions.some(m=>m.artifacts.some(a=>a.evidence?.type==='feature-to-code-mapping')))throw Error('Saved mapping was not restored.');console.log('Persistent mission evidence restored; no work replayed.');}finally{await restored.close();}
}
main().catch(error=>{console.error(error.stack);process.exitCode=1;});
