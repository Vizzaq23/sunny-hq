const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
async function check({js,wait,fill,select,nav,screenshot,localFixture}){
 await nav('Home');await wait('Boolean(document.querySelector(".local-captain"))');
 const button=async label=>{await js(`(()=>{const b=Array.from(document.querySelectorAll('.local-captain button')).find(b=>b.textContent.trim()===${JSON.stringify(label)});if(!b||b.disabled)throw Error('Unavailable '+${JSON.stringify(label)});for(let p=b.parentElement;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;b.focus();b.click();})()`);};
 await button('Find local models');await wait('document.querySelector(".local-captain").textContent.includes("1 downloaded local models")');await button('Prepare crew specialties');await wait('document.querySelector(".local-captain").textContent.includes("Crew specialties prepared")');
 await select('[aria-label="Luffy project"]','studio');await fill('#luffy-objective','Synthetic full pipeline fixture: implement sum, write independent tests, review and check.');
 await js(`Array.from(document.querySelectorAll('details')).find(d=>d.querySelector('summary')?.textContent==='Build with the local crew · full pipeline').open=true`);
 await fill('[aria-label="Pipeline existing files"]','package.json');await fill('[aria-label="Pipeline new files"]','pipeline.cjs\npipeline.test.cjs');await fill('[aria-label="Pipeline test files"]','pipeline.test.cjs');await button('Start local crew pipeline');
 await wait('document.querySelector(`[aria-label="Crew pipeline result"]`)?.textContent.includes("awaiting-apply")');
 const r=localFixture.hub.localPipeline.records.at(-1),root=localFixture.hub.project('studio').path;assert.deepEqual([...new Set(r.events.map(e=>e.crewId))],['luffy','nami','robin','usopp','franky','zoro']);assert.equal(r.routingPolicy,'hybrid');assert.equal(r.plan.assignments.length,5);assert.equal(fs.existsSync(path.join(root,'pipeline.cjs')),false);
 assert.ok(await js('document.querySelector(`[aria-label="Crew pipeline result"]`).textContent.includes("Luffy’s crew assignments")'));assert.ok(await js('document.querySelector(`[aria-label="Crew pipeline result"]`).textContent.includes("Relevant specialty; local fixture provider.")'));
 await js('document.querySelector(`[aria-label="Crew pipeline result"]`).scrollIntoView({block:"start"})');await screenshot('pipeline-review.png');
 await button('Approve pipeline file changes');await wait('document.querySelector(`[aria-label="Crew pipeline result"]`)?.textContent.includes("awaiting-check")');assert.match(fs.readFileSync(path.join(root,'pipeline.cjs'),'utf8'),/a\+b/);
 await button('Review and run pipeline tests');await wait('document.querySelector(`[aria-label="Crew pipeline result"]`)?.textContent.includes("awaiting-acceptance")');assert.equal(r.acceptance,undefined);await screenshot('pipeline-awaiting-acceptance.png');
 await button('Accept this crew result');await wait('document.querySelector(`[aria-label="Crew pipeline result"]`)?.textContent.includes("Pipeline: accepted")');assert.equal(r.acceptance.actor,'captain');await screenshot('pipeline-accepted.png');
}
module.exports={check};
