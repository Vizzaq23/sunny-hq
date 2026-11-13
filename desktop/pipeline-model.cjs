const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {CrewChat,discussionConfig}=require('./crew-chat.cjs');
const {selectExecution}=require('./model-routing.cjs');
async function codexReply(hub,{messages,format,signal,onModel},factory=()=>new CrewChat()){
 const chat=factory(),client=chat.client,root=fs.mkdtempSync(path.join(os.tmpdir(),'sunny-proposal-'));
 const cancel=()=>chat.cancel();
 try{
  signal.throwIfAborted();signal.addEventListener('abort',cancel,{once:true});
  await client.connect(hub.home);signal.throwIfAborted();
  const account=await client.request('account/read',{refreshToken:false});if(!account.account)throw Error('Sign in to Codex before using the hybrid pipeline.');
  const catalog=await client.request('model/list',{}),choice=selectExecution(catalog.data||[],{model:hub.state.settings?.model},hub.state.settings?.routingPolicy||'balanced');
  if(!choice.model)throw Error('No Codex model is available in the live catalog.');
  const effective=await client.request('config/read',{cwd:root,includeLayers:false});signal.throwIfAborted();
  await onModel({provider:'codex',model:choice.model});signal.throwIfAborted();
  const config={...discussionConfig(effective.config||{}),project_doc_max_bytes:0};
  const thread=await client.request('thread/start',{cwd:root,ephemeral:true,sandbox:'read-only',approvalPolicy:'never',model:choice.model,config,dynamicTools:[],developerInstructions:messages[0].content+' Return only the requested JSON. No tools or repository access. Work exclusively from the supplied evidence; Sunny owns all filesystem effects and approvals.'});
  if(thread.model&&thread.model!==choice.model)throw Error('Codex changed the selected model. Review its catalog before retrying.');
  signal.throwIfAborted();const content=await chat.reply(thread.thread.id,messages.slice(1).map(m=>m.content).join('\n'),{outputSchema:format,effort:choice.effort});
  signal.throwIfAborted();return {done:true,message:{role:'assistant',content}};
 }finally{signal.removeEventListener('abort',cancel);chat.cancel();fs.rmSync(root,{recursive:true,force:true});}
}
async function generate(hub,{crewId,provider='ollama',messages,format,signal,onModel=async()=>{},maxOutput=2048}){
 if(!['ollama','codex'].includes(provider))throw Error('Unsupported pipeline provider.');
 if(Buffer.byteLength(JSON.stringify(messages))>24000)throw Error('Pipeline evidence exceeds its bounded input budget.');
 if(provider==='codex')return codexReply(hub,{messages,format,signal,onModel});
 const crew=hub.localCrew,model=crew.profile(crewId).model;
 if(!(await crew.models(signal)).some(m=>m.name===model))throw Error('Configure a downloaded model for '+crewId);
 const info=await crew.request('show',{model},signal);if(info?.remote_host||info?.remote_model||info?.details?.format!=='gguf')throw Error('Verified local GGUF model required.');
 const contexts=Object.entries(info.model_info||{}).filter(([k,v])=>k.endsWith('.context_length')&&Number.isSafeInteger(v)&&v>0).map(([,v])=>v),contextTokens=Math.min(16384,...contexts);
 if(Buffer.byteLength(JSON.stringify(messages))+maxOutput+512>contextTokens)throw Error('Pipeline evidence exceeds local context budget. Use a smaller project or select Codex.');
 signal.throwIfAborted();await onModel({provider,model});signal.throwIfAborted();
 return crew.request('chat',{model,stream:false,format,...(info.thinking?.values?.includes(false)?{think:false}:{}),messages,options:{num_ctx:contextTokens,num_predict:maxOutput,temperature:0},keep_alive:'5m'},signal);
}
module.exports={generate,codexReply};
