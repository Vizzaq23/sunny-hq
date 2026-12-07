const assert=require('node:assert/strict');const {createHash}=require('node:crypto');const {MissionBook}=require('./missions.cjs');
async function check({js,wait,select,fill,click,nav,screenshot,win,state,emit,projection}){
 const book=new MissionBook(),mission=book.create({projectId:'studio',title:'Accepted navigation chart',objective:'Retain the exact accepted chart',acceptanceCriteria:['Exact retained chart']}),attempt=book.begin(mission.id,mission.revision);
 const task={id:attempt.taskId,projectId:'studio',crewId:'robin',title:'Accepted chart',status:'finished',createdAt:1,updatedAt:2,messages:[{id:'accepted-reply',role:'assistant',text:'Chart accepted by the captain. <script>never execute</script>',time:2}]};book.sync([task],[]);
 const ref={kind:'reply',taskId:task.id,messageId:'accepted-reply',sha256:createHash('sha256').update(task.messages[0].text).digest('hex')};mission.selectedResult={id:'shelf-result',attemptId:attempt.id,producerTaskId:task.id,ref,selectedAt:2};book.accept(mission.id,mission.revision,[true],{resultId:'shelf-result',attemptId:attempt.id,producerTaskId:task.id,ref});state.missions.push(mission);state.tasks.push(task);emit();
 await nav('Library');await select('[aria-label="Shelf project"]','studio');await wait('document.querySelectorAll(".shelf-entry").length===1');assert.match(await js('document.querySelector(".shelf-entry").textContent'),/Accepted navigation chart/);
 await select('[aria-label="Shelf project"]','launch');await wait('document.querySelector(".accepted-work-shelf").textContent.includes("No accepted results match")');assert.equal(await js('document.querySelectorAll(".shelf-entry").length'),0);await select('[aria-label="Shelf project"]','studio');await wait('document.querySelectorAll(".shelf-entry").length===1');
 await fill('[aria-label="Search accepted work"]','missing');await wait('document.querySelector(".accepted-work-shelf").textContent.includes("No accepted results match")');await fill('[aria-label="Search accepted work"]','chart');await wait('document.querySelectorAll(".shelf-entry").length===1');
 await js('document.querySelector(".shelf-entry-actions button").focus()');win.webContents.sendInputEvent({type:'keyDown',keyCode:'Enter'});win.webContents.sendInputEvent({type:'char',keyCode:'\r'});win.webContents.sendInputEvent({type:'keyUp',keyCode:'Enter'});await wait('document.querySelector(".shelf-entry pre")?.textContent.includes("never execute")');assert.equal(await js('document.querySelector(".shelf-entry pre script")'),null);await screenshot('accepted-work-desktop.png');
 const original=task.messages[0].text;task.messages[0].text='UNACCEPTED REPLACEMENT';await click('.shelf-entry section button');await wait('document.querySelector(".shelf-entry section").textContent.includes("Changed since acceptance")');assert.equal(await js('document.querySelector(".shelf-entry pre")'),null);assert.doesNotMatch(await js('document.querySelector(".shelf-entry").textContent'),/UNACCEPTED REPLACEMENT/);
 task.messages=[];await click('.shelf-entry section button');await wait('document.querySelector(".shelf-entry section").textContent.includes("Unavailable / unverified")');task.messages=[{id:'accepted-reply',role:'assistant',text:original,time:2}];await click('.shelf-entry section button');await wait('Boolean(document.querySelector(".shelf-entry pre"))');
 await click('.shelf-entry-actions button:last-child');await wait(`document.activeElement.id===${JSON.stringify('captain-review-'+mission.reviewDecisions[0].id)}`);assert.equal(state.workspace.context.missionId,mission.id);
 await wait(`Boolean(document.querySelector('[aria-label="Save accepted report"] pre'))`);
 task.messages[0].text='CHANGED REVIEW CONTENT';task.updatedAt=Date.now();projection.transcriptChanged(task);emit();await wait(`!document.querySelector('[aria-label="Save accepted report"] pre')`);assert.doesNotMatch(await js(`document.querySelector('[aria-label="Save accepted report"]').textContent`),/CHANGED REVIEW CONTENT/);
 task.messages[0].text=original;task.updatedAt++;projection.transcriptChanged(task);emit();await wait(`Boolean(document.querySelector('[aria-label="Save accepted report"] pre'))`);
 await nav('Library');await wait('document.querySelectorAll(".shelf-entry").length===1');await click('.shelf-entry-actions button');await wait('Boolean(document.querySelector(".shelf-entry pre"))');
 win.setSize(400,900);await wait('innerWidth<450');await screenshot('accepted-work-compact.png');assert.ok(await js('document.documentElement.scrollWidth<=innerWidth'));
 win.setSize(1440,1050);win.webContents.setZoomFactor(2);await wait('innerWidth>=700&&innerWidth<=730');await screenshot('accepted-work-200-percent.png');assert.ok(await js('(()=>{const bar=document.querySelector(".topbar").getBoundingClientRect(),voyage=document.querySelector(".voyage-bar").getBoundingClientRect();return bar.bottom<=voyage.top+1&&Array.from(document.querySelectorAll(".topbar button,.topbar .status-pill")).filter(e=>e.getClientRects().length).every(e=>{const r=e.getBoundingClientRect();return r.top>=bar.top&&r.bottom<=bar.bottom+1;});})()'),'enlarged toolbar controls remain contained above the voyage bar');assert.ok(await js('document.documentElement.scrollWidth<=innerWidth'));await js('document.querySelector(".shelf-entry").scrollIntoView()');await screenshot('accepted-work-preview-200-percent.png');win.webContents.setZoomFactor(1);
 state.persistence={state:'unsaved',failures:1,uncertain:true};emit();await wait('document.querySelector(".accepted-work-shelf").textContent.includes("Storage outcome unresolved")');assert.equal(await js('document.querySelector(".shelf-entry pre")'),null);state.persistence={state:'saved',failures:0};emit();await wait('document.querySelectorAll(".shelf-entry").length===1');
 state.settings.reducedMotion=false;emit();await wait('!document.querySelector(".app-shell").classList.contains("reduce-motion")');assert.equal(await js('document.querySelectorAll(".shelf-entry").length'),1);
 // Exercise the existing shelf at both widths using an explicitly synthetic captain decision.
 mission.acceptance.projectDecision=require('./project-decisions.cjs').initial({text:'Crew jobs below the Sunny',reason:'Keep the ship visible'});
 emit();
 for(const width of [1440,390]){
  win.setSize(width,900);await wait('Math.abs(innerWidth-'+width+')<30');
  await click('.accepted-work-shelf header button');
  const panel='[aria-label="Saved project decision"]';
  await wait('Boolean(document.querySelector('+JSON.stringify(panel)+'))');
  if(!await js('document.querySelector('+JSON.stringify(panel+' details')+').open'))await click(panel+' summary');
  await fill(panel+' input','Show active crew jobs below the Sunny '+width);
  await click(panel+' button');
  await wait('document.querySelector('+JSON.stringify(panel+' > p')+')?.textContent.endsWith('+width+')');
  await wait('document.querySelector('+JSON.stringify(panel+' [role="status"]')+')?.textContent.includes("saved")');
  await js('document.querySelector('+JSON.stringify(panel)+').scrollIntoView({block:"center"})');
  await screenshot('robin-decision-'+width+'.png');
  assert.ok(await js('document.documentElement.scrollWidth<=innerWidth'));
 }
 const nextBook=new MissionBook(),ready=nextBook.create({projectId:'studio',title:'Remember crew layout',objective:'Review crew placement',acceptanceCriteria:['Crew below the Sunny']}),work=nextBook.begin(ready.id,ready.revision);
 const producer={...task,id:work.taskId,messages:[{...task.messages[0]}]};nextBook.sync([producer],[]);
 ready.selectedResult={id:'layout-result',attemptId:work.id,producerTaskId:producer.id,ref:{...ref,taskId:producer.id},selectedAt:Date.now()};
 state.tasks.push(producer);state.missions.push(ready);emit();await nav('Missions');
 await wait('Array.from(document.querySelectorAll(".mission-entries button")).some(b=>b.textContent.includes("Remember crew layout"))');
 await js('Array.from(document.querySelectorAll(".mission-entries button")).find(b=>b.textContent.includes("Remember crew layout")).click()');
 await wait('Boolean(document.querySelector(".mission-criteria details"))');await click('.mission-criteria summary');
 await click('.mission-criteria input[type="checkbox"]');await fill('.mission-criteria details label:first-of-type input','Keep crew below the Sunny');
 assert.ok(await js('document.querySelector(".mission-accept").disabled'));
 await fill('.mission-criteria details label:last-of-type input','Keep the ship visible');await wait('!document.querySelector(".mission-accept").disabled');await click('.mission-accept');
 await wait('!document.querySelector(".mission-criteria .mission-accept")');
 assert.equal(state.missions.find(m=>m.id===ready.id).acceptance.projectDecision.text,'Keep crew below the Sunny');
 return {passed:true,hidden:!win.isVisible(),syntheticTransport:true,liveProviderProof:false,checks:['accepted-only-entry','project-scope','metadata-search','keyboard-preview','escaped-plain-text','changed-content-not-substituted','missing-content','exact-review-focus','accepted-report-hash-guard','navigation-rebuild','compact','200-percent','toolbar-voyage-separation','storage-uncertainty','reduced-and-normal-motion','correct-decision-desktop','correct-decision-compact','accept-with-project-decision']};
}
module.exports={check};
