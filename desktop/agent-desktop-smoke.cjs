const assert=require('node:assert/strict');
exports.check=async({js,wait,select,fill,click,nav,screenshot,win,state,emit})=>{
 const checks=[];
 const record=(id,projectId,stage)=>({id,projectId,stage,objective:'Fixture '+id+' crew goal',revision:3,repairs:0,executions:[],events:[{crewId:'luffy',stage:'planning',model:'fixture:local',text:'Synthetic planning evidence',time:Date.now(),revision:1}]});
 const old=record('old-run','studio','interrupted'),current=record('current-run','studio','awaiting-apply'),other=record('other-run','launch','awaiting-acceptance');
 current.executionId='fixture-edit';current.executions=['fixture-edit'];
 state.localCrew.pipelines=[old,current,other];
 state.localCrew.execution=[{id:'fixture-edit',pipelineId:current.id,projectId:'studio',crewId:'franky',model:'fixture:local',prompt:'Fixture only',status:'prepared',createdAt:Date.now(),edits:[{path:'sample.cjs',before:'old sample',after:'new sample'}]}];
 emit();await nav('Home');
 await wait('Boolean(document.querySelector(`[data-watch-id="pipeline:current-run"]`))');
 assert.equal(await js('document.querySelector(".bridge-job-drawer").open'),false);
 await js('document.querySelector(".bridge-job-drawer>summary").click()');
 assert.equal(await js('document.querySelector(".bridge-job-drawer").open'),true);
 checks.push('job-list-opens-on-demand');
 await select('[aria-label="Watch project"]','studio');
 assert.equal(await js('Boolean(document.querySelector(`[data-watch-id="pipeline:other-run"]`))'),false);
 await fill('[aria-label="Search crew work"]','current-run');
 await wait('document.querySelectorAll(".watch-list li").length===1');
 checks.push('project-and-search-filters');
 const open='[data-watch-id="pipeline:current-run"] .watch-open';
 win.webContents.focus();await win.webContents.debugger.attach('1.3');await win.webContents.debugger.sendCommand('Emulation.setFocusEmulationEnabled',{enabled:true});
 await js(`document.querySelector(${JSON.stringify(open)}).scrollIntoView({block:'center'});document.querySelector(${JSON.stringify(open)}).focus()`);
 assert.equal(await js('document.activeElement.className'),'watch-open');
 win.webContents.sendInputEvent({type:'keyDown',keyCode:'Enter'});win.webContents.sendInputEvent({type:'char',keyCode:'Enter'});win.webContents.sendInputEvent({type:'keyUp',keyCode:'Enter'});
 await wait('Boolean(document.querySelector(".watch-inspector"))');
 assert.equal(await js('document.activeElement.tagName'),'H2');
 assert.equal(await js('document.querySelector(".watch-inspector .pipeline-result").dataset.pipelineId'),current.id);
 assert.match(await js('document.querySelector(".watch-inspector").textContent'),/new sample/);
 assert.equal(await js('Boolean(document.querySelector(".watch-inspector .pipeline-setup"))'),false);
 checks.push('keyboard-opens-exact-run-and-evidence');
 for(const appearance of ['light','dark']){
  await js(`document.documentElement.dataset.appearance=${JSON.stringify(appearance)}`);
  const ratio=await js(`(()=>{const rgb=s=>s.match(/[\\d.]+/g).map(Number);const lum=c=>c.slice(0,3).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4}).reduce((v,c,i)=>v+c*[.2126,.7152,.0722][i],0);const heading=document.querySelector('.watch-inspector h2'),panel=document.querySelector('.watch-inspector');const a=lum(rgb(getComputedStyle(heading).color)),b=lum(rgb(getComputedStyle(panel).backgroundColor));return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);})()`);
  assert.ok(ratio>=4.5,appearance+' inspector contrast '+ratio);await screenshot('agent-desktop-inspector-'+appearance+'.png');
 }
 checks.push('light-and-dark-inspector-contrast');
 const newer=record('newer-run','studio','checking');state.localCrew.pipelines.push(newer);emit();
 await wait('document.querySelector(".watch-inspector").textContent.includes("Historical run")');
 assert.equal(await js('document.querySelector(".watch-inspector .pipeline-result").dataset.pipelineId'),current.id);
 assert.equal(await js('document.querySelectorAll(".watch-inspector .pipeline-actions button").length'),0);
 checks.push('new-run-does-not-retarget-selected-run');
 state.localCrew.pipelines=state.localCrew.pipelines.filter(p=>p.id!==current.id);emit();
 await wait('document.querySelector(".watch-inspector").textContent.includes("This crew run is unavailable")');
 assert.equal(await js('Boolean(document.querySelector(".watch-inspector .pipeline-result"))'),false);
 checks.push('missing-run-does-not-fall-back');
 state.localCrew.pipelines=[old,current,other];emit();await wait('Boolean(document.querySelector(".watch-inspector .pipeline-result"))');
 await click('.watch-inspector > button');
 await wait('!document.querySelector(".watch-inspector")');
 assert.equal(await js('document.activeElement.closest("li").dataset.watchId'),'pipeline:current-run');
 assert.equal(await js('document.querySelector(`[aria-label="Search crew work"]`).value'),'current-run');
 checks.push('return-restores-focus-and-filters');
 await fill('[aria-label="Search crew work"]','');await select('[aria-label="Watch project"]','launch');
 await click('[data-watch-id="pipeline:other-run"] .watch-open');
 assert.equal(await js('document.querySelector(".watch-inspector .pipeline-result").dataset.pipelineId'),other.id);
 assert.match(await js('document.querySelector(".watch-inspector h2").textContent'),/Launch planning/);
 state.persistence.state='uncertain';emit();await wait('document.querySelector(".watch-inspector").textContent.includes("Saved state needs recovery")');
 assert.equal(await js('document.querySelectorAll(".watch-inspector .pipeline-actions button").length'),0);
 checks.push('cross-project-navigation-and-storage-recovery');
 state.persistence.state='saved';emit();await click('.watch-inspector > button');await select('[aria-label="Watch project"]','');
 state.tasks=[];state.approvals=[];state.codex.status='disconnected';current.stage='preparing-implementation';emit();
 await wait('document.querySelector(`[data-watch-id="pipeline:current-run"]`).dataset.state==="active"');
 assert.equal(await js('document.querySelector(`[data-watch-id="pipeline:other-run"]`).dataset.state'),'review');
 checks.push('local-work-remains-visible-with-codex-offline');
 const frame=async(name)=>{await js('document.querySelector(".captain-watch").scrollIntoView({block:"start",behavior:"instant"})');assert.equal(await js('document.documentElement.scrollWidth<=innerWidth'),true);await screenshot(name);};
 win.setSize(1440,1000);await wait('innerWidth===1440');await frame('agent-desktop-watch.png');
 win.setSize(390,844);await wait('innerWidth===390');await frame('agent-desktop-mobile.png');
 win.setSize(1440,1000);await wait('innerWidth===1440');win.webContents.setZoomFactor(2);await wait('innerWidth<800');await frame('agent-desktop-zoom.png');win.webContents.setZoomFactor(1);
 checks.push('desktop-mobile-and-200-percent-zoom');
 state.settings.reducedMotion=false;emit();await wait('!document.querySelector(".app-shell").classList.contains("reduce-motion")');await frame('agent-desktop-motion.png');
 state.settings.reducedMotion=true;emit();await wait('document.querySelector(".app-shell").classList.contains("reduce-motion")');
 checks.push('motion-settings-preserve-work-controls');
 const media=win.webContents.debugger;
 // Reuse the debugger attached above for the keyboard assertions.
 try {
  for (const [sunnyReduced,osReduced] of [[false,false],[true,false],[false,true]]) {
   await media.sendCommand('Emulation.setEmulatedMedia',{features:[
    {name:'prefers-reduced-motion',value:osReduced?'reduce':'no-preference'}
   ]});
   state.settings.reducedMotion=sunnyReduced;
   emit();
   await wait(`document.querySelector('.app-shell').classList.contains('reduce-motion')===${sunnyReduced}`);
   await nav('Projects');
   await nav('Home');
   const enabled=!sunnyReduced&&!osReduced;
   const styleOf=(selector,property)=>js(`getComputedStyle(document.querySelector(${JSON.stringify(selector)}))[${JSON.stringify(property)}]`);
   assert.equal(await styleOf('.main-nav [aria-current="page"] > svg','animationName'),enabled?'sunny-select-station':'none');
   await js("document.querySelector('.logbook-dock').open=true");
   assert.equal(await styleOf('.logbook-dock > .captain-log','animationName'),enabled?'sunny-unfold-log':'none');
   await js("document.querySelector('.logbook-dock').open=false");
   await js("window.inspectorArrivals=0; window.observeArrival=e=>{if(e.animationName==='sunny-open-run')window.inspectorArrivals++};document.addEventListener('animationstart',window.observeArrival)");
   await click(open);
   assert.equal(await styleOf('.watch-inspector','animationName'),enabled?'sunny-open-run':'none');
   if(enabled)await wait('window.inspectorArrivals===1');
   emit();
   await js('new Promise(resolve=>setTimeout(resolve,240))');
   assert.equal(await js('window.inspectorArrivals'),enabled?1:0);
   assert.equal(await js("document.activeElement===document.querySelector('.watch-inspector h2')"),true);
   await js("document.removeEventListener('animationstart',window.observeArrival)");
   await click('.watch-inspector > button');
   assert.equal(await js('document.activeElement.closest("li").dataset.watchId'),'pipeline:current-run');
  }
 } finally {
  await media.sendCommand('Emulation.setEmulatedMedia',{features:[]});
  media.detach();
  state.settings.reducedMotion=true;
  emit();
 }
 checks.push('navigation-logbook-shortcuts-and-run-motion','run-arrives-once-across-snapshots','both-reduced-motion-settings-and-focus');
 assert.equal(current.stage,'preparing-implementation');assert.equal(other.stage,'awaiting-acceptance');assert.equal(other.acceptance,undefined);
 // Reference refresh: verify the real populated cards, both palettes and phone widths.
 await select('[aria-label="Watch project"]','');
 await fill('[aria-label="Search crew work"]','');
 for(const appearance of ['light','dark']){
  await js(`document.documentElement.dataset.appearance=${JSON.stringify(appearance)}`);
  win.setSize(1440,1050);await wait('innerWidth>1000');
  await frame('reference-watch-'+appearance+'.png');
  assert.equal(await js('document.querySelectorAll(".watch-owner").length'),3);
  const labelContrast=await js(`(()=>{const el=document.querySelector('[data-state="attention"] .watch-label'),s=getComputedStyle(el);const luminance=c=>{const rgb=c.match(/[\\d.]+/g).slice(0,3).map(Number).map(n=>{n/=255;return n<=.04045?n/12.92:((n+.055)/1.055)**2.4});return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722};const a=luminance(s.color),b=luminance(s.backgroundColor);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)})()`);
  assert.ok(labelContrast>=4.5,appearance+' attention label contrast '+labelContrast);
  await js('document.querySelector(".captain-watch").scrollIntoView({block:"start",behavior:"instant"})');
  await screenshot('reference-shortcuts-'+appearance+'.png');
  await nav('Projects');await screenshot('reference-projects-'+appearance+'.png');
  await nav('Home');
 }
 for(const width of [768,390,320]){
  win.setSize(width,1000);await wait(`innerWidth<=${width}`);
  await frame('reference-watch-'+width+'.png');
  assert.equal(await js('Array.from(document.querySelectorAll(".watch-open")).every(el=>el.getBoundingClientRect().height>=44)'),true,'touch targets at '+width);
 }
 win.setSize(1440,1050);await wait('innerWidth>1000');
 checks.push('reference-watch-both-palettes','attention-label-contrast','reference-watch-320-390-768-layout','watch-touch-targets');
 // Lane counts and results use the same project and search filters.
 await select('[aria-label="Watch project"]','launch');
 await fill('[aria-label="Search crew work"]','other-run');
 await js('document.querySelector("[data-watch-lane=review]").focus()');
 win.webContents.focus();await win.webContents.debugger.attach('1.3');await win.webContents.debugger.sendCommand('Emulation.setFocusEmulationEnabled',{enabled:true});
 win.webContents.sendInputEvent({type:'keyDown',keyCode:'Enter'});win.webContents.sendInputEvent({type:'char',keyCode:'Enter'});win.webContents.sendInputEvent({type:'keyUp',keyCode:'Enter'});
 await wait('document.activeElement?.getAttribute("aria-pressed")==="true"');
 assert.equal(await js('document.activeElement.dataset.watchLane'),'review');
 assert.equal(await js('document.querySelector("[data-watch-lane=review] b").textContent'),'1');
 assert.equal(await js('document.querySelector(".watch-list li").dataset.watchId'),'pipeline:other-run');
 await click('[data-watch-lane="active"]');
 assert.equal(await js('document.querySelector(".watch-search select").value'),'launch');
 assert.match(await js('document.querySelector(".watch-empty").textContent'),/No work matches/);
 win.webContents.debugger.detach();
 await select('[aria-label="Watch project"]','');
 await fill('[aria-label="Search crew work"]','');
 await click('[data-watch-lane="all"]');
 await js('document.querySelector(".watch-controls").open=false');
 for(const [appearance,width] of [['dark',1440],['light',1440],['dark',1000],['dark',390],['dark',320]]){
  await js(`document.documentElement.dataset.appearance=${JSON.stringify(appearance)}`);
  win.setSize(width,1050);await wait(`innerWidth===${width}`);
  await js('document.querySelector("#sunny-main").scrollTo({top:0,behavior:"instant"})');
  assert.equal(await js('document.documentElement.scrollWidth<=innerWidth'),true);
  assert.equal(await js('Array.from(document.querySelectorAll("[data-watch-lane]")).every(el=>el.getBoundingClientRect().height>=44)'),true);
  if(width===1440){
   assert.ok(await js('(()=>{const rail=document.querySelector(".sidebar").getBoundingClientRect();return rail.width>=180&&rail.width<=220&&[...document.querySelectorAll(".home-navigation > .navigation-group button span")].every(label=>{const r=label.getBoundingClientRect();return r.width>0&&r.right<=rail.right;});})()'),'Desktop navigation labels fit the expanded rail');
   assert.equal(await js('document.querySelector(".harbor-scene").getBoundingClientRect().bottom<=document.querySelector(".captain-watch").getBoundingClientRect().top && !document.querySelector(".dashboard-projects").open'),true);
  }
  await screenshot('dashboard-layout-'+appearance+'-'+width+'.png');
 }
 win.setSize(1440,1050);await wait('innerWidth===1440');
 await click('[data-overview-project="launch"]');
 await wait('document.querySelector(".harbor-captain-desk").open');
 assert.equal(await js('document.querySelector(".local-captain select").value'),'launch');
 const savedPipelines=state.localCrew.pipelines,savedTasks=state.tasks,savedMissions=state.missions;
 state.localCrew.pipelines=[];state.tasks=[];state.missions=[];emit();
 await wait('document.querySelector("[data-watch-lane=all] b").textContent==="0"');
 await click('[data-watch-lane="all"]');
 assert.match(await js('document.querySelector(".watch-empty").textContent'),/All quiet on deck/);
 const savedCouncils=state.localCrew.councils;
 const advice={id:'advice-a',projectId:'studio',objective:'Check the original rows',status:'reviewing',createdAt:1,updatedAt:2,turns:[],contributions:[]};
 state.localCrew.councils=[advice];emit();
 const councilRow='[data-watch-id="council:advice-a"] .watch-open';
 await wait(`Boolean(document.querySelector('[data-watch-id="council:advice-a"]'))`);
 await click(councilRow);
 await wait('document.querySelector(".watch-inspector .council-team-log")?.open');
 assert.match(await js('document.querySelector(".watch-inspector").textContent'),/Check the original rows/);
 advice.status='ready';state.localCrew.councils.push({...advice,id:'advice-b',objective:'A different session',updatedAt:3});emit();
 assert.doesNotMatch(await js('document.querySelector(".watch-inspector").textContent'),/A different session/);
 await click('.watch-inspector > button');await wait('Boolean(document.querySelector(".watch-recent"))');
 await click('.watch-recent');await wait('document.querySelector(".watch-inspector").textContent.includes("A different session")');
 await click('.watch-inspector > button');
 state.localCrew.councils=savedCouncils;state.localCrew.pipelines=savedPipelines;state.tasks=savedTasks;state.missions=savedMissions;emit();
 checks.push('active-local-council-exact-log','recent-settled-council-navigation');
 checks.push('queue-keyboard-preserves-scope','overview-focus-and-exact-project','overview-empty-snapshot','ship-first-responsive-queue');
 return {passed:true,syntheticTransport:true,liveProviderProof:false,checks};
};
