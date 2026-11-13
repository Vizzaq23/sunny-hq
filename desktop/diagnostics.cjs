const fs=require('node:fs');const path=require('node:path');
const {performance}=require('node:perf_hooks');
const allowed=new Set(['starting','window-loaded','window-shown','window-hidden','window-minimized','window-restored','first-paint-ready','first-paint-timeout','load-failed','renderer-gone','renderer-error','renderer-unresponsive','renderer-responsive','startup-failed','provider-decode-failed','provider-handler-failed']);
const reasons=new Set(['clean-exit','abnormal-exit','killed','crashed','oom','launch-failed','integrity-failure','memory-eviction']);
function safeDetails(event,input={}){
 const details={};if(!input||typeof input!=='object')input={};
 if(['hub','companion','backend'].includes(input.surface))details.surface=input.surface;
 for(const key of ['appVersion','electronVersion'])if(typeof input[key]==='string'&&/^\d+\.\d+\.\d+(?:-[a-zA-Z0-9.-]+)?$/.test(input[key])&&input[key].length<=60)details[key]=input[key];
 if(typeof input.buildId==='string'&&/^[a-f0-9]{64}$/.test(input.buildId))details.buildId=input.buildId;
 if(typeof input.sourceCommit==='string'&&/^[a-f0-9]{40,64}$/.test(input.sourceCommit))details.sourceCommit=input.sourceCommit;
 if(typeof input.sourceDirty==='boolean')details.sourceDirty=input.sourceDirty;
 if(event.startsWith('window-'))for(const key of ['visible','minimized','focused'])if(typeof input[key]==='boolean')details[key]=input[key];
 if(event==='renderer-gone'){details.reason=reasons.has(input.reason)?input.reason:'unknown';if(Number.isSafeInteger(input.exitCode))details.exitCode=input.exitCode;}
 if(event==='load-failed'&&Number.isSafeInteger(input.code))details.code=input.code;
 if(event==='renderer-responsive'&&Number.isSafeInteger(input.durationMs)&&input.durationMs>=0&&input.durationMs<=86400000)details.durationMs=input.durationMs;
 return details;
}
function record(directory,event,input){
 if(!allowed.has(event))throw Error('Unknown diagnostic event');
 fs.mkdirSync(directory,{recursive:true});const file=path.join(directory,'startup.log');
 if(fs.existsSync(file)&&fs.statSync(file).size>128*1024)fs.renameSync(file,path.join(directory,'startup.previous.log'));
 const details=safeDetails(event,input);fs.appendFileSync(file,`${new Date().toISOString()} ${event}${Object.keys(details).length?' '+JSON.stringify(details):''}\n`);
}
function watchRenderer(contents,{surface,record,onGone,window,now=()=>performance.now()}){
 let unresponsiveAt;
 const visibility=()=>window&&!window.isDestroyed?.()?{visible:window.isVisible?.(),minimized:window.isMinimized?.(),focused:window.isFocused?.()}:{};
 for(const [native,event] of [['show','window-shown'],['hide','window-hidden'],['minimize','window-minimized'],['restore','window-restored']])window?.on(native,()=>record(event,safeDetails(event,{surface,...visibility()})));
 window?.on('unresponsive',()=>{if(unresponsiveAt!==undefined)return;unresponsiveAt=now();record('renderer-unresponsive',{surface});});
 window?.on('responsive',()=>{if(unresponsiveAt===undefined)return;const durationMs=Math.round(now()-unresponsiveAt);unresponsiveAt=undefined;record('renderer-responsive',safeDetails('renderer-responsive',{surface,durationMs}));});
 window?.on('closed',()=>{unresponsiveAt=undefined;});
 contents.on('did-finish-load',()=>{unresponsiveAt=undefined;record('window-loaded',safeDetails('window-loaded',{surface,...visibility()}));});
 contents.on('did-fail-load',(_event,code,_description,_url,isMainFrame)=>{if(isMainFrame&&code!==-3)record('load-failed',safeDetails('load-failed',{surface,code}));});
 contents.on('render-process-gone',(_event,input)=>{unresponsiveAt=undefined;const details=safeDetails('renderer-gone',{...input,surface});record('renderer-gone',details);Promise.resolve().then(()=>onGone(details)).catch(()=>{/* Surface closure must not crash the main process. */});});
}
async function offerReload(win,{surface,reason,exitCode,isQuitting,showMessageBox}){
 if(isQuitting()||win.isDestroyed())return;
 const details=safeDetails('renderer-gone',{reason,exitCode});
 const result=await showMessageBox(win,{type:'error',buttons:['Reload Sunny','Keep closed'],defaultId:0,cancelId:1,message:surface==='companion'?'Sunny\'s desktop crew stopped responding.':'Sunny\'s interface stopped responding.',detail:`Renderer exit: ${details.reason}${details.exitCode===undefined?'':` (code ${details.exitCode})`}. Saved data has not been reset. Active missions may still be running. Reload the interface to reconnect.`});
 if(result.response===0&&!isQuitting()&&!win.isDestroyed())win.reload();
}
function readBuildInfo(file){try{if(fs.statSync(file).size>4096)return {};return safeDetails('starting',JSON.parse(fs.readFileSync(file,'utf8')));}catch{return {};}}
function createIncidentManifest({buildInfo={},exeHash,asarHash,runtime={},events=[]}){
 if(!/^[a-f0-9]{64}$/i.test(exeHash||'')||!/^[a-f0-9]{64}$/i.test(asarHash||''))throw Error('Exact executable and ASAR hashes are required.');
 const versions={};for(const key of ['electron','node','chrome'])if(typeof runtime[key]==='string'&&/^\d+\.\d+\.\d+(?:[.-][a-zA-Z0-9.-]+)?$/.test(runtime[key])&&runtime[key].length<=60)versions[key]=runtime[key];
 return {version:1,exeSha256:exeHash.toLowerCase(),asarSha256:asarHash.toLowerCase(),build:safeDetails('starting',buildInfo),runtime:versions,events:(Array.isArray(events)?events:[]).slice(0,256).filter(item=>allowed.has(item?.event)).map(item=>({event:item.event,...safeDetails(item.event,item)}))};
}
module.exports={record,safeDetails,watchRenderer,offerReload,readBuildInfo,createIncidentManifest};
