const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {EventEmitter}=require('node:events');
const routing=require('../desktop/pipeline-routing.cjs'),model=require('../desktop/pipeline-model.cjs');
const realCatalog=model.catalog,realGenerate=model.generate;
const {LocalPipeline,restorePipelines}=require('../desktop/local-pipeline.cjs'),{LocalExecution}=require('../desktop/local-execution.cjs'),{TaskGate}=require('../desktop/core.cjs');
function plan(all=false){const assigned={robin:'criteria',usopp:'tests',franky:'implementation',zoro:'review'};return {summary:'Luffy selects useful specialists and an independent reviewer.',assignments:routing.roster().filter(r=>r.crewId!=='luffy'&&(all||assigned[r.crewId])).map(r=>({crewId:r.crewId,job:assigned[r.crewId]||(r.crewId==='morgans'?'reporter':'specialist'),provider:['franky','zoro'].includes(r.crewId)?'codex':'ollama',model:['franky','zoro'].includes(r.crewId)?'remote-fixture':'fixture',objective:'Contribute '+r.specialty,reason:r.crewId==='franky'?'Codex for implementation complexity':'Local specialty for this bounded task'}))};}
function fixture(t,{all=true,broken=false}={}){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'sunny-hybrid-test-'));t.after(()=>fs.rmSync(root,{recursive:true,force:true}));const calls=[];
 const hub={home:os.homedir(),state:{localCrew:{},settings:{}},gate:new TaskGate(),localCouncil:{},assertOpenForEffect(){},project(){return {id:'p',path:root};},markDirty(){},changed(){},async persist(){},localCrew:{scope(){},profile(){return {model:'fixture',instructions:'Personal preference: explain concrete tradeoffs.'};},async models(){return [{name:'fixture'}];}}};
 t.mock.method(model,'catalog',async(h,policy)=>[{provider:'ollama',model:'fixture'},...(policy==='hybrid'?[{provider:'codex',model:'remote-fixture'}]:[])]);
 t.mock.method(model,'generate',async(_hub,o)=>{calls.push(o);await o.onModel({model:o.model||(o.provider==='codex'?'remote-fixture':'fixture'),provider:o.provider||'ollama'});let value;
  if(o.format.properties.assignments)value=plan(all);
  else if(o.format.properties.provider)value={summary:'Use Codex to repair the failing implementation.',provider:'codex'};
  else if(o.format.properties.edits){const files=JSON.parse(o.messages[1].content.split('Selected source files:\n')[1]);value={summary:'Concrete proposal.',edits:files.map(f=>({path:f.path,before:f.exists?f.text:'',after:f.path==='package.json'?'{"scripts":{"test":"node --test app.test.cjs"}}':f.path==='app.test.cjs'?"require('node:test')('sum',()=>require('node:assert/strict').equal(require('./app.cjs').sum(2,3),5));":'exports.sum=(a,b)=>'+(broken&&!f.exists?'a-b':'a+b')+';'}))};}
  else value={summary:'Concrete bounded contribution, with no invented actions.',...(o.format.properties.deliverable?{deliverable:'Concrete fixture example: sum(2,3) returns 5.',application:'Use the example in acceptance criteria.',limitations:'Planning example only; no execution observed.'}:{}),...(o.format.properties.approved?{approved:true}:{}),...(o.format.properties.checks?{checks:Object.fromEntries(['contract','tests','execution'].map(key=>[key,{status:key==='execution'&&o.messages[0].content.includes('Perform reviewing')?'unknown':'pass',evidence:key==='execution'&&o.messages[0].content.includes('Perform reviewing')?'':o.messages[1].content.slice(0,40),reason:'Explicit fixture judgment for integration coverage.'}]))}:{})};
  return {done:true,message:{role:'assistant',content:JSON.stringify(value)}};
 });
 hub.localExecution=new LocalExecution(hub);hub.localPipeline=new LocalPipeline(hub);return {hub,p:hub.localPipeline,calls,root,args:{projectId:'p',objective:'Create a tiny CommonJS project. PRIVATE_REQUEST_MARKER',paths:[],newPaths:['app.cjs','app.test.cjs','package.json'],testPaths:['app.test.cjs'],routingPolicy:'hybrid'}};
}
const ref=r=>({id:r.id,revision:r.revision});
test('contradictory model review cannot approve file application',async t=>{
 const f=fixture(t),generate=model.generate;
 t.mock.method(model,'generate',async(...args)=>{const answer=await generate(...args);if(args[1].format.properties.checks){const value=JSON.parse(answer.message.content);value.checks.tests.status='fail';answer.message.content=JSON.stringify(value);}return answer;});
 await assert.rejects(f.p.start(f.args),/contradicts/);
 const r=f.p.records.at(-1);assert.equal(r.stage,'failed');assert.equal(fs.existsSync(path.join(f.root,'app.cjs')),false);
 assert.equal(r.events.some(e=>e.stage==='reviewing'&&e.approved),false);
 await assert.rejects(f.p.apply(ref(r)),/Review this pipeline/);
});
test('all fifteen personalities are distinct and all eligible crew can be assigned',()=>{
 const roster=routing.roster();assert.equal(roster.length,15);assert.equal(new Set(roster.map(r=>routing.persona(r.crewId))).size,15);assert.equal(routing.validatePlan(plan(true),'hybrid').assignments.length,14);
 for(const r of roster)assert.match(routing.persona(r.crewId),new RegExp(r.crewId));
 for(const bad of [{...plan(),assignments:plan().assignments.map(a=>({...a,crewId:'franky'}))},{...plan(),assignments:[...plan().assignments,{crewId:'morgans',job:'implementation',provider:'ollama',reason:'x',objective:'x'}]}])assert.throws(()=>routing.validatePlan(bad,'hybrid'),/assignment|distinct/);
 assert.throws(()=>routing.validatePlan(plan(),'local'),/provider/);
});
test('Luffy routes full roster, hybrid proposals use normal approvals, reporter receives sanitized facts',async t=>{
 const f=fixture(t,{all:true}),r=await f.p.start(f.args);assert.equal(r.stage,'awaiting-apply');assert.equal(r.plan.assignments.length,14);assert.deepEqual(fs.readdirSync(f.root),[]);
 assert.equal(r.coordinator,'codex');assert.equal(r.coordinatorModel,'remote-fixture');assert.equal(f.p.execution(r).provider,'codex');assert.equal(f.calls.filter(c=>c.format.properties.edits).find(c=>c.crewId==='franky').provider,'codex');
 await f.p.apply(ref(r));await f.p.check(ref(r),f.p.checkPlan(ref(r)));assert.equal(r.stage,'awaiting-acceptance');await f.p.accept(ref(r));assert.equal(r.stage,'accepted');assert.equal(new Set(r.events.map(e=>e.crewId)).size,15);
 const morgans=f.calls.find(c=>c.crewId==='morgans');assert.ok(morgans);assert.ok(!JSON.stringify(morgans.messages).includes('PRIVATE_REQUEST_MARKER'));assert.ok(!JSON.stringify(morgans.messages).includes('Personal preference'));assert.ok(!morgans.messages[1].content.includes('app.cjs'));assert.match(morgans.messages[1].content,/awaiting captain acceptance/);
 for(const call of f.calls)assert.match(call.messages[0].content,new RegExp('You are '+call.crewId));assert.equal(restorePipelines([r])[0].stage,'accepted');
});
test('hybrid repair reconsiders provider without rewriting independent tests or recipe',async t=>{
 const f=fixture(t,{broken:true}),r=await f.p.start(f.args);await f.p.apply(ref(r));const immutable=['app.test.cjs','package.json'].map(p=>fs.readFileSync(path.join(f.root,p),'utf8'));await f.p.check(ref(r),f.p.checkPlan(ref(r)));assert.equal(r.stage,'needs-repair');await f.p.repair(ref(r));assert.equal(r.coordinator,'codex');assert.equal(r.coordinatorModel,'remote-fixture');assert.equal(f.p.execution(r).provider,'codex');await f.p.apply(ref(r));await f.p.check(ref(r),f.p.checkPlan(ref(r)));assert.equal(r.stage,'awaiting-acceptance');assert.deepEqual(['app.test.cjs','package.json'].map(p=>fs.readFileSync(path.join(f.root,p),'utf8')),immutable);
});
test('local-only rejects remote routing before any proposal or write',async t=>{
 const f=fixture(t);await assert.rejects(f.p.start({...f.args,routingPolicy:'local'}),/provider/);assert.deepEqual(fs.readdirSync(f.root),[]);assert.equal(f.calls.length,1);
});
test('missing local Luffy uses explicit hybrid coordinator binding for later stages',async t=>{
 const f=fixture(t);f.hub.localCrew.profile=id=>({model:id==='luffy'?'missing':'fixture'});const r=await f.p.start(f.args);assert.equal(r.coordinator,'codex');await f.p.apply(ref(r));await f.p.check(ref(r),f.p.checkPlan(ref(r)));assert.ok(f.calls.filter(c=>c.crewId==='luffy').every(c=>c.provider==='codex'));
});
test('saved hybrid policy and pending model metadata fail closed when malformed',async t=>{
 const f=fixture(t),r=await f.p.start(f.args);for(const patch of [{routingPolicy:'unknown'},{plan:{summary:'x',assignments:[]}},{pendingProvider:{provider:'other'}},{events:{}},{routingPolicy:'local'}])assert.throws(()=>restorePipelines([{...r,...patch}]),/recovery/);
});
function codexFactory(t,{tool=false,hold=false}={}){
 const {CrewChat}=require('../desktop/crew-chat.cjs'),chat=new CrewChat(),client=new EventEmitter(),calls=[];let closed=false;
 client.connect=async()=>{};client.close=()=>{closed=true;client.emit('disconnected','closed');};client.rejectRequest=()=>{};
 client.request=async(method,args)=>{calls.push({method,args});if(method==='account/read')return {account:{type:'chatgpt'}};if(method==='model/list')return {data:[{model:'catalog-model',isDefault:true,supportedReasoningEfforts:[{reasoningEffort:'low'}]}]};if(method==='config/read')return {config:{mcp_servers:{private:{}},apps:{mail:{}}}};if(method==='thread/start')return {thread:{id:'t'}};if(method==='turn/start'){if(!hold)setImmediate(()=>{client.emit('notification',{method:'item/started',params:{threadId:'t',item:{type:tool?'fileChange':'userMessage'}}});if(!tool){client.emit('notification',{method:'item/completed',params:{threadId:'t',item:{type:'agentMessage',text:'{"summary":"Ready"}'}}});client.emit('notification',{method:'turn/completed',params:{threadId:'t',turn:{status:'completed'}}});}});return {turn:{id:'turn'}};}};
 chat.client=client;return {factory:()=>chat,calls,client,closed:()=>closed};
}
test('Codex adapter uses live catalog, isolated ephemeral read-only no-tool session and structured output',async t=>{
 const f=codexFactory(t),bindings=[];const result=await model.codexReply({home:os.homedir(),state:{settings:{}}},{messages:[{content:'persona'},{content:'bounded evidence'}],format:{type:'object'},signal:new AbortController().signal,onModel:async b=>bindings.push(b)},f.factory);
 assert.equal(result.message.content,'{"summary":"Ready"}');assert.equal(bindings[0].model,'catalog-model');const thread=f.calls.find(c=>c.method==='thread/start').args;assert.equal(thread.ephemeral,true);assert.equal(thread.sandbox,'read-only');assert.equal(thread.approvalPolicy,'never');assert.equal(thread.config.features.shell_tool,false);assert.equal(thread.config.mcp_servers.private.enabled,false);assert.equal(thread.config.apps.mail.enabled,false);assert.equal(thread.config.project_doc_max_bytes,0);assert.deepEqual(thread.dynamicTools,[]);assert.ok(!fs.existsSync(thread.cwd));assert.equal(f.closed(),true);assert.deepEqual(f.calls.find(c=>c.method==='turn/start').args.outputSchema,{type:'object'});
});
test('Codex tool attempts and cancellation fail before accepting a reply',async t=>{
 const options={messages:[{content:'persona'},{content:'evidence'}],format:{type:'object'},onModel:async()=>{}};
 const tool=codexFactory(t,{tool:true});await assert.rejects(model.codexReply({home:os.homedir(),state:{}},{...options,signal:new AbortController().signal},tool.factory),/non-message/);assert.equal(tool.closed(),true);
 const held=codexFactory(t,{hold:true}),controller=new AbortController();const pending=model.codexReply({home:os.homedir(),state:{}},{...options,signal:controller.signal},held.factory);while(!held.calls.some(c=>c.method==='turn/start'))await new Promise(r=>setImmediate(r));controller.abort();await assert.rejects(pending,/cancelled|abort/i);assert.equal(held.client.listenerCount('notification'),0);
});
test('provider intent persistence failure prevents remote dispatch',async t=>{
 const f=codexFactory(t);await assert.rejects(model.codexReply({home:os.homedir(),state:{}},{messages:[{content:'persona'},{content:'evidence'}],format:{type:'object'},signal:new AbortController().signal,onModel:async()=>{throw Error('storage failed');}},f.factory),/storage failed/);assert.ok(!f.calls.some(c=>c.method==='thread/start'));assert.equal(f.closed(),true);
});

test('long independent test handoff reaches builder intact without expanding user prompt limit',async t=>{
 const f=fixture(t);const original=model.generate;let expected;
 t.mock.method(model,'generate',async(h,o)=>{const result=await original(h,o);if(o.crewId==='usopp'&&o.format.properties.edits){const value=JSON.parse(result.message.content);value.edits[0].after+='\n/*'+('independent-evidence '.repeat(210))+'END_INDEPENDENT_TESTS*/';expected=value.edits[0].after;result.message.content=JSON.stringify(value);}return result;});
 const r=await f.p.start(f.args);assert.equal(r.stage,'awaiting-apply');const builder=f.calls.find(c=>c.crewId==='franky'&&c.format.properties.edits);assert.ok(builder.messages[1].content.includes(JSON.stringify(expected)));assert.ok(f.p.execution(r).edits.some(e=>e.after===expected));
});
test('Codex pre-aborted request closes owned client without dispatch',async t=>{
 const f=codexFactory(t),controller=new AbortController();controller.abort();await assert.rejects(model.codexReply({state:{}},{signal:controller.signal},f.factory),/abort/i);assert.equal(f.calls.length,0);assert.equal(f.closed(),true);
});


test('new pipelines reject partial plans before proposals; historical partial plans remain readable',async t=>{
 const f=fixture(t,{all:false});await assert.rejects(f.p.start(f.args),/every crewmate/);assert.deepEqual(fs.readdirSync(f.root),[]);assert.equal(f.calls.length,1);
 assert.doesNotThrow(()=>routing.validatePlan(plan(),'hybrid'));
});

test('every completed assignment requires actual stage evidence and blocks acceptance if removed',async t=>{
 const f=fixture(t),r=await f.p.start(f.args);await f.p.apply(ref(r));await f.p.check(ref(r),f.p.checkPlan(ref(r)));
 const ui=require('../src/pipelineContributions.ts').pipelineContributions;assert.equal(routing.contributions(r).filter(c=>c.complete).length,15);assert.deepEqual(ui(r),routing.contributions(r));
 for(const id of routing.roster().map(a=>a.crewId)){
  const partial=structuredClone(r);partial.events=partial.events.filter(e=>e.crewId!==id);
  assert.throws(()=>routing.assertContributions(partial),/incomplete/);assert.equal(ui(partial).find(c=>c.crewId===id).complete,false);assert.throws(()=>restorePipelines([partial]),/recovery/);
 }
 const historical=structuredClone(r);delete historical.participation;delete historical.modelRouting;delete historical.modelDecisions;delete historical.coordinatorModel;historical.plan=plan();historical.events=historical.events.filter(e=>['luffy','robin','usopp','franky','zoro'].includes(e.crewId));assert.equal(restorePipelines([historical])[0].stage,'interrupted');
 r.events=r.events.filter(e=>e.crewId!=='brook');await assert.rejects(f.p.accept(ref(r)),/brook/);assert.notEqual(r.stage,'accepted');
});

test('roster completion rejects mismatched provider, failed review and unlinked file proposals',async t=>{
 const f=fixture(t),r=await f.p.start(f.args);await f.p.apply(ref(r));await f.p.check(ref(r),f.p.checkPlan(ref(r)));
 for(const alter of [x=>x.events.find(e=>e.crewId==='brook').provider='codex',x=>x.events.find(e=>e.stage==='evidence-review').approved=false,x=>delete x.events.find(e=>e.stage==='preparing-tests').executionId,x=>delete x.events.find(e=>e.crewId==='brook').contribution]){const bad=structuredClone(r);alter(bad);assert.throws(()=>routing.assertContributions(bad),/incomplete/);}
 const spec=f.calls.find(c=>c.messages[0].content.includes('Perform specifying'));for(const a of r.plan.assignments.filter(a=>a.job==='specialist'))assert.ok(spec.messages[1].content.includes(a.crewId+':'));
});

test('approved specialist and builder model requests preserve all fifteen completion evidence',async t=>{
 const f=fixture(t),base=model.generate;t.mock.method(model,'catalog',async()=>[{provider:'ollama',model:'fixture'},{provider:'codex',model:'remote-fixture'},{provider:'codex',model:'alternate'}]);
 const requested=new Set();t.mock.method(model,'generate',async(h,o)=>{const answer=await base(h,o);if(['brook','franky'].includes(o.crewId)&&!requested.has(o.crewId)){requested.add(o.crewId);const value=JSON.parse(answer.message.content);value.modelRequest={provider:'codex',model:'alternate',reason:'Need stronger reasoning for this precise assignment.'};answer.message.content=JSON.stringify(value);}return answer;});
 const r=await f.p.start(f.args);assert.equal(r.modelDecisions.length,2);assert.ok(r.modelDecisions.every(d=>d.status==='approved'));assert.equal(f.p.execution(r).model,'alternate');assert.equal(r.plan.assignments.find(a=>a.crewId==='brook').provider,'ollama');assert.equal(r.events.find(e=>e.crewId==='brook').model,'alternate');for(const d of r.modelDecisions)assert.equal(r.events.find(e=>e.crewId===d.crewId).reason,d.decisionReason);
 await f.p.apply(ref(r));await f.p.check(ref(r),f.p.checkPlan(ref(r)));routing.assertContributions(r);assert.deepEqual(require('../src/pipelineContributions.ts').pipelineContributions(r),routing.contributions(r));await f.p.accept(ref(r));assert.equal(restorePipelines([r])[0].stage,'accepted');
 const bad=structuredClone(r);bad.modelDecisions[0].status='denied';assert.throws(()=>routing.assertContributions(bad),/incomplete/);
});

test('denied request stops without alternate dispatch or file effects',async t=>{
 const f=fixture(t),base=model.generate;let asked=false;t.mock.method(model,'generate',async(h,o)=>{if(o.messages[0].content.includes('Review this model-switch request')){await o.onModel({provider:o.provider,model:o.model});return {done:true,message:{role:'assistant',content:JSON.stringify({approved:false,summary:'The current model is sufficient for this bounded brief.'})}};}const answer=await base(h,o);if(o.crewId==='brook'&&!asked){asked=true;const value=JSON.parse(answer.message.content);value.modelRequest={provider:'codex',model:'remote-fixture',reason:'Request a different reasoning model for this brief.'};answer.message.content=JSON.stringify(value);}return answer;});
 await assert.rejects(f.p.start(f.args),/declined/);const r=f.p.records[0];assert.equal(r.modelDecisions[0].status,'denied');assert.equal(f.calls.filter(c=>c.crewId==='brook').length,1);assert.deepEqual(fs.readdirSync(f.root),[]);assert.equal(restorePipelines([r])[0].stage,'failed');
});

test('local-only model requests cannot cross provider policy',async t=>{
 const f=fixture(t),base=model.generate;t.mock.method(model,'generate',async(h,o)=>{const answer=await base(h,o),v=JSON.parse(answer.message.content);if(v.assignments)for(const a of v.assignments){a.provider='ollama';a.model='fixture';}if(o.crewId==='brook')v.modelRequest={provider:'codex',model:'remote-fixture',reason:'Request a remote model despite local-only policy.'};answer.message.content=JSON.stringify(v);return answer;});await assert.rejects(f.p.start({...f.args,routingPolicy:'local'}),/Invalid model-switch/);assert.ok(f.calls.every(c=>c.provider==='ollama'));assert.deepEqual(fs.readdirSync(f.root),[]);
});

test('each character gets one request and each pipeline at most three, with no retry on failure',async t=>{
 const f=fixture(t),base=model.generate;const requested=new Set();t.mock.method(model,'generate',async(h,o)=>{const answer=await base(h,o);if(['nami','sanji','chopper','brook'].includes(o.crewId)&&!requested.has(o.crewId)){requested.add(o.crewId);const v=JSON.parse(answer.message.content);v.modelRequest={provider:'codex',model:'remote-fixture',reason:'A stronger reasoning model is needed for this assignment.'};answer.message.content=JSON.stringify(v);}return answer;});await assert.rejects(f.p.start(f.args),/limit reached/);assert.equal(f.p.records[0].modelDecisions.length,3);assert.deepEqual(fs.readdirSync(f.root),[]);
});

test('unavailable requests and failed decision persistence never dispatch replacement',async t=>{
 for(const storageFailure of [false,true]){await t.test(String(storageFailure),async t=>{const f=fixture(t),base=model.generate;t.mock.method(model,'generate',async(h,o)=>{const a=await base(h,o);if(o.crewId==='brook'){const v=JSON.parse(a.message.content);v.modelRequest={provider:'codex',model:storageFailure?'remote-fixture':'not-in-catalog',reason:'Need more reasoning capacity for this bounded brief.'};a.message.content=JSON.stringify(v);}return a;});if(storageFailure)f.hub.persist=async()=>{if(f.p.records[0]?.modelDecisions.some(d=>d.status==='approved'))throw Error('decision storage failure');};await assert.rejects(f.p.start(f.args),storageFailure?/storage failure/:/unavailable/);assert.equal(f.calls.filter(c=>c.crewId==='brook').length,1);assert.deepEqual(fs.readdirSync(f.root),[]);});}
});

test('routed adapter rejects chained requests and does not retry transport errors',async t=>{
 let calls=0;t.mock.method(model,'generate',async()=>{calls++;return {done:true,message:{role:'assistant',content:JSON.stringify({summary:'provisional',modelRequest:{provider:'codex',model:'second',reason:'Need reasoning'}})}};});const options={format:{type:'object',properties:{summary:{type:'string'}},required:['summary']},messages:[{role:'system',content:'Persona'}]};await assert.rejects(model.routedGenerate({},options,async()=>({provider:'codex',model:'second'})),/Repeated/);assert.equal(calls,2);calls=0;t.mock.method(model,'generate',async()=>{calls++;throw Error('transport uncertain');});await assert.rejects(model.routedGenerate({},options,async()=>{throw Error('must not switch');}),/transport uncertain/);assert.equal(calls,1);
});

test('explicit Codex model is validated against live catalog before dispatch',async t=>{
 const f=codexFactory(t);await assert.rejects(model.codexReply({home:os.homedir(),state:{settings:{}}},{model:'invented-model',messages:[{content:'persona'}],format:{type:'object'},signal:new AbortController().signal,onModel:async()=>{}},f.factory),/current Codex catalog/);assert.ok(!f.calls.some(c=>c.method==='thread/start'));
});

test('saved model switch provenance and unfinished decisions fail closed without replay',async t=>{
 const f=fixture(t),r=await f.p.start(f.args);const base={crewId:'brook',stage:'consulting',from:{provider:'ollama',model:'fixture'},to:{provider:'codex',model:'remote-fixture'},reason:'Need more reasoning for this bounded brief.',status:'pending',revision:r.revision};const pending=structuredClone(r);pending.stage='consulting';pending.modelDecisions=[base];assert.equal(restorePipelines([pending])[0].stage,'interrupted');
 for(const change of [d=>d.from.model='invented',d=>d.to.provider='unknown',d=>d.revision=r.revision+1,d=>d.stage='applying',d=>d.to.extra='untrusted',d=>d.status='approved']){const bad=structuredClone(pending);change(bad.modelDecisions[0]);assert.throws(()=>restorePipelines([bad]),/recovery/);}
 const duplicate=structuredClone(pending);duplicate.modelDecisions.push({...base});assert.throws(()=>restorePipelines([duplicate]),/recovery/);
});

test('catalog excludes Codex for local policy and validates explicit Ollama model at dispatch',async t=>{
 let remote=0;const h={home:os.homedir(),client:{connected:true,async request(method){remote++;return method==='account/read'?{account:{}}:{data:[{model:'visible'},{model:'hidden',hidden:true}]};}},localCrew:{async models(){return [{name:'local'}];},profile(){return {model:'local'};}}};assert.deepEqual((await realCatalog(h,'local',new AbortController().signal)).map(m=>m.model),['local']);assert.equal(remote,0);assert.deepEqual((await realCatalog(h,'hybrid',new AbortController().signal)).map(m=>m.model),['local','visible']);await assert.rejects(realGenerate(h,{crewId:'brook',model:'missing',messages:[],signal:new AbortController().signal}),/downloaded model/);
});

test('routed schema declares every field required for strict Codex output',async t=>{
 t.mock.method(model,'generate',async(_h,o)=>{assert.deepEqual([...o.format.required].sort(),Object.keys(o.format.properties).sort());assert.deepEqual(o.format.properties.modelRequest.anyOf[0],{type:'null'});return {done:true,message:{role:'assistant',content:'{"summary":"Complete","modelRequest":null}'}};});const result=await model.routedGenerate({},{format:{type:'object',additionalProperties:false,required:['summary'],properties:{summary:{type:'string'}}},messages:[{role:'system',content:'Persona'}]},async()=>assert.fail('No request'));assert.deepEqual(JSON.parse(result.message.content),{summary:'Complete'});
});

test('worker receives its actual current model before and after an approved switch',async t=>{
 let turn=0;t.mock.method(model,'generate',async(_h,o)=>{const expected=turn++?{provider:'codex',model:'second'}:{provider:'ollama',model:'first'};assert.ok(o.messages[0].content.includes('Current model binding: '+JSON.stringify(expected)));return {done:true,message:{role:'assistant',content:JSON.stringify({summary:'Brief',modelRequest:turn===1?{provider:'codex',model:'second',reason:'Concrete model limitation'}:null})}};});await model.routedGenerate({},{provider:'ollama',model:'first',format:{type:'object',required:['summary'],properties:{summary:{type:'string'}}},messages:[{role:'system',content:'Brook persona'}]},async()=>({provider:'codex',model:'second'}));assert.equal(turn,2);
});

test('hybrid coordination starts on available Codex while local-only never selects it',()=>{
 const catalog=[{provider:'ollama',model:'configured-local'},{provider:'ollama',model:'other-local'},{provider:'codex',model:'live-remote'}];
 assert.deepEqual(routing.coordinator(catalog,'hybrid','configured-local'),catalog[2]);
 assert.deepEqual(routing.coordinator(catalog,'local','configured-local'),catalog[0]);
 assert.deepEqual(routing.coordinator(catalog.slice(0,2),'hybrid','other-local'),catalog[1]);
 assert.equal(routing.coordinator([catalog[2]],'local','configured-local'),undefined);
 assert.equal(routing.coordinator([],'hybrid',''),undefined);
});
