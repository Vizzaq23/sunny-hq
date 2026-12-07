const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {TaskGate}=require('../desktop/core.cjs');
const {LocalExecution,restoreExecution}=require('../desktop/local-execution.cjs');
const {LocalPipeline,restorePipelines}=require('../desktop/local-pipeline.cjs');
const {failureEvidence}=require('../desktop/local-bug-loop.cjs');
const ref=r=>({id:r.id,revision:r.revision});
function fixture(t){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'sunny-bug-loop-'));t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 fs.writeFileSync(path.join(root,'app.cjs'),'exports.sum=(a,b)=>a-b;');
 fs.writeFileSync(path.join(root,'helper.cjs'),'exports.zero=0;');
 fs.writeFileSync(path.join(root,'app.test.cjs'),"const {test}=require('node:test'),assert=require('node:assert/strict');test('addition',()=>assert.equal(require('./app.cjs').sum(2,3),5));");
 fs.writeFileSync(path.join(root,'package.json'),JSON.stringify({scripts:{test:'node --test --test-reporter=tap app.test.cjs'}}));
 const calls=[];const hub={state:{localCrew:{}},gate:new TaskGate(),localCouncil:{},assertOpenForEffect(){},project(){return {id:'p',path:root};},markDirty(){},changed(){},async persist(){},localCrew:{scope(){},profile(){return {model:'fixture'};},async models(){return [{name:'fixture'}];},async request(route,b){if(route==='show')return {details:{format:'gguf'},model_info:{'fixture.context_length':32768}};calls.push(b);const p=b.format.properties;let value={summary:'Fixture evidence summary'};
  if(p.edits)value.edits=[{path:'app.cjs',before:'a-b',after:'a+b'}];
  if(p.approved){value.approved=true;value.checks=Object.fromEntries(['contract','tests','execution'].map(k=>[k,{status:k==='execution'&&b.messages[0].content.includes('Perform reviewing')?'unknown':'pass',evidence:k==='execution'&&b.messages[0].content.includes('Perform reviewing')?'':b.messages[1].content.slice(0,40),reason:'Synthetic independent review for pipeline tests.'}]));}
  return {done:true,message:{role:'assistant',content:JSON.stringify(value)}};
 }}};
 hub.localExecution=new LocalExecution(hub);hub.localPipeline=new LocalPipeline(hub);
 return {root,hub,p:hub.localPipeline,calls,args:{projectId:'p',objective:'Fix addition.',mode:'bugfix-v1',paths:['app.cjs','helper.cjs','app.test.cjs','package.json'],testPaths:['app.test.cjs'],contextPaths:['helper.cjs']}};
}
async function reproduce(f){const r=await f.p.start(f.args);await f.p.check(ref(r),f.p.checkPlan(ref(r)));return r;}
test('bug loop reproduces first, preserves immutable input, then verifies and requires acceptance',async t=>{
 const f=fixture(t),r=await f.p.start(f.args);assert.equal(r.stage,'awaiting-check');assert.equal(f.calls.length,0);assert.equal(f.hub.localExecution.records[0].status,'baseline');
 assert.equal(restoreExecution(f.hub.localExecution.records)[0].purpose,'baseline');assert.equal(restorePipelines([r])[0].mode,'bugfix-v1');
 const fixed=['helper.cjs','app.test.cjs','package.json'].map(p=>fs.readFileSync(path.join(f.root,p),'utf8'));
 await assert.rejects(f.p.repair(ref(r)),/No bounded/);await f.p.check(ref(r),f.p.checkPlan(ref(r)));assert.equal(r.stage,'needs-repair');
 await f.p.repair(ref(r));assert.equal(r.repairs,1);assert.equal(r.stage,'awaiting-apply');assert.equal(fs.readFileSync(path.join(f.root,'app.cjs'),'utf8'),'exports.sum=(a,b)=>a-b;');
 const build=f.calls.find(c=>c.format.properties.edits);assert.match(build.messages[1].content,/not ok 1/);assert.match(build.messages[1].content,/helper.cjs/);assert.doesNotMatch(build.messages[1].content,/test\('addition'/);assert.equal(build.options.num_ctx,32768);assert.equal(build.options.num_predict,2048);
 await f.p.apply(ref(r));await f.p.check(ref(r),f.p.checkPlan(ref(r)));assert.equal(r.stage,'awaiting-acceptance');assert.equal(r.acceptance,undefined);await f.p.accept(ref(r));assert.equal(r.stage,'accepted');
 assert.deepEqual(['helper.cjs','app.test.cjs','package.json'].map(p=>fs.readFileSync(path.join(f.root,p),'utf8')),fixed);
});
test('passing baseline never triggers a model or claims a bug fixed',async t=>{const f=fixture(t);fs.writeFileSync(path.join(f.root,'app.cjs'),'exports.sum=(a,b)=>a+b;');const r=await reproduce(f);assert.equal(r.stage,'needs-user');assert.match(r.error,/passes/);assert.equal(f.calls.length,0);await assert.rejects(f.p.accept(ref(r)),/review and checks/);});
test('invalid proposals consume at most three attempts without writing tests or source',async t=>{
 const f=fixture(t),r=await reproduce(f),request=f.hub.localCrew.request;
 f.hub.localCrew.request=async(route,b)=>route==='chat'&&b.format.properties.edits?{done:true,message:{role:'assistant',content:JSON.stringify({summary:'Disallowed',edits:[{path:'app.test.cjs',before:'addition',after:'skipped'}]})}}:request(route,b);
 for(let i=0;i<3;i++)await f.p.repair(ref(r));assert.equal(r.stage,'needs-user');assert.equal(r.repairs,3);assert.equal(restorePipelines([r])[0].repairs,3);assert.match(fs.readFileSync(path.join(f.root,'app.cjs'),'utf8'),/a-b/);await assert.rejects(f.p.repair(ref(r)),/No bounded/);
});
test('failed patch receives real check diagnostics on its second attempt',async t=>{
 const f=fixture(t),r=await reproduce(f),request=f.hub.localCrew.request;let attempts=0;
 f.hub.localCrew.request=async(route,b)=>{if(route==='chat'&&b.format.properties.edits){attempts++;return {done:true,message:{role:'assistant',content:JSON.stringify({summary:'Fixture patch',edits:[{path:'app.cjs',before:attempts===1?'a-b':'a*b',after:attempts===1?'a*b':'a+b'}]})}};}return request(route,b);};
 for(let i=0;i<2;i++){await f.p.repair(ref(r));await f.p.apply(ref(r));await f.p.check(ref(r),f.p.checkPlan(ref(r)));}assert.equal(r.stage,'awaiting-acceptance');assert.equal(r.repairs,2);
});
test('stale dependency, command approval and uncertain restart fail closed',async t=>{
 const f=fixture(t),r=await f.p.start(f.args),plan=f.p.checkPlan(ref(r));fs.appendFileSync(path.join(f.root,'helper.cjs'),'// changed');await assert.rejects(f.p.check(ref(r),plan),/source changed/);assert.equal(f.calls.length,0);
 assert.equal(restorePipelines([{...r,stage:'checking'}])[0].stage,'unknown');assert.equal(restoreExecution([{...f.hub.localExecution.records[0],status:'checking'}])[0].status,'unknown');
 assert.throws(()=>restorePipelines([{...r,mode:'invented'}]),/recovery/);
});
test('cancelled inference stops without consuming further attempts or effects',async t=>{
 const f=fixture(t),r=await reproduce(f);let enter;const entered=new Promise(resolve=>enter=resolve),request=f.hub.localCrew.request;
 f.hub.localCrew.request=async(route,b,signal)=>{if(route!=='chat')return request(route,b);enter();return new Promise((resolve,reject)=>signal.addEventListener('abort',()=>reject(Error('aborted')),{once:true}));};
 const pending=f.p.repair(ref(r));await entered;f.p.stop(ref(r));await assert.rejects(pending,/aborted/);assert.equal(r.stage,'interrupted');assert.equal(r.repairs,1);assert.match(fs.readFileSync(path.join(f.root,'app.cjs'),'utf8'),/a-b/);
});
test('failure excerpts retain early failure and actual totals instead of passing-test tail',()=>{const output='not ok 1 - regression\n  error: actual mismatch\n'+Array.from({length:500},(_,i)=>'ok '+(i+2)+' - unaffected').join('\n')+'\n# tests 501\n# pass 500\n# fail 1';const excerpt=failureEvidence(output);assert.match(excerpt,/actual mismatch/);assert.match(excerpt,/# fail 1/);assert.ok(excerpt.length<=4000);});

test('failure context shares its budget across assertions instead of filling it with the first stack',()=>{
 const stack='  stack: |-\n'+Array.from({length:100},(_,i)=>'    at private/test/path:'+i).join('\n');
 const output='not ok 1 - first boundary\n  duration_ms: 999\n  expected: 5\n  actual: 2\n'+stack+'\n# Subtest: later boundary\nnot ok 2 - later boundary\n  error: missing rejection\n# tests 2\n# pass 0\n# fail 2';
 const excerpt=failureEvidence(output,500);assert.match(excerpt,/expected: 5/);assert.match(excerpt,/actual: 2/);assert.match(excerpt,/later boundary/);assert.match(excerpt,/missing rejection/);assert.doesNotMatch(excerpt,/private\/test\/path|duration_ms/);assert.ok(excerpt.length<=500);
});

test('diagnostic metadata removal preserves same-named fields inside expected and actual objects',()=>{
 const output='not ok 1 - shape\n  type: test\n  expected:\n    type: correct\n    location: here\n    stack: kept\n      child: expected\n    separator: |-\n      ---\n  actual:\n    type: wrong\n    location: there\n  stack: |-\n    at test/location\n# tests 1\n# fail 1';
 const text=failureEvidence(output);assert.match(text,/type: correct/);assert.match(text,/location: here/);assert.match(text,/stack: kept/);assert.match(text,/child: expected/);assert.match(text,/separator: \|-\n      ---/);assert.match(text,/type: wrong/);assert.match(text,/location: there/);assert.doesNotMatch(text,/type: test|at test\/location/);
});

test('rejected proposal retry retains real failed baseline alongside separate rejection feedback',async t=>{
 const f=fixture(t),r=await reproduce(f),request=f.hub.localCrew.request,seen=[];
 f.hub.localCrew.request=async(route,body,signal)=>{
  if(route==='chat'&&body.format.properties.edits){seen.push(body.messages[1].content);if(seen.length===1)return {done:true,done_reason:'length',message:{role:'assistant',content:'{}'}};}
  return request(route,body,signal);
 };
 await f.p.repair(ref(r));assert.equal(r.stage,'needs-repair');await f.p.repair(ref(r));
 assert.equal(r.stage,'awaiting-apply');assert.match(seen[1],/not ok 1 - addition/);assert.match(seen[1],/Incomplete local edit proposal/);assert.match(seen[1],/exports.sum=\(a,b\)=>a-b;/);assert.doesNotMatch(seen[1],/test\('addition'/);
});
test('baseline authority and restart data cannot invent a reproduced failure',async t=>{
 const f=fixture(t);await assert.rejects(f.hub.localExecution.baseline({crewId:'franky',projectId:'p',paths:f.args.paths},Symbol('foreign'),'foreign'),/owning/);
 await assert.rejects(f.p.start({...f.args,contextPaths:['helper.cjs','helper.cjs']}),/distinct/);
 const r=await f.p.start(f.args);assert.throws(()=>restorePipelines([{...r,repairs:1,baselineFailed:false}]),/recovery/);
 assert.throws(()=>restoreExecution([{...f.hub.localExecution.records[0],edits:[{path:'app.cjs',before:'a-b',after:'a+b'}]}]),/baseline/);
});
test('source drift during inference blocks the proposed write and immutable test edit',async t=>{
 const f=fixture(t),r=await reproduce(f),request=f.hub.localCrew.request;
 f.hub.localCrew.request=async(route,b,signal)=>{const result=await request(route,b,signal);if(route==='chat'&&b.format.properties.edits)fs.appendFileSync(path.join(f.root,'helper.cjs'),'// external');return result;};
 await assert.rejects(f.p.repair(ref(r)),/source changed/);assert.match(fs.readFileSync(path.join(f.root,'app.cjs'),'utf8'),/a-b/);assert.notEqual(r.stage,'awaiting-apply');
});
test('public projection preserves bug-mode controls without exposing stored source snapshots',async t=>{
 const f=fixture(t),r=await f.p.start(f.args),p=require('../desktop/state-projection.cjs').createStateProjection({epoch:'bug-fixture'});
 const projected=p.snapshot({...f.hub.state,tasks:[]}).localCrew;
 assert.equal(projected.execution[0].purpose,'baseline');assert.equal(projected.pipelines[0].mode,'bugfix-v1');assert.equal(projected.pipelines[0].baselineExecutionId,r.baselineExecutionId);assert.deepEqual(projected.pipelines[0].contextPaths,['helper.cjs']);
 assert.equal(projected.pipelines[0].checkedFiles,undefined);assert.equal(projected.execution[0].files,undefined);
});
test('a timed-out baseline does not authorize a repair attempt',async t=>{
 const f=fixture(t);f.hub.localExecution.execute=async()=>({exitCode:null,timedOut:true,signal:null});
 const r=await reproduce(f);assert.equal(r.stage,'needs-user');assert.equal(r.baselineFailed,false);assert.equal(r.repairs,0);assert.equal(f.calls.length,0);
 await assert.rejects(f.p.repair(ref(r)),/No bounded/);
});
const {execFileSync}=require('node:child_process');
function committedFixture(t){const f=fixture(t),home=fs.mkdtempSync(path.join(os.tmpdir(),'sunny-workspace-home-'));t.after(()=>fs.rmSync(home,{recursive:true,force:true}));f.hub.home=home;const git=(...args)=>execFileSync('git',args,{cwd:f.root,windowsHide:true,stdio:'pipe'});git('init');git('add','.');git('-c','user.name=Fixture','-c','user.email=fixture@example.invalid','commit','-m','Fixture');return {...f,git,home};}
test('focused worktree runs real baseline and patch checks without changing original project',async t=>{
 const f=committedFixture(t),original=fs.readFileSync(path.join(f.root,'app.cjs'),'utf8'),request=f.hub.localCrew.request;let reads=0;
 f.hub.localCrew.request=async(route,b)=>{if(route==='chat'&&b.format.properties.action)return {done:true,message:{role:'assistant',content:JSON.stringify({action:reads++?'finish':'read',path:'helper.cjs',query:'',startLine:1})}};return request(route,b);};
 const r=await f.p.start({...f.args,isolated:true,investigate:true,editFormat:'blocks'});assert.notEqual(r.root,f.root);assert.equal(r.workspace.state,'ready');assert.equal(restorePipelines([r])[0].workspace.canonicalRoot,r.root);
 await f.p.check(ref(r),f.p.checkPlan(ref(r)));await f.p.repair(ref(r));assert.equal(r.stage,'awaiting-apply');assert.equal(f.hub.localExecution.records.at(-1).investigation[0].path,'helper.cjs');
 await f.p.apply(ref(r));await f.p.check(ref(r),f.p.checkPlan(ref(r)));assert.equal(r.stage,'awaiting-acceptance');assert.equal(fs.readFileSync(path.join(f.root,'app.cjs'),'utf8'),original);assert.equal(f.git('status','--porcelain').toString().trim(),'');
});
test('dirty original rejects isolation without retaining an invalid pipeline',async t=>{const f=committedFixture(t);fs.appendFileSync(path.join(f.root,'app.cjs'),'// dirty');await assert.rejects(f.p.start({...f.args,isolated:true}),/clean committed/);assert.equal(f.p.records.length,0);assert.deepEqual(restorePipelines(f.hub.state.localCrew.pipelines),[]);});
test('failed durable workspace reservation never creates worktree and restores unknown',async t=>{const f=committedFixture(t);f.hub.persist=async()=>{throw Error('disk unavailable');};await assert.rejects(f.p.start({...f.args,isolated:true}),/disk unavailable/);const r=f.p.records[0];assert.equal(fs.existsSync(r.workspace.canonicalRoot),false);const restored=restorePipelines([r])[0];assert.equal(restored.stage,'unknown');assert.equal(restored.workspace.creationIntent.state,'unknown');assert.equal(f.git('worktree','list','--porcelain').toString().match(/^worktree /gm).length,1);});
test('workspace ownership drift rejects stale command approval',async t=>{const f=committedFixture(t),r=await f.p.start({...f.args,isolated:true}),plan=f.p.checkPlan(ref(r));execFileSync('git',['checkout','-b','foreign'],{cwd:r.root,windowsHide:true,stdio:'pipe'});await assert.rejects(f.p.check(ref(r),plan),/ownership|workspace/i);assert.notEqual(r.stage,'needs-repair');});
test('public workspace and investigation receipts omit private ownership and source data',async t=>{const f=committedFixture(t),r=await f.p.start({...f.args,isolated:true,investigate:true,editFormat:'blocks'}),e=f.hub.localExecution.records[0];e.investigation=[{action:'read',path:'helper.cjs',startLine:1,endLine:1,hash:'a'.repeat(64),text:'PRIVATE SOURCE'}];e.readEvidence=[{path:'helper.cjs',hash:'a'.repeat(64)}];const local=require('../desktop/state-projection.cjs').createStateProjection({epoch:'worker-projection'}).snapshot({...f.hub.state,tasks:[]}).localCrew;assert.equal(local.pipelines[0].workspace.canonicalRoot,r.root);assert.equal(local.pipelines[0].investigate,true);assert.equal(local.pipelines[0].editFormat,'blocks');assert.equal(local.pipelines[0].workspaceStamp,undefined);assert.equal(local.pipelines[0].workspaceSourceStamp,undefined);assert.equal(local.pipelines[0].workspace.gitCommonDir,undefined);assert.equal(local.execution[0].readEvidence,undefined);assert.equal(local.execution[0].investigation[0].text,undefined);assert.equal(local.execution[0].investigation[0].path,'helper.cjs');});

test('restored managed workspaces cannot opt into legacy ownership or contradictory creation state',async t=>{const f=committedFixture(t),r=await f.p.start({...f.args,isolated:true});for(const change of [{legacy:true},{assignmentId:'foreign'},{creationIntent:{...r.workspace.creationIntent,state:'pending'}},{runId:'foreign'}])assert.throws(()=>restorePipelines([{...r,workspace:{...r.workspace,...change}}]),/recovery/);assert.throws(()=>restorePipelines([{...r,root:f.root}]),/recovery/);});

test('saved local fixes accept the current and historical branch for the exact owned workspace',()=>{
 const {valid}=require('../desktop/local-task-workspace.cjs');
 const id='12345678-1234-1234-1234-123456789abc';
 const root=process.cwd();
 const workspace={id,projectId:'project',runId:'run',integration:true,canonicalRoot:root,gitCommonDir:root,
  baseCommit:'0'.repeat(40),state:'reserved',creationIntent:{id,time:1,state:'pending'}};
 const record={id:'run',projectId:'project',mode:'bugfix-v1',workspaceSourceStamp:'a'.repeat(64),root,workspace};
 for(const prefix of ['sunny/','codex/sunny-']){
  workspace.branch=prefix+id;
  assert.equal(valid(record),true);
  workspace.branch=prefix+'other';
  assert.equal(valid(record),false);
 }
 workspace.branch='sunny/'+id;
 workspace.state=['reserved'];
 assert.equal(valid(record),false);
});
