const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {CREW_ROLES, crewBinding} = require('../desktop/crew-registry.cjs');
const {roleInstructions, workInstructions} = require('../desktop/crew-instructions.cjs');
const {Hub} = require('../desktop/hub.cjs');
const {receiptStore} = require('./helpers/receipt-store.cjs');

function fixture(t) {
 const hub = new Hub({home:process.cwd(), store:receiptStore({load:()=>({}), save:()=>{}, close:()=>{}}), catalog:{discoverProjects:()=>[{id:'p', name:'Fixture', path:process.cwd()}], discoverTools:()=>[], discoverAutomations:()=>[]}});
 t.after(()=>hub.close());
 hub.client.connected = true;
 hub.state.codex.status = 'connected';
 const calls = [];
 let seq = 0;
 hub.client.request = async(method, params)=>{
  calls.push({method, params});
  if (method === 'config/read') return {config:{}};
  if (method === 'thread/start') return {thread:{id:'card-thread-'+(++seq)}};
  if (method === 'turn/start') return {turn:{id:'card-turn-'+seq}};
  if (method === 'turn/interrupt') return {};
  throw Error('Unexpected fixture call: '+method);
 };
 return {hub, calls};
}
function assertCard(text, role, mode) {
 assert.equal((text.match(/\[Sunny role card:/g)||[]).length, 1);
 assert.ok(text.includes(`[Sunny role card: ${role}; mode=${mode};`));
 const member=CREW_ROLES.find(member=>member.id===role);
 assert.ok(text.includes(require('../desktop/crew-harness.cjs').behaviorFor(member.crewId).method));
}

test('fresh Windows CRLF checkout passes the same bundle freshness gate',t=>{
 const root=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'sunny-card-crlf-'));
 t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 for(const directory of ['scripts','desktop','docs/crew-instructions']) fs.mkdirSync(path.join(root,directory),{recursive:true});
 for(const relative of ['scripts/compile-crew-instructions.cjs','desktop/crew-bindings.json','desktop/crew-instruction-cards.json',...CREW_ROLES.map(role=>'docs/crew-instructions/'+role.crewId+'.md')]) {
  const source=fs.readFileSync(path.join(__dirname,'..',relative),'utf8').replace(/\r\n/g,'\n').replace(/\n/g,'\r\n');
  fs.writeFileSync(path.join(root,relative),source);
 }
 const child=require('node:child_process').spawnSync(process.execPath,['scripts/compile-crew-instructions.cjs','--check'],{cwd:root,encoding:'utf8'});
 assert.equal(child.status,0,child.stderr);
});

test('packaged bundle exactly matches all fifteen reviewed cards and canonical registry',()=>{
 const bundle = fs.readFileSync(path.join(__dirname,'../desktop/crew-instruction-cards.json'),'utf8');
 assert.equal(bundle.replace(/\r\n/g, '\n'), require('../scripts/compile-crew-instructions.cjs').compile());
 assert.equal(Object.keys(JSON.parse(bundle)).length, 15);
 for (const role of CREW_ROLES) {
  const mode = role.crewId === 'morgans' ? 'reporter' : 'advice';
  const text = roleInstructions(role.crewId, mode);
  assertCard(text,role.id,mode);
  assert.match(text,/grants no approval, tool access or acceptance authority/);
 }
 for (const id of ['../../outside','builder','unknown','__proto__']) assert.throws(()=>roleInstructions(id,'work'));
 assert.throws(()=>roleInstructions('morgans','work'),/sanitized/);
 assert.throws(()=>roleInstructions('franky','reporter'),/sanitized/);
 assert.throws(()=>workInstructions(crewBinding('law',{}),{}),/Recruit/);
 assert.throws(()=>workInstructions({...crewBinding('franky',{}),roleId:'reviewer'},{}),/revision/);
});

test('actual Hub starts inject only the selected card without changing authority',async t=>{
 for (const role of CREW_ROLES.filter(r=>r.crewId!=='morgans')) await t.test(role.crewId,async t=>{
  const {hub,calls}=fixture(t);
  for (const resident of hub.state.world.residents) resident.recruited=true;
  await hub.start({projectId:'p',crewId:role.crewId,prompt:'Review supplied fixture evidence.'});
  const launch=calls.find(c=>c.method==='thread/start').params;
  assertCard(launch.developerInstructions,role.id,'work');
  assert.equal(launch.approvalPolicy,role.crewId==='luffy'?'never':'on-request');
  assert.equal(launch.sandbox,role.crewId==='luffy'?'read-only':'workspace-write');
  if (role.crewId==='luffy') assert.ok(launch.dynamicTools.some(tool=>tool.name==='sunny_delegate'));
  else assert.ok(!launch.dynamicTools?.some(tool=>tool.name==='sunny_delegate'));
  assert.deepEqual(hub.state.tasks[0].selectedSkills,[]);
 });
});

test('legacy captain replacement and delegated worker use their own cards',async t=>{
 const {hub,calls}=fixture(t);
 const task={id:'old',threadId:'old-thread',projectId:'p',crewId:'luffy',status:'finished',messages:[]};
 hub.state.tasks.push(task);
 await hub.send(task.id,'Review this fixture.');
 assertCard(calls.find(c=>c.method==='thread/start').params.developerInstructions,'coordinator','work');
 await hub.start({projectId:'p',crewId:'franky',prompt:'Bounded implementation fixture.'},{parentTaskId:task.id,resolvedSkills:[]});
 assertCard(calls.filter(c=>c.method==='thread/start').at(-1).params.developerInstructions,'builder','work');
});

test('unrecruited residents cannot launch and reporter remains packet-only',async t=>{
 const {hub,calls}=fixture(t);
 await assert.rejects(hub.start({projectId:'p',crewId:'law',prompt:'Fixture.'}),/Recruit/);
 assert.equal(calls.length,0);
 await assert.rejects(hub.start({projectId:'p',crewId:'morgans',prompt:'Arbitrary work.'}),/blimp/);
 await hub.start({projectId:'p',crewId:'morgans',prompt:'Sanitized fixture: record r, observed 1, pending review.'},{reporter:true});
 const launch=calls.find(c=>c.method==='thread/start').params;
 assertCard(launch.developerInstructions,'reporter','reporter');
 assert.equal(launch.sandbox,'read-only');
 assert.equal(launch.approvalPolicy,'never');
 assert.equal(launch.dynamicTools,undefined);
 assert.equal(launch.config.features.shell_tool,false);
 assert.equal(launch.config.features.apps,false);
 assert.equal(launch.config.web_search,'disabled');
});

test('fictional discussions never inherit work cards',async()=>{
 const {CrewChat}=require('../desktop/crew-chat.cjs');
 const chat=new CrewChat(),calls=[];
 chat.client={connect:async()=>{},close(){},request:async(method,params)=>{calls.push({method,params});return method==='config/read'?{config:{}}:{thread:{id:'discussion'}};}};
 chat.reply=async()=> 'A fictional conversation.';
 await chat.run({home:process.cwd(),cwd:process.cwd(),crew:['luffy','franky'],topic:'Rest',context:()=>'',onMessage(){}});
 for(const {params} of calls.filter(c=>c.method==='thread/start')) {
  assert.doesNotMatch(params.developerInstructions,/Sunny role card/);
  assert.equal(params.sandbox,'read-only');
  assert.equal(params.approvalPolicy,'never');
 }
});

test('pipeline personas use canonical cards independently of provider or saved preferences',()=>{
 const {persona}=require('../desktop/pipeline-routing.cjs');
 for (const role of CREW_ROLES) {
  const profile={instructions:'Keep my preference.'},before=structuredClone(profile);
  assertCard(persona(role.crewId,profile),role.id,role.crewId==='morgans'?'reporter':'pipeline');
  assert.deepEqual(profile,before);
 }
});
