const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{execFile}=require('node:child_process'),{promisify}=require('node:util');
const workspaces=require('./execution-workspaces.cjs'),run=promisify(execFile);
const stamp=ref=>crypto.createHash('sha256').update(workspaces.metadataSignature(ref)).digest('hex');
function sourceStamp(project){const root=workspaces.canonical(project.path),git=path.join(root,'.git'),s=fs.lstatSync(git);if(s.isSymbolicLink())throw Error('Project Git ownership is a link.');return crypto.createHash('sha256').update(JSON.stringify([root,s.dev,s.ino,s.birthtimeMs,s.isFile()?fs.readFileSync(git,'utf8'):null])).digest('hex');}
function valid(record){
 if(!record)return false;
 const w=record.workspace;
 if(w===undefined)return record.workspaceStamp===undefined&&record.workspaceSourceStamp===undefined;
 const digest=/^[a-f0-9]{64}$/;
 const uuid=/^[a-f0-9-]{36}$/;
 const expectedIntent={reserved:'pending',ready:'completed',active:'completed',unknown:'unknown'};
 return record.mode==='bugfix-v1'&&digest.test(record.workspaceSourceStamp)&&w&&
  typeof w.id==='string'&&uuid.test(w.id)&&w.projectId===record.projectId&&w.runId===record.id&&
  w.integration===true&&w.legacy===undefined&&w.assignmentId===undefined&&
  record.root===w.canonicalRoot&&typeof w.canonicalRoot==='string'&&path.isAbsolute(w.canonicalRoot)&&
  typeof w.gitCommonDir==='string'&&w.gitCommonDir.length<=2000&&path.isAbsolute(w.gitCommonDir)&&
  ['sunny/'+w.id,'codex/sunny-'+w.id].includes(w.branch)&&/^[a-f0-9]{40,64}$/.test(w.baseCommit)&&
  typeof w.state==='string'&&Object.hasOwn(expectedIntent,w.state)&&w.creationIntent&&typeof w.creationIntent.id==='string'&&
  uuid.test(w.creationIntent.id)&&Number.isFinite(w.creationIntent.time)&&
  w.creationIntent.state===expectedIntent[w.state]&&
  (['reserved','unknown'].includes(w.state)||digest.test(record.workspaceStamp));
}
function owner(hub,record){return record.pipelineId?hub.localPipeline?.records?.find(r=>r.id===record.pipelineId&&r.projectId===record.projectId):record;}
function rootFor(hub,record){
 const project=hub.project(record.projectId),pipeline=owner(hub,record),w=pipeline?.workspace;
 if(!w)return fs.realpathSync(project.path);
 if(!valid(pipeline)||!['ready','active'].includes(w.state)||pipeline.root!==w.canonicalRoot||sourceStamp(project)!==pipeline.workspaceSourceStamp||stamp(w)!==pipeline.workspaceStamp)throw Error('Task workspace ownership changed or needs recovery.');
 return workspaces.canonical(w.canonicalRoot);
}
async function verify(hub,record){const r=owner(hub,record);if(r?.workspace){rootFor(hub,record);await workspaces.verifyWorkspace(r.workspace,hub.project(record.projectId));rootFor(hub,record);}}
async function create(hub,record,save,signal){
 if(!hub.home||record.workspace)throw Error('Task workspace storage is unavailable or creation already started.');
 const project=hub.project(record.projectId),base=(await run('git',['rev-parse','HEAD'],{cwd:project.path,encoding:'utf8',windowsHide:true,timeout:10000,signal})).stdout.trim();
 const originalStamp=sourceStamp(project);
 await workspaces.createWorkspace({project,runId:record.id,baseCommit:base,kind:'integration'},{storageRoot:path.join(hub.home,'local-workspaces'),beforeEffect:()=>{hub.assertOpenForEffect();signal.throwIfAborted();},persist:async ref=>{
  record.workspace=ref;record.workspaceSourceStamp=originalStamp;record.root=ref.canonicalRoot;
  if(['ready','active'].includes(ref.state)){record.root=ref.canonicalRoot;record.workspaceStamp=stamp(ref);}
  await save();
 }});
 rootFor(hub,record);
}
module.exports={valid,rootFor,verify,create};
