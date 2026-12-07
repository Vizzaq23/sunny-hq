// Opt-in real provider + real Windows fixture. Approval clicks are synthetic and strictly fixture-scoped.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const {spawn}=require('node:child_process');const {bootHub}=require('../desktop/persistence-lifecycle.cjs');const {runNative}=require('../desktop/computer-native.cjs');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 if(!process.argv.includes('--run'))throw Error('Pass --run for a bounded live-provider test using existing account quota.');
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'sunny-computer-live-')),project=path.join(root,'project');fs.mkdirSync(project);
 fs.writeFileSync(path.join(project,'AGENTS.md'),'This is an isolated computer-control test. Only use sunny_computer on the named test window. No shell, external services, credentials, or other windows.');
 const resultPath=path.join(root,'window.json');const child=spawn(path.join(process.env.SystemRoot,'System32/WindowsPowerShell/v1.0/powershell.exe'),['-NoProfile','-File',path.resolve('tests/fixtures/computer-window.ps1'),'-ResultPath',resultPath],{windowsHide:true,stdio:'ignore'});
 let hub,task;const actions=[];
 try{
  for(let i=0;i<80&&!fs.existsSync(resultPath);i++)await sleep(100);const fixture=JSON.parse(fs.readFileSync(resultPath,'utf8'));
  hub=await bootHub({dataDir:path.join(root,'profile'),home:os.homedir(),catalog:{discoverProjects:()=>[{id:'fixture',name:'Computer test',path:project}],discoverTools:()=>[],discoverAutomations:()=>[]}});
  const options=hub.threadOptions.bind(hub);hub.threadOptions=async(p,t)=>({...await options(p,t),sandbox:'read-only',approvalPolicy:'never',config:require('../desktop/crew-chat.cjs').discussionConfig((await hub.client.request('config/read',{cwd:project,includeLayers:false})).config||{})});
  hub.computer.native=async(args,options)=>{
   if(args.action!=='windows')assert.equal(args.windowId,fixture.windowId,'only owned fixture window may be used');
   assert.ok(actions.length<8,'bounded native calls');actions.push(args.action);const result=await runNative(args,options);
   if(args.action==='windows')result.windows=result.windows.filter(w=>w.windowId===fixture.windowId&&w.processId===child.pid);
   return result;
  };
  const approve=hub.computer.approve.bind(hub.computer);hub.computer.approve=async(t,p,args,target)=>{
   assert.ok(['windows','observe','type'].includes(args.action),'only fixture observations and one exact text entry');if(args.action==='observe')assert.equal(args.windowId,fixture.windowId);if(args.action==='type'){assert.equal(args.text,'Sunny live proof');assert.equal(target.windowId,fixture.windowId);}
   const waiting=approve(t,p,args,target);const id=[...hub.computer.pending.keys()][0];await hub.respond({id,decision:'accept'});return waiting;
  };
  await hub.connect();task=await hub.start({projectId:'fixture',crewId:'franky',title:'Isolated computer capability check',prompt:'Use only sunny_computer. List windows, observe the Sunny computer use isolated test window, then type exactly Sunny live proof into its already-focused text box. Observe once more to verify those words visually, then report the result. Do not click, press keys, use a shell, or act on any other window. This is a bounded test; approval is supplied by the fixture harness.'});
  const deadline=Date.now()+90000;while(['starting','working','waiting'].includes(task.status)&&Date.now()<deadline)await sleep(250);
  assert.equal(task.status,'finished','provider must finish');const actual=JSON.parse(fs.readFileSync(resultPath,'utf8'));assert.equal(actual.text,'Sunny live proof');assert.ok(actions.filter(a=>a==='observe').length>=2);assert.equal(actions.filter(a=>a==='type').length,1);
  const receipt={passed:true,taskId:task.id,model:task.model,actions,actualText:actual.text,liveProvider:true,nativeWindows:true,syntheticCaptainApproval:true,productionProfileUsed:false};const output=path.resolve('.sunny-dev/computer-live-check');fs.mkdirSync(output,{recursive:true});fs.writeFileSync(path.join(output,'result.json'),JSON.stringify(receipt,null,2));console.log(JSON.stringify(receipt));
 }finally{if(hub){if(task&&['starting','working','waiting'].includes(task.status))await hub.interrupt(task.id).catch(()=>{});await hub.close();}child.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
