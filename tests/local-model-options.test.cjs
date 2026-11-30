const {test}=require('node:test');
const assert=require('node:assert/strict');
const {localModelOptions,assertLocalInput}=require('../desktop/local-model-options.cjs');
test('answer-only capability keeps the answer budget; mandatory reasoning gets a bounded reserve',()=>{
 const answer=localModelOptions({capabilities:['thinking'],thinking:{values:[false,true]}});
 assert.equal(answer.think,false);assert.equal(answer.options.num_predict,2048);
 for(const info of [{capabilities:['thinking']},{thinking:{values:[true]}},{thinking:{values:['low','high']}}]){
  const settings=localModelOptions(info);assert.ok(!Object.hasOwn(settings,'think'));assert.equal(settings.options.num_predict,8192);
  assert.equal(settings.options.temperature,0);
 }
 assert.equal(localModelOptions({}).options.num_predict,2048);
});
test('context reservation includes reasoning, serialized history and multibyte input',()=>{
 const ordinary=localModelOptions({}),reasoning=localModelOptions({capabilities:['thinking']});
 const messages=[{role:'user',content:'x'.repeat(8000)}];
 assert.doesNotThrow(()=>assertLocalInput(messages,ordinary));assert.throws(()=>assertLocalInput(messages,reasoning),/safe input budget/);
 assert.throws(()=>assertLocalInput([{role:'user',content:'界'.repeat(5000)}],ordinary),/safe input budget/);
 assert.throws(()=>localModelOptions({capabilities:['thinking'],model_info:{'family.context_length':8192}}),/insufficient context/);
 const small=localModelOptions({model_info:{'family.context_length':4096}});
 assert.equal(small.options.num_ctx,4096);assert.throws(()=>assertLocalInput(messages,small),/safe input budget/);
});
test('pipeline output allowance is preserved in addition to mandatory reasoning',()=>{
 const settings=localModelOptions({capabilities:['thinking']},{maxOutput:4096});
 assert.equal(settings.options.num_predict,10240);
 assert.throws(()=>localModelOptions({},{maxOutput:Infinity}),/insufficient context/);
});
test('pipeline transport reserves mandatory reasoning and rejects overflow before inference',async()=>{
 const {generate}=require('../desktop/pipeline-model.cjs');const calls=[];
 const hub={localCrew:{profile:()=>({model:'fixture:local'}),models:async()=>[{name:'fixture:local'}],request:async(route,body)=>{
  if(route==='show')return {details:{format:'gguf'},capabilities:['thinking']};
  calls.push(body);return {done:true,message:{role:'assistant',content:'{}'}};
 }}};
 const options={crewId:'franky',messages:[{role:'user',content:'Bounded task'}],signal:new AbortController().signal,maxOutput:4096};
 await generate(hub,options);assert.equal(calls[0].options.num_predict,10240);assert.equal(calls[0].options.num_ctx,16384);
 await assert.rejects(generate(hub,{...options,messages:[{role:'user',content:'x'.repeat(6000)}]}),/safe input budget/);
 assert.equal(calls.length,1);
});
