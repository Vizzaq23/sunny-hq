const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');const path=require('node:path');const os=require('node:os');const {EventEmitter}=require('node:events');
const {Hub}=require('../desktop/hub.cjs');const {ReaService,needsApproval}=require('../desktop/rea-service.cjs');const {receiptStore}=require('./helpers/receipt-store.cjs');
function fixture(t){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'sunny-rea-service-'));fs.mkdirSync(path.join(root,'scripts'));fs.writeFileSync(path.join(root,'scripts','rea.mjs'),'');fs.mkdirSync(path.join(root,'skills','reverse-engineer-anything'),{recursive:true});fs.writeFileSync(path.join(root,'skills','reverse-engineer-anything','SKILL.md'),'Matching test skill');
 let saved;const store=receiptStore({load:()=>({}),save:value=>{saved=structuredClone(value);},close(){}});const hub=new Hub({home:root,store,catalog:{discoverProjects:()=>[{id:'p',name:'REA sample',path:root}],discoverTools:()=>[],discoverAutomations:()=>[]}});
 class Client extends EventEmitter{constructor(){super();this.tools=[{name:'analyze_javascript_application',description:'Static JS',inputSchema:{type:'object'}},{name:'observe_javascript_runtime',description:'Attach',inputSchema:{type:'object'}}];this.calls=[];this.state='disconnected';}status(){return {state:this.state,toolCount:this.tools.length};}async connect(){this.state='ready';}async listTools(){return this.tools;}async callTool(name,args){this.calls.push({name,args});return {content:[{type:'text',text:JSON.stringify({evidence_id:'ev-real-shaped',confidence:'observed',normalized_result:{module:'button.js'}})}]};}async close(){this.state='disconnected';}}
 const configPath=path.join(root,'rea.json');fs.writeFileSync(configPath,JSON.stringify({enabled:true,command:process.execPath,args:[path.join(root,'scripts','rea.mjs'),'mcp'],timeoutMs:1000}));hub.rea=new ReaService(hub,{configPath,clientFactory:()=>new Client()});
 const task={id:'t',title:'Investigate button',launchPrompt:'Investigate this sample with REA',threadId:'thread',turnId:'turn',executionId:'exec',projectId:'p',crewId:'franky',reaInvestigation:true,status:'working',messages:[]};hub.state.tasks.push(task);hub.gate.acquire(task.id,root);hub.client.connected=true;hub.client.request=async()=>({config:{mcp_servers:{rea:{enabled:true},other:{enabled:true}}}});
 const request=args=>({threadId:'thread',turnId:'turn',callId:'call-'+Math.random(),namespace:null,arguments:args});t.after(async()=>{await hub.close();fs.rmSync(root,{recursive:true,force:true});});return {hub,task,root,request,saved:()=>saved};
}
test('REA discovery, static analysis, evidence-linked findings persist in mission artifacts',async t=>{
 const f=fixture(t),{hub,task,root,request}=f;const catalog=await hub.rea.execute(request({operation:'catalog'}));assert.equal(catalog.skill,'Matching test skill');
 const result=await hub.rea.execute(request({operation:'call',tool:'analyze_javascript_application',arguments:{input_path:root,detail:'summary'}}));assert.ok(result.saved.sha256);assert.equal(hub.state.approvals.length,0);assert.equal(hub.state.missions.length,1);
 await hub.rea.execute(request({operation:'save',findings:[{feature:'Button',code:'button.js',evidenceIds:['ev-real-shaped'],confidence:'static observation',limitations:'Runtime not observed.'}]}));
 const mission=f.saved().missionBook.missions[0];assert.equal(mission.artifacts.length,2);assert.equal(mission.artifacts[1].evidence.type,'feature-to-code-mapping');assert.equal(mission.artifacts[1].producer,task.id);assert.equal(task.toolDispatchIntent,undefined);
});
test('effectful REA tools wait for exact approval; decline does not dispatch',async t=>{
 const {hub,request}=fixture(t);await hub.rea.execute(request({operation:'catalog'}));const run=hub.rea.execute(request({operation:'call',tool:'observe_javascript_runtime',arguments:{endpoint:'http://127.0.0.1:9229'}}));
 await new Promise(resolve=>setImmediate(resolve));assert.equal(hub.rea.client.calls.length,0);assert.equal(hub.state.approvals.length,1);const rejected=assert.rejects(run,/declined/);await hub.respond({id:hub.state.approvals[0].id,decision:'decline'});await rejected;assert.equal(hub.rea.client.calls.length,0);
});
test('accepted REA action is recorded before one dispatch',async t=>{
 const {hub,request,saved}=fixture(t);await hub.rea.execute(request({operation:'catalog'}));const run=hub.rea.execute(request({operation:'call',tool:'observe_javascript_runtime',arguments:{endpoint:'http://127.0.0.1:9229'}}));await new Promise(resolve=>setImmediate(resolve));await hub.respond({id:hub.state.approvals[0].id,decision:'accept'});await run;assert.equal(hub.rea.client.calls.length,1);assert.ok(saved().tasks[0].messages.some(m=>m.text.startsWith('REA approval accept:')));
});
test('stale turn and unobserved evidence cannot grant authority',async t=>{
 const {hub,task,request}=fixture(t);await hub.rea.execute(request({operation:'catalog'}));await assert.rejects(hub.rea.execute({...request({operation:'catalog'}),turnId:'old'}),/current authorized/);
 await assert.rejects(hub.rea.execute(request({operation:'save',findings:[{feature:'Button',code:'secret.js',evidenceIds:['made-up'],confidence:'static observation',limitations:'None'}]})),/evidence from this investigation/);task.status='finished';await assert.rejects(hub.rea.execute(request({operation:'catalog'})),/current authorized/);
});
test('scoped paths resolve symlinks and missing targets fail; unknown operations need approval',t=>{
 const {root}=fixture(t);assert.equal(needsApproval('analyze_javascript_application',{input_path:root},root),false);assert.equal(needsApproval('analyze_javascript_application',{input_path:os.tmpdir()},root),true);assert.equal(needsApproval('new_server_tool',{},root),true);assert.throws(()=>needsApproval('analyze_javascript_application',{input_path:path.join(root,'missing')},root),/unavailable/);
});
test('disabled and reviewer sessions do not advertise REA; provider bypass is disabled',async t=>{
 const {hub,task}=fixture(t);let options=await hub.rea.options(task,{config:{mcp_servers:{other:{enabled:true}}}});assert.equal(options.config.mcp_servers.rea.enabled,false);assert.equal(options.config.mcp_servers.other.enabled,false);assert.equal(options.config.features.shell_tool,false);assert.equal(options.sandbox,'read-only');assert.equal(options.dynamicTools[0].name,'sunny_rea');hub.rea.config.enabled=false;options=await hub.rea.options(task);assert.deepEqual(options.dynamicTools,[]);await assert.rejects(hub.callTool({taskId:task.id,server:'rea',name:'observe_javascript_runtime'}),/permissions and evidence/);
});
test('cancelling pending approval never executes and config backup preserves prior settings',async t=>{
 const {hub,request,root}=fixture(t);await hub.rea.execute(request({operation:'catalog'}));const run=hub.rea.execute(request({operation:'call',tool:'observe_javascript_runtime',arguments:{}}));const rejected=assert.rejects(run,/cancelled/);await new Promise(resolve=>setImmediate(resolve));hub.rea.cancel('t');await rejected;assert.equal(hub.rea.client.calls.length,0);assert.equal(hub.state.approvals.length,0);await hub.rea.configure({enabled:false});assert.ok(fs.readdirSync(root).some(file=>file.endsWith('.bak')));assert.equal(JSON.parse(fs.readFileSync(path.join(root,'rea.json'))).enabled,false);
});
test('first-run status is complete and investigation configuration excludes write-capable dynamic tools',async t=>{
 const {hub,task,root}=fixture(t);const empty=new ReaService(hub,{configPath:path.join(root,'absent.json')});assert.deepEqual(empty.status().config,{enabled:false,command:'',args:[],timeoutMs:120000});await empty.close();
 task.captain=true;const options=await hub.rea.options(task,{dynamicTools:[{name:'sunny_delegate'},{name:'sunny_deliver'},{name:'sunny_plan'}]});assert.deepEqual(options.dynamicTools.map(t=>t.name),['sunny_delegate','sunny_rea']);assert.equal(options.config.features.unified_exec,false);assert.equal(options.config.features.apps,false);assert.equal(options.approvalPolicy,'never');
});
test('REA goal uses research mission route without granting an implementation run',async t=>{
 const {hub,task}=fixture(t);let input;hub.startMission=async value=>{input=value;return task;};const result=await hub.startGoal({projectId:'p',title:'Inspect counter',objective:'Investigate this with REA',acceptanceCriteria:['Evidence-linked mapping']});assert.equal(result.started,true);assert.equal(input.crewId,'robin');assert.equal(hub.state.runs.length,0);assert.equal(result.mission.completionBoundary,'review');await assert.rejects(hub.startGoal({projectId:'p',title:'Inspect',objective:'REA investigate',acceptanceCriteria:['mapping'],completionBoundary:'merge'}),/separate implementation/);
});
test('malformed bindings, unrelated sessions and stale approvals cannot dispatch REA',async t=>{
 const {hub,task,request}=fixture(t);await assert.rejects(hub.rea.execute({...request({operation:'catalog'}),turnId:undefined}),/Invalid REA task binding/);task.reaInvestigation=false;await assert.rejects(hub.rea.execute(request({operation:'catalog'})),/current authorized/);task.reaInvestigation=true;
 await hub.rea.execute(request({operation:'catalog'}));const run=hub.rea.execute(request({operation:'call',tool:'observe_javascript_runtime',arguments:{}}));const rejected=assert.rejects(run,/cancelled/);await new Promise(resolve=>setImmediate(resolve));task.turnId='new-turn';await assert.rejects(hub.respond({id:hub.state.approvals[0].id,decision:'accept'}),/no longer valid/);hub.rea.cancel(task.id);await rejected;assert.equal(hub.rea.client.calls.length,0);
});
test('failed durable intent removal retains the effect recovery marker',async t=>{
 const {hub,task}=fixture(t);task.toolDispatchIntent={id:'held-effect',server:'sunny-rea',name:'observe_javascript_runtime',threadId:task.threadId,createdAt:Date.now()};const barrier=hub.store.barrier;hub.store.barrier=async()=>{throw Error('Fixture storage failure');};
 try{await assert.rejects(hub.rea.clearIntent(task),/Fixture storage failure/);assert.equal(task.toolDispatchIntent.id,'held-effect');}finally{hub.store.barrier=barrier;}
 await hub.rea.clearIntent(task);assert.equal(task.toolDispatchIntent,undefined);
});
test('cancel during catalog session cleanup prevents a new server launch',async t=>{
 const {hub,request}=fixture(t);const client=hub.rea.client,close=client.close.bind(client),connect=client.connect.bind(client);let release,held=true,starts=0;client.close=()=>{if(held){held=false;return new Promise(resolve=>{release=resolve;});}return close();};client.connect=async()=>{starts++;return connect();};
 const call=hub.rea.execute(request({operation:'catalog'}));hub.rea.cancel('t');release();await assert.rejects(call,/cancelled before startup/);assert.equal(starts,0);
});
test('REA transport transitions and disabled shutdown never dirty mission authority',async t=>{
 const {hub}=fixture(t);const service=new ReaService(hub),generation=hub.dirtyGeneration,image=JSON.stringify(hub.persistedImage());
 service.client.update('connecting');service.client.update('failed','Fixture transport error');await service.close();
 assert.equal(hub.dirtyGeneration,generation);assert.equal(JSON.stringify(hub.persistedImage()),image);assert.equal(hub.syncQueued,undefined);
});
test('investigation routing requires intent, not a REA name inside a path',()=>{
 const {isInvestigation}=require('../desktop/rea-service.cjs');assert.equal(isInvestigation('Investigate this with REA'),true);assert.equal(isInvestigation('REA: analyze this app'),true);assert.equal(isInvestigation('Explain architecture in C:/projects/rea-integration/src'),false);assert.equal(isInvestigation('Fix the REA source repository build'),false);
});

// Integration: a compact child result must remain readable without restoring write tools.
test('REA captain can page compact results while disabled REA cannot retain delivery tools',async t=>{
 const {hub,task}=fixture(t);task.captain=true;
 const input={dynamicTools:[{name:'sunny_delegate'},{name:'sunny_assignment_read'},{name:'sunny_deliver'},{name:'sunny_plan'}]};
 const enabled=await hub.rea.options(task,input);
 assert.deepEqual(enabled.dynamicTools.map(tool=>tool.name),['sunny_delegate','sunny_assignment_read','sunny_rea']);
 hub.rea.config.enabled=false;
 const disabled=await hub.rea.options(task,input);
 assert.deepEqual(disabled.dynamicTools.map(tool=>tool.name),['sunny_delegate','sunny_assignment_read']);
 assert.equal(disabled.sandbox,'read-only');assert.equal(disabled.approvalPolicy,'never');
 assert.equal(disabled.config.features.shell_tool,false);
 assert.deepEqual(input.dynamicTools.map(tool=>tool.name),['sunny_delegate','sunny_assignment_read','sunny_deliver','sunny_plan']);
});
