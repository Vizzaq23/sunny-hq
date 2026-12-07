const fs=require('node:fs');const path=require('node:path');const {createHash}=require('node:crypto');
const {execFile,spawn}=require('node:child_process');const {promisify}=require('node:util');
const runFile=promisify(execFile);
class CheckPreflightError extends Error{constructor(message,cause){super(message,{cause});this.name='CheckPreflightError';}}
const checkScripts=['test','build','typecheck','lint'];
function availableChecks(root){
 const file=path.join(root,'package.json');if(!fs.existsSync(file)||fs.statSync(file).size>1024*1024)throw Error('Project package.json is unavailable.');
 const pkg=JSON.parse(fs.readFileSync(file,'utf8'));
 return checkScripts.filter(script=>Object.hasOwn(pkg.scripts||{},script)&&typeof pkg.scripts[script]==='string'&&pkg.scripts[script].trim());
}
function assertCheckAvailable(root,script){
 if(!checkScripts.includes(script))throw Error('Choose a supported check.');
 if(!availableChecks(root).includes(script))throw Error('The '+script+' script is unavailable in this project.');
}
function npmRuntime(){
 const roots=[path.dirname(process.execPath),path.join(process.env.ProgramFiles||'C:\\Program Files','nodejs')];
 for(const root of roots){const node=path.join(root,process.platform==='win32'?'node.exe':'node'),npm=path.join(root,'node_modules/npm/bin/npm-cli.js');if(fs.existsSync(node)&&fs.existsSync(npm))return {node,npm};}
 try{return {node:process.execPath,npm:require.resolve('npm/bin/npm-cli.js')};}catch{throw Error('Node and npm are unavailable. Install the project’s supported Node runtime first.');}
}
function killTree(child,done){
 if(process.platform==='win32')execFile(path.join(process.env.SystemRoot||'C:\\Windows','System32/taskkill.exe'),['/pid',String(child.pid),'/t','/f'],{windowsHide:true,timeout:10000},done);
 else try{process.kill(-child.pid,'SIGKILL');done(null);}catch(error){done(error);}
}
function executeCheck(node,npm,script,cwd,timeout=120000,deps={}){
 return new Promise((resolve,reject)=>{
  const child=(deps.spawn||spawn)(node,[npm,'run',script],{cwd,windowsHide:true,detached:process.platform!=='win32',stdio:deps.onOutput?['ignore','pipe','pipe']:['ignore','ignore','ignore'],env:deps.env||{...process.env,ELECTRON_RUN_AS_NODE:'1'}});
  if(deps.onOutput){child.stdout?.on('data',chunk=>deps.onOutput(chunk.toString('utf8')));child.stderr?.on('data',chunk=>deps.onOutput(chunk.toString('utf8')));}
  let settled=false,timedOut=false,cleanupDone=false,closedResult,cleanupTimer;
  const finish=(error,result)=>{if(settled)return;settled=true;if(deps.control)deps.control.state=error?'unknown':'completed';clearTimeout(timer);clearTimeout(cleanupTimer);error?reject(error):resolve(result);};
  const uncertain=()=>finish(Object.assign(Error('Check cleanup could not be verified. Inspect the process before starting more work.'),{uncertain:true}));
  const cancel=()=>{
   if(settled||timedOut)return;timedOut=true;cleanupTimer=setTimeout(uncertain,15000);
   try{(deps.killTree||killTree)(child,error=>{if(error){uncertain();return;}cleanupDone=true;if(closedResult)finish(null,closedResult);});}catch{uncertain();}
  };const timer=setTimeout(cancel,timeout);if(deps.control)Object.assign(deps.control,{pid:child.pid,state:'running',exited:false,cancel});
  child.once('error',error=>{if(timedOut)uncertain();else finish(error);});
  child.once('close',(exitCode,signal)=>{if(deps.control)Object.assign(deps.control,{exited:true,exitCode,signal});closedResult={exitCode:Number.isInteger(exitCode)?exitCode:null,timedOut,signal:signal||null};if(!timedOut||cleanupDone)finish(null,closedResult);});
 });
}
class MissionEvidence {
 constructor({git='git',runtime=npmRuntime,execute=executeCheck}={}){this.git=git;this.runtime=runtime;this.execute=execute;}
 async runtimeIdentity(){const runtime=this.runtime(),read=require('./playable-results.cjs').hashBinary,node=read(path.dirname(runtime.node),path.basename(runtime.node),128*1024*1024),npm=read(path.dirname(runtime.npm),path.basename(runtime.npm),1024*1024);const version=(await runFile(runtime.node,['--version'],{windowsHide:true,encoding:'utf8',timeout:10000,env:{...process.env,ELECTRON_RUN_AS_NODE:'1'}})).stdout.trim();if(!/^v24\.\d+\.\d+$/.test(version))throw Error('Unsupported build runtime');return {nodeVersion:version.slice(1),nodeSha256:node.sha256,npmSha256:npm.sha256};}
 assertRuntime(identity){const runtime=this.runtime(),read=require('./playable-results.cjs').hashBinary;if(read(path.dirname(runtime.node),path.basename(runtime.node),128*1024*1024).sha256!==identity.nodeSha256||read(path.dirname(runtime.npm),path.basename(runtime.npm),1024*1024).sha256!==identity.npmSha256)throw Error('Pinned build runtime changed');return runtime;}
 async command(root,args){return (await runFile(this.git,args,{cwd:root,windowsHide:true,encoding:'utf8',maxBuffer:8*1024*1024,timeout:15000})).stdout;}
 async gitState(root){
  const actual=fs.realpathSync.native(root),repo=fs.realpathSync.native((await this.command(actual,['rev-parse','--show-toplevel'])).trim());
  const normalize=p=>process.platform==='win32'?p.toLowerCase():p;
  if(normalize(repo)!==normalize(actual))throw Error('Register the repository root before collecting mission evidence.');
  // These read-only queries are independent once repository membership is known.
  // Settle every child even on failure; never cache across a freshness boundary.
  const reads=await Promise.allSettled([
   this.command(actual,['ls-files','-v','--stage','-z']),
   this.command(actual,['rev-parse','HEAD','--symbolic-full-name','HEAD']),
   this.command(actual,['status','--porcelain=v1','-z','--untracked-files=all']),
   this.command(actual,['diff','HEAD','--no-ext-diff','--no-textconv','--binary'])
  ]);
  const failed=reads.find(read=>read.status==='rejected');if(failed)throw failed.reason;
  const [index,identity,status,diff]=reads.map(read=>read.value),entries=index.split('\0').filter(Boolean);
  if(entries.some(row=>/^[a-z]/.test(row)||row.startsWith('S ')))throw Error('Remove assume-unchanged or skip-worktree index flags before verifying this mission.');
  if(entries.some(row=>row.slice(2).startsWith('160000 ')))throw Error('Submodule evidence is not supported yet. Verify the submodule repository separately.');
  const fields=identity.trim().split(/\r?\n/);if(fields.length!==2||!/^[a-f0-9]{40,64}$/.test(fields[0])||fields[1]!=='HEAD'&&!fields[1].startsWith('refs/heads/'))throw Error('Git source identity changed.');
  const commit=fields[0],branch=fields[1]==='HEAD'?'':fields[1].slice('refs/heads/'.length);
  const hash=createHash('sha256').update(commit).update('\0').update(branch).update('\0').update(status).update('\0').update(diff),paths=[];
  const rows=status.split('\0');let bytes=0;
  for(let i=0;i<rows.length;i++){
   const row=rows[i];if(!row)continue;const name=row.slice(3);paths.push(name);if(paths.length>5000)throw Error('Too many changed files to verify this mission.');
   if(/[RC]/.test(row.slice(0,2)))i++;
   if(row.startsWith('??')){
    const file=path.resolve(actual,name),relative=path.relative(actual,file);
    if(relative==='..'||relative.startsWith('..'+path.sep)||path.isAbsolute(relative))throw Error('Changed path escaped its repository.');
    const info=fs.lstatSync(file);if(!info.isFile()||info.isSymbolicLink())throw Error('Untracked links or special files cannot be verified.');
    bytes+=info.size;if(bytes>16*1024*1024)throw Error('Untracked files exceed the 16 MB evidence limit. Commit or ignore generated assets first.');
    hash.update('\0'+name+'\0').update(fs.readFileSync(file));
   }
  }
  return {kind:'git',branch:branch||'(detached)',commit,dirty:paths.length>0,paths,fingerprint:hash.digest('hex'),recordedAt:Date.now()};
 }
 async runCheck(root,script,beforeEffect,control){
  let before,runtime;
  try{assertCheckAvailable(root,script);before=await this.gitState(root);runtime=control?.runtimeIdentity?this.assertRuntime(control.runtimeIdentity):this.runtime();}
  catch(error){throw new CheckPreflightError(error.message,error);}
  const startedAt=Date.now();
  await beforeEffect?.();
  if(control?.runtimeIdentity)this.assertRuntime(control.runtimeIdentity);
  const result=await this.execute(runtime.node,runtime.npm,script,root,120000,{control});
  const after=await this.gitState(root);if(control?.runtimeIdentity)this.assertRuntime(control.runtimeIdentity);
  return {kind:'check',script,command:'npm run '+script,startedAt,recordedAt:Date.now(),durationMs:Date.now()-startedAt,...result,commit:before.commit,branch:before.branch,beforeFingerprint:before.fingerprint,fingerprint:after.fingerprint,status:result.timedOut||result.exitCode!==0?'failed':before.fingerprint!==after.fingerprint?'stale':'passed'};
 }
}
module.exports={npmRuntime,MissionEvidence,executeCheck,availableChecks,assertCheckAvailable,CheckPreflightError};

