const assert=require('node:assert/strict');
async function check({js,wait,select,nav,screenshot,win,localFixture}){
 const hub=localFixture.hub,history=require('./local-work-history.cjs').historyFor(hub);
 const execution={id:'local-execution:history',projectId:'studio',root:hub.project('studio').path,crewId:'franky',status:'checked',prompt:'Preserve the reviewed null guard',summary:'Guard empty input; verified with the empty-list case.',files:[],edits:[{path:'first.cjs',before:'return items[0].trim();',after:'return items[0]?.trim() ?? null;'}],check:{exitCode:0,output:'Fixture receipt: empty list returns null.'},createdAt:1};
 const group={pipeline:null,executions:[execution]};history.data=require('./local-work-history.cjs').restoreArchive({version:1,revision:1,entries:[{id:execution.id,projectId:'studio',archivedAt:2,group,sha256:require('node:crypto').createHash('sha256').update(JSON.stringify(group)).digest('hex')}]});
 await nav('Home');await select('[aria-label="Luffy project"]','studio');
 win.webContents.debugger.attach('1.3');
 const key=async()=>{await win.webContents.debugger.sendCommand('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',text:'\r',windowsVirtualKeyCode:13});await win.webContents.debugger.sendCommand('Input.dispatchKeyEvent',{type:'keyUp',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});};
 for(const [width,height,zoom] of [[1440,900,1],[390,844,1],[1440,900,2]]){
  win.setSize(width,height);win.webContents.setZoomFactor(zoom);
  await js(`document.querySelector('.local-work-history').open=false;document.querySelector('.local-work-history summary').scrollIntoView({block:'center'});document.querySelector('.local-work-history summary').focus()`);
  win.focus();win.webContents.focus();await new Promise(r=>setTimeout(r,100));await key();await wait('document.querySelector(".local-work-history").open&&document.querySelector(".local-work-history li button")');
  await js('document.querySelector(".local-work-history li button").focus()');await key();await wait('Boolean(document.querySelector(`[aria-label="Saved local work"]`))');
  assert.ok(await js('document.querySelector(`[aria-label="Saved local work"]`).textContent.includes("Read-only")'));
  assert.equal(await js('document.querySelectorAll(`[aria-label="Saved local work"] button`).length'),0);
  await js('document.querySelector(`[aria-label="Saved local work"] details`).open=true;document.querySelector(".local-work-history").scrollIntoView({block:"start"})');
  assert.ok(await js('document.documentElement.scrollWidth<=innerWidth'),'history fits viewport '+width+' zoom '+zoom);
  assert.ok(await js('document.querySelector(`[aria-label="Saved local work"]`).textContent.includes("empty list returns null")'));
  await screenshot('history-'+width+'-zoom-'+zoom+'.png');
 }
 win.webContents.setZoomFactor(1);win.setSize(1440,900);
 await select('[aria-label="Luffy project"]','launch');await js('document.querySelector(".local-work-history").open=true');await wait('document.querySelector(".local-work-history").textContent.includes("No archived work")');
 assert.equal(await js('Boolean(document.querySelector(`[aria-label="Saved local work"]`))'),false);
 await select('[aria-label="Luffy project"]','studio');await js('document.querySelector(".local-work-history").open=true');await wait('Boolean(document.querySelector(".local-work-history li button"))');
 assert.equal(hub.localExecution.records.length,0,'history never starts execution');
 win.webContents.debugger.detach();
 console.log('SUNNY_HISTORY_UI passed: desktop, narrow, zoom, keyboard, project isolation; synthetic evidence');
}
module.exports={check};
