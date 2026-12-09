const {receiptStore}=require('./helpers/receipt-store.cjs');
const {createHash}=require('node:crypto');
const {test}=require('node:test'),assert=require('node:assert/strict');
const {Hub}=require('../desktop/hub.cjs');
function setup(t){
 let saved={projects:[{id:'p',path:process.cwd(),name:'Report fixture'}]};
 const store=receiptStore({load:()=>structuredClone(saved),save:value=>{saved=structuredClone(value);},close(){}});
 const catalog={discoverProjects:()=>[],discoverTools:()=>[],discoverAutomations:()=>[]};
 let hub=new Hub({home:process.cwd(),store,catalog}),sequence=0;const calls=[];
 const connect=()=>{hub.client.connected=true;hub.state.codex.status='connected';hub.client.request=async(method,args)=>{calls.push({method,args});if(method==='thread/start')return {thread:{id:'thread-'+(++sequence)}};if(method==='turn/start')return {turn:{id:'turn-'+sequence}};return {};};};connect();
 t.after(()=>hub.close());return {get hub(){return hub;},store,calls,async ready(){const mission=await hub.createMission({projectId:'p',title:'Project report',objective:'Write a status report',acceptanceCriteria:['Facts match the source'],completionBoundary:'review'});const task=await hub.startMission({missionId:mission.id,revision:mission.revision,roleId:'researcher'});await hub.notification({method:'item/completed',params:{threadId:task.threadId,item:{id:'report',type:'agentMessage',text:'Report ready'}}});await hub.notification({method:'turn/completed',params:{threadId:task.threadId,turn:{id:task.turnId,status:'completed'}}});await hub.awaitMissionSync();return hub.missionBook.get(mission.id);},async restart(){await hub.close();hub=new Hub({home:process.cwd(),store,catalog});connect();}};
}
test('requested changes bind the reviewed attempt, survive restart and guide a distinct attempt',async t=>{
 const f=setup(t),mission=await f.ready(),revision=mission.revision,attemptId=mission.activeAttemptId;
 await f.hub.requestMissionChanges({missionId:mission.id,revision,note:'Include the blocked payment setup.'});
 assert.equal(mission.status,'BLOCKED');assert.equal(mission.reviewDecisions[0].attemptId,attemptId);assert.equal(mission.reviewDecisions[0].reviewedRevision,revision);
 await assert.rejects(f.hub.acceptMission({missionId:mission.id,revision,criteria:[true]}),/changed/);
 await f.restart();const restored=f.hub.missionBook.get(mission.id);assert.equal(restored.status,'BLOCKED');assert.equal(restored.reviewDecisions[0].note,'Include the blocked payment setup.');
 await f.hub.startMission({missionId:restored.id,revision:restored.revision,roleId:'researcher'});
 assert.notEqual(restored.activeAttemptId,attemptId);assert.equal(restored.reviewDecisions.length,1);assert.match(f.calls.findLast(call=>call.method==='turn/start').args.input[0].text,/Include the blocked payment setup/);
});
test('empty changes and unresolved side effects cannot create a review decision',async t=>{
 const f=setup(t),mission=await f.ready(),command={missionId:mission.id,revision:mission.revision,note:'Fix facts'};
 await assert.rejects(f.hub.requestMissionChanges({...command,note:' '}),/note|changes/i);
 for(const field of ['checkExecution','prPublication','mergeRequest']){const current=f.hub.missionBook.get(mission.id);current[field]=field==='checkExecution'?{id:'pending',script:'test',startedAt:1,attemptId:current.activeAttemptId}:{state:field==='mergeRequest'?'uncertain':'publishing'};await assert.rejects(f.hub.requestMissionChanges(command),/resolve|reconcile|pending/i);delete f.hub.missionBook.get(mission.id)[field];}
 assert.equal(f.hub.missionBook.get(mission.id).reviewDecisions,undefined);
});
test('review checkpoint failure rolls back status and decision without launching work',async t=>{
 const f=setup(t),mission=await f.ready(),original=f.store.save,calls=f.calls.length;f.store.save=()=>{throw Error('Disk full');};
 await assert.rejects(f.hub.requestMissionChanges({missionId:mission.id,revision:mission.revision,note:'Fix facts'}),/Disk full/);
 assert.equal(f.hub.missionBook.get(mission.id).status,'WAITING_FOR_REVIEW');assert.equal(f.hub.missionBook.get(mission.id).reviewDecisions,undefined);assert.equal(f.calls.length,calls);f.store.save=original;
});
test('acceptance records the captain decision only after criteria, and persists after restart',async t=>{
 const f=setup(t),mission=await f.ready();
 let current=f.hub.missionBook.get(mission.id);const task=f.hub.state.tasks.find(t=>current.taskIds.includes(t.id)),message=task.messages.findLast(m=>m.role==='assistant');current=await f.hub.selectMissionResult({missionId:current.id,revision:current.revision,ref:{kind:'reply',taskId:task.id,messageId:message.id,sha256:createHash('sha256').update(message.text).digest('hex')}});await assert.rejects(f.hub.acceptMission({missionId:current.id,revision:current.revision,resultId:current.selectedResult.id,resultSha256:current.selectedResult.ref.sha256,criteria:[false]}),/criteria/);await f.hub.acceptMission({missionId:current.id,revision:current.revision,resultId:current.selectedResult.id,resultSha256:current.selectedResult.ref.sha256,criteria:[true]});
 await f.restart();const restored=f.hub.missionBook.get(mission.id);assert.equal(restored.status,'COMPLETE');assert.equal(restored.reviewDecisions.at(-1).decision,'accepted');assert.equal(restored.reviewDecisions.at(-1).actor,'captain');assert.equal(restored.acceptance.attemptId,restored.activeAttemptId);
});

test('Robin retains a corrected project decision and Luffy quotes the accepted version on a later job',async t=>{
 const f=setup(t),mission=await f.ready(),task=f.hub.state.tasks.find(t=>mission.taskIds.includes(t.id));
 const message=task.messages.findLast(m=>m.role==='assistant');
 const selected=await f.hub.selectMissionResult({missionId:mission.id,revision:mission.revision,
  ref:{kind:'reply',taskId:task.id,messageId:message.id,sha256:createHash('sha256').update(message.text).digest('hex')}});
 const accept={missionId:mission.id,revision:selected.revision,resultId:selected.selectedResult.id,
  resultSha256:selected.selectedResult.ref.sha256,criteria:[true]};
 const decision={text:'Keep crew activity below the Sunny',reason:'The ship stays visible'};
 await assert.rejects(f.hub.acceptMission({...accept,projectDecision:{...decision,reason:''}}),/reason/);
 await assert.rejects(f.hub.acceptMission({...accept,criteria:[false],projectDecision:decision}),/criteria/);
 const accepted=await f.hub.acceptMission({...accept,projectDecision:decision});
 await f.restart();
 const service=require('../desktop/project-decisions.cjs');
 const current=f.hub.missionBook.get(mission.id);
 assert.equal(current.acceptance.projectDecision.version,1);
 const identity={projectId:'p',missionId:current.id,revision:current.revision,acceptanceId:accepted.acceptance.id,
  resultId:accepted.acceptance.resultId,resultSha256:accepted.acceptance.resultSha256};
 const change={...identity,expectedVersion:1,replacement:{...decision,text:'Show active crew jobs below the ship'}};
 const correct=args=>f.hub.missionMutation(book=>service.correct(book,f.hub.state,args));
 await assert.rejects(correct({...change,projectId:'other'}));
 await correct(change);
 await assert.rejects(correct(change),/changed/i);
 await f.restart();
 assert.equal(service.recall(f.hub.state,'other','crew jobs'),'');
 assert.equal(service.recall(f.hub.state,'p','banana muffins'),'');
 await f.hub.start({projectId:'p',crewId:'luffy',prompt:'Update the crew jobs panel'});
 const input=f.calls.findLast(c=>c.method==='turn/start').args.input[0].text;
 assert.ok(input.includes(change.replacement.text));
 assert.ok(input.includes(accepted.acceptance.id));
 assert.ok(input.includes('"version":2'));
 const chats=[];
 const {LocalCrew}=require('../desktop/local-crew.cjs');
 const local=new LocalCrew(f.hub,{request:async(route,body)=>{
  if(route==='tags')return {models:[{name:'fixture:local',size:100,details:{format:'gguf'}}]};
  if(route==='show')return {details:{format:'gguf'}};
  chats.push(body.messages);return {done:true,message:{role:'assistant',content:'Updated crew layout proposal.'}};
 }});
 await local.configure({crewId:'luffy',model:'fixture:local',skills:['review']});
 await local.ask({crewId:'luffy',projectId:'p',prompt:'Update the crew jobs panel'});
 await local.contribute('luffy','p','Plan the crew jobs panel',new AbortController().signal);
 assert.equal(chats.length,2);
 for(const chat of chats)assert.ok(chat.findLast(m=>m.role==='user').content.includes(accepted.acceptance.id));
 await correct({...identity,expectedVersion:2,revision:f.hub.missionBook.get(mission.id).revision,replacement:null});
 assert.equal(service.recall(f.hub.state,'p','crew jobs'),'');
});
