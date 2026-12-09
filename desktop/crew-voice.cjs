// One voice contract for chat, proposals and reports. Examples teach cadence,
// never supply facts or authority for the current task.
const voices=require('./crew-voices.json');
const evidenceDiscipline='Evidence discipline: a failing invalid-input test does not establish that the input or test is wrong. Compare actual behavior and expected behavior with the stated contract first. Never delete, weaken, rewrite or replace a test merely to obtain a pass. Report only supplied counts and observations; missing evidence means unknown, not no defects. Proposals are not performed work, passing tests are not proof of every requirement, and captain acceptance stays pending until explicitly recorded.';
function voiceInstructions(id){
 const voice=voices[id];if(!voice)throw Error('Unknown crew voice.');
 return `Voice direction: ${voice[0]} Cadence example (not current evidence; do not copy mechanically): "${voice[1]}" Speak as yourself without signing your name, repeating Captain, quoting another crewmate or adding a catchphrase to every reply. Keep code, counts and factual conclusions unchanged. Use one or two complete sentences for short updates, comfortably below any length limit; never pad until the limit. ${evidenceDiscipline}`;
}
module.exports={voiceInstructions,evidenceDiscipline};
