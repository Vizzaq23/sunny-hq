const fs=require('node:fs'),path=require('node:path');
const {extensions,protectedParts,secretNames}=require('./local-source.cjs');

function newFilePath(root,input){
 if(typeof input!=='string'||!input||input.length>1000||path.isAbsolute(input)||/[\x00-\x1f:<>"|?*]/.test(input))throw Error('Choose a project-relative source path.');
 const parts=input.split(/[\\/]/);
 if(parts.some(part=>!part||part!==part.trim()||part.endsWith('.')||part.includes('~')||(part.startsWith('.')&&part!=='.github')||protectedParts.has(part.toLowerCase())||secretNames.test(part)||/^(?:con|prn|aux|nul|com[0-9¹²³]|lpt[0-9¹²³])(?:\.|$)/i.test(part)))throw Error('Protected or invalid new-file path.');
 if(!extensions.includes(path.extname(input).toLowerCase())||/^(?:AGENTS|SKILL)\.md$/i.test(parts.at(-1)))throw Error('Unsupported or protected new-file type.');
 const base=fs.realpathSync(root);let target=base;
 for(let index=0;index<parts.length;index++){
  target=path.join(target,parts[index]);let stat;
  try{stat=fs.lstatSync(target);}catch(error){if(error.code!=='ENOENT')throw error;continue;}
  if(stat.isSymbolicLink())throw Error('New-file links are not supported.');
  if(index===parts.length-1)throw Error('New file already exists. Prepare a fresh proposal.');
  if(!stat.isDirectory())throw Error('New-file parent must be a directory.');
 }
 return {path:parts.join('/'),target,base};
}

function createSource(root,input,text){
 const checked=newFilePath(root,input);
 if(typeof text!=='string'||!text||Buffer.byteLength(text)>24000||/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(text))throw Error('New source must be nonempty text up to 24,000 bytes.');
 let parent=checked.base;
 for(const part of checked.path.split('/').slice(0,-1)){
  newFilePath(root,input);parent=path.join(parent,part);
  try{fs.mkdirSync(parent);}catch(error){if(error.code!=='EEXIST')throw error;}
  if(fs.lstatSync(parent).isSymbolicLink()||!fs.lstatSync(parent).isDirectory())throw Error('New-file parent changed.');
 }
 newFilePath(root,input);
 const fd=fs.openSync(checked.target,'wx');
 try{fs.writeFileSync(fd,text,'utf8');fs.fsyncSync(fd);}finally{fs.closeSync(fd);}
}
module.exports={newFilePath,createSource};
