const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
async function check({js,wait,fill,select,nav,screenshot,reload,win,localFixture,inspectFromWatch=false}){
 await nav('Home');await wait('Boolean(document.querySelector(".local-captain"))');
 let actionScope='.local-captain';
 const button=async label=>{await js(`(()=>{const b=Array.from(document.querySelectorAll(${JSON.stringify(actionScope+' button')})).find(b=>b.textContent.trim()===${JSON.stringify(label)});if(!b||b.disabled)throw Error('Unavailable '+${JSON.stringify(label)});for(let p=b.parentElement;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;b.focus();b.click();})()`);};
 await button('Find local models');await wait('document.querySelector(".local-captain").textContent.includes("1 downloaded local models")');await button('Prepare crew specialties');await wait('document.querySelector(".local-captain").textContent.includes("Crew specialties prepared")');
 await select('[aria-label="Luffy project"]','studio');await fill('#luffy-objective','Synthetic full pipeline fixture: implement sum, write independent tests, review and check.');
 await js(`Array.from(document.querySelectorAll('details')).find(d=>d.querySelector('summary')?.textContent==='Build and test with the crew').open=true`);
 await wait('Boolean(document.querySelector(".pipeline-coordinator input"))');
 assert.equal(await js('document.querySelector(".pipeline-coordinator input").checked'),false);
 await js('document.querySelector(".pipeline-coordinator input").click()');
 await wait('document.querySelector(".pipeline-workflow").textContent.includes("billed coordinator calls")');
 await fill('[aria-label="Pipeline existing files"]','package.json');await fill('[aria-label="Pipeline new files"]','pipeline.cjs\npipeline.test.cjs');await fill('[aria-label="Pipeline test files"]','pipeline.test.cjs');await select('[aria-label="Pipeline provider policy"]','local');
 await wait('document.querySelector(".local-captain").textContent.includes("Pipeline inputs are saved with this project.")');
 await wait('document.querySelector(".local-captain").textContent.includes("Request saved with this project.")');
 await js('sessionStorage.clear()');await reload();await nav('Home');await select('[aria-label="Luffy project"]','studio');
 assert.equal(await js('document.querySelector("#luffy-objective").value'),'Synthetic full pipeline fixture: implement sum, write independent tests, review and check.');
 for(const [label,value] of [['existing files','package.json'],['new files','pipeline.cjs\npipeline.test.cjs'],['test files','pipeline.test.cjs'],['provider policy','local']])assert.equal(await js(`document.querySelector('[aria-label="Pipeline ${label}"]').value`),value,'restored '+label+' without session storage');
 assert.equal(await js(`Boolean(document.querySelector('[aria-label="Crew pipeline result"]'))`),false,'restoring drafts starts no work');
 localFixture.enableModelSwitch();await select('[aria-label="Pipeline provider policy"]','hybrid');await button('Start build and test');
 await wait('document.querySelector(`[aria-label="Crew pipeline result"]`)?.dataset.stage==="awaiting-apply"');
 const r=localFixture.hub.localPipeline.records.at(-1),root=localFixture.hub.project('studio').path;assert.equal(new Set(r.events.map(e=>e.crewId)).size,14);assert.equal(r.routingPolicy,'hybrid');assert.equal(r.plan.assignments.length,14);assert.equal(fs.existsSync(path.join(root,'pipeline.cjs')),false);
 assert.ok(await js('document.querySelector(`[aria-label="Crew pipeline result"]`).textContent.includes("Luffy’s crew assignments")'));assert.ok(await js('document.querySelector(`[aria-label="Crew pipeline result"]`).textContent.includes("Relevant specialty; local fixture provider.")'));
 assert.equal(r.modelDecisions.length,1);assert.equal(r.modelDecisions[0].status,'approved');assert.equal(r.events.find(e=>e.crewId==='brook').model,'fixture:reasoning');assert.ok(await js('document.querySelector(`[aria-label="Model routing decisions"]`).textContent.includes("Luffy approves")'));await js('document.querySelector(`[aria-label="Model routing decisions"]`).open=true');await js('document.querySelector(`[aria-label="Model routing decisions"]`).scrollIntoView({block:"start"})');await screenshot('pipeline-model-routing.png');
 await js('document.querySelector(`[aria-label="Crew pipeline result"]`).scrollIntoView({block:"start"})');await screenshot('pipeline-review.png');
 assert.equal(await js('document.querySelector(".pipeline-status h3").textContent'),'Ready for your file review');
 assert.equal(await js('document.querySelectorAll(".pipeline-crew-card").length'),15);
 assert.equal(await js('Boolean(document.querySelector(".pipeline-evidence").compareDocumentPosition(document.querySelector(".pipeline-roster")) & Node.DOCUMENT_POSITION_FOLLOWING)'),true);
 if(inspectFromWatch){
  await js(`document.querySelector('[data-watch-id="pipeline:${r.id}"] .watch-open').click()`);
  await wait('Boolean(document.querySelector(".watch-inspector"))');
  assert.equal(await js('document.querySelector(".watch-inspector .pipeline-result").dataset.pipelineId'),r.id);
  actionScope='.watch-inspector';
  await win.webContents.debugger.attach('1.3');await win.webContents.debugger.sendCommand('Emulation.setFocusEmulationEnabled',{enabled:true});
 }
 await button('Approve pipeline file changes');await wait('document.querySelector(`[aria-label="Crew pipeline result"]`)?.dataset.stage==="awaiting-check"');assert.match(fs.readFileSync(path.join(root,'pipeline.cjs'),'utf8'),/a\+b/);
 await button('Review and run pipeline tests');await wait('document.querySelector(`[aria-label="Crew pipeline result"]`)?.dataset.stage==="awaiting-acceptance"');assert.equal(r.acceptance,undefined);await screenshot('pipeline-awaiting-acceptance.png');
 await button('Accept this crew result');await wait('document.querySelector(`[aria-label="Crew pipeline result"]`)?.dataset.stage==="accepted"');assert.equal(r.acceptance.actor,'captain');assert.equal(new Set(r.events.map(e=>e.crewId)).size,15);assert.ok(await js('document.querySelector(`[aria-label="Crew contributions"]`).textContent.includes("15 / 15 responsibilities complete")'));await screenshot('pipeline-accepted.png');await js('document.querySelector(`[aria-label="Crew contributions"]`).scrollIntoView({block:"start"})');await screenshot('pipeline-all-contributions.png');await js('document.querySelector(`[aria-label="Crew contributions"] details summary`).focus()');win.focus();win.webContents.focus();win.webContents.sendInputEvent({type:'keyDown',keyCode:'Enter'});win.webContents.sendInputEvent({type:'char',keyCode:'\r'});win.webContents.sendInputEvent({type:'keyUp',keyCode:'Enter'});await wait('document.querySelector(`[aria-label="Crew contributions"] details`).open');
 await screenshot('pipeline-keyboard-expanded.png');
 await js('document.querySelector(".pipeline-crew-card").open=false;document.documentElement.dataset.appearance="light"');
 await js('document.querySelector(".pipeline-roster").scrollIntoView({block:"start"})');await screenshot('pipeline-roster-light.png');
 win.setSize(900,1000);await js('document.querySelector(".pipeline-roster").scrollIntoView({block:"start"})');await screenshot('pipeline-roster-narrow.png');
 assert.equal(await js('(()=>{const e=document.querySelector(".pipeline-result");return e.scrollWidth<=e.clientWidth+1})()'),true,'pipeline content fits narrow viewport');
 await js('document.documentElement.dataset.appearance="dark"');await screenshot('pipeline-roster-dark.png');
 win.webContents.setZoomFactor(2);await js('document.querySelector(".pipeline-roster").scrollIntoView({block:"start"})');await screenshot('pipeline-roster-200-percent.png');
 assert.equal(await js('(()=>{const e=document.querySelector(".pipeline-result");return e.scrollWidth<=e.clientWidth+1})()'),true,'pipeline content fits 200% zoom');
 win.webContents.setZoomFactor(1);win.setSize(1440,1050);
 if(inspectFromWatch){await js('document.querySelector(".watch-inspector > button").click()');await wait('!document.querySelector(".watch-inspector")');assert.equal(await js(`Boolean(document.querySelector('[data-watch-id="pipeline:${r.id}"]'))`),false,'accepted run leaves the attention queue');}

}
module.exports={check};
