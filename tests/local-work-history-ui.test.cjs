const {test}=require('node:test'),assert=require('node:assert/strict'),Module=require('node:module'),fs=require('node:fs'),ts=require('typescript');
function harness(){const changes=[],cleanups=[],states=[],original=Module._load,react=require('react');let index=0;
 Module._load=function(name,...args){if(name==='react')return {...react,useState:value=>{const i=index++;states[i]=value;return [value,next=>{states[i]=next;changes.push(i);}];},useRef:current=>({current}),useEffect:fn=>{const cleanup=fn();if(cleanup)cleanups.push(cleanup);}};return original.call(this,name,...args);};
 try{const filename=require('node:path').resolve(__dirname,'../src/components/LocalWorkHistory.tsx'),mod=new Module(filename,module);mod.filename=filename;mod.paths=module.paths;mod._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText,filename);return {Component:mod.exports.LocalWorkHistory,changes,states,unmount:()=>cleanups.forEach(fn=>fn())};}finally{Module._load=original;}
}
function find(element,predicate){if(!element||typeof element!=='object')return; if(predicate(element))return element;for(const child of [].concat(element.props?.children??[]).flat()){const found=find(child,predicate);if(found)return found;}}
test('history replaces its child on project switch and ignores late prior-project response',async()=>{
 const h=harness();let resolve;const a=h.Component({projectId:'a',invoke:()=>new Promise(r=>resolve=r)}),b=h.Component({projectId:'b',invoke:async()=>{}});assert.equal(a.key,'a');assert.equal(b.key,'b');
 const tree=a.type(a.props);tree.props.onToggle({currentTarget:{open:true}});h.unmount();const before=h.changes.length;resolve({items:[{id:'old',projectId:'a'}],nextCursor:null});await new Promise(r=>setImmediate(r));assert.equal(h.changes.length,before);assert.equal(h.states[0],null);
});
test('refresh ignores stale page responses from an earlier request',async()=>{
 const h=harness(),pending=[];const outer=h.Component({projectId:'p',invoke:()=>new Promise(r=>pending.push(r))}),tree=outer.type(outer.props);
 tree.props.onToggle({currentTarget:{open:true}});find(tree,e=>e.type==='button').props.onClick();pending[1]({items:[{id:'new'}],nextCursor:null});await new Promise(r=>setImmediate(r));pending[0]({items:[{id:'old'}],nextCursor:null});await new Promise(r=>setImmediate(r));assert.equal(h.states[0].items[0].id,'new');
});
