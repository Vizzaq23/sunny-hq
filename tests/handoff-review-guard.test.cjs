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
