const {test}=require('node:test'),assert=require('node:assert/strict');
const {EventEmitter}=require('node:events');
const {CrewChat,discussionConfig}=require('../desktop/crew-chat.cjs');
test('discussion disables configured external connections and command features',()=>{const c=discussionConfig({mcp_servers:{mail:{},files:{}},plugins:{workspace:{}},apps:{calendar:{}}});assert.equal(c.features.apps,false);assert.equal(c.features.shell_tool,false);assert.equal(c.web_search,'disabled');assert.equal(c.mcp_servers.mail.enabled,false);assert.equal(c.plugins.workspace.enabled,false);assert.equal(c.apps.calendar.enabled,false);});
function stub(){const chat=new CrewChat(),client=new EventEmitter();client.request=async()=>({turn:{id:'turn'}});client.close=()=>client.emit('disconnected','closed');client.rejectRequest=()=>{};chat.client=client;return chat;}
test('only final output from the requested thread becomes a reply',async()=>{const chat=stub();const pending=chat.reply('right','neutral');chat.client.emit('notification',{method:'item/completed',params:{threadId:'wrong',item:{type:'agentMessage',text:'wrong'}}});chat.client.emit('notification',{method:'item/completed',params:{threadId:'right',item:{type:'agentMessage',text:'Correct reply'}}});chat.client.emit('notification',{method:'turn/completed',params:{threadId:'right',turn:{status:'completed'}}});assert.equal(await pending,'Correct reply');assert.equal(chat.client.listenerCount('notification'),0);});
test('tool attempts stop a discussion instead of becoming a learned exchange',async()=>{const chat=stub();const pending=chat.reply('t','neutral');chat.client.emit('notification',{method:'item/started',params:{threadId:'t',item:{type:'mcpToolCall'}}});await assert.rejects(pending,/tool was attempted/);});
test('cancel rejects a pending reply and cleans its listeners',async()=>{const chat=stub();const pending=chat.reply('t','neutral');chat.cancel();await assert.rejects(pending,/cancelled/);assert.equal(chat.client.listenerCount('notification'),0);});

test('bounded proposal deadline survives 90 seconds but closes at four minutes',async t=>{
 t.mock.timers.enable({apis:['setTimeout']});const chat=stub();let settled=false;
 const pending=chat.reply('t','proposal',{timeoutMs:240000});pending.then(()=>settled=true,()=>settled=true);
 const rejected=assert.rejects(pending,/timed out/);
 t.mock.timers.tick(90001);await Promise.resolve();assert.equal(settled,false);
 t.mock.timers.tick(149999);await rejected;assert.equal(chat.client.listenerCount('notification'),0);
});

test('reply rejects unbounded deadlines before dispatch',async()=>{
 for(const timeoutMs of [0,-1,240001,Infinity,NaN,'240000'])await assert.rejects(stub().reply('t','proposal',{timeoutMs}),/bounded reply deadline/);
});
