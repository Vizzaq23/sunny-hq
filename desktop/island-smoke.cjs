const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const pause=ms=>new Promise(r=>setTimeout(r,ms));
module.exports=async({win,hub,handle})=>{
 const saved=JSON.parse(JSON.stringify(hub.state.world)),reducedMotion=hub.state.settings.reducedMotion;
 try{
  const js=script=>win.webContents.executeJavaScript(script);
  await js(`Array.from(document.querySelectorAll('.sidebar button')).find(b=>b.textContent.trim()==='The Sunny').click()`);await pause(700);
  await js(`document.querySelector('.ship-operations').open=true`);
  assert.ok(await js(`document.querySelector('.ship-art img').naturalWidth>0`));
  assert.equal(await js(`document.querySelector('.ship-operations label select').options.length`),6);
  for(const id of ['law','ace','vivi','perona'])await handle('island:resident',{id,recruited:true});
  await handle('island:resident',{id:'law',district:'research'});
  assert.equal(hub.state.world.residents.find(r=>r.id==='law').district,'research');
  await js(`document.querySelector('.all-jobs-toggle input').click()`);
  await handle('island:resident',{id:'law',role:'Fixture diagnostic specialist'});assert.equal(hub.state.world.residents.find(r=>r.id==='law').role,'Fixture diagnostic specialist');
  const job=await handle('island:saveJob',{name:'Island verification brief',crewId:'law',projectId:hub.state.projects[0].id,district:'engineering',objective:'Synthetic fixture. No model run requested.',intervalMinutes:60,maxRunsPerDay:1,maxTotalRuns:2,maxRunMinutes:5,dailyTokenLimit:1000,requiresReview:true});await pause(180);
  assert.match(await win.webContents.executeJavaScript(`document.querySelector('.island-job-list').innerText`),/Island verification brief/);assert.equal(job.enabled,false);assert.equal(hub.state.world.paused,true);
  const other=await handle('island:saveJob',{...job,id:undefined,name:'Other district job',district:'research'});await pause(150);assert.doesNotMatch(await win.webContents.executeJavaScript(`document.querySelector('.island-job-list').innerText`),/Other district job/);
  await win.webContents.executeJavaScript(`document.querySelector('.all-jobs-toggle input').click()`);await pause(150);assert.match(await win.webContents.executeJavaScript(`document.querySelector('.island-job-list').innerText`),/Other district job/);
  await win.webContents.executeJavaScript(`document.querySelector('.island-autonomy button').click()`);await pause(150);assert.equal(hub.state.world.paused,false);await win.webContents.executeJavaScript(`document.querySelector('.island-autonomy button').click()`);await pause(150);assert.equal(hub.state.world.paused,true);
  fs.writeFileSync(path.join(process.cwd(),'.sunny-dev','ship-directory.png'),(await win.webContents.capturePage()).toPNG());
  await win.webContents.executeJavaScript(`Array.from(document.querySelectorAll('.island-control nav button')).find(b=>b.textContent.includes('Recruit')).click()`);await pause(150);assert.equal(await win.webContents.executeJavaScript(`document.querySelectorAll('.island-resident-list article').length`),4);
  await handle('island:revenue',{amount:12.34,note:'Synthetic verification receipt'});assert.equal(hub.state.world.ledger.at(-1).source,'manual');
  console.log('SUNNY_ISLAND '+JSON.stringify({districts:6,residents:4,recruitment:true,editableRoles:true,pausedJobs:true,pauseSwitch:true,manualRevenue:true}));
 }finally{hub.state.world=saved;hub.state.settings.reducedMotion=reducedMotion;hub.changed();}
};
