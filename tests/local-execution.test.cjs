const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {LocalExecution,restoreExecution,source}=require('../desktop/local-execution.cjs');
const {TaskGate}=require('../desktop/core.cjs');
function fixture(t,options={}){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'sunny-local-execution-'));t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 fs.writeFileSync(path.join(root,'sum.cjs'),'exports.sum = (a, b) => a - b;\n');fs.writeFileSync(path.join(root,'package.json'),JSON.stringify({scripts:{test:'node --test test.cjs'}}));
 fs.writeFileSync(path.join(root,'test.cjs'),"require('node:assert/strict').equal(require('./sum.cjs').sum(2,3),5);\n");
 let saved,saves=0;const proposal={summary:'Use addition.',edits:[{path:'sum.cjs',before:'a - b',after:'a + b'}]};
 const hub={state:{localCrew:{execution:[]}},gate:new TaskGate(),assertOpenForEffect(){if(this.quiescing)throw Error('Closing');},project(id){if(id!=='p')throw Error('Unknown project');return {id,path:root};},markDirty(){},changed(){},async persist(){saves++;if(options.failSave?.(saves))throw Error('Storage failed');saved=structuredClone(this.state);},localCouncil:{},localCrew:{scope(){},profile(){return {model:'fixture:local',instructions:''};},async models(){return [{name:'fixture:local'}];},async request(route,body,signal){if(route==='show')return {details:{format:'gguf'}};if(options.request)return options.request(route,body,signal);return {done:true,message:{role:'assistant',content:JSON.stringify(options.proposal||proposal)}};}}};
 const local=new LocalExecution(hub,options);return {root,hub,local,saved:()=>saved,prepare:()=>local.prepare({crewId:'franky',projectId:'p',prompt:'Fix addition without changing tests.',paths:['sum.cjs','test.cjs']})};
}
test('real approved edit and Node check preserve independent test; no model-generated command',async t=>{
 const f=fixture(t),original=fs.readFileSync(path.join(f.root,'test.cjs'),'utf8');const r=await f.prepare();
 assert.equal(r.status,'review');assert.match(fs.readFileSync(path.join(f.root,'sum.cjs'),'utf8'),/a - b/);assert.equal(f.hub.gate.active.size,0);
 await f.local.apply({id:r.id});assert.equal(r.status,'applied');assert.equal(fs.readFileSync(path.join(f.root,'test.cjs'),'utf8'),original);
 const plan=f.local.checkPlan({id:r.id,script:'test'});await f.local.check({id:r.id,script:'test'},plan);assert.equal(r.status,'checked');assert.equal(r.check.exitCode,0);assert.match(r.check.output,/pass/);assert.equal(f.hub.gate.active.size,0);
});
test('stale source and injected extra apply fields cause no write',async t=>{
 const f=fixture(t),r=await f.prepare();await assert.rejects(f.local.apply({id:r.id,root:'elsewhere'}),/Invalid/);
 fs.appendFileSync(path.join(f.root,'sum.cjs'),'// external edit\n');await assert.rejects(f.local.apply({id:r.id}),/changed/);assert.match(fs.readFileSync(path.join(f.root,'sum.cjs'),'utf8'),/a - b/);
});
test('storage failure before dispatch never applies the proposal',async t=>{
 const f=fixture(t,{failSave:n=>n===3}),r=await f.prepare();await assert.rejects(f.local.apply({id:r.id}),/Storage failed/);assert.match(fs.readFileSync(path.join(f.root,'sum.cjs'),'utf8'),/a - b/);
});
test('post-effect storage failure retains unknown reservation and never retries',async t=>{
 const f=fixture(t,{failSave:n=>n>=4}),r=await f.prepare();await assert.rejects(f.local.apply({id:r.id}),/Storage failed/);assert.equal(r.status,'unknown');assert.equal(f.hub.gate.active.size,1);assert.match(fs.readFileSync(path.join(f.root,'sum.cjs'),'utf8'),/a \+ b/);await assert.rejects(f.local.apply({id:r.id}),/fresh proposal/);
});
test('checkout gate excludes a concurrent writer',async t=>{
 const f=fixture(t);f.hub.gate.acquire('other',f.root);await assert.rejects(f.prepare(),/already writing/);assert.equal(f.local.records.length,0);
});
test('private paths, traversal, policy files, symlinks and hardlinks are rejected',t=>{
 const f=fixture(t);for(const name of ['../sum.cjs','.env','C:\\outside.cjs','.git/config','AGENTS.md'])assert.throws(()=>source(f.root,name));
 fs.linkSync(path.join(f.root,'sum.cjs'),path.join(f.root,'linked.cjs'));assert.throws(()=>source(f.root,'linked.cjs'),/Hard-linked/);
 fs.mkdirSync(path.join(f.root,'outside'));fs.symlinkSync(path.join(f.root,'outside'),path.join(f.root,'junction'),'junction');assert.throws(()=>source(f.root,'junction/missing.cjs'),/links/);
});
test('model cannot add paths or nonunique replacements',async t=>{
 const f=fixture(t,{proposal:{summary:'bad',edits:[{path:'test.cjs',before:'not present',after:'anything'}]}});await assert.rejects(f.prepare(),/unique replacement/);assert.equal(f.hub.gate.active.size,0);
});
test('check approval is bound to unchanged package definition',async t=>{
 const f=fixture(t),r=await f.prepare();await f.local.apply({id:r.id});const plan=f.local.checkPlan({id:r.id,script:'test'});fs.writeFileSync(path.join(f.root,'package.json'),JSON.stringify({scripts:{test:'echo changed'}}));await assert.rejects(f.local.check({id:r.id,script:'test'},plan),/changed since approval/);assert.throws(()=>f.local.checkPlan({id:r.id,script:'install'}),/available project check/);
});
test('restart reserves uncertain effects and never replays approval or work',async t=>{
 const f=fixture(t),r=await f.prepare();r.status='checking';const restored=restoreExecution([r]);assert.equal(restored[0].status,'unknown');f.hub.state.localCrew.execution=restored;const next=new LocalExecution(f.hub);assert.equal(f.hub.gate.active.size,1);await assert.rejects(next.apply({id:r.id}),/fresh proposal/);r.status='review';assert.equal(restoreExecution([r])[0].status,'interrupted');
});
test('stop aborts inference and close waits for settlement',async t=>{
 let started;const pending=new Promise(resolve=>{started=resolve;});const f=fixture(t,{request:(_route,_body,signal)=>new Promise((resolve,reject)=>{started();signal.addEventListener('abort',()=>reject(Error('Aborted')),{once:true});})});const work=f.prepare();await pending;const closing=f.local.close();await assert.rejects(work,/Aborted/);await closing;assert.equal(f.local.records[0].status,'interrupted');assert.equal(f.hub.gate.active.size,0);
});
test('check cancellation settles before releasing checkout; failed cleanup stays unknown',async t=>{
 let entered;const started=new Promise(resolve=>{entered=resolve;});
 const f=fixture(t,{runtime:()=>({node:'fixture',npm:'fixture'}),execute:(_n,_m,_s,_r,_t,deps)=>new Promise(resolve=>{deps.control.cancel=()=>resolve({exitCode:null,timedOut:true,signal:'SIGTERM'});entered();})});
 const r=await f.prepare();await f.local.apply({id:r.id});const work=f.local.check({id:r.id,script:'test'},f.local.checkPlan({id:r.id,script:'test'}));await started;
 assert.equal(f.hub.gate.active.size,1);f.local.stop({id:r.id});await work;assert.equal(r.status,'check-failed');assert.equal(f.hub.gate.active.size,0);
 f.local.execute=async()=>{throw Object.assign(Error('Cleanup unknown'),{uncertain:true});};await assert.rejects(f.local.check({id:r.id,script:'test'},f.local.checkPlan({id:r.id,script:'test'})),/Cleanup unknown/);assert.equal(r.status,'unknown');assert.equal(f.hub.gate.active.size,1);
});
test('malformed persisted execution fails closed instead of dropping a reservation',()=>{
 assert.throws(()=>restoreExecution({}),/recovery/);assert.throws(()=>restoreExecution([{id:'malformed',status:'checking'}]),/recovery/);
});
test('project root replacement prevents any effect and leaves the original untouched',async t=>{
 const f=fixture(t),r=await f.prepare();f.hub.project=()=>({id:'p',path:path.dirname(f.root)});await assert.rejects(f.local.apply({id:r.id}),/root changed/);assert.match(fs.readFileSync(path.join(f.root,'sum.cjs'),'utf8'),/a - b/);
});
test('approval includes npm pre/post lifecycle scripts',async t=>{
 const f=fixture(t),r=await f.prepare();await f.local.apply({id:r.id});fs.writeFileSync(path.join(f.root,'package.json'),JSON.stringify({scripts:{pretest:'echo before',test:'node test.cjs',posttest:'echo after'}}));
 const plan=f.local.checkPlan({id:r.id,script:'test'});assert.equal(plan.command,'pretest: echo before\ntest: node test.cjs\nposttest: echo after');
});
test('real Hub storage and shutdown retain an interrupted local request without replay',async t=>{
 const f=fixture(t),{Hub}=require('../desktop/hub.cjs'),{defaults}=require('../desktop/local-crew.cjs');let saved={projects:[{id:'p',path:f.root,name:'Fixture'}],localCrew:{version:1,profiles:{franky:{model:'fixture:local',...defaults('franky'),sessions:[]}}}};
 const store=require('./helpers/receipt-store.cjs').receiptStore({load:()=>saved,save:value=>{saved=structuredClone(value);},close(){}});
 const hub=new Hub({home:f.root,store,catalog:{discoverProjects:()=>[],discoverTools:()=>[],discoverAutomations:()=>[]}});t.after(()=>hub.close());
 let entered;const started=new Promise(resolve=>{entered=resolve;});hub.localCrew.request=async(route,body,signal)=>{if(route==='tags')return {models:[{name:'fixture:local',size:1,details:{format:'gguf'}}]};if(route==='show')return {details:{format:'gguf'}};entered();return new Promise((resolve,reject)=>signal.addEventListener('abort',()=>reject(Error('Aborted')),{once:true}));};
 const work=hub.localExecution.prepare({crewId:'franky',projectId:'p',paths:['sum.cjs'],prompt:'Fix addition.'});await started;const stopped=hub.close();await assert.rejects(work,/Aborted/);await stopped;assert.equal(saved.localCrew.execution[0].status,'interrupted');assert.equal(hub.gate.active.size,0);
});
