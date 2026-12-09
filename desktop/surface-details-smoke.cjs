const assert=require('node:assert/strict'),path=require('node:path');
exports.check=async tools=>{
 const {js,wait,nav,screenshot,win,click}=tools;const checks=[];
 for(const width of [1440,390]){
  win.setSize(width,width===1440?900:844);await wait(`innerWidth===${width}`);
  for(const page of ['Crew','Settings']){await nav(page);await js('document.querySelector("#sunny-main").scrollTo({top:0,behavior:"instant"})');await screenshot('final-'+page.toLowerCase()+'-'+width+'.png');}
  await nav('Home');await click('.harbor-destination');await wait('Boolean(document.querySelector(".project-room"))');
  for(const selector of ['.room-event-log','.room-logbook']){await js(`(()=>{const d=document.querySelector('${selector}');if(!d.open)d.querySelector('summary').click();d.scrollIntoView({block:'start',behavior:'instant'});})()`);assert.equal(await js(`document.querySelector('${selector}').open`),true);}
  await screenshot('project-room-'+width+'.png');
  await nav('The Sunny');
  const workshop=await js(`Boolean(Array.from(document.querySelectorAll('button')).find(b=>b.textContent==="Open Franky's workshop"))`);
  if(workshop){await js(`Array.from(document.querySelectorAll('button')).find(b=>b.textContent==="Open Franky's workshop").click()`);await wait('Boolean(document.querySelector(".franky-workshop"))');await screenshot('franky-workshop-'+width+'.png');}
  await nav('Projects');await click('.project-workbench');await wait('Boolean(document.querySelector(".workbench"))');
  await js(`Array.from(document.querySelectorAll('.workspace-tools-toggle')).find(b=>b.textContent.includes('Files & tools')).click()`);
  for(const tab of ['Files','Git','Terminal','Preview']){
   await js(`Array.from(document.querySelectorAll('.work-tabs button')).find(b=>b.textContent===${JSON.stringify(tab)}).click()`);
   if(tab==='Git'){await wait('document.querySelector(".git-branch").textContent.includes("fixture/ui-audit")');await click('.git-file button');await wait('document.querySelector(".diff-view").textContent.includes("Hello Sunny")');}
   if(tab==='Terminal')await wait('Boolean(document.querySelector(".terminal-pane .xterm"))');
   await screenshot('workbench-'+tab.toLowerCase()+'-'+width+'.png');
   assert.equal(await js('document.documentElement.scrollWidth<=innerWidth'),true,tab+' fits');
  }
  await click('[aria-label="Back to workspace"]');
  await js('document.querySelector(".logbook-dock").open=true');await screenshot('captain-log-'+width+'.png');await js('document.querySelector(".logbook-dock").open=false');
  checks.push('project-room-history-'+width,'workbench-four-tools-'+width,'captain-log-'+width);
 }
 await win.loadFile(path.join(__dirname,'../dist/index.html'),{query:{companion:'1'}});
 await wait('Boolean(document.querySelector(".companion-shell"))');
 win.setSize(700,600);await screenshot('companion.png');
 assert.equal(await js('document.querySelectorAll(".companion-toolbar button[aria-label]").length'),4);
 checks.push('companion-toolbar');return {passed:true,syntheticTransport:true,liveProviderProof:false,checks};
};
