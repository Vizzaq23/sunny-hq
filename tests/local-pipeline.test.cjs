const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {LocalPipeline,restorePipelines}=require('../desktop/local-pipeline.cjs'),{LocalExecution}=require('../desktop/local-execution.cjs'),{TaskGate}=require('../desktop/core.cjs');
function fixture(t,{broken=false}={}){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'sunny-pipeline-'));t.after(()=>fs.rmSync(root,{recursive:true,force:true}));let builds=0;const calls=[];
 const hub={state:{localCrew:{}},gate:new TaskGate(),localCouncil:{},assertOpenForEffect(){},project(){return {id:'p',path:root};},markDirty(){},changed(){},async persist(){},localCrew:{scope(){},profile(){return {model:'fixture'};},async models(){return [{name:'fixture'}];},async request(route,b){if(route==='show')return {details:{format:'gguf'}};calls.push(b.messages);let reply;
  if(b.format.properties.assignments){const jobs={robin:'criteria',usopp:'tests',franky:'implementation',zoro:'review'};reply={summary:'Full roster fixture plan',assignments:require('../desktop/pipeline-routing.cjs').roster().filter(r=>r.crewId!=='luffy').map(r=>({crewId:r.crewId,job:jobs[r.crewId]||(r.crewId==='morgans'?'reporter':'specialist'),provider:'ollama',model:'fixture',objective:'Specific '+r.specialty+' guidance',reason:'Local specialty'}))};}else if(b.format.properties.edits){const tester=b.messages[0].content.includes('You are usopp'),repair=b.messages[1].content.includes('Repair implementation');builds+=tester?0:1;
   const files=tester?[{path:'app.test.cjs',after:"const test=require('node:test'),assert=require('node:assert/strict');test('sum',()=>assert.equal(require('./app.cjs').sum(2,3),5));"}]:repair?[{path:'app.cjs',before:'a-b',after:'a+b'}]:[{path:'app.cjs',after:'exports.sum=(a,b)=>'+(broken&&builds===1?'a-b':'a+b')+';'}, {path:'package.json',after:JSON.stringify({scripts:{test:'node --test app.test.cjs'}})}];reply={summary:'fixture',edits:files.map(f=>({before:'',...f}))};
  }else if(b.format.properties.provider)reply={summary:'Local repair',provider:'ollama'};else reply={summary:'Sum adds two finite numbers. Verify 2 + 3 = 5.',...(b.format.properties.deliverable?{deliverable:'Concrete fixture example: sum(2,3) returns 5.',application:'Use the example in acceptance criteria.',limitations:'Planning example only; no execution observed.'}:{}),...(b.format.properties.approved?{approved:true}:{}),...(b.format.properties.checks?{checks:Object.fromEntries(['contract','tests','execution'].map(key=>[key,{status:key==='execution'&&b.messages[0].content.includes('Perform reviewing')?'unknown':'pass',evidence:key==='execution'&&b.messages[0].content.includes('Perform reviewing')?'':b.messages[1].content.slice(0,40),reason:'Explicit fixture judgment for integration coverage.'}]))}:{})};
  return {done:true,message:{role:'assistant',content:JSON.stringify(reply)}};
 }}};
 hub.localExecution=new LocalExecution(hub);hub.localPipeline=new LocalPipeline(hub);const pipeline=hub.localPipeline,args={projectId:'p',objective:'Build a CommonJS sum project.',paths:[],newPaths:['app.cjs','app.test.cjs','package.json'],testPaths:['app.test.cjs']};return {hub,pipeline,args,root,calls};
}
const ref=r=>({id:r.id,revision:r.revision});

test('independent test author receives selected source as read-only evidence without write authority',async t=>{
 const f=fixture(t);fs.writeFileSync(path.join(f.root,'app.cjs'),'exports.sum=(a,b)=>a+b;');
 const request=f.hub.localCrew.request;let captured;
 f.hub.localCrew.request=async(route,b)=>{
  if(route==='chat'&&b.format.properties.edits&&b.messages[0].content.includes('You are usopp')){
   captured=b;return {done:true,message:{role:'assistant',content:JSON.stringify({summary:'Captured test input',edits:[],modelRequest:null})}};
  }return request(route,b);
 };
 await assert.rejects(f.pipeline.start({...f.args,paths:['app.cjs'],newPaths:['app.test.cjs','package.json']}),/no actionable proposal/);
 assert.ok(captured.messages[1].content.includes('exports.sum=(a,b)=>a+b;'),'actual source reaches the independent test author');
 assert.deepEqual(captured.format.properties.edits.items.properties.path.enum,['app.test.cjs']);
 assert.equal(fs.readFileSync(path.join(f.root,'app.cjs'),'utf8'),'exports.sum=(a,b)=>a+b;');
});
test('full-roster pipeline has real handoffs, approved writes/check and explicit acceptance',async t=>{
 const f=fixture(t),r=await f.pipeline.start(f.args);assert.equal(r.stage,'awaiting-apply');assert.deepEqual(fs.readdirSync(f.root),[]);assert.equal(new Set(r.events.map(e=>e.crewId)).size,14);assert.ok(f.calls.find(m=>m[0].content.includes('You are franky'))[1].content.includes('app.test.cjs'));
 await assert.rejects(f.hub.localExecution.apply({id:r.executionId}),/owning/);await assert.rejects(f.pipeline.accept(ref(r)),/review and checks/);
 for(const messages of f.calls){const system=messages[0].content;assert.equal((system.match(/\[Sunny role card:/g)||[]).length,1);}
 const staticReview=f.calls.find(m=>m[0].content.includes('You are zoro'));
 assert.match(staticReview[1].content,/PRE-APPLY STATIC SOURCE REVIEW/);assert.match(staticReview[1].content,/Do not require a test receipt/);
 const stale=ref(r);await f.pipeline.apply(ref(r));await assert.rejects(f.pipeline.accept(stale),/changed/);const plan=f.pipeline.checkPlan(ref(r));await f.pipeline.check(ref(r),plan);assert.equal(r.stage,'awaiting-acceptance');assert.match(f.pipeline.execution(r).check.output,/pass 1/);await f.pipeline.accept(ref(r));assert.equal(r.stage,'accepted');
});

test('evidence review receives the actual applied file hashes and guarded execution context',async t=>{
 const f=fixture(t),r=await f.pipeline.start(f.args);await f.pipeline.apply(ref(r));await f.pipeline.check(ref(r),f.pipeline.checkPlan(ref(r)));
 const review=f.calls.find(m=>m[0].content.includes('Perform evidence-review'));
 assert.match(review[0].content,/Sunny verified the applied file hashes before and after this check/);
 assert.match(review[1].content,/Actual check receipt/);assert.match(review[1].content,/pass 1/);
 for(const file of r.checkedFiles)assert.ok(review[1].content.includes(file.hash));
 assert.ok(review[1].content.includes(r.executionId));assert.equal(r.acceptance,undefined);
});
test('failed independent test enters bounded repair and test bytes remain unchanged',async t=>{
 const f=fixture(t,{broken:true}),r=await f.pipeline.start(f.args);await f.pipeline.apply(ref(r));const before=fs.readFileSync(path.join(f.root,'app.test.cjs'));await f.pipeline.check(ref(r),f.pipeline.checkPlan(ref(r)));assert.equal(r.stage,'needs-repair');await f.pipeline.repair(ref(r));assert.equal(r.stage,'awaiting-apply');await f.pipeline.apply(ref(r));await f.pipeline.check(ref(r),f.pipeline.checkPlan(ref(r)));assert.equal(r.stage,'awaiting-acceptance');assert.deepEqual(fs.readFileSync(path.join(f.root,'app.test.cjs')),before);
});
test('source drift prevents command approval and acceptance; restart never replays',async t=>{
 const f=fixture(t),r=await f.pipeline.start(f.args);assert.equal(restorePipelines([r])[0].stage,'interrupted');await f.pipeline.apply(ref(r));await f.pipeline.check(ref(r),f.pipeline.checkPlan(ref(r)));fs.appendFileSync(path.join(f.root,'app.cjs'),'\n// external change');await assert.rejects(f.pipeline.accept(ref(r)),/source changed/);assert.notEqual(r.stage,'accepted');assert.throws(()=>restorePipelines([{}]),/recovery/);
});
test('new target appearing during planning is never adopted as an editable existing file',async t=>{
 const f=fixture(t),request=f.hub.localCrew.request;f.hub.localCrew.request=async(route,b)=>{if(route==='chat'&&b.messages[0].content.includes('You are robin'))fs.writeFileSync(path.join(f.root,'app.test.cjs'),'external');return request(route,b);};
 await assert.rejects(f.pipeline.start(f.args),/already exists/);assert.equal(fs.readFileSync(path.join(f.root,'app.test.cjs'),'utf8'),'external');assert.equal(fs.existsSync(path.join(f.root,'app.cjs')),false);
});
test('stop owns pending inference, rejects direct execution, and makes no file changes',async t=>{
 const f=fixture(t),request=f.hub.localCrew.request;let entered;const ready=new Promise(resolve=>entered=resolve);
 f.hub.localCrew.request=async(route,b,signal)=>{if(route!=='chat')return request(route,b);entered();return new Promise((resolve,reject)=>signal.addEventListener('abort',()=>reject(Error('aborted')),{once:true}));};
 const pending=f.pipeline.start(f.args);await ready;const r=f.pipeline.records.at(-1);
 await assert.rejects(f.hub.localExecution.prepare({crewId:'franky',projectId:'p',paths:[],newPaths:['other.cjs'],prompt:'other'}),/owning/);
 f.pipeline.stop(ref(r));await assert.rejects(pending,/aborted/);assert.equal(r.stage,'interrupted');assert.equal(f.pipeline.active,null);assert.deepEqual(fs.readdirSync(f.root),[]);
});
test('effect-intent persistence failure writes nothing and retains an uncertain reservation',async t=>{
 const f=fixture(t),r=await f.pipeline.start(f.args);f.hub.persist=async()=>{throw Error('Storage failed');};await assert.rejects(f.pipeline.apply(ref(r)),/Storage failed/);assert.deepEqual(fs.readdirSync(f.root),[]);assert.equal(r.stage,'unknown');assert.equal(f.hub.gate.active.has(r.id),true);assert.equal(restorePipelines([r])[0].stage,'unknown');
});
test('test recipe is selected explicitly and stale command approval cannot dispatch',async t=>{
 const f=fixture(t);await assert.rejects(f.pipeline.start({...f.args,newPaths:['app.cjs','app.test.cjs']}),/Choose/);const r=await f.pipeline.start(f.args);await f.pipeline.apply(ref(r));const plan=f.pipeline.checkPlan(ref(r));let dispatched=false;f.hub.localExecution.execute=async()=>{dispatched=true;return {exitCode:0};};fs.writeFileSync(path.join(f.root,'package.json'),'{}');await assert.rejects(f.pipeline.check(ref(r),plan),/source changed/);assert.equal(dispatched,false);
});
test('linked execution history cannot overflow its restart-readable limit',async t=>{
 const f=fixture(t);f.hub.localExecution.records=Array.from({length:20},(_,i)=>({id:'retained'+i,pipelineId:'pipeline',status:'review'}));await assert.rejects(f.pipeline.start(f.args),/Reconcile earlier/);assert.equal(f.hub.localExecution.records.length,20);assert.deepEqual(fs.readdirSync(f.root),[]);
});
test('failed-check repairs cannot modify package.json or independent test paths',async t=>{
 const f=fixture(t,{broken:true}),r=await f.pipeline.start(f.args);await f.pipeline.apply(ref(r));await f.pipeline.check(ref(r),f.pipeline.checkPlan(ref(r)));const request=f.hub.localCrew.request;f.hub.localCrew.request=async(route,b)=>{if(route==='chat'&&b.format.properties.edits)return {done:true,message:{role:'assistant',content:JSON.stringify({summary:'bad repair',edits:[{path:'package.json',before:fs.readFileSync(path.join(f.root,'package.json'),'utf8'),after:'{"scripts":{"test":"echo passed"}}'}]})}};return request(route,b);};await assert.rejects(f.pipeline.repair(ref(r)),/selected file/);assert.match(fs.readFileSync(path.join(f.root,'package.json'),'utf8'),/node --test/);
});
test('settled cancellation retains files and prevents later approval; malformed history fails closed',async t=>{
 const f=fixture(t),r=await f.pipeline.start(f.args);await f.pipeline.apply(ref(r));const bytes=fs.readFileSync(path.join(f.root,'app.cjs'));await assert.rejects(f.pipeline.start(f.args),/existing pipeline/);await f.pipeline.cancel(ref(r));assert.equal(r.stage,'interrupted');assert.deepEqual(fs.readFileSync(path.join(f.root,'app.cjs')),bytes);assert.throws(()=>f.pipeline.checkPlan(ref(r)),/Apply/);
 for(const patch of [{events:[null]},{stage:'invented'},{repairs:99},{executions:['foreign']},{checkedFiles:[{path:'app.cjs',text:'',hash:'bad'}]}])assert.throws(()=>restorePipelines([{...r,...patch}]),/recovery/);
});

test('opt-in Claude captain assigns a Codex reviewer and receives reviewed execution evidence', async t => {
 const f=fixture(t);
 const api=require('../desktop/pipeline-model.cjs');
 const originalGenerate=api.generate;
 const priorKey=process.env.SUNNY_ANTHROPIC_API_KEY, priorModel=process.env.SUNNY_CLAUDE_MODEL;
 process.env.SUNNY_ANTHROPIC_API_KEY='synthetic-key';
 require('../desktop/claude-coordinator.cjs').claimDesktopCredential();
 assert.equal(process.env.SUNNY_ANTHROPIC_API_KEY,undefined);
 process.env.SUNNY_CLAUDE_MODEL='fixture-claude';
 t.after(()=>{for(const [name,value] of [['SUNNY_ANTHROPIC_API_KEY',priorKey],['SUNNY_CLAUDE_MODEL',priorModel]]) {
  if(value===undefined)delete process.env[name];else process.env[name]=value;
 }});
 const messages=[];
 t.mock.method(global,'fetch',async(url,options)=>{
  assert.equal(options.redirect,'error');
  if(url==='https://api.anthropic.com/v1/models/fixture-claude'){
   return Response.json({type:'model',id:'fixture-claude',max_tokens:8192});
  }
  assert.equal(url,'https://api.anthropic.com/v1/messages');
  const payload=JSON.parse(options.body);
  assert.deepEqual(payload.tools.map(t=>t.name),['return_crew_result']);
  messages.push(payload);
  const data=await f.hub.localCrew.request('chat',{messages:[{role:'system',content:payload.system},...payload.messages],format:payload.tools[0].input_schema});
  const input=JSON.parse(data.message.content);
  const reviewer=input.assignments?.find(a=>a.job==='review');
  if(reviewer)Object.assign(reviewer,{provider:'codex',model:'fixture-gpt'});
  return Response.json({model:payload.model,stop_reason:'tool_use',content:[{type:'tool_use',name:'return_crew_result',input}],usage:{input_tokens:83,output_tokens:52}});
 });
 t.mock.method(api,'catalog',async()=>[{provider:'codex',model:'fixture-gpt'},{provider:'ollama',model:'fixture'}]);
 t.mock.method(api,'generate',async(hub,options)=>{
  if(options.provider!=='codex')return originalGenerate(hub,options);
  assert.equal(options.crewId,'zoro');
  await options.onModel({provider:'codex',model:'fixture-gpt'});
  return hub.localCrew.request('chat',options);
 });
 await assert.rejects(f.pipeline.start({...f.args,routingPolicy:'local',coordinator:'claude'}),/hybrid/);
 const r=await f.pipeline.start({...f.args,routingPolicy:'hybrid',coordinator:'claude'});
 assert.equal(r.stage,'awaiting-apply');
 assert.equal(restorePipelines([r])[0].stage,'interrupted');
 assert.deepEqual(fs.readdirSync(f.root),[]);
 assert.deepEqual(r.events[0].usage,{inputTokens:83,outputTokens:52});
 await f.pipeline.apply(ref(r));
 await f.pipeline.check(ref(r),f.pipeline.checkPlan(ref(r)));
 assert.ok(r.events.some(e=>e.stage==='evidence-review'&&e.provider==='codex'));
 assert.match(messages.at(-1).messages[0].content,/Actual npm test receipt/);
 assert.match(messages[1].messages[0].content,/Actual specialist reports/);
 assert.equal(messages.length,3);
 assert.match(messages[0].messages[0].content,/Live model catalog/);
 for(const call of messages)assert.doesNotMatch(call.system,/Available model choices/);
 assert.doesNotMatch(messages.at(-1).messages[0].content,/Live model catalog/);
 assert.equal(r.stage,'awaiting-acceptance');
 await f.pipeline.accept(ref(r));
 assert.equal(restorePipelines([r])[0].stage,'accepted');
 const forged=structuredClone(r);
 forged.events.find(e=>e.crewId!=='luffy').provider='claude';
 assert.throws(()=>restorePipelines([forged]),/recovery/);
});


test('normal pipeline start archives a complete prior group at execution capacity',async t=>{
 const f=fixture(t),first=await f.pipeline.start(f.args);await f.pipeline.cancel(ref(first));
 const originalExecutions=structuredClone(f.hub.localExecution.records),pipelines=[],executions=[];
 assert.equal(originalExecutions.length,2,'independent test proposal plus builder proposal');
 for(let i=0;i<10;i++){const pipeline=structuredClone(first),ids=new Map(originalExecutions.map((e,j)=>[e.id,'local-execution:prior-'+i+'-'+j]));pipeline.id='local-pipeline:prior-'+i;pipeline.executions=pipeline.executions.map(id=>ids.get(id));pipeline.executionId=ids.get(pipeline.executionId);pipeline.events=pipeline.events.map(e=>({...e,...(e.executionId?{executionId:ids.get(e.executionId)}:{})}));pipelines.push(pipeline);executions.push(...originalExecutions.map(e=>({...e,id:ids.get(e.id),pipelineId:pipeline.id})));}
 f.pipeline.records.splice(0,f.pipeline.records.length,...pipelines);f.hub.localExecution.records.splice(0,f.hub.localExecution.records.length,...executions);
 const next=await f.pipeline.start(f.args);assert.equal(next.stage,'awaiting-apply');assert.equal(f.hub.localExecution.records.length,20);
 const archived=f.hub.localWorkHistory.data.entries;assert.equal(archived.length,1);assert.equal(archived[0].group.executions.length,2);
 assert.equal(new Set([...f.hub.localExecution.records,...archived.flatMap(e=>e.group.executions)].map(e=>e.id)).size,22);
 await assert.rejects(f.hub.localExecution.apply({id:archived[0].group.executions[0].id}),/owning|not found|unavailable/i);
});
