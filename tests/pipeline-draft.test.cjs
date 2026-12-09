const {test}=require('node:test'),assert=require('node:assert/strict');
const {parsePipelineInputs,emptyPipelineInputs}=require('../src/pipelineDraft.ts');
test('pipeline draft preserves selected paths and local-only policy',()=>{
 const value={paths:'package.json',newPaths:'app.cjs\napp.test.cjs',tests:'app.test.cjs',policy:'local'};
 assert.deepEqual(parsePipelineInputs(JSON.stringify(value)),value);
 assert.deepEqual(parsePipelineInputs(JSON.stringify(emptyPipelineInputs)),emptyPipelineInputs);
});
test('malformed pipeline drafts require recovery rather than changing the execution scope',()=>{
 for(const value of [null,[],{}, {...emptyPipelineInputs,policy:'remote'}, {...emptyPipelineInputs,policy:['local']}, {...emptyPipelineInputs,paths:4}, {...emptyPipelineInputs,newPaths:'x'.repeat(6001)}, {...emptyPipelineInputs,command:'run'}])assert.throws(()=>parsePipelineInputs(JSON.stringify(value)));
 assert.throws(()=>parsePipelineInputs('{'));
});
