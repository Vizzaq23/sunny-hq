const {spawn}=require('node:child_process');
const path=require('node:path');
function nativeScriptPath(directory=__dirname){return path.join(directory.replace(/([\\/])app\.asar([\\/]|$)/i,'$1app.asar.unpacked$2'),'computer-native.ps1');}
function runNative(args,{signal}={}){
 if(process.platform!=='win32')return Promise.reject(Error('Computer use currently requires Windows.'));
 if(signal?.aborted)return Promise.reject(Error('Computer action cancelled before dispatch.'));
 return new Promise((resolve,reject)=>{
  const exe=path.join(process.env.SystemRoot||'C:\\Windows','System32','WindowsPowerShell','v1.0','powershell.exe');
  const child=spawn(exe,['-NoProfile','-NonInteractive','-File',nativeScriptPath()],{windowsHide:true,stdio:['pipe','pipe','pipe']});
  let stdout='',stderr='',failure;const abort=()=>{failure=Error('Computer action cancelled; its outcome may be uncertain.');child.kill();};
  signal?.addEventListener('abort',abort,{once:true});
  const timer=setTimeout(()=>{failure=Error('Computer action timed out; inspect before retrying.');child.kill();},15000);
  child.stdout.setEncoding('utf8');child.stderr.setEncoding('utf8');
  child.stdout.on('data',s=>{stdout+=s;if(stdout.length>16*1024*1024){failure=Error('Computer result exceeds size limit.');child.kill();}});
  child.stderr.on('data',s=>{stderr=(stderr+s).slice(-4000);});
  child.stdin.on('error',()=>{});
  child.on('error',e=>{failure=e;});
  child.on('close',code=>{clearTimeout(timer);signal?.removeEventListener('abort',abort);if(failure)return reject(failure);if(code!==0)return reject(Error(stderr||'Native computer action failed.'));try{resolve(JSON.parse(stdout));}catch{reject(Error('Invalid native computer result.'));}});
  child.stdin.end(JSON.stringify({...args,ownerPid:process.pid}));
 });
}
module.exports={runNative,nativeScriptPath};
