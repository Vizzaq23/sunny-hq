export type PipelineInputs={paths:string;newPaths:string;tests:string;policy:'local'|'hybrid'};
export const emptyPipelineInputs:PipelineInputs={paths:'',newPaths:'',tests:'',policy:'hybrid'};
export function parsePipelineInputs(text:string):PipelineInputs{
 const value:unknown=JSON.parse(text);
 if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Saved pipeline inputs need recovery.');
 const v=value as Record<string,unknown>;
 if(Object.keys(v).length!==4||Object.keys(v).some(k=>!['paths','newPaths','tests','policy'].includes(k))||['paths','newPaths','tests'].some(k=>typeof v[k]!=='string'||(v[k] as string).length>6000)||(v.policy!=='local'&&v.policy!=='hybrid'))throw Error('Saved pipeline inputs need recovery.');
 return v as PipelineInputs;
}
