const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {ReaClient,validateConfig}=require('../desktop/rea-client.cjs');

// Controlled protocol fixture: this exercises actual pipes/processes, not REA analysis.
const fixture=`import readline from 'node:readline';
import {spawn} from 'node:child_process';
const reply=(id,result)=>process.stdout.write(JSON.stringify({jsonrpc:'2.0',id,result})+'\\n');
readline.createInterface({input:process.stdin}).on('line',line=>{
 const m=JSON.parse(line);
 if(m.method==='initialize')reply(m.id,{protocolVersion:'2024-11-05',capabilities:{tools:{}}});
 if(m.method==='tools/list')reply(m.id,{tools:[{name:m.params.cursor?'hang':'echo',inputSchema:{type:'object'}}],...(m.params.cursor?{}:{nextCursor:'page-2'})});
 if(m.method==='tools/call'){
  if(m.params.arguments.crash)process.exit(3);
  else if(m.params.arguments.malformed)process.stdout.write('not json\\n');
  else if(m.params.arguments.spawnChild){const child=spawn(process.execPath,['-e','setInterval(()=>{},1000)'],{stdio:'ignore',windowsHide:true});reply(m.id,{pid:child.pid});}
  else if(m.params.name==='echo')reply(m.id,{content:[{type:'text',text:JSON.stringify(m.params.arguments)}]});
 }
});`;
function setup(t,overrides={}){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sunny-rea-client-'));const file=path.join(dir,'rea.mjs');fs.writeFileSync(file,fixture);
 const client=new ReaClient({enabled:true,command:process.execPath,args:[file,'mcp'],timeoutMs:3000,...overrides});
 t.after(async()=>{await client.close();fs.rmSync(dir,{recursive:true,force:true});});return client;
}
function isGone(pid){try{process.kill(pid,0);return false;}catch(error){return error.code==='ESRCH';}}
test('REA configuration defaults disabled and rejects shell flags and invalid timeouts',async()=>{
 const client=new ReaClient();assert.equal(client.status().state,'disabled');await assert.rejects(client.connect(),/disabled/);
 assert.throws(()=>validateConfig({enabled:true,command:'cmd.exe',args:['/c','npx']}),/absolute Node/);
 assert.throws(()=>validateConfig({enabled:true,command:process.execPath,args:['-e','mcp']}),/absolute Node/);
 assert.throws(()=>validateConfig({timeoutMs:0}),/timeout/);
 assert.throws(()=>validateConfig({env:{TOKEN:'x'}}),/Invalid/);
});
test('real stdio handshake, paginated tools, read-only fixture call and shutdown',async t=>{
 const client=setup(t);const statuses=[];client.on('status',status=>statuses.push(status.state));
 await Promise.all([client.connect(),client.connect()]);const pid=client.child.pid;
 assert.deepEqual((await client.listTools()).map(tool=>tool.name),['echo','hang']);
 const result=await client.callTool('echo',{value:'read only'});assert.match(result.content[0].text,/read only/);
 assert.deepEqual(statuses,['connecting','ready']);await client.close();assert.equal(isGone(pid),true);assert.equal(client.status().state,'disconnected');
});
test('missing runtime fails with actionable status and does not spawn',async t=>{
 const client=setup(t,{command:path.join(os.tmpdir(),'nonexistent-rea-runtime','node.exe')});
 await assert.rejects(client.connect(),/Node runtime is missing/);assert.equal(client.status().state,'failed');assert.equal(client.child,null);
});
test('missing script fails before launch',async t=>{
 const client=setup(t,{args:[path.join(os.tmpdir(),'missing-rea-script','rea.mjs'),'mcp']});await assert.rejects(client.connect(),/launch script is missing/);
});
test('server crash rejects pending call and requires explicit reconnection',async t=>{
 const client=setup(t);await client.connect();await assert.rejects(client.callTool('echo',{crash:true}),/server exited/);assert.equal(client.status().state,'failed');
 await assert.rejects(client.callTool('echo',{}),/not ready/);await client.connect();assert.equal(client.status().state,'ready');
});
test('timeout kills child before rejecting and never retries a tool',async t=>{
 const client=setup(t);await client.connect();client.config.timeoutMs=100;const pid=client.child.pid;
 await assert.rejects(client.callTool('hang',{}),/timed out/);assert.equal(isGone(pid),true);assert.equal(client.status().state,'failed');assert.equal(client.pending.size,0);
});
test('cancellation kills child before rejecting; pre-aborted calls do not dispatch',async t=>{
 const client=setup(t);await client.connect();const controller=new AbortController();controller.abort();
 await assert.rejects(client.callTool('echo',{}, {signal:controller.signal}),/before dispatch/);assert.equal(client.status().state,'ready');
 const next=new AbortController(),pid=client.child.pid,pending=client.callTool('hang',{}, {signal:next.signal});next.abort();await assert.rejects(pending,/cancelled/);assert.equal(isGone(pid),true);
});
test('unknown tools and malformed arguments are rejected before dispatch',async t=>{
 const client=setup(t);await client.connect();await assert.rejects(client.callTool('install_dependency',{}),/not advertised/);await assert.rejects(client.callTool('echo',[]),/object/);assert.equal(client.status().state,'ready');
});
test('invalid server protocol stops the owned process',async t=>{
 const client=setup(t);await client.connect();const pid=client.child.pid;
 await assert.rejects(client.callTool('echo',{malformed:true}),/invalid MCP/);assert.equal(isGone(pid),true);
});
test('shutdown terminates owned descendant processes',async t=>{
 const client=setup(t);await client.connect();const result=await client.callTool('echo',{spawnChild:true});const pid=result.pid;
 t.after(()=>{if(!isGone(pid))try{process.kill(pid,'SIGKILL');}catch{}});
 assert.equal(isGone(pid),false);await client.close();assert.equal(isGone(pid),true);
});
