// Native input only targets this script's owned WinForms fixture; no provider or live Sunny profile.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {spawn}=require('node:child_process');const {runNative}=require('../desktop/computer-native.cjs');
const output=path.resolve('.sunny-dev/computer-native-check');fs.mkdirSync(output,{recursive:true});
const resultPath=path.join(output,'fixture-'+Date.now()+'.json');
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function wait(predicate){for(let i=0;i<100;i++){try{const value=JSON.parse(fs.readFileSync(resultPath,'utf8'));if(predicate(value))return value;}catch{}await pause(100);}throw Error('Native fixture result timed out.');}
(async()=>{
 const child=spawn(path.join(process.env.SystemRoot,'System32/WindowsPowerShell/v1.0/powershell.exe'),['-NoProfile','-File',path.resolve('tests/fixtures/computer-window.ps1'),'-ResultPath',resultPath],{windowsHide:true,stdio:['ignore','ignore','pipe']});let errors='';child.stderr.on('data',s=>errors+=s);
 try{
  const initial=await wait(r=>r.windowId);let window;for(let i=0;i<5&&!window;i++){const listed=await runNative({action:'windows'});window=listed.windows.find(w=>String(w.windowId)===initial.windowId);if(!window)await pause(250);}if(!window)await runNative({action:'observe',windowId:initial.windowId});assert.ok(window,'owned fixture appears in native enumeration');assert.equal(window.processId,child.pid);
  const observed=await runNative({action:'observe',windowId:window.windowId,expected:window});const png=Buffer.from(observed.image,'base64');assert.equal(png.subarray(1,4).toString(),'PNG');assert.equal(png.readUInt32BE(16),window.width);assert.equal(png.readUInt32BE(20),window.height);fs.writeFileSync(path.join(output,'window.png'),png);
  const text='Sunny literal {ENTER} $() café';await runNative({action:'type',windowId:window.windowId,expected:window,text});await wait(r=>r.text===text&&r.clicks===0);
  await runNative({action:'click',windowId:window.windowId,expected:window,x:initial.buttonX,y:initial.buttonY});await wait(r=>r.clicks===1);
  await runNative({action:'key',windowId:window.windowId,expected:window,key:'Enter'});await wait(r=>r.clicks===2);
  await runNative({action:'scroll',windowId:window.windowId,expected:window,amount:-1});
  await assert.rejects(runNative({action:'click',windowId:window.windowId,expected:{...window,title:'wrong title'},x:initial.buttonX,y:initial.buttonY}),/Target changed/);
  const final=await wait(r=>r.clicks===2);assert.equal(final.text,text);
  const receipt={passed:true,nativeWindows:true,syntheticProvider:false,providerUsed:false,enumeration:true,capture:{width:window.width,height:window.height},literalText:final.text,buttonClicks:final.clicks,scrollDispatch:true,scrollApplicationEffectVerified:false,staleTargetRejected:true};fs.writeFileSync(path.join(output,'result.json'),JSON.stringify(receipt,null,2));console.log(JSON.stringify(receipt));
 }finally{child.kill();if(errors)console.error(errors);}
})().catch(e=>{console.error(e);process.exitCode=1;});
