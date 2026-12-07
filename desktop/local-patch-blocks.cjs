// Convert explicitly requested multi-block proposals to the existing one-edit
// persistence/apply contract. Every anchor refers to the original snapshot.
function normalizeBlocks(edits,files){
 if(!Array.isArray(edits)||edits.length>12)throw Error('Invalid edit proposal: at most twelve replacement blocks.');
 const groups=new Map();
 for(const edit of edits){
  if(!edit||Object.keys(edit).sort().join(',')!=='after,before,path'||typeof edit.path!=='string'||typeof edit.before!=='string'||typeof edit.after!=='string'||Buffer.byteLength(edit.before)>24000||Buffer.byteLength(edit.after)>24000)throw Error('Invalid edit proposal: malformed replacement block.');
  const file=files.find(f=>f.path===edit.path);
  if(!file||file.exists===false||!edit.before||edit.before===edit.after||file.text.split(edit.before).length!==2)throw Error('Proposal must use exact unique anchors in the original selected source.');
  const blocks=groups.get(edit.path)||[],start=file.text.indexOf(edit.before),end=start+edit.before.length;
  if(blocks.some(b=>start<b.end&&end>b.start))throw Error('Proposal must use non-overlapping replacement blocks.');
  blocks.push({start,end,after:edit.after});groups.set(edit.path,blocks);
 }
 return [...groups].map(([name,blocks])=>{
  const file=files.find(f=>f.path===name);let after=file.text;
  for(const b of blocks.sort((a,b)=>b.start-a.start))after=after.slice(0,b.start)+b.after+after.slice(b.end);
  if(after===file.text)throw Error('Proposal must change the selected source.');
  return {path:name,before:file.text,after};
 });
}
module.exports={normalizeBlocks};
