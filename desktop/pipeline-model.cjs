const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {CrewChat,discussionConfig}=require('./crew-chat.cjs');
const {selectExecution}=require('./model-routing.cjs');
const {localModelOptions,assertLocalInput}=require('./local-model-options.cjs');
async function catalog(hub,policy,signal){
 const local=await hub.localCrew.models(signal).catch(e=>{signal.throwIfAborted();return [];});
 const result=local.map(m=>({provider:'ollama',model:m.name,description:['Downloaded local model',m.details?.family,m.details?.parameter_size,m.details?.quantization_level].filter(Boolean).join(' ').slice(0,150)}));
 if(policy==='hybrid'){
  const client=hub.client;
  if(client&&!client.connected){await client.connect(hub.home);signal.throwIfAborted();}
  if(client?.connected){const account=await client.request('account/read',{refreshToken:false});if(account.account){const response=await client.request('model/list',{});for(const m of response.data||[])if(!m.hidden)result.push({provider:'codex',model:m.model||m.id,description:String(m.description||m.displayName||'').slice(0,300)});}}
 }
 signal.throwIfAborted();return result.filter(m=>typeof m.model==='string'&&m.model.length>0&&m.model.length<=200).slice(0,100);
}
async function codexReply(hub,{messages,format,signal,onModel,model},factory=()=>new CrewChat()){
 const chat=factory(),client=chat.client,root=fs.mkdtempSync(path.join(os.tmpdir(),'sunny-proposal-'));
 const cancel=()=>chat.cancel();
 try{
  signal.throwIfAborted();signal.addEventListener('abort',cancel,{once:true});
  await client.connect(hub.home);signal.throwIfAborted();
  const account=await client.request('account/read',{refreshToken:false});if(!account.account)throw Error('Sign in to Codex before using the hybrid pipeline.');
  const catalog=await client.request('model/list',{}),choice=selectExecution(catalog.data||[],{model:model||hub.state.settings?.model},hub.state.settings?.routingPolicy||'balanced');
  if(!choice.model)throw Error('No Codex model is available in the live catalog.');
  const effective=await client.request('config/read',{cwd:root,includeLayers:false});signal.throwIfAborted();
  await onModel({provider:'codex',model:choice.model});signal.throwIfAborted();
  const config={...discussionConfig(effective.config||{}),project_doc_max_bytes:0};
  const thread=await client.request('thread/start',{cwd:root,ephemeral:true,sandbox:'read-only',approvalPolicy:'never',model:choice.model,config,dynamicTools:[],developerInstructions:messages[0].content+' Return only the requested JSON. No tools or repository access. Work exclusively from the supplied evidence; Sunny owns all filesystem effects and approvals.'});
  if(thread.model&&thread.model!==choice.model)throw Error('Codex changed the selected model. Review its catalog before retrying.');
  signal.throwIfAborted();const content=await chat.reply(thread.thread.id,messages.slice(1).map(m=>m.content).join('\n'),{outputSchema:format,effort:choice.effort,timeoutMs:240000});
  signal.throwIfAborted();return {done:true,message:{role:'assistant',content}};
 }finally{signal.removeEventListener('abort',cancel);chat.cancel();fs.rmSync(root,{recursive:true,force:true});}
}
async function generate(hub,{crewId,provider='ollama',model:selectedModel,messages,format,signal,onModel=async()=>{},maxOutput=2048,contextLimit=16384,projectContext,supplementalContext=[]}){
 if(!['ollama','codex','claude'].includes(provider))throw Error('Unsupported pipeline provider.');
 if(Buffer.byteLength(JSON.stringify(messages))>(provider==='codex'?64000:24000))throw Error('Pipeline evidence exceeds its bounded input budget.');
 if(provider!=='ollama'&&projectContext)messages=require('./project-decisions.cjs').attach(messages,projectContext,provider==='codex'?64000:24000);
 if(provider==='claude')return require('./claude-coordinator.cjs').generate({crewId,model:selectedModel,messages,format,signal,onModel,maxOutput});
 if(provider==='codex')return codexReply(hub,{messages:require('./local-code-context.cjs').fitEvidence(messages,supplementalContext,64000),format,signal,onModel,model:selectedModel});
 const crew=hub.localCrew,model=selectedModel||crew.profile(crewId).model;
 if(!(await crew.models(signal)).some(m=>m.name===model))throw Error('Configure a downloaded model for '+crewId);
 const info=await crew.request('show',{model},signal);if(info?.remote_host||info?.remote_model||info?.details?.format!=='gguf')throw Error('Verified local GGUF model required.');
 const settings=localModelOptions(info,{maxOutput,contextLimit});
 if(projectContext)messages=require('./project-decisions.cjs').attach(messages,projectContext,Math.min(24000,settings.options.num_ctx-settings.options.num_predict-512));
 messages=require('./local-code-context.cjs').fitEvidence(messages,supplementalContext,Math.min(24000,settings.options.num_ctx-settings.options.num_predict-512));
 assertLocalInput(messages,settings,24000);
 signal.throwIfAborted();await onModel({provider,model});signal.throwIfAborted();
 return crew.request('chat',{model,stream:false,format,...settings,messages,keep_alive:'5m'},signal);
}
async function routedGenerate(hub,options,onSwitch){
 if(!onSwitch)return module.exports.generate(hub,options);
 const request={type:'object',additionalProperties:false,required:['provider','model','reason'],properties:{provider:{type:'string',enum:['ollama','codex']},model:{type:'string',minLength:1,maxLength:200},reason:{type:'string',minLength:10,maxLength:300}}};
 const format={...options.format,required:[...options.format.required,'modelRequest'],properties:{...options.format.properties,modelRequest:{anyOf:[{type:'null'},request]}}};
 const messagesFor=route=>options.messages.map((m,i)=>i?m:{...m,content:m.content+' Current model binding: '+JSON.stringify({provider:route.provider,model:route.model})+'. Return modelRequest: {provider,model,reason} if this assignment requires a different model. Explain a specific limitation and request an exact model; Luffy must approve. Otherwise set modelRequest to null. Keep other required fields valid; a requested switch discards this provisional answer. No tools, spending or scope change is authorized.'});
 let answer=await module.exports.generate(hub,{...options,format,messages:messagesFor(options)});
 if(answer?.done!==true||answer.done_reason==='length'||answer.message?.role!=='assistant'||answer.message?.tool_calls?.length)throw Error('Incomplete pipeline response.');
 let value=JSON.parse(answer.message.content);
 if(value.modelRequest!=null){const route=await onSwitch(value.modelRequest);answer=await module.exports.generate(hub,{...options,...route,format,messages:messagesFor(route)});if(answer?.done!==true||answer.done_reason==='length'||answer.message?.role!=='assistant'||answer.message?.tool_calls?.length)throw Error('Incomplete pipeline response.');value=JSON.parse(answer.message.content);if(value.modelRequest!=null)throw Error('Repeated model-switch request is not allowed.');}
 delete value.modelRequest;return {...answer,message:{...answer.message,content:JSON.stringify(value)}};
}
module.exports={generate,codexReply,catalog,routedGenerate};
