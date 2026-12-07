const assert=require('node:assert/strict');

async function check({js,wait,fill,select,click,nav,screenshot,win,localFixture}){
 const hub=localFixture.hub;
 await hub.localCouncil.setup({model:'fixture:local'});
 await hub.localCrew.teach({crewId:'franky',projectId:'studio',text:'Pin this synthetic project lesson.'});
 await nav('Home');
 await select('[aria-label="Luffy project"]','studio');
 await fill('#luffy-objective','Synthetic fixture: review an empty-input bug and propose checks.');
 await click('.local-captain form button[type="submit"]');
 await wait('document.querySelector(".local-council-progress")?.textContent.includes("Crew advice is ready")');
 const original=hub.localCouncil.records.at(-1);
 await hub.localCouncil.start({projectId:original.projectId,objective:original.objective});
 await wait('document.querySelectorAll(".local-captain .council-team-log select option").length===2');
 const options=await js('Array.from(document.querySelector(".local-captain .council-team-log select").options,o=>o.textContent)');
 assert.equal(new Set(options).size,2,'A repeated brief has distinguishable recorded runs');
 await select('.local-captain .council-team-log select',original.id);
 const log='.local-captain .council-team-log';
 const open=async selector=>{
  const isOpen=await js(`document.querySelector(${JSON.stringify(selector)}).open`);
  if(!isOpen)await js(`document.querySelector(${JSON.stringify(selector+'>summary')}).click()`);
  await wait(`document.querySelector(${JSON.stringify(selector)}).open`);
 };
 await open(log);
 await wait('document.querySelectorAll(".local-captain .council-team-log li").length===5');
 const turns=hub.localCouncil.records.at(-1).turns;
 assert.deepEqual(turns.map(t=>t.stage),['plan','specialist','specialist','review','synthesis']);
 const current=log+' li:last-child details';
 for(const [width,zoom] of [[1440,1],[390,1],[1440,2]]){
  win.setContentSize(width,900);win.webContents.setZoomFactor(zoom);
  await open(log);
  await js(`document.querySelector(${JSON.stringify(current+'>summary')}).scrollIntoView({block:'center'})`);
  if(await js(`document.querySelector(${JSON.stringify(current)}).open`))await js(`document.querySelector(${JSON.stringify(current+'>summary')}).click()`);
  await js(`document.querySelector(${JSON.stringify(current+'>summary')}).focus()`);
  await wait(`document.activeElement===document.querySelector(${JSON.stringify(current+'>summary')})`);
  for(const type of ['keyDown','char','keyUp'])win.webContents.sendInputEvent({type,keyCode:type==='char'?'\r':'Enter'});
  await wait(`document.querySelector(${JSON.stringify(current)}).open`);
  const body=await js(`document.querySelector(${JSON.stringify(current+' dl')}).textContent`);
  assert.match(body,/Franky, Usopp, Zoro/);assert.match(body,/fixture:local/);
  await open(current+' .council-saved-reply');
  assert.equal(await js(`document.querySelector(${JSON.stringify(current+' .council-saved-reply p')}).textContent`),original.summary);
  await js(`document.querySelector(${JSON.stringify(current+' .council-saved-reply>summary')}).click()`);
  assert.ok(await js('document.documentElement.scrollWidth<=innerWidth'));
  await screenshot('crew-work-log-'+width+'-'+zoom+'.png');
 }
 win.webContents.setZoomFactor(1);win.setContentSize(1440,900);
 await select('[aria-label="Luffy project"]','launch');
 await wait('!document.querySelector(".local-captain .council-team-log")');
 await select('[aria-label="Luffy project"]','studio');
 await open(log);
 await open(log+' li:nth-child(2)>details');
 await click(log+' li:nth-child(2)>details>button');
 await wait('Boolean(document.querySelector(".crew-profile-overview .crew-instructions"))');
 await open('.crew-profile-overview .crew-instructions');
 assert.match(await js('document.querySelector(".crew-profile-overview .crew-instructions").textContent'),/hands-on builder/);
 assert.match(await js('document.querySelector(".crew-profile-overview .crew-instructions").textContent'),/Implementation check.*Trace one input/s);
 await open('.crew-profile-overview .council-team-log');
 assert.equal(await js('document.querySelectorAll(".crew-profile-overview .council-team-log li").length'),1);
 assert.match(await js('document.querySelector(".crew-profile-overview .council-team-log").textContent'),/1 pinned lesson/);
 await js('document.querySelector(".crew-profile-overview .crew-instructions").scrollIntoView({block:"start"})');
 await screenshot('franky-role-and-voice.png');
 return {passed:true,syntheticTransport:true,stages:turns.map(t=>t.stage),views:['desktop','390px','200%','single member','project switch','keyboard']};
}
module.exports={check};
