const assert=require('node:assert/strict');
exports.check=async tools=>{
 const {js,wait,nav,screenshot,win,click,fill}=tools;
 const result=await require('./agent-desktop-smoke.cjs').check(tools);
 for(const width of [1440,390]){
  win.setSize(width,width===1440?900:844);await wait(`innerWidth===${width}`);
  for(const view of ['Home','Crew','Projects','The Sunny','The Island','Missions','Inbox','Morgans’ blimp','Library','Tools','Settings']){
   await nav(view);
   await js('(()=>{const filters=document.querySelector(".watch-controls");if(filters)filters.open=false;document.querySelector("#sunny-main").scrollTo({top:0,behavior:"instant"});})()');
   assert.equal(await js('document.documentElement.scrollWidth<=innerWidth'),true,view+' page overflow');
   await screenshot('audit-'+view.replace(/[^a-z]/gi,'').toLowerCase()+'-'+width+'.png');
  }
  await nav('Home');
  await click('[data-overview-project="studio"]');
  await wait('document.activeElement.id==="luffy-objective"');
  await fill('#luffy-objective','Simplification fixture draft '+width);
  await nav('Projects');await nav('Home');
  await click('[data-overview-project="studio"]');
  assert.equal(await js('document.querySelector("#luffy-objective").value'),'Simplification fixture draft '+width);
  await screenshot('audit-compose-'+width+'.png');
  await nav('Tools');
  assert.equal(await js('document.querySelector(".tool-infrastructure").open'),false);
  await js('document.querySelector(".tool-infrastructure summary").click()');
  assert.equal(await js('document.querySelector(".tool-infrastructure").open'),true);
 }
 return {...result,checks:[...result.checks,'eleven-surfaces-desktop-mobile','infrastructure-disclosure','compose-and-preserve-draft-at-both-sizes']};
};
