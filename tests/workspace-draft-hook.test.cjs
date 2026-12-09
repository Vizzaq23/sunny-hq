const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
const {emptyWorkspace}=require('../desktop/mission-profile.cjs'),{applyWorkspaceUpdate}=require('../desktop/workspace-state.cjs');
function fixture(){
 let state=emptyWorkspace(),fail=false,writes=0;const exports={};
 const invoke=async(action,args)=>{if(action==='workspace:get')return state;writes++;if(fail)throw Error('Disk unavailable');state=applyWorkspaceUpdate(state,args,{projects:[{id:'p'}]});return state;};
 vm.runInNewContext(ts.transpileModule(fs.readFileSync(require.resolve('../src/useDraft.ts'),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{exports,require:()=>({useState:()=>[0,()=>{}],useEffect:()=>{}}),Date,window:{},setTimeout,clearTimeout});
 const seed={kind:'message',projectId:'p',text:'legacy request'},reset={...seed,text:''};
 return {render:()=>exports.useWorkspaceDraft('captain-local:p',seed,state,invoke,true,reset),get state(){return state;},get writes(){return writes;},fail(value){fail=value;}};
}
test('a migrated session seed persists before inference and clears to an empty request',async()=>{
 const f=fixture();assert.equal(f.render().dirty,true);const saved=await f.render().save();assert.equal(f.state.drafts[0].text,'legacy request');
 await f.render().clear(saved);assert.equal(f.state.drafts.length,0);assert.equal(f.render().draft.text,'');assert.equal(f.render().dirty,false);
});
test('late reply never deletes a newer saved or unsaved request',async()=>{
 for(const autosave of [false,true]){const f=fixture(),submitted=await f.render().save();f.render().edit({text:'next request'});if(autosave)await f.render().save();const writes=f.writes;
 await f.render().clear(submitted);assert.equal(f.writes,writes);assert.equal(f.render().draft.text,'next request');await f.render().save();assert.equal(f.state.drafts[0].text,'next request');}
});
test('failed save remains visible and retry preserves the exact input',async()=>{
 const f=fixture();f.render().edit({text:'do not lose this'});f.fail(true);await assert.rejects(f.render().save(),/Disk unavailable/);
 assert.equal(f.render().dirty,true);assert.match(f.render().error,/Disk unavailable/);assert.equal(f.render().draft.text,'do not lose this');assert.equal(f.state.drafts.length,0);
 f.fail(false);await f.render().save();assert.equal(f.render().error,'');assert.equal(f.state.drafts[0].text,'do not lose this');
});
