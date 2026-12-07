const test=require('node:test');const assert=require('node:assert/strict');
const {ComputerUse,validate,tool}=require('../desktop/computer-use.cjs');
function fixture(native=async()=>({windows:[]})){
 const task={id:'t',projectId:'p',crewId:'franky',threadId:'thread',turnId:'turn',executionId:'exec',status:'working',messages:[]};
 const hub={state:{tasks:[task],runs:[],approvals:[]},client:{connected:true,respond(){}},task:()=>task,taskProject:()=>({path:process.cwd()}),assertTaskExecutionAdmission(){},assertMissionSendAllowed(){},hasTaskRecoveryIntent:t=>Boolean(t.toolDispatchIntent),appendTaskMessage(t,m){t.messages.push(m);},bumpTask(){},changed(){},taskDurable:async()=>{},resolveApproval(a){hub.state.approvals=hub.state.approvals.filter(v=>v!==a);task.status='working';},persistedImage:()=>structuredClone(hub.state),persistenceSaved(){},persistenceFailed(){},retainTaskRecovery(t){t.status='unknown';},authorityQueue:{async run(reason,prepare){const transaction=prepare();transaction.validate();transaction.publish({});}}};
 const service=new ComputerUse(hub,{native,platform:'win32'});return {hub,task,service,request:(args,id='call')=>({tool:tool.name,threadId:'thread',turnId:'turn',callId:id,arguments:args})};
}
async function answer(f,decision='accept'){const id=[...f.service.pending.keys()][0];assert.ok(id);await f.service.respond({id,decision});}
test('strict schemas reject shell-like keys, control text, extra fields and invalid coordinates',()=>{
 for(const args of [{action:'exec',text:'cmd'},{action:'windows',text:'x'},{action:'type',observation:'a',text:'hello\n'},{action:'key',observation:'a',key:'Win+R'},{action:'click',observation:'a',x:NaN,y:1},{action:'scroll',observation:'a',amount:0}])assert.throws(()=>validate(args));
 assert.deepEqual(validate({action:'type',observation:'a',text:'literal $() {ENTER} café'}),{action:'type',observation:'a',text:'literal $() {ENTER} café'});
});
test('declined observation cannot call native adapter or persist screen content',async()=>{let calls=0;const f=fixture(async()=>{calls++;});const work=f.service.execute(f.request({action:'windows'}));assert.equal(calls,0);await answer(f,'decline');await assert.rejects(work,/declined/);assert.equal(calls,0);assert.equal(f.task.toolDispatchIntent,undefined);});
test('approved observation uses real dispatcher boundary; duplicate call ID cannot replay',async()=>{let calls=0;const f=fixture(async()=>{calls++;return {windows:[{windowId:'42'}]};});const p=f.request({action:'windows'}),work=f.service.execute(p);await answer(f);const result=await work;assert.equal(result.success,true);assert.equal(calls,1);assert.equal(f.task.toolDispatchIntent,undefined);await assert.rejects(f.service.execute(p),/already handled/);assert.equal(calls,1);});
test('managed, read-only investigation, reporter, foreign and stale turns cannot gain computer authority',async()=>{
 for(const patch of [{runId:'run'},{assignmentId:'a'},{external:true},{reaInvestigation:true},{crewId:'morgans'},{turnId:'new'},{status:'finished'}]){const f=fixture();Object.assign(f.task,patch);await assert.rejects(f.service.execute(f.request({action:'windows'})));assert.equal(f.service.pending.size,0);}
 const f=fixture();f.hub.state.tasks.push({...f.task,id:'duplicate'});await assert.rejects(f.service.execute(f.request({action:'windows'})));assert.equal(f.service.pending.size,0);
});
test('interrupt while approval waits prevents dispatch',async()=>{let calls=0;const f=fixture(async()=>{calls++;});const work=f.service.execute(f.request({action:'windows'}));f.service.cancel('t');await assert.rejects(work,/cancelled/);assert.equal(calls,0);assert.equal(f.service.pending.size,0);});
test('cancel during approval persistence cannot release native action',async()=>{let calls=0;const f=fixture(async()=>{calls++;});f.hub.taskDurable=async()=>f.service.cancel('t');const work=f.service.execute(f.request({action:'windows'}));await assert.rejects(answer(f),/cancelled/);await assert.rejects(work,/cancelled/);assert.equal(calls,0);});
test('native failure retains durable intent and blocks new dispatch',async()=>{const f=fixture(async()=>{throw Error('incomplete input');});const work=f.service.execute(f.request({action:'windows'}));await answer(f);await assert.rejects(work,/incomplete/);assert.equal(f.task.status,'unknown');assert.equal(f.task.toolDispatchIntent.server,'sunny-computer');await assert.rejects(f.service.execute(f.request({action:'windows'},'second')));});
test('capture returns pixels to provider but logs omit pixels and typed text; input token is single use',async()=>{
 const target={windowId:'42',processId:99,title:'Fixture',width:300,height:200};const calls=[];
 const f=fixture(async args=>{calls.push(args);return args.action==='observe'?{target,image:'ZmFrZQ=='}:{dispatched:true};});
 f.service.windows.set('42',{target,taskId:'t',turnId:'turn',time:Date.now()});
 const capture=f.service.execute(f.request({action:'observe',windowId:'42'}));await answer(f);const result=await capture,observation=JSON.parse(result.contentItems[0].text).observation;
 assert.equal(result.contentItems[1].type,'inputImage');assert.equal(result.contentItems[1].imageUrl,'data:image/png;base64,ZmFrZQ==');
 const action=f.service.execute(f.request({action:'type',windowId:'42',observation,text:'private sample'},'type'));await answer(f);await action;
 assert.deepEqual(calls[1].expected,target);assert.equal(calls[1].text,'private sample');assert.doesNotMatch(JSON.stringify(f.task),/private sample|ZmFrZQ/);
 await assert.rejects(f.service.execute(f.request({action:'type',observation,text:'again'},'replay')),/Observation/);
});
test('stale, foreign or out-of-window observation never reaches approval',async()=>{
 for(const item of [{time:0,taskId:'t',turnId:'turn',x:1},{time:Date.now(),taskId:'other',turnId:'turn',x:1},{time:Date.now(),taskId:'t',turnId:'turn',x:10}]){
  const f=fixture();f.service.observations.set('token',{...item,target:{windowId:'42',width:10,height:10}});await assert.rejects(f.service.execute(f.request({action:'click',observation:'token',x:item.x,y:1})));assert.equal(f.service.pending.size,0);
 }
});
test('task changes after accepting but before dispatch fail closed',async()=>{let calls=0;const f=fixture(async()=>{calls++;});let writes=0;f.hub.taskDurable=async()=>{if(++writes===2)f.task.turnId='replacement';};const work=f.service.execute(f.request({action:'windows'}));await answer(f);await assert.rejects(work,/current direct/);assert.equal(calls,0);assert.ok(f.task.toolDispatchIntent);});
test('only one pending computer action across all tasks',async()=>{const f=fixture();const first=f.service.execute(f.request({action:'windows'}));await assert.rejects(f.service.execute(f.request({action:'windows'},'second')),/Another computer/);await answer(f,'decline');await assert.rejects(first,/declined/);});
test('tool registration preserves existing dynamic tools and excludes managed sessions',()=>{const f=fixture();assert.deepEqual(f.service.options(f.task,{dynamicTools:[{name:'existing'}]}).dynamicTools.map(t=>t.name),['existing','sunny_computer']);assert.deepEqual(f.service.options({...f.task,runId:'managed'},{dynamicTools:[]}),{dynamicTools:[]});});

test('redundant window IDs must match the bound observation',async()=>{const f=fixture();f.service.observations.set('token',{target:{windowId:'42',width:10,height:10},taskId:'t',turnId:'turn',time:Date.now()});await assert.rejects(f.service.execute(f.request({action:'type',windowId:'99',observation:'token',text:'text'})),/differs/);assert.equal(f.service.pending.size,0);});

test('packaged native script resolves outside ASAR',()=>{const {nativeScriptPath}=require('../desktop/computer-native.cjs');assert.equal(nativeScriptPath('C:\\Sunny\\resources\\app.asar\\desktop'),'C:\\Sunny\\resources\\app.asar.unpacked\\desktop\\computer-native.ps1');});
