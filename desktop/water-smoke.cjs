const assert=require('node:assert/strict');
exports.check=async({js,wait,nav,screenshot,win,state,emit,delay,newConversation,select})=>{
 await wait('document.querySelector(".helm-scene>.water-surface")?.dataset.waterReady==="true"');
 const reflectionSelector='canvas[data-water-scene="sunny-reflection"]';
 const reflectionFrame=()=>js(`(()=>{
   const canvas=document.querySelector(${JSON.stringify(reflectionSelector)});
   const gl=canvas.getContext('webgl');
   gl.drawArrays(gl.TRIANGLES,0,6);
   const pixels=new Uint8Array(canvas.width*canvas.height*4);
   gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
   let count=0,sum=0;
   for(let p=3;p<pixels.length;p+=4)if(pixels[p]>10){count++;sum=(sum+Math.imul(p,pixels[p-1]+pixels[p]))|0;}
   return {count,sum};
 })()`);
 await wait(`document.querySelector(${JSON.stringify(reflectionSelector)})?.dataset.waterReady==="true"`);
 const stillReflection=await reflectionFrame();
 assert.ok(stillReflection.count>100,'reflected hull produces visible pixels');
 await delay(180);assert.deepEqual(await reflectionFrame(),stillReflection,'reduced motion holds reflection');
 const crop=async()=>{const r=await js('(()=>{const r=document.querySelector(".helm-scene").getBoundingClientRect();return {x:Math.round(r.x+8),y:Math.round(r.y+8),width:80,height:60};})()');return (await win.webContents.capturePage(r)).toPNG();};
 const a=await crop();await delay(250);assert.deepEqual(await crop(),a,'reduced motion freezes sea');
 state.settings.reducedMotion=false;emit();await wait('document.querySelector(".helm-sea-toggle").disabled===false');await delay(400);
 const b=await crop();await delay(400);assert.notDeepEqual(await crop(),b,'normal sea animates');
 const movingReflection=await reflectionFrame();await delay(200);assert.notDeepEqual(await reflectionFrame(),movingReflection,'hull ripples with sea motion');
 const disturbOcean=async selector=>{
  const point=await js(`(()=>{const r=document.querySelector('${selector}').getBoundingClientRect();return {x:Math.round(r.left+24),y:Math.round(r.top+r.height*.45)};})()`);
  win.webContents.sendInputEvent({type:'mouseDown',button:'left',clickCount:1,...point});
  win.webContents.sendInputEvent({type:'mouseUp',button:'left',clickCount:1,...point});
  await wait(`(()=>{const gl=document.querySelector('${selector}').getContext('webgl');return gl.getUniform(gl.getParameter(gl.CURRENT_PROGRAM),gl.getUniformLocation(gl.getParameter(gl.CURRENT_PROGRAM),'drops[0]'))[2]>=0})()`);
 };
 await disturbOcean('.helm-scene>.water-surface');
 await screenshot('water-deck-normal.png');
 await js('document.querySelector(".helm-sea-toggle").click()');await delay(150);const c=await crop();await delay(300);assert.deepEqual(await crop(),c,'sea pause freezes pixels');
 await js('document.querySelector(".helm-sea-toggle").click()');await delay(200);assert.notDeepEqual(await crop(),c,'resume sea restarts waves');
 win.setSize(480,850);await delay(300);await screenshot('water-deck-mobile.png');win.setSize(1440,1050);await delay(200);
 await nav('The Island');await wait('document.querySelector(".island-scene>.water-surface")?.dataset.waterReady==="true"');await js('document.querySelector(".island-viewport").scrollIntoView({block:"center",behavior:"instant"})');
 await disturbOcean('.island-scene>.water-surface');await delay(300);await screenshot('water-island.png');
 win.setSize(480,850);await delay(300);
 await js('document.querySelector(".island-viewport").scrollIntoView({block:"center",behavior:"instant"})');
 await disturbOcean('.island-scene>.water-surface');await screenshot('water-island-phone.png');
 win.setSize(1440,1050);await delay(200);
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
 await nav('Home');await wait('document.querySelector(".harbor-water>.water-surface")?.dataset.waterReady==="true"');
 for(const [width,height,label] of [[1440,1050,'desktop'],[480,850,'phone']]){
  win.setSize(width,height);await delay(250);
  await js('document.querySelector(".harbor-scene").scrollIntoView({block:"center",behavior:"instant"})');await delay(200);
  const harborCrop=async()=>{const r=await js('(()=>{const r=document.querySelector(".harbor-scene").getBoundingClientRect();return {x:Math.round(r.x+4),y:Math.round(r.y+4),width:40,height:30};})()');return (await win.webContents.capturePage(r)).toPNG();};
  await disturbOcean('.harbor-water>.water-surface');
  const moving=await harborCrop();await delay(350);assert.notDeepEqual(await harborCrop(),moving,'visible harbor waves animate at '+label);
  await js('document.querySelector(".harbor-water-toggle").click()');await delay(150);const frozen=await harborCrop();await delay(300);assert.deepEqual(await harborCrop(),frozen,'harbor pause freezes waves at '+label);
  await screenshot('water-harbor-'+label+'.png');
  await js('document.querySelector(".harbor-water-toggle").click()');await delay(200);assert.notDeepEqual(await harborCrop(),frozen,'harbor resumes at '+label);
 }
};
