const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {Hub}=require('../desktop/hub.cjs');const {receiptStore}=require('./helpers/receipt-store.cjs');
test('normal Hub tool request and approval persist exact computer dispatch and return provider response',async t=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'sunny-computer-hub-'));let saved;
 const store=receiptStore({load:()=>({}),save:value=>{saved=structuredClone(value);},close(){}});
 const hub=new Hub({home:root,store,catalog:{discoverProjects:()=>[{id:'p',name:'Computer fixture',path:root}],discoverTools:()=>[],discoverAutomations:()=>[]}});
 t.after(async()=>{await hub.close();fs.rmSync(root,{recursive:true,force:true});});
 const task={id:'t',title:'Computer fixture',threadId:'thread',turnId:'turn',executionId:'exec',projectId:'p',crewId:'franky',status:'working',messages:[]};hub.state.tasks.push(task);hub.gate.acquire(task.id,root);hub.client.connected=true;
 let nativeCalls=0;hub.computer.native=async()=>{nativeCalls++;assert.equal(saved.tasks[0].toolDispatchIntent.server,'sunny-computer');return {windows:[]};};
 const wire=[];hub.client.respond=(id,result)=>wire.push({id,result});
 const options=await hub.threadOptions(hub.taskProject(task),task);assert.ok(options.dynamicTools.some(t=>t.name==='sunny_computer'));assert.equal(options.approvalsReviewer,'user');
 const pending=hub.request({id:42,method:'item/tool/call',params:{tool:'sunny_computer',threadId:'thread',turnId:'turn',callId:'computer-call',arguments:{action:'windows'}}});
 assert.equal(nativeCalls,0);assert.equal(hub.state.approvals.length,1);assert.match(hub.state.approvals[0].params.reason,/provider/);
 await hub.respond({id:hub.state.approvals[0].id,decision:'accept'});await pending;
 assert.equal(nativeCalls,1,JSON.stringify(wire));assert.equal(wire[0].id,42);assert.equal(wire[0].result.success,true);assert.equal(saved.tasks[0].toolDispatchIntent,undefined);assert.equal(hub.state.approvals.length,0);
});
