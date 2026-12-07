const test=require('node:test');
const assert=require('node:assert/strict');
const {Growth}=require('../desktop/growth.cjs');
const {LocalCrew,initialLocalCrew,defaults}=require('../desktop/local-crew.cjs');
const {LocalCouncil,initialCouncils}=require('../desktop/local-council.cjs');
const {restoreTurns}=require('../desktop/council-turns.cjs');
const {createStateProjection}=require('../desktop/state-projection.cjs');
const {CREW_ROLES}=require('../desktop/crew-registry.cjs');

const objective='Count unread items by project.';
function fixture(){
 const calls=[],saves=[];
 const hub={state:{world:{residents:[]},tasks:[],localCrew:initialLocalCrew()},growth:new Growth(),
  project(id){assert.ok(['p','other'].includes(id));return {id};},persist(){saves.push(structuredClone(this.state.localCrew.councils??[]));},changed(){}};
 let beforeChat;
 const request=async(route,body,signal)=>{
  if(route==='tags')return {models:[{name:'fixed:local',size:1,details:{format:'gguf'}}]};
  if(route==='show')return {details:{format:'gguf'},model_info:{'test.context_length':32768}};
  const system=body.messages[0].content,crewId=system.match(/You are portraying (\w+)/)[1],prompt=body.messages.at(-1).content;
  const saved=saves.at(-1).at(-1).turns.findLast(t=>t.crewId===crewId);
  assert.equal(saved.outcome,'prepared','A persisted exact turn precedes every inference');
  calls.push({crewId,system,prompt,format:body.format,turn:saved});
  const override=await beforeChat?.(crewId,body,signal);
  const handoff=body.format?.properties?.sourceQuote;
  const roleField=handoff?Object.keys(body.format.properties).find(key=>!['answer','sourceQuote'].includes(key)):null;
  const text=handoff?JSON.stringify({answer:'Current report by '+crewId,[roleField]:Object.fromEntries(body.format.properties[roleField].required.map(part=>[part,body.format.properties[roleField].properties[part].enum?.[0]??'Fixture deliverable'])),sourceQuote:handoff.enum[0]}):body.format?.properties?.suppliedQuotes?JSON.stringify({answer:'One unread item.',suppliedQuotes:['unread'],nextSlice:'Count matching records',changes:['Filter by project before counting.'],acceptanceChecks:['Compare against the source rows.'],rejectedClaims:[],unknowns:[]}):body.format?.properties?.assignments?JSON.stringify({summary:'Read the rows.',assignments:[{crewId:'robin',objective:'Check the data'},{crewId:'franky',objective:'Design a function'}]}):'Current report by '+crewId;
  return {done:true,message:{role:'assistant',content:override??text}};
 };
 hub.localCrew=new LocalCrew(hub,{request});hub.localCouncil=new LocalCouncil(hub);
 for(const id of ['luffy','robin','franky','zoro','morgans'])hub.state.localCrew.profiles[id]={...defaults(id),model:'fixed:local',sessions:[]};
 return {hub,calls,saves,onChat(fn){beforeChat=fn;}};
}
function seed(hub){
 const parent={id:'earlier',projectId:'p',objective:'Earlier request',summary:'Shared conclusion',status:'ready',contributions:[
  {crewId:'robin',status:'ready',text:'Previous source key R-491'},
  {crewId:'franky',status:'ready',text:'Previous formula key F-327'}]};
 hub.localCouncil.records.push(parent);
 return parent;
}
test('two specialists receive only their own prior report and lessons, with attributed review and synthesis',async()=>{
 const {hub,calls}=fixture();seed(hub);
 await hub.localCrew.teach({crewId:'robin',projectId:'p',text:'PRIVATE ROBIN P'});
 await hub.localCrew.teach({crewId:'franky',projectId:'other',text:'PRIVATE OTHER PROJECT'});
 const result=await hub.localCouncil.start({projectId:'p',parentId:'earlier',objective,concurrency:2});
 await hub.localCouncil.report({id:result.id});
 const specialist=id=>calls.find(c=>c.crewId===id&&c.turn.stage==='specialist');
 assert.match(specialist('robin').prompt,/Previous source key R-491/);
 assert.doesNotMatch(specialist('robin').prompt,/F-327/);
 assert.match(specialist('franky').prompt,/Previous formula key F-327/);
 assert.doesNotMatch(specialist('franky').prompt,/R-491/);
 assert.equal(specialist('robin').turn.lessons,1);
 assert.equal(specialist('franky').turn.lessons,0);
 assert.ok(calls.every(c=>!c.system.includes('PRIVATE OTHER PROJECT')));
 assert.ok(calls.filter(c=>c.crewId!=='robin').every(c=>!c.system.includes('PRIVATE ROBIN P')));
 assert.equal(result.turns.length,6);
 assert.deepEqual(result.turns.find(t=>t.stage==='review').sources,['robin','franky']);
 assert.deepEqual(result.turns.find(t=>t.stage==='synthesis').sources,['robin','franky','zoro']);
 assert.deepEqual(result.turns.at(-1).sources,[]);
 const bulletinFormat=calls.at(-1).format;
 assert.ok(bulletinFormat.properties.attribution);
 assert.ok(bulletinFormat.properties.sourceQuote.enum.includes('"acceptanceEvaluated":false'));
 assert.doesNotMatch(JSON.stringify(bulletinFormat),/Count unread|PRIVATE ROBIN|Previous source key/);
 assert.doesNotMatch(calls.at(-1).prompt,/Shared conclusion|Previous source|Previous formula|Current report by/);
 assert.ok(result.turns.every(t=>t.outcome==='returned'&&Number.isFinite(t.endedAt)&&t.instructions.length===64));
 assert.notEqual(specialist('robin').turn.instructions,specialist('franky').turn.instructions);
 const projected=createStateProjection().snapshot(hub.state).localCrew.councils.at(-1);
 assert.deepEqual(projected.turns,result.turns);
 assert.doesNotMatch(JSON.stringify(result.turns),/Previous formula|Current report|PRIVATE/);
 assert.deepEqual(initialCouncils([result])[0].turns,result.turns);
});
test('new topics and failed, oversized or cross-project earlier reports cannot supply private continuity',async()=>{
 for(const mode of ['new','failed','oversized','cross-project']){
  const {hub,calls}=fixture(),parent=seed(hub);
  if(mode==='failed')parent.contributions[0].status='failed';
  if(mode==='oversized')parent.contributions[0].text+=' X'.repeat(1400);
  if(mode==='cross-project')parent.projectId='other';
  const args={projectId:'p',objective,crewIds:['robin'],...(mode==='new'?{}:{parentId:parent.id})};
  if(mode==='cross-project'){await assert.rejects(hub.localCouncil.start(args),/in this project/);assert.equal(calls.length,0);continue;}
  const council=await hub.localCouncil.start(args);
  assert.equal(council.turns[0].ownReport,false);
  assert.doesNotMatch(calls[0].prompt,/Previous source key/);
 }
});
test('a missing role or model response is distinct from finished work and a stopped prepared turn never replays',async()=>{
 const {hub,onChat}=fixture();
 onChat(id=>{if(id==='franky')throw Error('Synthetic model unavailable');});
 const c=await hub.localCouncil.start({projectId:'p',objective,crewIds:['robin','franky']});
 assert.equal(c.status,'partial');
 assert.equal(c.turns.find(t=>t.crewId==='franky').outcome,'failed');
 assert.deepEqual(c.turns.find(t=>t.stage==='review').sources,['robin']);
 const pending={...c.turns[0],outcome:'prepared'};delete pending.endedAt;
 assert.equal(restoreTurns([pending])[0].outcome,'unknown');
 assert.equal(initialCouncils([{...c,turns:undefined}])[0].turns,undefined);
 assert.deepEqual(restoreTurns([{...pending,startedAt:Number.MAX_SAFE_INTEGER}]),[]);
});
test('a foreign quote stays out of review, synthesis and the saved contribution',async()=>{
 const {hub,calls,onChat}=fixture();
 onChat(id=>id==='franky'?JSON.stringify({answer:'UNVERIFIED_FOREIGN_RESULT',implementationCheck:{change:'A plausible change.',expectedOutput:'The recorded value.'},sourceQuote:'A different project.'}):undefined);
 const record=await hub.localCouncil.start({projectId:'p',objective,crewIds:['franky','robin']});
 assert.equal(record.status,'partial');
 assert.equal(record.turns.find(turn=>turn.crewId==='franky').outcome,'rejected');
 assert.equal(record.contributions.find(c=>c.crewId==='franky').text,'');
 assert.deepEqual(record.turns.find(turn=>turn.stage==='review').sources,['robin']);
 for(const turn of calls.filter(c=>['review','synthesis'].includes(c.turn.stage))) assert.doesNotMatch(turn.prompt,/UNVERIFIED_FOREIGN_RESULT/);
});

test('stopping a running specialist preserves the interrupted receipt and never dispatches the queued specialist',async()=>{
 const {hub,calls,saves,onChat}=fixture();
 let entered;const ready=new Promise(resolve=>{entered=resolve;});
 onChat((id,body,signal)=>new Promise((resolve,reject)=>{entered();signal.addEventListener('abort',()=>reject(signal.reason),{once:true});}));
 const run=hub.localCouncil.start({projectId:'p',objective,crewIds:['robin','franky']});
 await ready;
 const interruptedImage=initialCouncils(saves.at(-1));
 assert.equal(interruptedImage[0].turns[0].outcome,'unknown');
 assert.equal(interruptedImage[0].status,'interrupted');
 await hub.localCouncil.stop({id:hub.localCouncil.records.at(-1).id});
 const record=await run;
 assert.equal(record.status,'interrupted');assert.deepEqual(record.turns.map(t=>t.outcome),['interrupted']);
 assert.equal(calls.length,1);
});
test('turn restoration bounds retention and discards unrecognized private metadata',()=>{
 const turns=Array.from({length:70},(_,i)=>({id:String(i),crewId:'robin',stage:'specialist',outcome:'returned',startedAt:i,endedAt:i+1,privateJournal:'DO NOT COPY',sources:['franky','franky','invalid']}));
 const result=restoreTurns(turns);assert.equal(result.length,64);assert.equal(result[0].id,'6');
 assert.deepEqual(result[0].sources,['franky']);assert.ok(!JSON.stringify(result).includes('DO NOT COPY'));
});
test('undurable turn preparation prevents inference and leaves no phantom turn',async()=>{
 const {hub,calls}=fixture(),old=hub.persist.bind(hub);
 hub.persist=()=>{if(hub.localCouncil.records.at(-1)?.turns?.some(t=>t.outcome==='prepared'))throw Error('Storage unavailable');old();};
 await assert.rejects(hub.localCouncil.start({projectId:'p',objective,crewIds:['robin','franky']}),/Could not record crew turn: Storage unavailable/);
 assert.equal(calls.length,0);assert.deepEqual(hub.localCouncil.records.at(-1).turns,[]);
});
test('a misquoted synthesis gets one constrained correction, retains the source reports and never reruns a specialist',async()=>{
 for(const rejectsAgain of [false,true]){
  const {hub,calls,onChat}=fixture();
  let attempts=0;
  onChat((id,body)=>{
   if(!body.format?.properties?.suppliedQuotes)return;
   const allowed=body.format.properties.suppliedQuotes.items.enum;
   attempts++;
   if(attempts===1)assert.equal(allowed,undefined);
   else {assert.deepEqual(allowed,[objective]);assert.match(body.messages.at(-1).content,/Current report by robin/);}
   return JSON.stringify({answer:'One unread item.',suppliedQuotes:[attempts===1||rejectsAgain?'Wrong literal':allowed[0]],nextSlice:'Count records',changes:['Filter by project'],acceptanceChecks:['Compare counts'],rejectedClaims:[],unknowns:[]});
  });
  const run=hub.localCouncil.start({projectId:'p',objective,crewIds:['robin']});
  if(rejectsAgain)await assert.rejects(run,/quotes must match/);else assert.equal((await run).status,'ready');
  assert.equal(attempts,2);assert.equal(calls.filter(c=>c.crewId==='robin').length,1);
  const turns=hub.localCouncil.records.at(-1).turns.slice(-2);
  assert.equal(turns[0].outcome,'rejected');assert.equal(turns[1].correction,true);
  assert.equal(turns[1].outcome,rejectsAgain?'rejected':'returned');
  assert.deepEqual(turns[1].sources,['robin','zoro']);
 }
});
test('all 15 displayed voice directions and examples match the production personality instructions',()=>{
 const {voiceInstructions}=require('../desktop/crew-voice.cjs'),voices=require('../desktop/crew-voices.json'),cards=require('../desktop/crew-instruction-cards.json');
 assert.equal(CREW_ROLES.length,15);
 for(const role of CREW_ROLES){
  const [direction,example]=voices[role.crewId];
  assert.ok(voiceInstructions(role.crewId).includes(direction));assert.ok(voiceInstructions(role.crewId).includes(example));assert.equal(cards[role.id].crewId,role.crewId);
 }
});
