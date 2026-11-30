const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
async function check({js,wait,fill,select,nav,screenshot,win,localFixture}){
 const hub=localFixture.hub,root=hub.project('studio').path;
 fs.writeFileSync(path.join(root,'bug.cjs'),'exports.sum=(a,b)=>a-b;');
 fs.writeFileSync(path.join(root,'bug.test.cjs'),"require('node:test')('addition',()=>require('node:assert/strict').equal(require('./bug.cjs').sum(2,3),5));");
 fs.writeFileSync(path.join(root,'package.json'),JSON.stringify({scripts:{test:'node --test --test-reporter=tap bug.test.cjs'}}));
 const request=hub.localCrew.request;
 hub.localCrew.request=async(route,body,signal)=>{
  if(route==='chat'&&body.format?.properties?.edits&&body.messages.at(-1).content.includes('bug.cjs'))return {done:true,message:{role:'assistant',content:JSON.stringify({summary:'Synthetic fixture: addition needs +.',edits:[{path:'bug.cjs',before:'a-b',after:'a+b'}]})}};
  return request(route,body,signal);
 };
 hub.localExecution.execute=require('./mission-evidence.cjs').executeCheck;hub.localExecution.runtime=require('./mission-evidence.cjs').npmRuntime;
 const button=async label=>js(`(()=>{const b=Array.from(document.querySelectorAll('.local-captain button')).find(b=>b.textContent.trim()===${JSON.stringify(label)});if(!b||b.disabled)throw Error('Unavailable button');for(let p=b.parentElement;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;b.click();})()`);
 await nav('Home');await wait('Boolean(document.querySelector(".local-captain"))');
 await button('Find local models');await wait('document.querySelector(".local-captain").textContent.includes("1 downloaded local models")');await button('Prepare crew specialties');await wait('document.querySelector(".local-captain").textContent.includes("Crew specialties prepared")');
 await select('[aria-label="Luffy project"]','studio');await fill('#luffy-objective','Fix the existing addition bug.');
 await js('document.querySelector(".pipeline-workflow").open=true;document.querySelector(`[aria-label="Fix an existing bug"]`).focus()');
 win.focus();win.webContents.focus();win.webContents.sendInputEvent({type:'keyDown',keyCode:'Space'});win.webContents.sendInputEvent({type:'keyUp',keyCode:'Space'});
 await wait('document.querySelector(`[aria-label="Fix an existing bug"]`).checked');
 assert.equal(await js('document.querySelector(`[aria-label="Pipeline provider policy"]`).disabled'),true);
 assert.equal(await js('document.querySelector(`[aria-label="Pipeline new files"]`).disabled'),true);
 await fill('[aria-label="Pipeline existing files"]','bug.cjs\nbug.test.cjs\npackage.json');await fill('[aria-label="Pipeline test files"]','bug.test.cjs');
 await button('Start bug reproduction');await wait('document.querySelector(".pipeline-result")?.dataset.stage==="awaiting-check"');
 assert.match(fs.readFileSync(path.join(root,'bug.cjs'),'utf8'),/a-b/);
 await js('document.querySelector(".pipeline-result").scrollIntoView({block:"start"})');await screenshot('bug-loop-baseline.png');
 await button('Review and run baseline test');await wait('document.querySelector(".pipeline-result")?.dataset.stage==="needs-repair"');
 await button('Diagnose failure and prepare first patch');await wait('document.querySelector(".pipeline-result")?.dataset.stage==="awaiting-apply"');
 assert.match(fs.readFileSync(path.join(root,'bug.cjs'),'utf8'),/a-b/);assert.ok(await js('document.querySelector(".pipeline-meta").textContent.includes("1/3")'));
 await screenshot('bug-loop-review.png');await button('Approve pipeline file changes');await wait('document.querySelector(".pipeline-result")?.dataset.stage==="awaiting-check"');
 await button('Review and run pipeline tests');await wait('document.querySelector(".pipeline-result")?.dataset.stage==="awaiting-acceptance"');
 assert.equal(hub.localPipeline.records.at(-1).acceptance,undefined);
 await screenshot('bug-loop-verified.png');await button('Accept this crew result');await wait('document.querySelector(".pipeline-result")?.dataset.stage==="accepted"');
 assert.equal(hub.localPipeline.records.at(-1).acceptance.actor,'captain');
 win.setSize(900,1000);win.webContents.setZoomFactor(2);await wait('innerWidth<500');await js('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))');await js('document.querySelector(".pipeline-result").scrollIntoView({block:"center",behavior:"instant"})');
 assert.equal(await js('(()=>{const e=document.querySelector(".pipeline-result");return e.scrollWidth<=e.clientWidth+1})()'),true);await screenshot('bug-loop-200-percent.png');
 win.webContents.setZoomFactor(1);win.setSize(1440,1050);
}
module.exports={check};
