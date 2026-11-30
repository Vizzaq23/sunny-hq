const assert=require('node:assert/strict');
exports.check=async({js,wait,nav,screenshot,win,state,emit,delay,newConversation,select})=>{
 await wait('document.querySelector(".helm-scene>.water-surface")?.dataset.waterReady==="true"');
 const crop=async()=>{const r=await js('(()=>{const r=document.querySelector(".helm-scene").getBoundingClientRect();return {x:Math.round(r.x+8),y:Math.round(r.y+8),width:80,height:60};})()');return (await win.webContents.capturePage(r)).toPNG();};
 const a=await crop();await delay(250);assert.deepEqual(await crop(),a,'reduced motion freezes sea');
 state.settings.reducedMotion=false;emit();await wait('document.querySelector(".helm-sea-toggle").disabled===false');await delay(400);
 const b=await crop();await delay(400);assert.notDeepEqual(await crop(),b,'normal sea animates');
 await screenshot('water-deck-normal.png');
 await js('document.querySelector(".helm-sea-toggle").click()');await delay(150);const c=await crop();await delay(300);assert.deepEqual(await crop(),c,'sea pause freezes pixels');
 await js('document.querySelector(".helm-sea-toggle").click()');await delay(200);assert.notDeepEqual(await crop(),c,'resume sea restarts waves');
 win.setSize(480,850);await delay(300);await screenshot('water-deck-mobile.png');win.setSize(1440,1050);await delay(200);
 await nav('The Island');await wait('document.querySelector(".island-scene>.water-surface")?.dataset.waterReady==="true"');await screenshot('water-island.png');
 assert.equal(await js('getComputedStyle(document.querySelector(".water-surface")).pointerEvents'),'none');
 await js('Array.from(document.querySelectorAll(".island-map-toolbar button")).find(b=>b.textContent==="Quiet map").click()');await screenshot('water-island-quiet.png');
 await js('document.querySelector(".island-project-doors").open=true;document.querySelector(".island-project-doors button").click()');await wait('document.querySelector(".project-room-scene>.water-surface")?.dataset.waterReady==="true"');await screenshot('water-project-quarters.png');
 await newConversation('studio');
 for(const crew of ['luffy','zoro','nami','usopp','sanji','chopper','robin','franky','brook','jinbe']){
  await select('[aria-label="Assigned crewmate"]',crew);
  await wait(`document.querySelector('.workbench').dataset.crewId==="${crew}"`);
  await wait('document.querySelector(".crew-station-panel>.water-surface")?.dataset.waterReady==="true"');
  await screenshot(`water-room-${crew}.png`);
  assert.ok(await js('(()=>{const a=document.querySelector(".crew-station-panel>img").getBoundingClientRect(),b=document.querySelector(".crew-station-panel>.water-surface").getBoundingClientRect();return Math.abs(a.x-b.x)<1&&Math.abs(a.y-b.y)<1&&Math.abs(a.width-b.width)<1&&Math.abs(a.height-b.height)<1;})()'),'room water aligns with artwork');
 }
};
