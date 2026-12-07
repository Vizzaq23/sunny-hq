const {test}=require('node:test'),assert=require('node:assert/strict');
const {sourceContext,supplementalEvidence,fitEvidence}=require('../desktop/local-code-context.cjs');
const {assertLocalInput}=require('../desktop/local-model-options.cjs');
test('source context retains exact newlines, quotes and backslashes for patch anchors',()=>{
 const text="const value = 'a\\nb';\nexports.value=value;\n";
 assert.ok(sourceContext([{path:'app.cjs',text}]).includes(text));
 assert.ok(!sourceContext([{path:'app.cjs',text}]).includes(JSON.stringify(text)));
});
test('investigation excludes already supplied source and repeated excerpts without widening writes',()=>{
 const other={path:'dependency.cjs',text:'1: exports.x=2;',truncated:true};
 const result=supplementalEvidence([{path:'app.cjs',text:'DUPLICATE'},other,other,{query:'x',hits:[{path:'app.cjs',line:'DUPLICATE'},{path:'dependency.cjs',line:'x=2'}]}],['app.cjs']);
 assert.equal(result.length,2);assert.doesNotMatch(result.join(''),/DUPLICATE/);assert.match(result.join(''),/Excerpt truncated: true/);
});
test('optional evidence fits actual serialized byte budget without truncating required source or weakening guard',()=>{
 const original=[{role:'system',content:'rules'},{role:'user',content:'REQUIRED SOURCE\nACTUAL FAILURE'}];
 const settings={options:{num_ctx:1000,num_predict:100}},budget=388;
 const result=fitEvidence(original,['界'.repeat(400),'small dependency'],budget);
 assertLocalInput(result,settings,24000);assert.match(result[1].content,/REQUIRED SOURCE\nACTUAL FAILURE/);assert.match(result[1].content,/small dependency/);assert.match(result[1].content,/omitted/);
 assert.equal(original[1].content,'REQUIRED SOURCE\nACTUAL FAILURE');
 assert.throws(()=>assertLocalInput(fitEvidence([{role:'user',content:'X'.repeat(500)}],['extra'],budget),settings),/safe input budget/);
});
