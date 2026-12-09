// Synthetic model transport; exercises production local service and renderer without Ollama.
const assert=require('node:assert/strict');
const {Growth}=require('./growth.cjs');
const {LocalCrew,initialLocalCrew}=require('./local-crew.cjs');
const fs=require('node:fs'),path=require('node:path');
function fixture(state,emit){
 const growth=new Growth();state.growth=growth.data;state.localCrew=initialLocalCrew();
 const hub={state,growth,project(id){const p=state.projects.find(p=>p.id===id);if(!p)throw Error('Unknown project');return p;},persist(){},changed:emit};
 fs.writeFileSync(path.join(state.projects[0].path,'local-review-example.ts'),'export function first(items: string[]) {\n  return items[0].trim();\n}\n');
 let hold=false,lastChat,recallDelay=0,modelSwitch=false;
 const service=new LocalCrew(hub,{request:async(route,_body,signal)=>{
  if(route==='tags')return {models:[{name:'fixture:local',size:1024**3,details:{format:'gguf'}},...(modelSwitch?[{name:'fixture:reasoning',size:1024**3,details:{format:'gguf'}}]:[])]};
  if(route==='show')return {details:{format:'gguf'},model_info:{'fixture.context_length':32768}};
  lastChat=_body;
  if(modelSwitch&&_body.messages[0].content.includes('Review this model-switch request'))return {done:true,message:{role:'assistant',content:JSON.stringify({approved:true,summary:'Luffy approves the bounded fixture reasoning request.'})}};
  if(modelSwitch&&_body.model==='fixture:local'&&_body.format?.properties?.modelRequest&&_body.messages[0].content.includes('You are brook,'))return {done:true,message:{role:'assistant',content:JSON.stringify({summary:'Provisional brief; request review.',deliverable:'Provisional quickstart example.',application:'Use only after review.',limitations:'No execution observed.',modelRequest:{provider:'ollama',model:'fixture:reasoning',reason:'Need the alternative reasoning model to resolve quickstart ambiguity.'}})}};
  if(_body.format?.properties?.assignments?.items?.properties?.job)return {done:true,message:{role:'assistant',content:JSON.stringify({summary:'Synthetic Luffy plan: Nami scopes the work; Robin specifies, Usopp tests, Franky builds and Zoro reviews.',assignments:require('./pipeline-routing.cjs').roster().filter(r=>r.crewId!=='luffy').map(r=>[r.crewId,({robin:'criteria',usopp:'tests',franky:'implementation',zoro:'review'})[r.crewId]||(r.crewId==='morgans'?'reporter':'specialist')]).map(([crewId,job])=>({crewId,job,provider:'ollama',model:'fixture:local',objective:'Bounded '+job+' contribution.',reason:'Relevant specialty; local fixture provider.'}))})}};
  if(_body.messages[0].content.includes('in the engineering pipeline')&&_body.format?.properties?.summary&&!_body.format?.properties?.edits)return {done:true,message:{role:'assistant',content:JSON.stringify({summary:'Synthetic pipeline: add two numbers and verify with independent tests.',...(_body.format.properties.deliverable?{deliverable:'Concrete fixture example: sum(2,3) returns 5.',application:'Use the example in acceptance criteria.',limitations:'Planning example only; no execution observed.'}:{}),...(_body.format.properties.approved?{approved:true}:{}),...(_body.format.properties.checks?{checks:Object.fromEntries(['contract','tests','execution'].map(key=>[key,{status:key==='execution'&&_body.messages[0].content.includes('Perform reviewing')?'unknown':'pass',evidence:key==='execution'&&_body.messages[0].content.includes('Perform reviewing')?'':_body.messages[1].content.slice(0,40),reason:'Explicit synthetic fixture review evidence.'}]))}:{})})}};
  if(_body.format?.properties?.edits&&_body.messages.at(-1).content.includes('pipeline.test.cjs')){
   const selected=JSON.parse(_body.messages.at(-1).content.split('Selected source files:\n').at(-1));
   const contents={'pipeline.cjs':'exports.sum=(a,b)=>a+b;','pipeline.test.cjs':"require('node:test')('sum',()=>require('node:assert/strict').equal(require('./pipeline.cjs').sum(2,3),5));",'package.json':JSON.stringify({scripts:{test:'node --test pipeline.test.cjs'}})};
   return {done:true,message:{role:'assistant',content:JSON.stringify({summary:'Synthetic pipeline files',edits:selected.map(f=>({path:f.path,before:f.exists?f.text:'',after:contents[f.path]}))})}};
  }
  if(_body.format?.properties?.edits){
   const creating=_body.messages.at(-1).content.includes('"path":"src/created.cjs"');
   return {done:true,message:{role:'assistant',content:JSON.stringify({summary:creating?'Create a fixture module.':'Guard empty input.',edits:creating?[{path:'src/created.cjs',before:'',after:'exports.answer = 42;\n'}]:[{path:'local-review-example.ts',before:'return items[0].trim();',after:'return items[0]?.trim() ?? null;'}]})}};
  }
  if(hold)await new Promise((_resolve,reject)=>signal.addEventListener('abort',()=>reject(Error('Fixture cancelled')),{once:true}));
  if(_body.messages.at(-1).content.startsWith('Plan a local advisory council'))return {done:true,message:{role:'assistant',content:JSON.stringify({summary:'Franky drafts a fix; Usopp checks edge cases.',assignments:[{crewId:'franky',objective:'Propose the fix.'},{crewId:'usopp',objective:'Plan regression checks.'}]})}};
  if(_body.format?.properties?.sourceQuote){
   const key=Object.keys(_body.format.properties).find(name=>!['answer','sourceQuote'].includes(name));
   const quote=_body.format.properties.sourceQuote.enum[0];
   return {done:true,message:{role:'assistant',content:JSON.stringify({answer:'Fixture advice: add a null guard and verify the empty-input case. No tests were run.',[key]:Object.fromEntries(_body.format.properties[key].required.map(part=>[part,_body.format.properties[key].properties[part].enum?.[0]??'Check empty input using the supplied contract.'])),sourceQuote:quote})}};
  }
  if(_body.format?.properties?.suppliedQuotes){const objective=_body.messages.at(-1).content.split('Captain objective:\n')[1].split('\nActual reports')[0];return {done:true,message:{role:'assistant',content:JSON.stringify({answer:'Handle empty input explicitly and preserve valid input.',suppliedQuotes:[objective.slice(0,100)],nextSlice:'Add an empty-input guard.',changes:['Return null before accessing the first item.'],acceptanceChecks:['An empty array returns null.'],rejectedClaims:[],unknowns:['No checks executed by this synthetic reply.']})}};}
  return {done:true,message:{role:'assistant',content:'Fixture advice: add a null guard and verify the empty-input case. No tests were run.'}};
 }});
 hub.markDirty=()=>{};hub.assertOpenForEffect=()=>{};hub.gate=new (require('./core.cjs').TaskGate)();
 hub.localCrew=service;hub.localExecution=new (require('./local-execution.cjs').LocalExecution)(hub,{execute:async(_node,_npm,_script,_root,_timeout,deps)=>{deps.onOutput('Synthetic fixture: 1 check passed.');return {exitCode:0,timedOut:false,signal:null};},runtime:()=>({node:'synthetic',npm:'synthetic'})});
 fs.writeFileSync(path.join(state.projects[0].path,'package.json'),JSON.stringify({scripts:{test:'synthetic fixture only'}}));hub.localCouncil=new (require('./local-council.cjs').LocalCouncil)(hub);hub.localPipeline=new (require('./local-pipeline.cjs').LocalPipeline)(hub);
 return {hub,enableModelSwitch(){modelSwitch=true;},hold(value){hold=value;},delayRecall(value){recallDelay=value;},lastChat:()=>lastChat,invoke(action,args){const method=action.split(':')[1];if(action.startsWith('localWorkHistory:')){if(!['list','read'].includes(method))throw Error('Unknown history fixture action');return require('./local-work-history.cjs').historyFor(hub)[method](args);}if(action.startsWith('localPipeline:')){if(method==='check')return hub.localPipeline.check(args,hub.localPipeline.checkPlan(args));return hub.localPipeline[method](args);}if(action.startsWith('localExecution:')){if(method==='check')return hub.localExecution.check(args,hub.localExecution.checkPlan(args));return hub.localExecution[method](args);}if(action.startsWith('localCouncil:')){if(!['setup','roster','start','stop','report','stopReport'].includes(method))throw Error('Unknown council fixture action');return hub.localCouncil[method](args);}if(!['models','configure','ask','stop','teach','clear','source','recall','history'].includes(method))throw Error('Unknown fixture action');const result=service[method](...(method==='models'?[]:[args]));return method==='recall'&&recallDelay?new Promise(resolve=>setTimeout(()=>resolve(result),recallDelay)):result;}};
}
async function check({js,wait,fill,select,click,nav,screenshot,win,localFixture}){
 const reads=[];
 const history=localFixture.hub.localCrew.history.bind(localFixture.hub.localCrew);
 localFixture.hub.localCrew.history=args=>{reads.push({...args});return history(args);};
 await nav('Crew');
 await wait('Boolean(document.querySelector(".crew-grid"))');
 const open=async()=>{await js(`(()=>{const button=document.querySelector('.crew-card[data-crew-id=franky]').querySelector('.journal-open');button.focus();button.click();})()`);await wait('Boolean(document.querySelector(".crew-journal"))');};
 // A close click can precede the modal's unmount on a slow renderer. Observe
 // that boundary before reopening so draft restoration uses a fresh profile.
 const close=async()=>{await click('[aria-label="Close profile"]');await wait('!document.querySelector(".crew-journal")');};
 await open();
 await wait('Boolean(document.querySelector(".crew-journal"))');
 assert.ok(await js('(()=>{const rect=document.querySelector(".crew-journal").getBoundingClientRect();return rect.top>=0&&rect.bottom<=innerHeight&&document.querySelector("dialog.journal-backdrop").matches(":modal");})()'),'journal stays in the viewport and makes the background inert');
 assert.equal(await js('document.activeElement.getAttribute("aria-label")'),'Close profile');
 await js(`Array.from(document.querySelectorAll('.crew-journal nav button')).find(b=>b.textContent==='Local profile').click()`);
 await select('[aria-label="Specialist project"]','studio');
 const button=async label=>{await js(`Array.from(document.querySelectorAll('.local-crew-panel button')).find(b=>b.textContent===${JSON.stringify(label)}).click()`);};
 await button('Refresh local models');await wait(`document.querySelector('[aria-label="Local model"]').options.length===2`);
 await select('[aria-label="Local model"]','fixture:local');await fill('[aria-label="Personal instructions"]','  Explain the tradeoffs before proposing a patch.  ');await button('Save local setup');await wait('document.querySelector(".local-crew-panel").textContent.includes("Model and skills saved")');
 assert.equal(await js(`document.querySelector('[aria-label="Personal instructions"]').value`),'Explain the tradeoffs before proposing a patch.','saved guidelines use canonical text without a permanently dirty setup');
 await js('Array.from(document.querySelectorAll(".local-crew-panel>details>summary")).find(s=>s.textContent.startsWith("Model and skills")).focus()');win.focus();win.webContents.focus();win.webContents.sendInputEvent({type:'keyDown',keyCode:'Tab'});win.webContents.sendInputEvent({type:'keyUp',keyCode:'Tab'});await new Promise(resolve=>setTimeout(resolve,50));
 assert.ok(await js('document.activeElement===document.querySelector(".local-source-picker summary")'),'Tab skips controls in collapsed model setup');
 await fill('[aria-label="Project lesson"]','Use explicit null checks for this project.');await button('Remember correction');await wait(`document.querySelector('[aria-label="Project lesson"]').value===""`);
 const originalQuestion='    if value is None:\n        return []\n';
 await fill('[aria-label="Ask Franky"]',originalQuestion);
 await js('document.querySelector(".local-source-picker").open=true');
 await fill('[aria-label="Source file path"]','local-review-example.ts');await button('Preview source');
 await wait(`Boolean(document.querySelector('[aria-label="Source preview"]'))`);
 assert.match(await js(`document.querySelector('[aria-label="Source preview"]').value`),/2:   return items\[0\].trim/);
 assert.equal(localFixture.lastChat(),undefined,'preview does not contact the model');
 if(process.argv.includes('--local-crew-only')){
  await js('document.querySelector(".local-source-picker").scrollIntoView({block:"center"})');await screenshot('local-crew-source-preview.png');
  const [width,height]=win.getSize();win.setSize(480,800);await new Promise(resolve=>setTimeout(resolve,150));
  assert.ok(await js('(()=>{const panel=document.querySelector(".local-source-picker").getBoundingClientRect();return panel.left>=0&&panel.right<=innerWidth;})()'),'source preview fits a narrow window');
  await screenshot('local-crew-source-preview-compact.png');win.setSize(width,height);
 }
 await button('Add preview to question');await wait(`document.querySelector('[aria-label="Ask Franky"]').value.includes('Source snapshot')`);
 assert.ok((await js(`document.querySelector('[aria-label="Ask Franky"]').value`)).startsWith(originalQuestion+'\n\nSource snapshot'),'attaching source preserves the original code indentation and trailing newline');
 await js('document.querySelector(".local-recall-preview").open=true');localFixture.delayRecall(150);await button('Preview recall');
 const withSource=await js(`document.querySelector('[aria-label="Ask Franky"]').value`);await fill('[aria-label="Ask Franky"]',withSource+'\nFocus on empty input.');
 await new Promise(resolve=>setTimeout(resolve,200));assert.equal(await js('document.querySelectorAll(".local-recall-preview article").length'),0,'changed question rejects late recall preview');localFixture.delayRecall(0);
 await button('Preview recall');await wait('document.querySelectorAll(".local-recall-preview article").length===1');
 assert.match(await js('document.querySelector(".local-recall-preview").textContent'),/Use explicit null checks/);assert.equal(localFixture.lastChat(),undefined,'recall preview does not contact the model');
 if(process.argv.includes('--local-crew-only')){await js('document.querySelector(".local-recall-preview").scrollIntoView({block:"center"})');await screenshot('local-crew-recall-preview.png');}
 await wait('!document.querySelector(".local-crew-panel button[type=submit]").disabled');
 await js('document.querySelector(".local-crew-panel button[type=submit]").focus()');
 win.focus();win.webContents.focus();await new Promise(resolve=>setTimeout(resolve,100));
 win.webContents.sendInputEvent({type:'keyDown',keyCode:'Enter'});win.webContents.sendInputEvent({type:'char',keyCode:'\r'});win.webContents.sendInputEvent({type:'keyUp',keyCode:'Enter'});
 await wait('document.querySelectorAll(".local-crew-messages article").length===2');
 await wait(`document.querySelector('[aria-label="Ask Franky"]').value===""`);
 assert.match(await js('document.querySelector(".local-crew-messages").textContent'),/No tests were run/);
 const readsAfterChat=reads.length;
 assert.ok(readsAfterChat>0&&reads.every(r=>r.projectId==='studio'&&r.crewId==='franky'));
 const tab=label=>js(`Array.from(document.querySelectorAll('.crew-journal nav button')).find(b=>b.textContent===${JSON.stringify(label)}).click()`);
 await tab('Overview');
 await wait('Boolean(document.querySelector(".crew-profile-overview")) && !document.querySelector(".local-crew-messages article")');
 assert.equal(reads.length,readsAfterChat,'collapsed overview loads no history');
 await js(`Array.from(document.querySelectorAll('.profile-work-record')).find(e=>e.textContent.includes('Local conversation')).querySelector('summary').click()`);
 await wait('document.querySelector(".crew-profile-overview").textContent.includes("No tests were run")');
 assert.equal(reads.length,readsAfterChat+1);assert.equal(reads.at(-1).latestReplyOnly,true);
 await tab('Local profile');await wait('document.querySelectorAll(".local-crew-messages article").length===2');
 assert.equal(reads.at(-1).latestReplyOnly,false);

 assert.match(JSON.stringify(localFixture.lastChat().messages),/local-review-example.ts/);assert.match(localFixture.lastChat().messages[0].content,/Explain the tradeoffs before proposing a patch/);
 await screenshot(process.argv.includes('--local-crew-only')?'local-crew-developer.png':'local-crew-hidden-capture.png');
 await js('document.querySelector(".local-execution-panel").open=true');
 await fill('[aria-label="Local execution files"]','local-review-example.ts');await fill('[aria-label="Local execution objective"]','Guard an empty array.');await button('Prepare local edits');
 await wait('document.querySelector(".local-execution-panel").textContent.includes("Status: review")');
 assert.match(fs.readFileSync(path.join(localFixture.hub.project('studio').path,'local-review-example.ts'),'utf8'),/return items\[0\].trim/,'proposal did not write');
 await js('Array.from(document.querySelectorAll(".local-execution-panel button")).find(b=>b.textContent==="Approve and apply these edits").scrollIntoView({block:"center"})');
 await screenshot('local-execution-review.png');
 const executionSize=win.getSize();win.setSize(480,800);await new Promise(resolve=>setTimeout(resolve,150));
 assert.ok(await js('(()=>{const r=document.querySelector(".local-execution-panel").getBoundingClientRect();return r.left>=0&&r.right<=innerWidth;})()'),'local execution fits compact viewport');await screenshot('local-execution-compact.png');win.setSize(...executionSize);
 await js('Array.from(document.querySelectorAll(".local-execution-panel button")).find(b=>b.textContent==="Approve and apply these edits").focus()');win.webContents.sendInputEvent({type:'keyDown',keyCode:'Enter'});win.webContents.sendInputEvent({type:'char',keyCode:'\r'});win.webContents.sendInputEvent({type:'keyUp',keyCode:'Enter'});await wait('document.querySelector(".local-execution-panel").textContent.includes("Status: applied")');
 assert.match(fs.readFileSync(path.join(localFixture.hub.project('studio').path,'local-review-example.ts'),'utf8'),/\?\.trim/,'approved proposal changed fixture file');
 await button('Review and run check');await wait('document.querySelector(".local-execution-panel").textContent.includes("Status: checked")');await screenshot('local-execution-checked.png');
 await fill('[aria-label="Local execution files"]','');await fill('[aria-label="Local execution new files"]','src/created.cjs');await fill('[aria-label="Local execution objective"]','Create a tiny module.');await button('Prepare local edits');
 await wait('document.querySelector(".local-execution-panel").textContent.includes("Status: review")');
 assert.match(await js('document.querySelector(".local-execution-panel").textContent'),/Create · src\/created.cjs/);
 assert.match(await js('document.querySelector(".local-execution-panel").textContent'),/New file · full contents/);
 assert.equal(fs.existsSync(path.join(localFixture.hub.project('studio').path,'src/created.cjs')),false,'new file absent before approval');
 await js('document.querySelector(".local-execution-panel section").scrollIntoView({block:"center"})');await screenshot('local-execution-create-review.png');
 await button('Approve and apply these edits');await wait('document.querySelector(".local-execution-panel").textContent.includes("Status: applied")');
 assert.equal(fs.readFileSync(path.join(localFixture.hub.project('studio').path,'src/created.cjs'),'utf8'),'exports.answer = 42;\n');
 await select('[aria-label="Specialist project"]','launch');assert.equal(await js('document.querySelectorAll(".local-crew-messages article").length'),0,'other project does not inherit messages');
 assert.equal(await js(`document.querySelector('[aria-label="Source file path"]').value`),'','project switch resets source selection');
 await fill('[aria-label="Ask Franky"]','Unsent project draft');await fill('[aria-label="Personal instructions"]','Unsent developer guidelines');
 await close();
 await open();
 await js(`Array.from(document.querySelectorAll('.crew-journal nav button')).find(b=>b.textContent==='Local profile').click()`);
 await select('[aria-label="Specialist project"]','launch');assert.equal(await js(`document.querySelector('[aria-label="Ask Franky"]').value`),'Unsent project draft');
 assert.equal(await js(`document.querySelector('[aria-label="Personal instructions"]').value`),'Unsent developer guidelines');assert.ok(await js('document.querySelector(".local-crew-panel button[type=submit]").disabled'),'unsaved guidelines gate inference');await button('Save local setup');await wait('!document.querySelector(".local-crew-panel button[type=submit]").disabled');
 localFixture.hold(true);await button('Ask locally');await wait('document.querySelector(".local-crew-panel").textContent.includes("Stop local reply")');
 await close();await open();await js(`Array.from(document.querySelectorAll('.crew-journal nav button')).find(b=>b.textContent==='Local profile').click()`);
 await wait('document.querySelector(".local-crew-panel").textContent.includes("Stop other local reply")');await button('Stop other local reply');
 await select('[aria-label="Specialist project"]','launch');await wait('document.querySelector(".local-crew-panel").textContent.includes("Reply interrupted")');localFixture.hold(false);
 assert.equal(await js('document.querySelectorAll(".local-crew-messages article").length'),1,'cancelled reply adds no assistant message');
 await js(`document.querySelector('[aria-label="Close profile"]').focus()`);
 win.webContents.sendInputEvent({type:'keyDown',keyCode:'Escape'});win.webContents.sendInputEvent({type:'keyUp',keyCode:'Escape'});
 await wait('!document.querySelector(".crew-journal")');assert.equal(await js('document.activeElement===document.querySelector("[data-crew-id=franky] .journal-open")'),true,'Escape returns focus');
 await nav('Home');
}
module.exports={fixture,check};
