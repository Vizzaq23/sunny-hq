const assert=require('node:assert/strict');
exports.check=async tools=>{
 const {js,wait,nav,screenshot,win,click,select,fill}=tools;
 const result=await require('./simplicity-smoke.cjs').check(tools);
 const checks=[...result.checks];
 const capture=async name=>{assert.equal(await js('document.documentElement.scrollWidth<=innerWidth'),true,name+' fits');await screenshot(name+'.png');};
 for(const width of [1440,390]){
  win.setSize(width,width===1440?900:844);await wait(`innerWidth===${width}`);
  await nav('Crew');await click('[data-crew-id="zoro"] .crew-profile-trigger');
  await wait('Boolean(document.querySelector(".crew-journal"))');
  for(const label of ['Overview','Memories','Crew relationships','Local profile']){
   await js(`Array.from(document.querySelectorAll('.crew-journal nav button')).find(b=>b.textContent===${JSON.stringify(label)}).click()`);
   await capture('profile-'+label.replaceAll(' ','-')+'-'+width);
  }
  await click('[aria-label="Close profile"]');
  await nav('Settings');
  const groups=await js('document.querySelectorAll(".settings-group").length');assert.equal(groups,4);
  for(let i=0;i<groups;i++){
   await js(`(()=>{const d=document.querySelectorAll('.settings-group')[${i}];d.open=true;d.scrollIntoView({block:'start',behavior:'instant'});})()`);
   await capture('settings-group-'+i+'-'+width);
   await js(`document.querySelectorAll('.settings-group')[${i}].open=false`);
  }
  await nav('Morgans’ blimp');await js(`(()=>{const d=document.querySelector('.morgans-sidebar');d.querySelector('summary').click();d.scrollIntoView({block:'start',behavior:'instant'});})()`);assert.equal(await js('document.querySelector(".morgans-sidebar").open'),true);await capture('news-options-'+width);
  await nav('Library');await fill('[aria-label="Search library notes"]','Launch');
  await wait('document.querySelectorAll(".search-results button").length===2');
  await click('.search-results button');
  await wait('document.querySelector(".library-note-head h3")?.textContent==="Launch Notes.md"');
  await capture('library-search-'+width);
  await nav('Projects');await click('.project-workbench');await wait('Boolean(document.querySelector(".workbench"))');
  for(const member of ['luffy','zoro','nami','usopp','sanji','chopper','robin','franky','brook','jinbe']){
   await select('[aria-label="Assigned crewmate"]',member);
   await wait(`document.querySelector('.workbench').dataset.crewId===${JSON.stringify(member)}`);
   await capture('workspace-'+member+'-'+width);
   await js(`Array.from(document.querySelectorAll('[aria-label="Workspace layout"] button')).find(b=>b.textContent==='Crew room').click()`);
   await capture('room-'+member+'-'+width);
   await js(`Array.from(document.querySelectorAll('[aria-label="Workspace layout"] button')).find(b=>b.textContent==='Conversation').click()`);
  }
  await js(`Array.from(document.querySelectorAll('.workspace-tools-toggle')).find(b=>b.textContent.includes('Files & tools')).click()`);
  await capture('workbench-tools-'+width);
  await click('[aria-label="Back to workspace"]');
  checks.push('profile-four-sections-'+width,'settings-four-groups-'+width,'news-options-'+width,'library-search-'+width,'ten-crew-rooms-'+width);
 }
 return {...result,checks};
};
