const {test}=require('node:test'),assert=require('node:assert/strict');
const {pipelineStatus}=require('../src/pipelinePresentation.ts');
test('completion presentation requires captain acceptance, not a completed provider turn',()=>{
 for(const stage of ['reporting','awaiting-acceptance','accepted'])assert.notEqual(pipelineStatus({stage}).tone,'complete');
 assert.notEqual(pipelineStatus({stage:'accepted',acceptance:{actor:'model'}}).tone,'complete');
 assert.equal(pipelineStatus({stage:'accepted',acceptance:{actor:'captain'}}).tone,'complete');
});
test('uncertain and interrupted states explain recovery without implying automatic replay',()=>{
 assert.match(pipelineStatus({stage:'unknown'}).next,/Nothing is replayed automatically/);
 assert.match(pipelineStatus({stage:'interrupted'}).next,/Nothing will resume automatically/);
 assert.deepEqual(pipelineStatus({stage:'future-stage'}),pipelineStatus({stage:'unknown'}));
 assert.notEqual(pipelineStatus({stage:'failed'}).label,pipelineStatus({stage:'accepted',acceptance:{actor:'captain'}}).label);
});
