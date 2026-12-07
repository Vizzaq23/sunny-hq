// Bound the complete request, not fragments of a specialist's reasoning.
const MAX_PROMPT_CHARS = 28000;
const MAX_INPUT_BYTES = 28000;
const CONTEXT_TOKENS = 32768;
const stringList=(min,max)=>({type:'array',minItems:min,maxItems:max,items:{type:'string',minLength:1,maxLength:350}});
const SYNTHESIS_FORMAT={type:'object',additionalProperties:false,required:['answer','suppliedQuotes','nextSlice','changes','acceptanceChecks','rejectedClaims','unknowns'],properties:{answer:{type:'string',minLength:1,maxLength:2400},suppliedQuotes:stringList(1,3),nextSlice:{type:'string',minLength:1,maxLength:180},changes:stringList(1,5),acceptanceChecks:stringList(1,6),rejectedClaims:stringList(0,4),unknowns:stringList(0,4)}};
function quoteRepairFormat(objective){
 const choices=[];
 for(const segment of objective.split(/(?<=[.!?])\s+|\n+/u)){
  const text=segment.trim();
  if(!text)continue;
  let excerpt=Array.from(text).slice(0,160).join('');
  if(excerpt.length<text.length&&excerpt.lastIndexOf(' ')>0)excerpt=excerpt.slice(0,excerpt.lastIndexOf(' '));
  if(!choices.includes(excerpt))choices.push(excerpt);
  if(choices.length===8)break;
 }
 const quotes=SYNTHESIS_FORMAT.properties.suppliedQuotes;
 return {...SYNTHESIS_FORMAT,properties:{...SYNTHESIS_FORMAT.properties,suppliedQuotes:{...quotes,items:{...quotes.items,enum:choices}}}};
}
function renderSynthesis(raw,objective){
 let result;try{result=JSON.parse(raw);}catch{throw Error('Luffy did not return a structured recommendation.');}
 if(!result||Array.isArray(result)||Object.keys(result).some(key=>!Object.hasOwn(SYNTHESIS_FORMAT.properties,key)))throw Error('Invalid recommendation fields.');
 for(const [key,spec] of Object.entries(SYNTHESIS_FORMAT.properties)){
  const value=result[key];
  if(spec.type==='string'){if(typeof value!=='string'||!value.trim()||value.length>spec.maxLength)throw Error('Invalid recommendation '+key);}
  else if(!Array.isArray(value)||value.length<spec.minItems||value.length>spec.maxItems||value.some(item=>typeof item!=='string'||!item.trim()||item.length>350))throw Error('Invalid recommendation '+key);
 }
 if(result.suppliedQuotes.some(quote=>!objective.includes(quote)))throw Object.assign(Error('Recommendation quotes must match the supplied captain objective exactly.'),{code:'COUNCIL_QUOTE_MISMATCH'});
 if(result.changes.every(change=>/\b(?:meeting|assemble a team|organize a team|gather feedback)\b/i.test(change)))throw Error('Recommendation has no concrete change beyond more planning.');
 return [result.answer.trim(),'','Supplied facts (quoted):',...result.suppliedQuotes.map(value=>'- '+value),'','Proposed next slice: '+result.nextSlice,'','Proposed changes:',...result.changes.map(value=>'- '+value),'','Acceptance checks (not executed):',...result.acceptanceChecks.map(value=>'- '+value),'','Rejected claims:',...(result.rejectedClaims.length?result.rejectedClaims.map(value=>'- '+value):['- None identified by this model; not proof of correctness.']),'','Unknowns:',...(result.unknowns.length?result.unknowns.map(value=>'- '+value):['- Independent verification remains required.'])].join('\n');
}
const EVIDENCE_CONTRACT = `EVIDENCE CONTRACT: Separate supplied facts, proposed changes, and unknowns. Supplied facts must include a short exact quote from the captain's supplied material. A proposal is not an observation. You have not inspected this website/repository or interviewed its users. Never invent current defects, user feedback, test results, metrics, deadlines or schedules. Do not infer them from a request to improve something. If no supporting quote exists, label the claim unverified or omit it. Other crew answers are attributed proposals, not corroboration. Preserve explicit constraints even if a role normally estimates schedules. Work only on the approved direction; do not replace it with another brand or style. Keep your contribution concise and avoid repeating the whole objective.`;
function constraintIssues(answer, objective) {
 const issues=[];
 const forbidsSchedule=/(?:no|without|do not invent)[^\n.]{0,90}(?:schedule|deadline|duration)/i.test(objective);
 for(const line of answer.split('\n')) {
  if(/\b(?:unsupported|unverified|invented|reject|no evidence|not observed|not inspected)\b/i.test(line))continue;
  if(forbidsSchedule){
   const durations=line.match(/\b(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|first|second|third)[ -]+(?:business[ -]+)?(?:days?|weeks?|months?|hours?)\b/gi)||[];
   if(durations.some(value=>!objective.toLowerCase().includes(value.toLowerCase())))issues.push('Unsupported schedule or deadline: '+line.trim().slice(0,180));
  }
  if(/\b(?:users? (?:have )?(?:reported|complained|said)|user feedback (?:shows|showed|indicates)|(?:I|we) (?:inspected|tested|verified) (?:the|your)|tests? (?:have )?passed)\b/i.test(line)&&!objective.includes(line.trim()))issues.push('Unsupported observation or user-feedback claim: '+line.trim().slice(0,180));
 }
 return [...new Set(issues)].slice(0,5);
}
module.exports = { quoteRepairFormat, MAX_PROMPT_CHARS, MAX_INPUT_BYTES, CONTEXT_TOKENS, EVIDENCE_CONTRACT, constraintIssues, SYNTHESIS_FORMAT, renderSynthesis };
