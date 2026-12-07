const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {TaskGate}=require('../desktop/core.cjs');
const {LocalWorkHistory,planHistoryArchive,restoreArchive}=require('../desktop/local-work-history.cjs');
function records(n,root=path.resolve('fixture')){
 const pipeline={schemaVersion:1,id:'local-pipeline:'+n,projectId:'p',root,objective:'Retain original work '+n,paths:['a.cjs','a.test.cjs','package.json'],newPaths:[],testPaths:['a.test.cjs'],stage:'failed',revision:1,repairs:0,events:[],executions:['local-execution:'+n],createdAt:n};
 const execution={id:'local-execution:'+n,pipelineId:pipeline.id,projectId:'p',root,crewId:'franky',status:'checked',files:[],edits:[],check:{exitCode:0,output:'original check '+n},createdAt:n};
 return {pipeline,execution};
}
function fixture(count=20){
 const pairs=Array.from({length:count},(_,i)=>records(i));let durable;
 const hub={state:{localCrew:{pipelines:pairs.map(p=>p.pipeline),execution:pairs.map(p=>p.execution)}},gate:new TaskGate(),assertOpenForEffect(){if(this.closed)throw Error('Closing');},project(id){if(!['p','q'].includes(id))throw Error('Unknown project');return {id};},markDirty(){},changed(){},async persist(){durable=structuredClone({localCrew:this.state.localCrew,localWorkHistory:this.localWorkHistory.data});}};
 hub.localWorkHistory=new LocalWorkHistory(hub);return {hub,history:hub.localWorkHistory,durable:()=>durable};
}
test('archive admits record21 and retains linked IDs, check receipts and scoped read-only output',async()=>{
 const f=fixture();await f.history.makeRoom({executions:1,pipelines:1});
 assert.equal(f.hub.state.localCrew.execution.length,19);assert.equal(f.hub.state.localCrew.pipelines.length,19);
 const page=f.history.list({projectId:'p'});assert.equal(page.items.length,1);
 const item=f.history.read({projectId:'p',id:page.items[0].id});
 assert.equal(item.readOnly,true);assert.equal(item.pipeline.id,'local-pipeline:0');assert.equal(item.executions[0].check.output,'original check 0');
 assert.equal(item.pipeline.root,undefined);assert.equal(item.executions[0].files,undefined);
 assert.equal(f.history.list({projectId:'q'}).items.length,0);assert.throws(()=>f.history.read({projectId:'q',id:page.items[0].id}),/unavailable/);
 const saved=f.durable();assert.equal(saved.localWorkHistory.entries[0].group.executions[0].id,'local-execution:0');
 assert.equal(new Set([...saved.localCrew.execution,...saved.localWorkHistory.entries.flatMap(e=>e.group.executions)].map(e=>e.id)).size,20);
});
test('unknown, active and reserved groups survive while a later complete group archives',async()=>{
 const f=fixture();f.hub.state.localCrew.execution[0].status='unknown';f.hub.gate.reserve('local-execution:1',path.resolve('fixture'));
 await f.history.makeRoom({executions:1,pipelines:1});
 assert.equal(f.history.data.entries[0].group.pipeline.id,'local-pipeline:2');
 assert.equal(f.hub.state.localCrew.execution[0].status,'unknown');assert.ok(f.hub.gate.active.has('local-execution:1'));
});
test('protected history blocks without discarding records',async()=>{
 const f=fixture();for(const e of f.hub.state.localCrew.execution)e.status='unknown';
 const before=structuredClone(f.hub.state);await assert.rejects(f.history.makeRoom({executions:1}),/history.*reconcile/i);
 assert.deepEqual(f.hub.state,before);assert.equal(f.history.data.entries.length,0);
});
test('terminal pipeline archives its unexecuted test proposal together, without permitting standalone proposals',()=>{
 const a=records(0);a.execution.status='review';
 assert.equal(planHistoryArchive({pipelines:[a.pipeline],executions:[a.execution]}).groups.length,1);
 delete a.execution.pipelineId;
 assert.equal(planHistoryArchive({pipelines:[],executions:[a.execution]}).groups.length,0);
});
test('broken/shared membership is not eligible and planner never mutates input',()=>{
 const a=records(0),b=records(1);b.pipeline.executions.push(a.execution.id);
 const input={pipelines:[a.pipeline,b.pipeline],executions:[a.execution,b.execution]},before=structuredClone(input);
 assert.equal(planHistoryArchive(input).groups.length,0);assert.deepEqual(input,before);
 a.execution.projectId='q';assert.equal(planHistoryArchive({pipelines:[a.pipeline],executions:[a.execution]}).groups.length,0);
});
test('precommit and committed-but-unacknowledged failures preserve one complete durable image',async()=>{
 for(const after of [false,true]){
  const f=fixture(),before=structuredClone(f.hub.state.localCrew);let disk={localCrew:before};
  f.hub.persist=async()=>{if(after)disk=structuredClone({localCrew:f.hub.state.localCrew,localWorkHistory:f.history.data});throw Object.assign(Error('disk unavailable'),{uncertain:after});};
  await assert.rejects(f.history.makeRoom({executions:1,pipelines:1}),/disk unavailable/);
  assert.deepEqual(f.hub.state.localCrew,before);
  const archive=restoreArchive(disk.localWorkHistory),all=[...disk.localCrew.execution,...archive.entries.flatMap(e=>e.group.executions)];
  assert.equal(all.length,20);assert.equal(new Set(all.map(e=>e.id)).size,20);
 }
});
test('corruption, unsupported version and duplicate archive identities fail closed',async()=>{
 const f=fixture();await f.history.makeRoom({executions:1});const good=structuredClone(f.history.data);
 for(const change of [a=>a.version=9,a=>a.entries[0].group.executions[0].check.output='tampered',a=>a.entries.push(a.entries[0])]){
  const bad=structuredClone(good);change(bad);assert.throws(()=>restoreArchive(bad),/archive/i);
 }
});
test('pagination is bounded and cursor is tied to project/revision',async()=>{
 const f=fixture();await f.history.makeRoom({executions:2});
 const page=f.history.list({projectId:'p',limit:1});assert.equal(page.items.length,1);assert.ok(page.nextCursor);
 assert.equal(f.history.list({projectId:'p',limit:1,cursor:page.nextCursor}).items.length,1);
 assert.throws(()=>f.history.list({projectId:'q',cursor:page.nextCursor}),/cursor/i);
 assert.throws(()=>f.history.list({projectId:'p',limit:101}),/limit/i);
 await f.history.makeRoom({executions:3});assert.throws(()=>f.history.list({projectId:'p',cursor:page.nextCursor}),/changed|cursor/i);
 assert.throws(()=>f.history.read({projectId:'p',id:page.items[0].id,action:'apply'}),/arguments/i);
});
test('concurrent archive calls cannot mutate arrays during a persistence barrier',async()=>{
 const f=fixture();let release;f.hub.persist=()=>new Promise(r=>release=r);
 const first=f.history.makeRoom({executions:1});await assert.rejects(f.history.makeRoom({executions:1}),/history.*saving/i);
 release();await first;assert.equal(f.hub.state.localCrew.execution.length,19);
});
test('real SQLite and JSON stores reopen coherent archive and active records',async t=>{
 const {openOrderedStore}=require('../desktop/ordered-store.cjs');const {MissionBook}=require('../desktop/missions.cjs');
 for(const kind of ['json','sqlite']){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sunny-history-')),file=path.join(dir,kind==='json'?'state.json':'sunny.sqlite'),backupDir=path.join(dir,'backups');
  let store=await openOrderedStore({kind,file,backupDir});
  try{const f=fixture();f.hub.persist=()=>store.barrier({missionBook:new MissionBook().data,localCrew:f.hub.state.localCrew,localWorkHistory:f.history.data},'mission');
   await f.history.makeRoom({executions:1,pipelines:1});await store.close();store=await openOrderedStore({kind,file,backupDir});
   const saved=store.load();assert.equal(saved.localCrew.execution.length,19);assert.equal(restoreArchive(saved.localWorkHistory).entries.length,1);
   assert.equal(saved.localWorkHistory.entries[0].group.executions[0].check.output,'original check 0');
  }finally{await store.close();fs.rmSync(dir,{recursive:true,force:true});}
 }
});

test('normal baseline entry archives capacity before admitting the next execution',async t=>{
 const f=fixture(),dir=fs.mkdtempSync(path.join(os.tmpdir(),'sunny-history-admission-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 for(const name of ['package.json','source.cjs','test.cjs'])fs.writeFileSync(path.join(dir,name),name==='package.json'?'{}':'// source');
 f.hub.project=()=>({id:'p',path:dir});f.hub.localCrew={scope(){},profile(){return {model:'fixture'};}};
 const token=Symbol();f.hub.localPipeline={token,assertOwner(value){assert.equal(value,token);}};
 const local=f.hub.localExecution=new (require('../desktop/local-execution.cjs').LocalExecution)(f.hub);
 const result=await local.baseline({crewId:'franky',projectId:'p',paths:['package.json','source.cjs','test.cjs']},token,'local-pipeline:new');
 assert.equal(result.status,'baseline');assert.equal(local.records.length,20);assert.equal(f.history.data.entries.length,1);
});


test('backup keeps archive evidence and original acceptance metadata',async()=>{
 const f=fixture();const p=f.hub.state.localCrew.pipelines[0];p.stage='accepted';p.executionId=p.executions[0];p.checkedFiles=[{path:'a.cjs',text:'',hash:require('node:crypto').createHash('sha256').update('').digest('hex')}];p.acceptance={actor:'captain',time:123,revision:1};
 await f.history.makeRoom({executions:1});f.hub.missionBook={data:{}};f.hub.growth={data:{}};
 const backup=JSON.parse(JSON.stringify(require('../desktop/backup.cjs').createBackup(f.hub)));
 assert.equal(backup.localCrew.execution.length,19);const restored=restoreArchive(backup.localWorkHistory);
 assert.deepEqual(restored.entries[0].group.pipeline.acceptance,{actor:'captain',time:123,revision:1});
});

test('archive capacity refuses mutation instead of dropping oldest evidence',async()=>{
 const f=fixture();await f.history.makeRoom({executions:1});const original=f.history.data.entries[0];
 const entries=Array.from({length:1024},(_,i)=>{const group=structuredClone(original.group),suffix='archive-'+i;group.pipeline.id='local-pipeline:'+suffix;group.executions[0].id='local-execution:'+suffix;group.executions[0].pipelineId=group.pipeline.id;group.pipeline.executions=[group.executions[0].id];return {...original,id:group.pipeline.id,group,sha256:require('node:crypto').createHash('sha256').update(JSON.stringify(group)).digest('hex')};});
 f.history.data=restoreArchive({version:1,revision:1,entries});const before=structuredClone(f.hub.state.localCrew);
 await assert.rejects(f.history.makeRoom({executions:2}),/storage limit/);assert.deepEqual(f.hub.state.localCrew,before);assert.equal(f.history.data.entries.length,1024);
});

test('Hub persists active local records even before a profile is configured',async t=>{
 const {Hub}=require('../desktop/hub.cjs'),{receiptStore}=require('./helpers/receipt-store.cjs');
 const hub=new Hub({home:process.cwd(),store:receiptStore({load:()=>({}),save(){},close(){}}),catalog:{discoverProjects:()=>[],discoverTools:()=>[],discoverAutomations:()=>[]}});t.after(()=>hub.close());
 hub.state.localCrew.execution=[records(1).execution];
 assert.equal(hub.persistedImage().localCrew.execution[0].id,'local-execution:1');
});


test('ordinary admission cannot use capacity before the archive commit settles',async()=>{
 const f=fixture();let release;f.hub.persist=()=>new Promise(resolve=>{release=resolve;});
 const pending=f.history.makeRoom({executions:1});f.hub.localCrew={scope(){},profile(){return {model:'fixture'};}};
 const token=Symbol();f.hub.localPipeline={token,assertOwner(value){assert.equal(value,token);}};const local=f.hub.localExecution=new (require('../desktop/local-execution.cjs').LocalExecution)(f.hub);
 try{await assert.rejects(local.baseline({crewId:'franky',projectId:'p',paths:['package.json','source.cjs','test.cjs']},token,'local-pipeline:new'),/history.*saving/i);}finally{release();await pending;}
});
