const {test} = require('node:test');
const assert = require('node:assert/strict');
const results = require('../desktop/assignment-result.cjs');

function fixture(text = 'a'.repeat(20000)) {
 const child = {id:'child',parentTaskId:'parent',projectId:'project',crewId:'franky',status:'finished',messages:[{id:'reply',role:'assistant',text}]};
 const parent = {id:'parent',projectId:'project',threadId:'thread',turnId:'turn',captain:true,crewId:'luffy',status:'working',delegations:[{childId:child.id,result:{contentItems:[{text:JSON.stringify(results.preview(child))}]}}]};
 const hub = {state:{tasks:[parent,child]},assertOpenForEffect(){}};
 const captain = {stopping:new Set()};
 const request = {threadId:'thread',turnId:'turn',arguments:{taskId:'child',offset:4000}};
 return {hub,captain,request,child,parent};
}

test('bounded preview and pages reconstruct a long result without dropping evidence', () => {
 const f=fixture('Outcome\n'+'x'.repeat(20000)+'\nFAILED check: unresolved');
 const preview=results.preview(f.child);
 assert.equal(preview.result.length,4000);
 assert.equal(preview.resultDetails.truncated,true);
 let text=preview.result, offset=preview.resultDetails.next.arguments.offset;
 while(offset!==null){const page=results.read(f.hub,f.captain,{...f.request,arguments:{taskId:'child',offset}});assert.ok(page.result.length<=8000);text+=page.result;offset=page.nextOffset;}
 assert.equal(text,f.child.messages[0].text);
 assert.match(text,/FAILED check: unresolved$/);
});

test('short and unsuccessful results preserve status, errors and actual usage', () => {
 const f=fixture('blocked');Object.assign(f.child,{status:'failed',error:'Test failed',tokenUsage:{total:{inputTokens:20,outputTokens:10}}});
 const preview=results.preview(f.child);
 assert.equal(preview.result,'blocked');assert.equal(preview.error,'Test failed');assert.equal(preview.status,'failed');assert.deepEqual(preview.tokenUsage,f.child.tokenUsage.total);assert.equal(preview.resultDetails.next,null);
});

test('active older captains keep the original result format until tool replacement', () => {
 const f=fixture();const result=results.preview(f.child,false);
 assert.equal(result.result.length,16000);assert.equal(result.resultDetails,undefined);
});

test('reads reject cross-project, unrelated, external, active and uncertain children', () => {
 for(const change of [{projectId:'other'},{parentTaskId:'other'},{external:true},{status:'working'},{status:'unknown'}]){
  const f=fixture();Object.assign(f.child,change);assert.throws(()=>results.read(f.hub,f.captain,f.request),/settled assignments/);
 }
});

test('reads reject stale, stopped, external and noncaptain callers', () => {
 for(const change of [{turnId:'new'},{status:'finished'},{external:true},{captain:false},{crewId:'franky'}]){
  const f=fixture();Object.assign(f.parent,change);assert.throws(()=>results.read(f.hub,f.captain,f.request),/active captain/);
 }
 const f=fixture();f.captain.stopping.add('parent');assert.throws(()=>results.read(f.hub,f.captain,f.request),/active captain/);
});

test('paging is bound to the original response, not a later follow-up', () => {
 const f=fixture();f.child.messages.push({id:'followup',role:'assistant',text:'unrelated'});
 f.child.status='failed';f.child.error='Later failure';
 assert.equal(results.read(f.hub,f.captain,f.request).result,'a'.repeat(8000));
 assert.equal(results.read(f.hub,f.captain,f.request).status,'finished');
 assert.equal(results.read(f.hub,f.captain,f.request).error,null);
 f.child.messages.shift();assert.throws(()=>results.read(f.hub,f.captain,f.request),/unavailable/);
});

test('invalid arguments, missing receipt and historical results fail closed', () => {
 for(const args of [null,[],{taskId:'child',offset:-1},{taskId:'child',offset:0.5},{taskId:'child',offset:0,extra:true},{taskId:'child',offset:21000}]){
  const f=fixture();assert.throws(()=>results.read(f.hub,f.captain,{...f.request,arguments:args}));
 }
 const f=fixture();f.parent.delegations[0].result={contentItems:[{text:'{}'}]};assert.throws(()=>results.read(f.hub,f.captain,f.request),/historical/);
 f.parent.delegations=[];assert.throws(()=>results.read(f.hub,f.captain,f.request),/settled assignments/);
});

test('unqualified nullable tool namespace is accepted while named namespaces are refused',()=>{
 const f=fixture();
 assert.equal(results.read(f.hub,f.captain,{...f.request,namespace:null}).offset,4000);
 assert.throws(()=>results.read(f.hub,f.captain,{...f.request,namespace:'external'}),/active captain/);
});
