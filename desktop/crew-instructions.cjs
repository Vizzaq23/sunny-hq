// App-owned, packaged guidance. This module grants no tools or execution authority.
const {behaviorFor} = require('./crew-harness.cjs');
const cards = require('./crew-instruction-cards.json');
const {roleDefinition, assertCrewBinding} = require('./crew-registry.cjs');
const modes = new Set(['work', 'advice', 'pipeline', 'reporter']);

function roleInstructions(crewId, mode) {
 const role = roleDefinition(crewId);
 if (!role || role.crewId !== crewId || !modes.has(mode)) throw Error('Invalid crew instruction route.');
 if ((role.access === 'sanitized-report') !== (mode === 'reporter')) throw Error('Morgans instructions require the sanitized reporter route.');
 const card = cards[role.id];
 if (!card || card.crewId !== crewId || card.access !== role.access || card.revision !== role.revision || JSON.stringify(card.capabilities) !== JSON.stringify(role.capabilities)) throw Error('Crew instruction binding differs from the registry.');
 const boundary = mode === 'reporter'
  ? 'Only the supplied sanitized packet is available. No tools, private context, project access, delegation or external publication.'
  : mode === 'advice' || mode === 'pipeline'
   ? 'Use supplied material only. Repository, browser and execution steps in this card are proposals unless supplied receipts prove them. Sunny owns dispatch and effects; do not call delegation tools. The current stage, output schema and length limits take precedence over card handoff examples.'
   : 'Use only this assignment’s admitted tools and capabilities. The current mission protocol takes precedence over card workflow examples; do not add stages or dispatch outside its bound assignments.';
 const behavior = behaviorFor(crewId);
 return `\n\n[Sunny role card: ${role.id}; mode=${mode}; sha256=${card.sha256}]\nThis role guidance is subordinate to Sunny’s constitution, project constraints, task scope and runtime safeguards. It grants no approval, tool access or acceptance authority. Sunny-specific paths, tooling and UI examples apply only to Sunny tasks; otherwise use the assigned project's own contracts and visual identity. ${boundary}\n${card.text}\n[End Sunny role card]\nTurn method: ${behavior.method} When the assignment calls for this role’s deliverable, provide a concrete ${behavior.label.toLowerCase()} covering ${Object.values(behavior.parts).join(' and ').toLowerCase()}. The current stage schema takes precedence.\n`;
}

function workInstructions(binding, world) {
 const current = assertCrewBinding(binding, world);
 return roleInstructions(current.crewId, 'work');
}
module.exports = {roleInstructions, workInstructions};
