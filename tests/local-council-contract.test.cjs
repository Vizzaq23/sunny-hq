const test=require('node:test');
const assert=require('node:assert/strict');
const {renderSynthesis,constraintIssues}=require('../desktop/local-council-contract.cjs');
const valid={answer:'Restore keyboard focus to the entrance control.',suppliedQuotes:['Preserve the blue islands.'],nextSlice:'Restore focus after leaving Pinball.',changes:['Remember the entrance control and focus it on return.'],acceptanceChecks:['Tab to Enter, activate it, return, and confirm focus is back on Enter.'],rejectedClaims:[],unknowns:['Actual keyboard behavior has not been inspected.']};
test('structured recommendation retains exact supplied evidence and actionable checks',()=>{
 const result=renderSynthesis(JSON.stringify(valid),'Preserve the blue islands. No invented schedule.');
 assert.ok(result.startsWith(valid.answer+'\n\n'));assert.match(result,/Proposed next slice: Restore focus/);assert.match(result,/Acceptance checks \(not executed\)/);
 assert.deepEqual(constraintIssues(result,'No invented schedule.'),[]);
});
test('invented quotes, missing checks and planning-only recommendations are rejected',()=>{
 for(const altered of [{answer:''},{suppliedQuotes:['Users reported failures.']},{acceptanceChecks:[]},{changes:['Hold a planning meeting.']},{extra:'permission'}])assert.throws(()=>renderSynthesis(JSON.stringify({...valid,...altered}),'Preserve the blue islands.'));
});
