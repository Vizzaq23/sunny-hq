const {EventEmitter}=require('node:events');
const {spawn,execFile}=require('node:child_process');
const fs=require('node:fs');
const path=require('node:path');

const MAX_FRAME=8*1024*1024,MAX_TOOLS=512;
function validateConfig(input={}){
 if(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).some(key=>!['enabled','command','args','timeoutMs'].includes(key)))throw Error('Invalid REA configuration.');
 const config={enabled:input.enabled??false,command:input.command??'',args:input.args??[],timeoutMs:input.timeoutMs??120000};
 if(typeof config.enabled!=='boolean'||typeof config.command!=='string'||!Array.isArray(config.args)||config.args.some(value=>typeof value!=='string'||value.includes('\0'))||!Number.isInteger(config.timeoutMs)||config.timeoutMs<100||config.timeoutMs>600000)throw Error('Invalid REA launch settings or timeout (100–600000 ms).');
 if(config.enabled&&(!path.isAbsolute(config.command)||!/^node(?:\.exe)?$/i.test(path.basename(config.command))||config.command.includes('\0')||config.args.length!==2||!path.isAbsolute(config.args[0])||path.basename(config.args[0])!=='rea.mjs'||config.args[1]!=='mcp'))throw Error('REA requires an absolute Node executable and arguments [absolute path to rea.mjs, mcp]. Shell commands and runtime flags are not supported.');
 return {...config,args:[...config.args]};
}
function launchEnvironment(){
 const env={...process.env};
 // A standalone Node child must not inherit Electron mode or injected Node code.
 delete env.ELECTRON_RUN_AS_NODE;delete env.NODE_OPTIONS;delete env.NODE_PATH;
 return env;
}
class ReaClient extends EventEmitter{
 constructor(config={},deps={}){super();this.config=validateConfig(config);this.deps=deps;this.child=null;this.pending=new Map();this.seq=0;this.tools=[];this.state=this.config.enabled?'disconnected':'disabled';this.error='';this.connecting=null;this.stopping=null;}
 status(){return {state:this.state,error:this.error,toolCount:this.tools.length};}
 update(state,error=''){this.state=state;this.error=error;this.emit('status',this.status());}
 async connect(){
  if(!this.config.enabled)throw Error('REA is disabled. Enable it in Settings.');
  if(this.stopping)await this.stopping;
  if(this.cleanupUncertain)throw Error('REA process cleanup is unresolved. Restart Sunny after checking the remaining process.');
  if(this.state==='ready')return this.status();
  if(this.connecting)return this.connecting;
  this.connecting=this.start();
  try{return await this.connecting;}finally{this.connecting=null;}
 }
 async start(){
  this.update('connecting');
  try{
   for(const [file,label] of [[this.config.command,'Node runtime'],[this.config.args[0],'REA launch script']])if(!fs.existsSync(file)||!fs.statSync(file).isFile())throw Error(label+' is missing. Choose an installed runtime and REA script in Settings.');
   const child=(this.deps.spawn||spawn)(this.config.command,this.config.args,{windowsHide:true,shell:false,detached:process.platform!=='win32',stdio:['pipe','pipe','pipe'],env:launchEnvironment()});
   this.child=child;this.exited=false;this.buffer='';
   this.closed=new Promise(resolve=>child.once('close',()=>{this.exited=true;resolve();}));
   child.stdout.setEncoding('utf8');child.stdout.on('data',data=>this.read(child,data));
   // stderr can contain target paths or credentials; do not expose it to UI/logs.
   child.stderr.on('data',()=>{});
   child.on('error',()=>void this.fail(Error('REA could not start. Check the Node runtime and launch script.')));
   child.stdin.on('error',()=>void this.fail(Error('REA input connection closed. Reconnect before a new analysis.')));
   child.on('exit',()=>{if(this.child===child&&!this.stopping)void this.fail(Error('REA server exited. Its pending analysis was not replayed. Reconnect to start a new analysis.'));});
   const init=await this.request('initialize',{protocolVersion:'2024-11-05',capabilities:{},clientInfo:{name:'sunny-hq',version:'0.11.0'}});
   if(!['2024-11-05','2025-03-26','2025-06-18'].includes(init?.protocolVersion)||!init?.capabilities?.tools)throw Error('REA returned an unsupported MCP handshake or no tool capability.');
   this.send({jsonrpc:'2.0',method:'notifications/initialized'});
   const tools=[];let cursor;const seen=new Set();
   do{
    const page=await this.request('tools/list',cursor?{cursor}:{});
    if(!Array.isArray(page?.tools)||page.tools.some(tool=>typeof tool?.name!=='string'||!tool.inputSchema))throw Error('REA returned an invalid tool catalog.');
    tools.push(...page.tools);if(tools.length>MAX_TOOLS)throw Error('REA tool catalog exceeds the supported limit.');
    cursor=page.nextCursor;if(cursor!==undefined&&(typeof cursor!=='string'||!cursor||seen.has(cursor)))throw Error('REA returned an invalid discovery cursor.');
    seen.add(cursor);
   }while(cursor);
   if(new Set(tools.map(tool=>tool.name)).size!==tools.length)throw Error('REA returned duplicate tools.');
   this.tools=tools;this.update('ready');return this.status();
  }catch(error){await this.fail(error);throw error;}
 }
 send(message){
  if(!this.child||this.stopping)throw Error('REA is disconnected. Reconnect before a new analysis.');
  const line=JSON.stringify(message)+'\n';if(Buffer.byteLength(line)>MAX_FRAME)throw Error('REA request exceeds the supported size limit.');
  this.child.stdin.write(line);
 }
 read(child,data){
  if(this.child!==child||this.stopping)return;
  this.buffer+=data;
  if(Buffer.byteLength(this.buffer)>MAX_FRAME)return void this.fail(Error('REA response exceeds the supported size limit. Request a summary or smaller evidence page.'));
  let index;while((index=this.buffer.indexOf('\n'))!==-1){
   const line=this.buffer.slice(0,index);this.buffer=this.buffer.slice(index+1);if(!line.trim())continue;
   let message;try{message=JSON.parse(line);if(!message||message.jsonrpc!=='2.0')throw Error();}catch{return void this.fail(Error('REA sent an invalid MCP message. Reconnect after checking the server version.'));}
   if(message.method){if(message.id!==undefined)this.send({jsonrpc:'2.0',id:message.id,error:{code:-32601,message:'Sunny REA transport does not support server-initiated requests.'}});continue;}
   const entry=this.pending.get(message.id);if(!entry)continue;
   this.pending.delete(message.id);entry.cleanup();
   if(message.error)entry.reject(Error('REA request failed: '+String(message.error.message||'protocol error').slice(0,1000)));else entry.resolve(message.result);
  }
 }
 request(method,params,{signal}={}){
  if(signal?.aborted)return Promise.reject(Error('REA analysis cancelled before dispatch.'));
  return new Promise((resolve,reject)=>{
   const id=++this.seq;
   const cancel=reason=>{try{this.send({jsonrpc:'2.0',method:'notifications/cancelled',params:{requestId:id,reason}});}catch{}void this.fail(Error(reason));};
   const aborted=()=>cancel('REA analysis cancelled. The server was stopped; no call was replayed.');
   const timer=setTimeout(()=>cancel('REA request timed out. The server was stopped; reconnect for a new analysis.'),this.config.timeoutMs);
   const cleanup=()=>{clearTimeout(timer);signal?.removeEventListener('abort',aborted);};
   this.pending.set(id,{resolve,reject,cleanup});signal?.addEventListener('abort',aborted,{once:true});
   try{this.send({jsonrpc:'2.0',id,method,params});}catch(error){this.pending.delete(id);cleanup();reject(error);}
  });
 }
 async listTools(){await this.connect();return structuredClone(this.tools);}
 async callTool(name,args={},options={}){
  if(this.state!=='ready')throw Error('REA is not ready. Connect before starting analysis.');
  if(typeof name!=='string'||!this.tools.some(tool=>tool.name===name))throw Error('REA tool is not advertised by this server.');
  if(!args||typeof args!=='object'||Array.isArray(args))throw Error('REA tool arguments must be an object.');
  return this.request('tools/call',{name,arguments:args},options);
 }
 async fail(error){await this.stop(error,'failed');}
 async close(){await this.stop(Error('REA connection closed. Pending work was cancelled.'),this.config.enabled?'disconnected':'disabled');}
 async stop(error,state){
  if(this.stopping)return this.stopping;
  const child=this.child;
  // Block new dispatch synchronously while process-tree termination runs.
  this.update(state,state==='failed'?error.message:'');
  this.stopping=(async()=>{
   let cleanupError;
   if(child&&!this.exited&&child.pid){
    try{
     if(process.platform==='win32')await new Promise((resolve,reject)=>execFile(path.join(process.env.SystemRoot||'C:\\Windows','System32','taskkill.exe'),['/pid',String(child.pid),'/t','/f'],{windowsHide:true,timeout:10000},failure=>failure&&!this.exited?reject(failure):resolve()));
     else try{process.kill(-child.pid,'SIGKILL');}catch(failure){if(failure.code!=='ESRCH')throw failure;}
    }catch{cleanupError=Error('REA process cleanup could not be verified. Close the remaining REA process before reconnecting.');}
   }
   if(child&&!cleanupError){let timer;try{await Promise.race([this.closed,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('REA process cleanup timed out.')),10000);})]);}catch(failure){cleanupError=failure;}finally{clearTimeout(timer);}}
   this.child=null;this.tools=[];
   if(cleanupError){this.cleanupUncertain=true;this.update('failed',cleanupError.message);}
   else this.update(state,state==='failed'?error.message:'');
   for(const entry of this.pending.values()){entry.cleanup();entry.reject(cleanupError||error);}this.pending.clear();
  })();
  try{await this.stopping;}finally{this.stopping=null;}
 }
}
module.exports={ReaClient,validateConfig,launchEnvironment};
