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
const createArgs={crewId:'franky',projectId:'p',prompt:'Create a small project.',paths:[],newPaths:['src/new.cjs']};
const creation={summary:'Create module.',edits:[{path:'src/new.cjs',before:'',after:'exports.value = 42;\n'}]};

test('pipeline read-only context rejects writes, path escape, overlap and stale evidence',async t=>{
 for(const mode of ['write','escape','overlap','stale']){
  const f=fixture(t,{request:async()=>{
   if(mode==='stale')fs.appendFileSync(path.join(f.root,'test.cjs'),'// changed');
   return {done:true,message:{role:'assistant',content:JSON.stringify({summary:'proposal',edits:mode==='write'?[{path:'test.cjs',before:'require',after:'changed'}]:[{path:'sum.cjs',before:'a - b',after:'a + b'}]})}};
  }}),token={};f.hub.localPipeline={token,assertOwner(value){assert.equal(value,token);},retained(){return true;}};
  const route={provider:'ollama',readOnlyPaths:[mode==='escape'?'../outside.cjs':mode==='overlap'?'sum.cjs':'test.cjs']};
  await assert.rejects(f.local.prepare({crewId:'franky',projectId:'p',prompt:'fix',paths:['sum.cjs']},token,'pipeline',route),mode==='write'?/exact, unique/:mode==='stale'?/Read-only evidence changed/:mode==='overlap'?/distinct bounded/:/path|outside|relative/i);
  assert.match(fs.readFileSync(path.join(f.root,'sum.cjs'),'utf8'),/a - b/);
 }
});

test('renderer cannot supply pipeline read-only context',async t=>{
 const f=fixture(t);
 await assert.rejects(f.local.prepare({...createArgs,readOnlyPaths:['test.cjs']}),/Invalid local execution/);
 await assert.rejects(f.local.prepare(createArgs,undefined,undefined,{provider:'ollama',readOnlyPaths:['test.cjs']}),/owning pipeline/);
});
test('explicit creation has no preparation effects and exclusively creates missing parents after approval',async t=>{
 const f=fixture(t,{proposal:creation}),r=await f.local.prepare(createArgs);
 assert.equal(r.edits[0].kind,'create');assert.equal(r.files[0].hash,null);assert.equal(fs.existsSync(path.join(f.root,'src')),false);
 await f.local.apply({id:r.id});assert.equal(r.status,'applied');assert.equal(require(path.join(f.root,'src/new.cjs')).value,42);
 assert.deepEqual(r.applied,['src/new.cjs']);assert.equal(restoreExecution([r])[0].files[0].exists,false);
});
test('creation refuses files that appear before approval and revalidates after persistence',async t=>{
 for(const duringSave of [false,true]){
  const f=fixture(t,{proposal:creation}),r=await f.local.prepare(createArgs);
  const appear=()=>{fs.mkdirSync(path.join(f.root,'src'),{recursive:true});fs.writeFileSync(path.join(f.root,'src/new.cjs'),'external');};
  if(duringSave){const persist=f.hub.persist;f.hub.persist=async()=>{await persist();if(r.status==='applying')appear();};}else appear();
  await assert.rejects(f.local.apply({id:r.id}),/already exists/);assert.equal(fs.readFileSync(path.join(f.root,'src/new.cjs'),'utf8'),'external');
 }
});
test('new-file paths reject Windows aliases, secrets, policies and unsupported types before inference',async t=>{
 const f=fixture(t,{proposal:creation});
 for(const p of ['../bad.cjs','/bad.cjs','C:\\bad.cjs','x:bad.cjs','src//bad.cjs','src/./bad.cjs','src./bad.cjs','src /bad.cjs','src/~bad.cjs','.env.json','.git/x.js','node_modules/x.js','src/secrets.json','AGENTS.md','src/SKILL.md','CON.txt','src/LPT1.js','src/COM¹.txt','x?.js','x.exe'])await assert.rejects(f.local.prepare({...createArgs,newPaths:[p]}),undefined,p);
 await assert.rejects(f.local.prepare({...createArgs,newPaths:['src/new.cjs','SRC\\NEW.CJS']}),/distinct/);
 await assert.rejects(f.local.prepare({...createArgs,paths:['sum.cjs'],newPaths:['SUM.CJS']}),/distinct/);
 await assert.rejects(f.local.prepare({...createArgs,newPaths:['sum.cjs']}),/already exists/);
 await assert.rejects(f.local.prepare({...createArgs,newPaths:['parent.cjs','PARENT.CJS/child.cjs']}),/parent directory/);
});
test('new-file ancestors reject links initially and when swapped after proposal',async t=>{
 const f=fixture(t,{proposal:creation}),outside=fs.mkdtempSync(path.join(os.tmpdir(),'sunny-outside-'));t.after(()=>fs.rmSync(outside,{recursive:true,force:true}));
 const r=await f.local.prepare(createArgs);fs.symlinkSync(outside,path.join(f.root,'src'),'junction');
 await assert.rejects(f.local.apply({id:r.id}),/links/);assert.equal(fs.existsSync(path.join(outside,'new.cjs')),false);
 await assert.rejects(f.local.prepare(createArgs),/links/);
});
test('missing existing paths are not implicitly created and create proposals cannot replace existing text',async t=>{
 const f=fixture(t,{proposal:creation});await assert.rejects(f.local.prepare({...createArgs,paths:['missing.cjs'],newPaths:[]}),/ENOENT/);
 for(const edit of [{path:'src/new.cjs',before:'something',after:'x'},{path:'src/new.cjs',before:'',after:''},{path:'other.cjs',before:'',after:'x'},{path:'src/new.cjs',before:'',after:'界'.repeat(9000)}]){
  const g=fixture(t,{proposal:{summary:'bad',edits:[edit]}});await assert.rejects(g.local.prepare(createArgs),/unique replacement/);
 }
});
test('creation persistence failure prevents directories; interrupted effects reserve without replay',async t=>{
 const f=fixture(t,{proposal:creation,failSave:n=>n===3}),r=await f.local.prepare(createArgs);await assert.rejects(f.local.apply({id:r.id}),/Storage failed/);assert.equal(fs.existsSync(path.join(f.root,'src')),false);
 const g=fixture(t,{proposal:creation,failSave:n=>n>=4}),s=await g.local.prepare(createArgs);await assert.rejects(g.local.apply({id:s.id}),/Storage failed/);assert.equal(s.status,'unknown');assert.equal(g.hub.gate.active.size,1);assert.equal(restoreExecution([s])[0].status,'unknown');
});
test('exclusive create cannot overwrite a late arrival at open',t=>{
 const {createSource}=require('../desktop/local-create.cjs'),f=fixture(t),open=fs.openSync;
 fs.openSync=function(file,flags,...rest){if(flags==='wx')fs.writeFileSync(file,'external');return open.call(this,file,flags,...rest);};
 try{assert.throws(()=>createSource(f.root,'new.cjs','exports.value=42'),/EEXIST/);}finally{fs.openSync=open;}
 assert.equal(fs.readFileSync(path.join(f.root,'new.cjs'),'utf8'),'external');
});
test('empty project creation can generate and run an approved package check',async t=>{
 const proposal={summary:'new project',edits:[{path:'app.cjs',before:'',after:'exports.sum=(a,b)=>a+b;'}, {path:'app.test.cjs',before:'',after:"require('node:test')('sum',()=>require('node:assert/strict').equal(require('./app.cjs').sum(2,3),5));"},{path:'package.json',before:'',after:JSON.stringify({scripts:{test:'node --test app.test.cjs'}})}]};
 const f=fixture(t,{proposal});fs.unlinkSync(path.join(f.root,'package.json'));fs.unlinkSync(path.join(f.root,'sum.cjs'));fs.unlinkSync(path.join(f.root,'test.cjs'));
 const r=await f.local.prepare({...createArgs,newPaths:proposal.edits.map(e=>e.path)});assert.deepEqual(fs.readdirSync(f.root),[]);await f.local.apply({id:r.id});
 await f.local.check({id:r.id,script:'test'},f.local.checkPlan({id:r.id,script:'test'}));assert.equal(r.status,'checked');assert.match(r.check.output,/pass 1/);
});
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
