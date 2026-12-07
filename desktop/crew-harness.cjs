'use strict';
const behaviors = require('./crew-behaviors.json');

const placeholder = /^(?:n\/a|none|tbd|todo|unknown|not (?:applicable|available|provided|specified|needed|required))(?: (?:at this (?:stage|time)|for this (?:task|case)))?[.!]?$/i;
function boundedText(value, limit) {
 return typeof value==='string' && value.trim().length>0 && value.length<=limit;
}

function behaviorFor(crewId) {
 if (!Object.hasOwn(behaviors, crewId)) throw Error('Unknown crew behavior.');
 return behaviors[crewId];
}

// Build exact excerpts from this turn only. Provider-constrained selection avoids
// asking small models to reproduce punctuation inside a JSON record.
function sourceExcerpts(source, packet) {
 const excerpts = [];
 if (packet) {
  const field=(key,value)=>JSON.stringify(key)+':'+JSON.stringify(value);
  excerpts.push(field('councilStatus',packet.councilStatus),
   ...packet.contributions.map(({crewId,role,status})=>JSON.stringify({crewId,role,status})),
   field('executionHandoff',packet.executionHandoff),field('acceptanceEvaluated',packet.acceptanceEvaluated));
 } else {
  for (const segment of source.split(/(?<=[.!?])\s+|\n+/u)) {
   const clean = segment.trim();
   excerpts.push(...(clean.match(/[\s\S]{1,90}/gu)??[]));
  }
 }
 const candidates = excerpts.filter(value=>value && value.length<=180 && source.includes(value));
 if (!candidates.length) throw Error('No attributable source excerpt.');
 // Sample source positions before deduplication so repeated lines do not displace the tail.
 const selected = candidates.length<=8 ? candidates :
  Array.from({length:8}, (_,i)=>candidates[Math.round(i*(candidates.length-1)/7)]);
 return [...new Set(selected)];
}

// Planning and final synthesis have their own stricter contracts. This envelope is
// for a single advisory handoff and never dispatches the next agent.
function handoffContract(crewId, stage, source) {
 const behavior = behaviorFor(crewId);
 const reporter = stage === 'bulletin';
 if (!['specialist', 'review', 'bulletin'].includes(stage) ||
     reporter !== (crewId === 'morgans') || crewId === 'luffy' || (stage === 'review' && crewId !== 'zoro')) {
  throw Error('Invalid crew handoff route.');
 }
 if (typeof source !== 'string' || !source.trim()) throw Error('Missing crew handoff source.');
 const packet = reporter ? JSON.parse(source) : null;
 if (reporter && (packet?.kind!=='sanitized-local-council-status-v1' || !Array.isArray(packet.contributions))) {
  throw Error('Expected a sanitized council status packet.');
 }
 const choices = sourceExcerpts(source, packet);
 const text = maxLength => ({type:'string', minLength:1, maxLength});
 const partKeys = Object.keys(behavior.parts);
 const artifactFormat = {type:'object',additionalProperties:false,required:partKeys,
  properties:Object.fromEntries(partKeys.map(key=>[key,text(350)]))};
 const owners = new Map();
 if (packet) {
  for (const item of packet.contributions) owners.set(item.crewId,item.status);
  if (!owners.size) owners.set('council',packet.councilStatus);
  artifactFormat.properties.recordedOwner={type:'string',enum:[...owners.keys()]};
  artifactFormat.properties.reportedState={type:'string',enum:[...new Set(owners.values())]};
 }
 const format = {type:'object', additionalProperties:false,
  required:['answer', behavior.field, 'sourceQuote'],
  properties:{answer:text(2400), [behavior.field]:artifactFormat, sourceQuote:{type:'string',enum:choices}}};
 const origin = reporter ? 'sanitized status packet' : 'current Captain objective';
 const instruction = `Return JSON. Put your direct contribution in answer and a concrete ${behavior.label.toLowerCase()} in ${behavior.field} with ${partKeys.join(' and ')}. Supply substantive, case-specific values in both. If a required fact is missing, identify it and how you would resolve it. In sourceQuote select the most relevant offered excerpt from the ${origin}. A request is evidence of a requirement only. Do not cite other reports, memories or your own proposal as the source.`;
 function render(raw) {
  let reply;
  try { reply = JSON.parse(raw); } catch { throw Error('Crew handoff was not valid JSON.'); }
  if (!reply || typeof reply!=='object' || Array.isArray(reply) ||
      Object.keys(reply).length!==3 || !format.required.every(key=>Object.hasOwn(reply,key)) ||
      !boundedText(reply.answer,2400)) throw Error('Incomplete or invalid crew handoff fields.');
  const artifact=reply[behavior.field];
  if (!artifact || typeof artifact!=='object' || Array.isArray(artifact) ||
      Object.keys(artifact).length!==partKeys.length ||
      !partKeys.every(key=>Object.hasOwn(artifact,key) && boundedText(artifact[key],350) &&
       (reporter || !placeholder.test(artifact[key].trim())))) {
   throw Error('Incomplete '+behavior.label.toLowerCase()+'. Expected '+partKeys.join(' and ')+'.');
  }
  if (reporter && owners.get(artifact.recordedOwner)!==artifact.reportedState) {
   throw Error('Bulletin attribution does not match the recorded contributor and status.');
  }
  const quote = reply.sourceQuote;
  if (!choices.includes(quote)) throw Object.assign(Error('Crew handoff quote does not match its source.'),{code:'CREW_SOURCE_MISMATCH'});
  return [reply.answer.trim(), behavior.label + ': ' + partKeys.map(key=>behavior.parts[key]+' — '+artifact[key].trim()).join('\n'),
   (reporter ? 'Status packet excerpt: ' : 'Captain brief excerpt: ') + JSON.stringify(quote)].join('\n\n');
 }
 return {format, instruction, render};
}

module.exports = {behaviorFor, handoffContract};
