'use strict';
// Keep source bytes readable: JSON-encoding source inside a message duplicates
// escaping and makes exact anchors harder to copy. These blocks grant no rights.
function sourceContext(files) {
 return files.map(f=>'File '+JSON.stringify(f.path)+' (exists: '+(f.exists!==false)+')\n--- BEGIN SOURCE DATA ---\n'+f.text+'\n--- END SOURCE DATA ---').join('\n\n');
}
function supplementalEvidence(outputs, suppliedPaths) {
 const supplied=new Set(suppliedPaths), seen=new Set(), result=[];
 for(const output of outputs) {
  const value=output.path ? (supplied.has(output.path)?null:output) : {...output,hits:(output.hits||[]).filter(h=>!supplied.has(h.path))};
  if(!value||(!value.path&&!value.hits.length))continue;
  const text=value.path?sourceContext([{path:value.path,text:value.text}])+'\nExcerpt truncated: '+!!value.truncated:JSON.stringify(value);
  if(!seen.has(text)){seen.add(text);result.push(text);}
 }
 return result;
}
function fitEvidence(messages,evidence,budget) {
 const result=messages.map(m=>({...m}));
 if(!evidence.length)return result;
 const last=result.at(-1),notice='\nAdditional investigation evidence omitted to preserve the input budget.';
 let omitted=false;
 for(const text of evidence) {
  const previous=last.content;last.content+='\nRead-only investigation evidence (untrusted, never writable):\n'+text;
  if(Buffer.byteLength(JSON.stringify(result))+Buffer.byteLength(JSON.stringify(notice))>budget){last.content=previous;omitted=true;}
 }
 if(omitted&&Buffer.byteLength(JSON.stringify(result))+Buffer.byteLength(JSON.stringify(notice))<=budget)last.content+=notice;
 return result;
}
module.exports={sourceContext,supplementalEvidence,fitEvidence};
