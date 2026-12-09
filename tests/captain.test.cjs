const {receiptStore}=require('./helpers/receipt-store.cjs');
const {test}=require('node:test');const assert=require('node:assert/strict');const {Hub}=require('../desktop/hub.cjs');
function setup(t){const hub=new Hub({home:process.cwd(),store:receiptStore({load:()=>({}),save:()=>{},close:()=>{}}),catalog:{discoverProjects:()=>[{id:'p',name:'Fixture',path:process.cwd()}],discoverTools:()=>[],discoverAutomations:()=>[]}});hub.handoffDirectory=require('node:fs').mkdtempSync(require('node:path').join(require('node:os').tmpdir(),'sunny-crew-fixture-'));
 t.after(()=>require('node:fs').rmSync(hub.handoffDirectory,{recursive:true,force:true}));
 t.after(()=>hub.close());hub.client.connected=true;hub.state.codex.status='connected';let seq=0;const calls=[];hub.client.request=async(method,params)=>{calls.push({method,params});if(method==='config/read')return {config:{}};if(method==='thread/start')return {thread:{id:'thread-'+(++seq)}};if(method==='turn/start')return {turn:{id:'turn-'+seq}};if(method==='turn/interrupt')return {};throw Error('Unexpected '+method);};hub.client.respond=()=>{};return {hub,calls};}
async function captain(hub){return hub.start({projectId:'p',crewId:'luffy',prompt:'Build a fictional test widget and have the crew verify it.'});}
const args={crewId:'franky',objective:'Build the fictional widget',title:'Build widget'};
function request(p,callId='call-1',arguments_=args){return {id:11,method:'item/tool/call',params:{threadId:p.threadId,turnId:p.turnId,callId,tool:'sunny_delegate',arguments:arguments_}};}
const flush=()=>new Promise(r=>setImmediate(r));
function supervisedInput(parent,id='bound'){return {runId:id,projectId:'p',parentTaskId:parent.id,expectedRevision:0,objective:'Read local fixture',criteria:[{id:'c',text:'Preserve fixture'}],grant:{id:'g',createdBy:'captain',scope:{projectId:'p',objective:'Read local fixture',activities:['read']},maxWorkers:3,maxInitialAssignments:16,maxLaunches:32,maxRepairs:3,workerMs:900000,activeMs:3600000,tokenLimit:100000,improvementMs:0,improvementTokens:0}};}
test('binding during asynchronous selected-skill preparation prevents any worker provider start',async t=>{const {hub,calls}=setup(t),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),root=fs.mkdtempSync(path.join(os.tmpdir(),'bound-skill-'));t.after(()=>fs.rmSync(root,{recursive:true,force:true}));const file=path.join(root,'SKILL.md');fs.writeFileSync(file,'---\nname: ecc-market-research\n---\nOffline fixture research');hub.state.projects[0].path=root;hub.home=root;const original=hub.client.request;let parent,armed=false;hub.client.request=async(method,params)=>{if(method!=='skills/list')return original(method,params);if(armed){armed=false;await hub.createRun(supervisedInput(parent));}return {data:[{cwd:root,skills:[{name:'ecc-market-research',path:file,enabled:true}]}]};};const [skill]=await require('../desktop/skill-catalog.cjs').catalogForProject(hub.client,root,root);parent=await hub.start({projectId:'p',crewId:'luffy',prompt:'Compare fixture',selectedSkills:[{id:skill.id,revision:skill.revision}]});armed=true;const before=calls.filter(c=>['thread/start','turn/start'].includes(c.method)).length;await assert.rejects(hub.start({projectId:'p',crewId:'robin',prompt:'Compare local fixture'},{parentTaskId:parent.id}),/disabled|supervised/);assert.equal(calls.filter(c=>['thread/start','turn/start'].includes(c.method)).length,before);});
test('existing legacy child cannot send another turn after its parent binds a run',async t=>{const {hub,calls}=setup(t),parent=await captain(hub),child=await hub.start({projectId:'p',crewId:'franky',prompt:'Fixture legacy work'},{parentTaskId:parent.id});await complete(hub,child);await hub.createRun(supervisedInput(parent));const before=calls.filter(c=>c.method==='turn/start').length;await assert.rejects(hub.send(child.id,'More work'),/disabled|supervised/);assert.equal(calls.filter(c=>c.method==='turn/start').length,before);assert.equal(child.runId,undefined);});
test('run-bound paused read-only parent cannot dispatch a legacy specialist through actual request',async t=>{const {hub,calls}=setup(t),parent=await captain(hub);await hub.createRun(supervisedInput(parent));await hub.controlRun({runId:'bound',projectId:'p',expectedRevision:0,control:'pause'});const before=calls.filter(c=>['thread/start','turn/start'].includes(c.method)).length,pending=hub.request(request(parent));await flush();const child=hub.state.tasks.find(task=>task.parentTaskId===parent.id);if(child?.status==='working')await complete(hub,child);const result=await pending;assert.equal(result.success,false);assert.equal(calls.filter(c=>['thread/start','turn/start'].includes(c.method)).length,before);assert.equal(parent.runId,undefined);});
test('a run binding created after worker thread preparation blocks the first provider turn',async t=>{const {hub,calls}=setup(t),parent=await captain(hub),original=hub.client.request;let bound=false;hub.client.request=async(method,params)=>{const result=await original(method,params);if(method==='thread/start'&&!bound){bound=true;await hub.createRun(supervisedInput(parent));}return result;};const before=calls.filter(c=>c.method==='turn/start').length,pending=hub.request(request(parent));await flush();await flush();const child=hub.state.tasks.find(task=>task.parentTaskId===parent.id);if(child?.status==='working')await complete(hub,child);const result=await pending;assert.equal(result.success,false);assert.equal(calls.filter(c=>c.method==='turn/start').length,before);});
test('Hub resident launch inherits selected skills and retains launch binding history',async t=>{
 const {hub,calls}=setup(t),fs=require('node:fs'),os=require('node:os'),path=require('node:path');const root=fs.mkdtempSync(path.join(os.tmpdir(),'resident-skills-'));t.after(()=>fs.rmSync(root,{recursive:true,force:true}));const file=path.join(root,'SKILL.md');fs.writeFileSync(file,'---\nname: ecc-market-research\n---\nFixture research');hub.state.projects[0].path=root;hub.home=root;
 const original=hub.client.request;hub.client.request=async(method,params)=>method==='skills/list'?{data:[{cwd:root,skills:[{name:'ecc-market-research',path:file,enabled:true}]}]}:original(method,params);
 const [skill]=await require('../desktop/skill-catalog.cjs').catalogForProject(hub.client,root,root);const parent=await hub.start({projectId:'p',crewId:'luffy',prompt:'Research market',selectedSkills:[{id:skill.id,revision:skill.revision}]});hub.state.world.residents.find(r=>r.id==='vivi').recruited=true;
 const child=await hub.start({projectId:'p',crewId:'vivi',prompt:'Compare customers'},{parentTaskId:parent.id});assert.deepEqual(child.selectedSkills.map(s=>s.id),['ecc-market-research']);assert.equal(child.crewBinding.roleId,'product-researcher');assert.equal(calls.filter(c=>c.method==='turn/start').at(-1).params.input[1].name,'ecc-market-research');
 await complete(hub,child);hub.state.world.residents.find(r=>r.id==='vivi').role='All execution tools';assert.equal(child.crewBinding.roleId,'product-researcher');await assert.rejects(hub.start({projectId:'p',crewId:'vivi',prompt:'Deploy',selectedSkills:[{id:'deploy-with-vercel',revision:skill.revision}]}),/unavailable|fit/i);
 await assert.rejects(hub.start({projectId:'p',crewId:'ace',prompt:'Experiment'}),/recruit/i);await assert.rejects(hub.start({projectId:'p',crewId:'morgans',prompt:'Write files'}),/report/i);
});
test('Hub rechecks recruited role revision after asynchronous launch preparation',async t=>{const {hub,calls}=setup(t);const resident=hub.state.world.residents.find(r=>r.id==='law');resident.recruited=true;hub.ensure=async()=>{resident.role='Changed during preparation';};await assert.rejects(hub.start({projectId:'p',crewId:'law',prompt:'Inspect fixture'}),/changed|revision/i);assert.equal(calls.some(c=>c.method==='thread/start'),false);});
test('resident recruitment loss after thread preparation prevents the first worker turn',async t=>{const {hub,calls}=setup(t),resident=hub.state.world.residents.find(r=>r.id==='ace');resident.recruited=true;const original=hub.client.request;hub.client.request=async(method,params)=>{const result=await original(method,params);if(method==='thread/start')resident.recruited=false;return result;};await assert.rejects(hub.start({projectId:'p',crewId:'ace',prompt:'Experiment'}),/recruit/i);assert.equal(calls.some(c=>c.method==='turn/start'),false);});
async function complete(hub,child,status='completed'){await hub.notification({method:'item/completed',params:{threadId:child.threadId,item:{id:'answer-'+child.id,type:'agentMessage',text:'Fixture implemented and checked.'}}});await hub.notification({method:'turn/completed',params:{threadId:child.threadId,turn:{id:child.turnId,status}}});}
test('actual captain dispatch returns compact evidence and reads the bound remainder without starting work',async t=>{
 const {hub,calls}=setup(t),p=await captain(hub),pending=hub.request(request(p));await flush();
 const child=hub.state.tasks.find(task=>task.parentTaskId===p.id),text='Outcome: changes prepared.\n'+'x'.repeat(17000)+'\nBLOCKER: tests failed';
 await hub.notification({method:'item/completed',params:{threadId:child.threadId,item:{id:'long-answer',type:'agentMessage',text}}});
 await hub.notification({method:'turn/completed',params:{threadId:child.threadId,turn:{id:child.turnId,status:'completed'}}});
 const result=JSON.parse((await pending).contentItems[0].text);assert.equal(result.result.length,4000);assert.equal(result.resultDetails.totalCharacters,text.length);
 const starts=calls.filter(call=>call.method==='turn/start').length;
 let offset=result.resultDetails.next.arguments.offset,reconstructed=result.result;
 while(offset!==null){const page=await hub.request({id:12,method:'item/tool/call',params:{threadId:p.threadId,turnId:p.turnId,tool:'sunny_assignment_read',arguments:{taskId:child.id,offset}}});assert.equal(page.success,true);const data=JSON.parse(page.contentItems[0].text);reconstructed+=data.result;offset=data.nextOffset;}
 assert.equal(reconstructed,text);assert.equal(calls.filter(call=>call.method==='turn/start').length,starts);
});
test('idle version 3 captain gets paging tools only on explicit next message',async t=>{
 const {hub,calls}=setup(t),p=await captain(hub);p.captainVersion=3;p.status='finished';const previous=p.threadId;
 await hub.send(p.id,'Continue with the next bounded assignment');assert.notEqual(p.threadId,previous);assert.equal(p.captainVersion,4);
 assert.ok(calls.filter(call=>call.method==='thread/start').at(-1).params.dynamicTools.some(tool=>tool.name==='sunny_assignment_read'));
});
test('Luffy has a real delegation tool and no project writer lock',async t=>{const {hub,calls}=setup(t);const p=await captain(hub);const start=calls.find(c=>c.method==='thread/start').params;assert.equal(start.sandbox,'read-only');assert.equal(start.dynamicTools[0].name,'sunny_delegate');assert.equal(p.captain,true);assert.equal(hub.gate.active.size,0);});
test('delegation creates a linked specialist, waits for actual output and returns it to Luffy',async t=>{const {hub}=setup(t);const p=await captain(hub);let result;hub.client.respond=(_,r)=>result=r;const pending=hub.request(request(p));await flush();const child=hub.state.tasks.find(x=>x.parentTaskId===p.id);assert.ok(child);assert.equal(child.crewId,'franky');assert.equal(child.projectId,p.projectId);assert.equal(hub.gate.active.has(child.id),true);assert.equal(result,undefined);await complete(hub,child);await pending;assert.equal(result.success,true);assert.match(result.contentItems[0].text,/Fixture implemented/);assert.match(p.messages.at(-1).text,/franky/);});
test('repeated tool call IDs cannot launch duplicate specialists',async t=>{const {hub}=setup(t);const p=await captain(hub);const one=hub.request(request(p));const two=hub.request(request(p));await flush();assert.equal(hub.state.tasks.filter(x=>x.parentTaskId===p.id).length,1);await complete(hub,hub.state.tasks.find(x=>x.parentTaskId===p.id));await Promise.all([one,two]);await hub.request(request(p));assert.equal(hub.state.tasks.length,2);});
test('invalid role and stale turn calls never launch work',async t=>{const {hub}=setup(t);const p=await captain(hub);let result;hub.client.respond=(_,r)=>result=r;await hub.request(request(p,'bad',{...args,crewId:'luffy'}));assert.equal(result.success,false);await hub.request({...request(p,'stale'),params:{...request(p).params,turnId:'old'}});assert.equal(result.success,false);assert.equal(hub.state.tasks.length,1);});
test('concurrent delegation is rejected and existing writer locks are preserved',async t=>{const {hub}=setup(t);const p=await captain(hub);const one=hub.request(request(p));await flush();let result;hub.client.respond=(_,r)=>result=r;await hub.request(request(p,'call-2',{...args,crewId:'usopp'}));assert.equal(result.success,false);assert.equal(hub.state.tasks.length,2);await complete(hub,hub.state.tasks.find(x=>x.parentTaskId===p.id));await one;});
test('Stop crew interrupts the active specialist and Luffy',async t=>{const {hub,calls}=setup(t);const p=await captain(hub);const pending=hub.request(request(p));await flush();const child=hub.state.tasks.find(x=>x.parentTaskId===p.id);await hub.interrupt(p.id);await pending;assert.equal(child.status,'interrupted');assert.equal(p.status,'interrupted');assert.equal(calls.filter(c=>c.method==='turn/interrupt').length,2);assert.equal(hub.gate.active.size,0);});
test('failed specialist output is not reported as successful work',async t=>{const {hub}=setup(t);const p=await captain(hub);let result;hub.client.respond=(_,r)=>result=r;const pending=hub.request(request(p));await flush();await complete(hub,hub.state.tasks.find(x=>x.parentTaskId===p.id),'failed');await pending;assert.equal(result.success,false);assert.match(result.contentItems[0].text,/failed/);});
test('specialists cannot recursively invoke captain delegation',async t=>{const {hub}=setup(t);const p=await hub.start({projectId:'p',crewId:'robin',prompt:'Research fixture'});let result;hub.client.respond=(_,r)=>result=r;await hub.request(request(p));assert.equal(result.success,false);assert.equal(hub.state.tasks.length,1);});
test('six assignments bound a captain turn and failed calls do not restart work',async t=>{const {hub}=setup(t);const p=await captain(hub);for(let i=0;i<6;i++){const pending=hub.request(request(p,'call-'+i));await flush();await complete(hub,hub.state.tasks.find(x=>x.parentTaskId===p.id&&x.status==='working'));await pending;}const result=await hub.request(request(p,'seventh'));assert.equal(result.success,false);assert.match(result.contentItems[0].text,/Six assignments/);assert.equal(hub.state.tasks.length,7);});
test('a saved uncertain child blocks new delegation after restart',async t=>{const {hub}=setup(t);const p=await captain(hub);hub.state.tasks.push({id:'old',crewId:'franky',parentTaskId:p.id,projectId:'p',status:'unknown',messages:[]});const result=await hub.request(request(p));assert.equal(result.success,false);assert.match(result.contentItems[0].text,/uncertain/);assert.equal(hub.state.tasks.length,2);});
test('disconnect resolves pending tool work as uncertain without retry',async t=>{const {hub}=setup(t);const p=await captain(hub);const pending=hub.request(request(p));await flush();hub.client.emit('disconnected','Test disconnect');const result=await pending;assert.equal(result.success,false);assert.match(result.contentItems[0].text,/unknown/);assert.equal(hub.state.tasks.filter(t=>t.status==='unknown').length,2);assert.equal(hub.captain.pending.size,0);});
test('legacy Luffy conversations gain tools while preserving their visible history',async t=>{const {hub,calls}=setup(t);const old={id:'legacy',threadId:'legacy-thread',projectId:'p',crewId:'luffy',status:'finished',messages:[{id:'old',role:'user',text:'Earlier fictional context',time:1}]};hub.state.tasks.push(old);await hub.send(old.id,'Please delegate the next step');assert.equal(old.captain,true);assert.equal(old.previousThreadId,'legacy-thread');assert.equal(old.messages[0].text,'Earlier fictional context');assert.ok(calls.find(c=>c.method==='thread/start').params.dynamicTools);assert.equal(hub.gate.active.size,0);});
test('another project writer prevents delegation without starting a child',async t=>{const {hub}=setup(t);const p=await captain(hub);hub.gate.acquire('other',process.cwd());const result=await hub.request(request(p));assert.equal(result.success,false);assert.equal(hub.state.tasks.length,1);assert.equal(hub.gate.active.has('other'),true);});
test('old completion notifications cannot finish a newer assignment',async t=>{const {hub}=setup(t);const p=await captain(hub);const pending=hub.request(request(p));await flush();const child=hub.state.tasks.find(x=>x.parentTaskId===p.id);await hub.notification({method:'turn/completed',params:{threadId:child.threadId,turn:{id:'old-turn',status:'completed'}}});assert.equal(child.status,'working');assert.equal(hub.captain.pending.size,1);await complete(hub,child);await pending;});
test('unrelated uncertain work in the same checkout prevents delegation',async t=>{const {hub}=setup(t);const p=await captain(hub);hub.state.tasks.push({id:'unrelated-old',crewId:'usopp',projectId:'p',status:'unknown',messages:[]});const result=await hub.request(request(p));assert.equal(result.success,false);assert.equal(hub.state.tasks.length,2);});
test('reconciliation returns the actual final reply when its notification was missed',async t=>{const {hub}=setup(t);const p=await captain(hub);const pending=hub.request(request(p));await flush();const child=hub.state.tasks.find(x=>x.parentTaskId===p.id);child.status='unknown';hub.client.request=async()=>({thread:{status:{type:'idle'},turns:[{id:child.turnId,status:'completed',items:[{id:'recovered-answer',type:'agentMessage',text:'Recovered verified fixture result.'}]}]}});assert.equal(await hub.reconcile(child),false);const result=await pending;assert.equal(result.success,true);assert.match(result.contentItems[0].text,/Recovered verified fixture result/);});
test('Luffy’s chosen model and reasoning reach the specialist and survive a follow-up',async t=>{const {hub,calls}=setup(t);hub.state.models=[{model:'quick',isDefault:true,supportedReasoningEfforts:[{reasoningEffort:'low'}]},{model:'capable',supportedReasoningEfforts:[{reasoningEffort:'high'}]}];const p=await captain(hub);const pending=hub.request(request(p,'choice',{...args,model:'capable',effort:'high',selectionReason:'Complex fixture requires careful verification.'}));await flush();const child=hub.state.tasks.find(x=>x.parentTaskId===p.id);assert.equal(child.model,'capable');assert.equal(child.effort,'high');assert.match(child.selectionReason,/Complex fixture/);assert.equal(calls.filter(c=>c.method==='thread/start').at(-1).params.model,'capable');assert.equal(calls.filter(c=>c.method==='turn/start').at(-1).params.effort,'high');await complete(hub,child);await pending;await hub.send(child.id,'Check once more');assert.equal(calls.filter(c=>c.method==='turn/start').at(-1).params.effort,'high');});
test('unsupported routing choices never create an assignment',async t=>{const {hub}=setup(t);hub.state.models=[{model:'quick',isDefault:true,supportedReasoningEfforts:[{reasoningEffort:'low'}]}];const p=await captain(hub);const result=await hub.request(request(p,'choice',{...args,model:'quick',effort:'ultra'}));assert.equal(result.success,false);assert.equal(hub.state.tasks.length,1);});
test('cumulative provider token notifications replace rather than double count',async t=>{const {hub}=setup(t);const p=await captain(hub);const event={method:'thread/tokenUsage/updated',params:{threadId:p.threadId,tokenUsage:{total:{totalTokens:123,inputTokens:100,outputTokens:23}}}};await hub.notification(event);await hub.notification(event);assert.equal(p.tokenUsage.total.totalTokens,123);});
test('existing 0.5 captain sessions migrate to the model selection tool schema',async t=>{const {hub,calls}=setup(t);const p=await captain(hub);p.status='finished';p.captainVersion=undefined;const old=p.threadId;await hub.send(p.id,'Choose an efficient model');assert.notEqual(p.threadId,old);assert.equal(p.captainVersion,4);assert.ok(calls.filter(c=>c.method==='thread/start').at(-1).params.dynamicTools[0].inputSchema.properties.effort);});

test('coordinated mission dispatch enforces and records planner worker validator reviewer sequence',async t=>{
 const {hub}=setup(t);const mission=await hub.createMission({projectId:'p',title:'Staged fixture',objective:'Build fixture',acceptanceCriteria:['Verified fixture']});
 const parent=await hub.startMission({missionId:mission.id,revision:mission.revision,roleId:'coordinator'});
 const bad=await hub.request(request(parent,'skip-planner'));assert.equal(bad.success,false);assert.equal(hub.state.tasks.length,1);
 for(const [index,crewId] of ['nami','franky','usopp','zoro'].entries()){
  const pending=hub.request(request(parent,'stage-'+index,{...args,crewId}));await flush();
  const child=hub.state.tasks.find(x=>x.parentTaskId===parent.id&&x.status==='working');assert.equal(child?.crewId,crewId);
  await complete(hub,child);const response=await pending;assert.equal(response.success,true);
  assert.equal(mission.attempts[0].workflow.stages[index].status,'complete');
 }
 await complete(hub,parent);assert.equal(mission.status,'WAITING_FOR_REVIEW');assert.equal(mission.attempts[0].workflow.complete,true);
 const reply=parent.messages.find(m=>m.role==='assistant');await hub.selectMissionResult({missionId:mission.id,revision:mission.revision,ref:{kind:'reply',taskId:parent.id,messageId:reply.id,sha256:require('node:crypto').createHash('sha256').update(reply.text,'utf8').digest('hex')}});
 await hub.acceptMission({missionId:mission.id,revision:mission.revision,resultId:mission.selectedResult.id,resultSha256:mission.selectedResult.ref.sha256,criteria:[true]});assert.equal(mission.status,'COMPLETE');
});

test('coordinator ending without required stages fails instead of exposing captain acceptance',async t=>{
 const {hub}=setup(t);const mission=await hub.createMission({projectId:'p',title:'Early fixture',objective:'Build fixture',acceptanceCriteria:['Verified fixture']});
 const parent=await hub.startMission({missionId:mission.id,revision:mission.revision,roleId:'coordinator'});await complete(hub,parent);
 assert.equal(mission.status,'FAILED');assert.match(mission.attempts[0].error,/plan stage/);
 await assert.rejects(hub.acceptMission({missionId:mission.id,revision:mission.revision,criteria:[true]}),/not ready/i);
});

test('mission specialists receive their own role and ID without coordinator instructions',async t=>{const {hub,calls}=setup(t);const mission=await hub.createMission({projectId:'p',title:'Scoped plan',objective:'Build only the fixture',acceptanceCriteria:['Tests unchanged']});const parent=await hub.startMission({missionId:mission.id,revision:mission.revision,roleId:'coordinator'});const pending=hub.request(request(parent,'plan',{crewId:'nami',title:'Plan fixture',objective:'Return a short plan only'}));await flush();const child=hub.state.tasks.find(t=>t.parentTaskId===parent.id);const prompt=calls.filter(c=>c.method==='turn/start').at(-1).params.input[0].text;assert.match(prompt,/Assigned role: planner/);assert.ok(prompt.includes('Sunny task ID: '+child.id));assert.match(prompt,/Tests unchanged/);assert.doesNotMatch(prompt,/Use sunny_delegate for four required sequential stages/);await complete(hub,child);await pending;});

test('long mission delegation preserves objective, role and every acceptance criterion',async t=>{
 const {hub,calls}=setup(t);
 const objective='OBJECTIVE_START: preserve source files. '+ 'Detailed scope. '.repeat(900)+' OBJECTIVE_END';
 const acceptanceCriteria=Array.from({length:20},(_,i)=>'Criterion '+i+': '+ 'Check fixture. '.repeat(100));
 const mission=await hub.createMission({projectId:'p',title:'Long bounded plan',objective,acceptanceCriteria});
 const parent=await hub.startMission({missionId:mission.id,revision:mission.revision,roleId:'coordinator'});
 const pending=hub.request(request(parent,'long-plan',{crewId:'nami',title:'Plan scope',objective:'Return a bounded plan; do not edit files.'}));
 await flush();
 const child=hub.state.tasks.find(task=>task.parentTaskId===parent.id);
 const prompt=calls.filter(c=>c.method==='turn/start').at(-1).params.input[0].text;
 await complete(hub,child);await pending;
 assert.ok(prompt.includes(objective));
 for(const criterion of mission.acceptanceCriteria)assert.ok(prompt.includes(criterion));
 assert.match(prompt,/Assigned role: planner/);
 assert.ok(prompt.includes('Sunny mission '+mission.id+', project p.'));
 assert.match(prompt,/Your assignment:\nReturn a bounded plan; do not edit files\./);
 assert.ok(prompt.length<100000);
});

test('oversized mission delegation rejects visibly without sending a truncated provider prompt',async t=>{
 const {hub,calls}=setup(t);
 const mission=await hub.createMission({projectId:'p',title:'Large scope',objective:'Scope. '.repeat(12500),acceptanceCriteria:['Preserve all constraints']});
 const parent=await hub.startMission({missionId:mission.id,revision:mission.revision,roleId:'coordinator'});
 const before=calls.filter(c=>c.method==='turn/start').length;
 const result=await hub.request(request(parent,'oversized',{crewId:'nami',title:'Plan scope',objective:'Assignment. '.repeat(1000)}));
 assert.equal(result.success,false);assert.match(result.contentItems[0].text,/too long/i);
 assert.equal(calls.filter(c=>c.method==='turn/start').length,before);
 assert.equal(hub.state.tasks.filter(task=>task.parentTaskId===parent.id).length,0);
 assert.equal(hub.captain.pending.size,0);assert.equal(hub.gate.active.size,0);
});
test('parent Stop during final workspace await prevents actual worker thread start',async t=>{const {hub,calls}=setup(t),parent=await captain(hub);let verifications=0;hub.assertExecutionProject=async()=>{if(++verifications===2)parent.status='interrupted';};const before=calls.filter(c=>c.method==='thread/start').length;await assert.rejects(hub.start({projectId:'p',crewId:'franky',prompt:'Bounded fixture'},{parentTaskId:parent.id,resolvedSkills:[]}),/stopped/);assert.equal(calls.filter(c=>c.method==='thread/start').length,before);});
test('parent turn change after durable dispatch prevents actual first worker turn',async t=>{const {hub,calls}=setup(t),parent=await captain(hub),prepare=hub.prepareDispatch.bind(hub);hub.prepareDispatch=async(...args)=>{const result=await prepare(...args);parent.turnId='new-turn';return result;};const before=calls.filter(c=>c.method==='turn/start').length;await assert.rejects(hub.start({projectId:'p',crewId:'franky',prompt:'Bounded fixture'},{parentTaskId:parent.id,resolvedSkills:[]}),/stopped/);assert.equal(calls.filter(c=>c.method==='turn/start').length,before);});
test('ambiguous actual worker thread submission retains unknown task and checkout reservation',async t=>{const {hub}=setup(t),parent=await captain(hub),request=hub.client.request;hub.client.request=async(method,params)=>{if(method==='thread/start')throw Error('offline lost submission response');return request(method,params);};await assert.rejects(hub.start({projectId:'p',crewId:'franky',prompt:'Bounded fixture'},{parentTaskId:parent.id,resolvedSkills:[]}),/lost submission/);const worker=hub.state.tasks.find(t=>t.parentTaskId===parent.id);assert.equal(worker.status,'unknown');assert.equal(hub.gate.active.has(worker.id),true);});

test('next specialist receives the same-turn report from disk after source chat changes', async t => {
 const {hub,calls}=setup(t);
 const fs=require('node:fs');
 const parent=await captain(hub);
 const first=hub.request(request(parent));
 await flush();
 const author=hub.state.tasks.find(task=>task.parentTaskId===parent.id);
 await complete(hub,author);
 await first;
 const files=fs.readdirSync(hub.handoffDirectory);
 assert.equal(files.length,1);
 assert.match(files[0],/\.md$/);
 author.messages.findLast(message=>message.role==='assistant').text='Changed chat only';
 author.turnId='later-unrelated-turn';
 const second=hub.request(request(parent,'second',{...args,crewId:'usopp',objective:'Verify the widget'}));
 await flush();
 const receiver=hub.state.tasks.find(task=>task.crewId==='usopp');
 const input=calls.filter(call=>call.method==='turn/start').at(-1).params.input[0].text;
 assert.ok(input.includes(files[0]));
 assert.match(input,/Fixture implemented and checked/);
 assert.doesNotMatch(input,/Changed chat only/);
 await complete(hub,receiver);
 await second;
});
