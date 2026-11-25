const {test}=require('node:test');
const assert=require('node:assert/strict');
const claude=require('../desktop/claude-coordinator.cjs');

test('missing credentials, insufficient capacity and cancellation stop before inference',async t=>{
 const oldKey=process.env.ANTHROPIC_API_KEY,oldModel=process.env.SUNNY_CLAUDE_MODEL;
 t.after(()=>{
  for(const [name,value] of [['ANTHROPIC_API_KEY',oldKey],['SUNNY_CLAUDE_MODEL',oldModel]]){
   if(value===undefined)delete process.env[name];else process.env[name]=value;
  }
 });
 delete process.env.ANTHROPIC_API_KEY;
 process.env.SUNNY_CLAUDE_MODEL='fixture';
 const calls=[];
 t.mock.method(global,'fetch',async(url)=>{
  calls.push(url);
  return Response.json({type:'model',id:'fixture',max_tokens:300});
 });
 const controller=new AbortController();
 await assert.rejects(claude.discover(controller.signal),/Set ANTHROPIC_API_KEY/);
 process.env.ANTHROPIC_API_KEY='fixture';
 await assert.rejects(claude.discover(controller.signal),/capacity/);
 await assert.rejects(claude.generate({crewId:'luffy',model:'fixture',messages:[{role:'system',content:'fixture'}],
  onModel:async()=>controller.abort(),signal:controller.signal}),{name:'AbortError'});
 assert.deepEqual(calls,['https://api.anthropic.com/v1/models/fixture']);
});
