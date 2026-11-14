const {test}=require('node:test'),assert=require('node:assert/strict');
const review=require('../desktop/pipeline-review.cjs');
const evidence='sum throws TypeError. assert.throws checks invalid input. exitCode:0; six tests passed.';
test('hybrid review uses explicit Codex selection when available without changing local-only authority',()=>{
 const catalog=[{provider:'ollama',model:'local'},{provider:'codex',model:'remote'}];
 assert.throws(()=>review.assertRoute('hybrid','ollama',catalog),/requires an available Codex/);
 review.assertRoute('hybrid','codex',catalog);review.assertRoute('local','ollama',catalog);
 review.assertRoute('hybrid','ollama',catalog.slice(0,1));
});
function result(stage='reviewing'){return {summary:'The contract and independent assertions correspond.',approved:true,checks:{contract:{status:'pass',evidence:'sum throws TypeError',reason:'The implementation rejects invalid arguments.'},tests:{status:'pass',evidence:'assert.throws',reason:'Independent tests exercise the error contract.'},execution:{status:stage==='reviewing'?'unknown':'pass',evidence:stage==='reviewing'?'':'six tests passed',reason:stage==='reviewing'?'Static proposal only; no command has run.':'The supplied receipt records passing tests.'}}};}
test('review accepts evidence-grounded static and executed judgments without inventing execution',()=>{
 for(const stage of ['reviewing','evidence-review'])assert.equal(review.validate(result(stage),stage,evidence).approved,true);
 assert.match(review.describe(result()),/execution: unknown/);
});
test('review rejects bare approval, fabricated citations, missing dimensions and contradictory approval',()=>{
 assert.throws(()=>review.validate({summary:'Looks good.',approved:true},'reviewing',evidence),/checklist/);
 const fabricated=result();fabricated.checks.contract.evidence='not in the supplied source';assert.throws(()=>review.validate(fabricated,'reviewing',evidence),/missing evidence/);
 const missing=result();delete missing.checks.tests;assert.throws(()=>review.validate(missing,'reviewing',evidence),/checklist/);
 for(const status of ['fail','unknown']){const bad=result();bad.checks.tests.status=status;assert.throws(()=>review.validate(bad,'reviewing',evidence),/contradicts/);}
 assert.throws(()=>review.validate(result('evidence-review'),'reviewing',evidence),/cannot claim execution/);
 assert.throws(()=>review.validate(result(),'evidence-review',evidence),/contradicts/);
});
test('uncertain review may block with no evidence but cannot turn uncertainty into approval',()=>{
 const value=result();value.approved=false;value.checks.contract={status:'unknown',evidence:'',reason:'The error contract was not supplied.'};assert.equal(review.validate(value,'reviewing',evidence).approved,false);
 value.checks.contract.status='fail';assert.throws(()=>review.validate(value,'reviewing',evidence),/missing evidence/);
});
test('exact citations can use decoded newlines and quotes from JSON source/receipts without accepting altered content',()=>{
 const value=result('evidence-review'),receipt='pass 6\nfail 0\nmessage "done"';value.checks.execution.evidence=receipt;
 const supplied=evidence+'\n'+JSON.stringify({output:receipt});
 assert.equal(review.validate(value,'evidence-review',supplied).approved,true);
 value.checks.execution.evidence='pass 7\nfail 0\nmessage "done"';assert.throws(()=>review.validate(value,'evidence-review',supplied),/missing evidence/);
});
test('voice contract is shared by pipeline, local advice and Codex conversations for every role',()=>{
 const {persona}=require('../desktop/pipeline-routing.cjs'),{characterInstructions}=require('../desktop/crew.cjs'),{voiceInstructions}=require('../desktop/crew-voice.cjs');
 for(const {crewId} of require('../desktop/crew-registry.cjs').CREW_ROLES){const voice=voiceInstructions(crewId);assert.ok(persona(crewId).includes(voice));if(crewId!=='morgans')assert.ok(characterInstructions(crewId,'fixture').includes(voice));}
 // Distinct strings are wiring coverage, not a voice-quality evaluation.
 assert.throws(()=>voiceInstructions('unknown'),/Unknown/);
});
