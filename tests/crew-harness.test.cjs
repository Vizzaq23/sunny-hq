const test=require('node:test');
const assert=require('node:assert/strict');
const {behaviorFor,handoffContract}=require('../desktop/crew-harness.cjs');
const {CREW_ROLES}=require('../desktop/crew-registry.cjs');
const {roleInstructions}=require('../desktop/crew-instructions.cjs');

const expected={
 luffy:'decision',nami:'dependencyPlan',franky:'implementationCheck',zoro:'counterexample',usopp:'testCase',
 robin:'sourceFinding',sanji:'interactionCheck',chopper:'diagnosticProbe',brook:'sampleCopy',jinbe:'rollbackCheck',
 law:'stateInvariant',ace:'experiment',vivi:'userQuestion',perona:'creativeCritique',morgans:'attribution'
};
test('all registered roles have distinct methods and the intended work product',()=>{
 assert.deepEqual(CREW_ROLES.map(r=>r.crewId).sort(),Object.keys(expected).sort());
 assert.equal(new Set(Object.keys(expected).map(id=>behaviorFor(id).method)).size,15);
 for(const [id,field] of Object.entries(expected)){
  assert.equal(behaviorFor(id).field,field);
  const prompt=roleInstructions(id,id==='morgans'?'reporter':'work');
  assert.ok(prompt.includes(behaviorFor(id).method));
  for(const other of Object.keys(expected).filter(key=>key!==id))assert.ok(!prompt.includes(behaviorFor(other).method));
 }
});
test('handed-off quotes are literal excerpts from the current admitted material',()=>{
 const contract=handoffContract('zoro','review','One case is still open.');
 const result={answer:'The record leaves the case open.',counterexample:{challengedClaim:'It is closed.',discriminatingCase:'Closing it now would contradict the source.'},sourceQuote:'One case is still open.'};
 assert.match(contract.render(JSON.stringify(result)),/Discriminating case — Closing it/);
 assert.deepEqual(contract.format.required,['answer','counterexample','sourceQuote']);
 assert.throws(()=>contract.render(JSON.stringify({...result,sourceQuote:'already closed'})),{code:'CREW_SOURCE_MISMATCH'});
 for(const bad of [[],{},null,{...result,counterexample:' '},{...result,answer:'a'.repeat(2401)},
  {...result,approval:true},{...result,sourceQuote:' '},{...result,counterexample:42},{...result,counterexample:{challengedClaim:'The case is closed.',discriminatingCase:'Not applicable at this stage.'}}])assert.throws(()=>contract.render(JSON.stringify(bad)));
 assert.throws(()=>contract.render('ordinary prose'));
});
test('reporter and review contracts only accept the owning route',()=>{
 for(const [id,stage] of [['morgans','specialist'],['robin','bulletin'],['franky','review'],['luffy','specialist'],['robin','plan']]){
  assert.throws(()=>handoffContract(id,stage,'source'));
 }
 assert.throws(()=>behaviorFor('__proto__'));
 assert.throws(()=>handoffContract('robin','specialist',''));
 const packet=JSON.stringify({kind:'sanitized-local-council-status-v1',contributions:[{crewId:'robin',role:'Researcher',status:'ready'},{crewId:'usopp',role:'Validator',status:'failed'}],councilStatus:'partial',executionHandoff:'not-requested',acceptanceEvaluated:false});
 const reporter=handoffContract('morgans','bulletin',packet);
 const answer={answer:'Acceptance is pending.',attribution:{recordedOwner:'robin',reportedState:'ready'},sourceQuote:'"acceptanceEvaluated":false'};
 assert.match(reporter.render(JSON.stringify(answer)),/Status packet excerpt/);
 assert.throws(()=>reporter.render(JSON.stringify({...answer,attribution:{recordedOwner:'robin',reportedState:'failed'}})),/attribution/);
 assert.throws(()=>reporter.render(JSON.stringify({...answer,attribution:{recordedOwner:'morgans',reportedState:'ready'}})),/attribution/);
 assert.throws(()=>reporter.render(JSON.stringify({...answer,sourceQuote:'private project brief'})),{code:'CREW_SOURCE_MISMATCH'});
});

test('excerpt options are bounded and preserve literal Unicode input across a long brief',()=>{
 const lines=Array.from({length:26},(_,i)=>'Row '+i+' '+ '🌊'.repeat(110));
 const source=lines.join('\n');
 const {format}=handoffContract('robin','specialist',source);
 const quotes=format.properties.sourceQuote.enum;
 assert.ok(quotes.length>=2 && quotes.length<=8);
 for(const quote of quotes){assert.ok(quote.length<=180&&quote.isWellFormed()&&source.includes(quote));}
 assert.ok(quotes[0].startsWith('Row 0'));
 assert.ok(quotes.some(quote=>source.endsWith(quote)));
});

test('a recorded unknown state and a literal none answer remain reportable',()=>{
 const source=JSON.stringify({kind:'sanitized-local-council-status-v1',councilStatus:'unknown',contributions:[],executionHandoff:'unknown',acceptanceEvaluated:false});
 const reporter=handoffContract('morgans','bulletin',source);
 assert.match(reporter.render(JSON.stringify({answer:'None',attribution:{recordedOwner:'council',reportedState:'unknown'},sourceQuote:'"councilStatus":"unknown"'})),/Reported state — unknown/);
});
test('held-out evaluation cases preserve original rows and exclude unsupported shapes',()=>{
 const {benchmark}=require('../scripts/evaluate-crew-harness.cjs');
 const data={project:'B',displayedCount:0,rows:[['B','T-1','unread'],['B','T-1','unread'],['A','T-2','read']]};
 const scenario=benchmark(data);
 assert.deepEqual(scenario.rows,data.rows);
 assert.ok(scenario.objective.includes(JSON.stringify(data.rows)));
 assert.ok(scenario.objective.includes('project B.'));
 for(const bad of [{...data,displayedCount:-1},{...data,rows:[['A','T-2','maybe']]},{...data,rows:Array(41).fill(data.rows[0])}])assert.throws(()=>benchmark(bad));
});
