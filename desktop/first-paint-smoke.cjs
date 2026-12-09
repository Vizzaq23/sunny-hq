// Explicit isolated startup check. Launch with Electron and --output=<new absolute path>.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {app}=require('electron');
const output=process.argv.find(arg=>arg.startsWith('--output='))?.slice(9);
if(!output||!path.isAbsolute(output)||fs.existsSync(output))throw Error('A new absolute output directory is required.');
fs.mkdirSync(output,{recursive:true});process.env.SUNNY_DATA_DIR=path.join(output,'profile');
process.argv.push('--crew-development');
const events=[],started=Date.now();let target;
const deadline=setTimeout(()=>{fs.writeFileSync(path.join(output,'failure.json'),JSON.stringify({error:'Startup deadline',events}));app.exit(1);},20000);
app.on('browser-window-created',(_event,win)=>{
 if(target)return;target=win;
 const record=event=>events.push({event,ms:Date.now()-started,visible:win.isVisible(),minimized:win.isMinimized()});
 record('created');for(const event of ['show','hide','ready-to-show','minimize','restore'])win.on(event,()=>record(event));
 win.webContents.once('did-finish-load',async()=>{try{
  record('loaded');await new Promise(resolve=>setTimeout(resolve,1500));
  assert.ok(events.some(e=>e.event==='ready-to-show'),'First paint must occur without foreground interaction');
  const dom=await win.webContents.executeJavaScript('({root:!!document.querySelector("#root> *"),textLength:document.body.innerText.length})');
  assert.ok(dom.root&&dom.textLength>200,'Loaded workspace required');
  assert.equal(win.webContents.getBackgroundThrottling(),true,'Restore background limits');
  const initial=await win.webContents.capturePage();assert.equal(initial.isEmpty(),false);fs.writeFileSync(path.join(output,'initial.png'),initial.toPNG());
  win.hide();win.showInactive();await new Promise(resolve=>setTimeout(resolve,250));
  const restored=await win.webContents.capturePage();assert.equal(restored.isEmpty(),false);fs.writeFileSync(path.join(output,'restored.png'),restored.toPNG());
  fs.writeFileSync(path.join(output,'result.json'),JSON.stringify({passed:true,isolatedProfile:true,liveProviderProof:false,events,dom},null,2));clearTimeout(deadline);app.quit();
 }catch(error){fs.writeFileSync(path.join(output,'failure.json'),JSON.stringify({error:error.message,events},null,2));clearTimeout(deadline);app.exit(1);}});
});
// Explicit fixture adapter: no sign-in, provider calls or task dispatch.
require('./hub.cjs').Hub.prototype.connect=async()=>{};
require('./main.cjs');
