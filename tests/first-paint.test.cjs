const {test}=require('node:test'),assert=require('node:assert/strict');
const {EventEmitter}=require('node:events');
const {prepareFirstPaint}=require('../desktop/first-paint.cjs');
function fixture(){const window=new EventEmitter(),calls=[],events=[];window.webContents={setBackgroundThrottling:value=>calls.push(value),isDestroyed:()=>false};return {window,calls,events,record:event=>events.push(event)};}
test('startup paints once then restores background limits without reload or show',()=>{
 const f=fixture();prepareFirstPaint(f.window,{record:f.record});assert.deepEqual(f.calls,[false]);
 f.window.emit('ready-to-show');f.window.emit('ready-to-show');assert.deepEqual(f.calls,[false,true]);assert.deepEqual(f.events,['first-paint-ready']);assert.equal(f.window.listenerCount('closed'),0);
});
test('failed first paint restores limits at deadline and does not retry',async()=>{
 const f=fixture();prepareFirstPaint(f.window,{record:f.record,timeoutMs:10});await new Promise(r=>setTimeout(r,30));
 assert.deepEqual(f.calls,[false,true]);assert.deepEqual(f.events,['first-paint-timeout']);assert.equal(f.window.listenerCount('ready-to-show'),0);
});
test('closing before paint cancels the deadline and avoids destroyed renderer',async()=>{
 const f=fixture();prepareFirstPaint(f.window,{record:f.record,timeoutMs:10});f.window.webContents.isDestroyed=()=>true;f.window.emit('closed');await new Promise(r=>setTimeout(r,30));assert.deepEqual(f.calls,[false]);assert.deepEqual(f.events,[]);
});
test('window diagnostics expose only bounded visibility facts',()=>{
 const {watchRenderer,safeDetails}=require('../desktop/diagnostics.cjs');const f=fixture(),contents=new EventEmitter(),records=[];
 Object.assign(f.window,{isVisible:()=>true,isMinimized:()=>false,isFocused:()=>true});
 watchRenderer(contents,{window:f.window,surface:'hub',record:(event,details)=>records.push({event,details}),onGone(){}});
 f.window.emit('show');contents.emit('did-finish-load');assert.deepEqual(records.map(r=>r.details),Array(2).fill({surface:'hub',visible:true,minimized:false,focused:true}));
 assert.deepEqual(safeDetails('window-shown',{visible:'secret',title:'secret',focused:true}),{focused:true});
});
