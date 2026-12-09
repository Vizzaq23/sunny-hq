const {test}=require('node:test');
const assert=require('node:assert/strict');
const {Hub}=require('../desktop/hub.cjs');
function fixture({reviewed=false,recovery=false}={}){
 const task={id:'t',projectId:'p',crewId:'franky',title:'Prior work',status:'finished',messages:[{id:'reply',role:'assistant',text:'Saved result'}],...(recovery?{toolDispatchIntent:{id:'unknown'}}:{})};
 const hub=Object.create(Hub.prototype);hub.state={tasks:[task],runs:[],missions:reviewed?[{attempts:[{taskIds:['t'],status:'finished'}]}]:[]};let calls=0;
 hub.start=async args=>{calls++;return args;};return {hub,get calls(){return calls;}};
}
test('backend handoff cannot bypass a reviewed mission attempt',async()=>{
 const f=fixture({reviewed:true});await assert.rejects(f.hub.handoff({taskId:'t',crewId:'robin',prompt:'Review'}),{code:'MISSION_REVIEW_LOCK'});assert.equal(f.calls,0);
});
test('backend handoff cannot launch new work from an unresolved tool effect',async()=>{
 const f=fixture({recovery:true});await assert.rejects(f.hub.handoff({taskId:'t',crewId:'robin',prompt:'Review'}),{code:'TASK_RECOVERY_REQUIRED'});assert.equal(f.calls,0);
});
test('finished standalone task still hands its result to another crew member',async t=>{
 const f=fixture();
 const fs=require('node:fs');
 f.hub.handoffDirectory=fs.mkdtempSync(require('node:path').join(require('node:os').tmpdir(),'sunny-handoff-'));
 t.after(()=>fs.rmSync(f.hub.handoffDirectory,{recursive:true,force:true}));
 const send=()=>f.hub.handoff({taskId:'t',crewId:'robin',prompt:'Review the result'});
 await send();
 f.hub.task('t').messages.length=0;
 const reply=await send();
 assert.equal(reply.projectId,'p');
 assert.equal(reply.crewId,'robin');
 assert.match(reply.prompt,/Saved result/);
 assert.match(reply.prompt,/Review the result/);
});

test('production assignment reads only its declared same-run dependencies', t => {
 const {dependencyReports,save}=require('../desktop/agent-handoffs.cjs');
 const fs=require('node:fs');
 const hub={handoffDirectory:fs.mkdtempSync(require('node:path').join(require('node:os').tmpdir(),'run-transfer-'))};
 t.after(()=>fs.rmSync(hub.handoffDirectory,{recursive:true,force:true}));
 const task={id:'source',projectId:'p',runId:'r',assignmentId:'build',workspaceId:'worker',crewId:'franky',turnId:'turn',status:'finished',messages:[{role:'assistant',text:'Widget implementation evidence'}]};
 hub.state={tasks:[task]};
 const run={id:'r',projectId:'p',assignments:[{id:'build',taskId:'source',workspaceId:'worker',state:'finished'}]};
 const assignment={dependencies:['build']};
 save(hub,task);
 task.messages=[];
 save(hub,task);
 assert.match(dependencyReports(hub,run,assignment),/Widget implementation evidence/);
 assert.equal(dependencyReports(hub,run,{dependencies:[]}), '');
 assert.equal(dependencyReports(hub,run,{...assignment,improvementTriggerId:'review'}),'');
 assert.throws(()=>dependencyReports(hub,{...run,id:'other'},assignment),/unavailable/);
});

test('long reports retain closing actions and short dependencies release unused space', t => {
 const {dependencyReports,attachment,save}=require('../desktop/agent-handoffs.cjs');
 const fs=require('node:fs');
 const hub={handoffDirectory:fs.mkdtempSync(require('node:path').join(require('node:os').tmpdir(),'report-budget-'))};
 t.after(()=>fs.rmSync(hub.handoffDirectory,{recursive:true,force:true}));
 const reports=['Result: migration staged\n'+'x'.repeat(20000)+'\nBlocker: missing fixture\nNext: restore fixture',
   'y'.repeat(12000)+'\nEvidence: compare expected.json','Short check passed'];
 const tasks=reports.map((text,i)=>({id:'task'+i,projectId:'p',runId:'r',assignmentId:'a'+i,workspaceId:'w'+i,crewId:'franky',turnId:'turn',status:'finished',messages:[{role:'assistant',text}]}));
 hub.state={tasks};
 const run={id:'r',projectId:'p',assignments:tasks.map(task=>({id:task.assignmentId,taskId:task.id,workspaceId:task.workspaceId,state:'finished'}))};
 for(const task of tasks) save(hub,task);
 const ids=tasks.map(task=>task.assignmentId);
 const delivered=dependencyReports(hub,run,{dependencies:ids});
 const details=['Blocker: missing fixture','Next: restore fixture','Evidence: compare expected.json'];
 t.diagnostic(`Delivered ${details.filter(detail=>delivered.includes(detail)).length}/3 details in ${delivered.length} characters`);
 for(const detail of details){
   assert.ok(delivered.includes(detail),'Missing '+detail);
 }
 assert.ok(delivered.includes(reports[1]));
 assert.ok(delivered.includes('Result: migration staged'));
 assert.ok(delivered.length<=32000);
 tasks[2].turnId='long-turn';
 tasks[2].messages[0].text='z'.repeat(15000)+'\nLast: reproduce crash';
 save(hub,tasks[2]);
 const crowded=dependencyReports(hub,run,{dependencies:ids});
 assert.ok(crowded.length<=32000);
 for(const detail of ['Next: restore fixture','Evidence: compare expected.json','Last: reproduce crash']) assert.ok(crowded.includes(detail));
 assert.ok(attachment(hub,tasks[0]).includes('Next: restore fixture'));
});
