// One schema-bound response per captain call. Sunny owns all worker and file effects.
const origin = 'https://api.anthropic.com';
const modelId = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,199}$/;

let key;
function claimDesktopCredential() {
 // Consume Sunny's dedicated launch credential before spawning providers or project commands.
 key = process.env.SUNNY_ANTHROPIC_API_KEY;
 delete process.env.SUNNY_ANTHROPIC_API_KEY;
}

function settings() {
 const model = process.env.SUNNY_CLAUDE_MODEL;
 if (!key || !modelId.test(model || '')) {
  throw Error('Set SUNNY_ANTHROPIC_API_KEY and SUNNY_CLAUDE_MODEL in the Sunny desktop environment to use Claude.');
 }
 return {model};
}

async function request(path, key, signal, payload) {
 signal.throwIfAborted();
 const options = {
  method: payload ? 'POST' : 'GET', redirect: 'error', signal,
  headers: {'x-api-key':key, 'anthropic-version':'2023-06-01', 'content-type':'application/json'},
  ...(payload ? {body:JSON.stringify(payload)} : {}),
 };
 let response;
 try {
  response = await fetch(origin + path, options);
 } catch (error) {
  if (!payload) throw error;
  throw Error('Sunny lost the Claude response after dispatch. The remote outcome and usage are unknown. Check the account before starting again.');
 }
 if (!response.ok) throw Error('Claude API returned HTTP ' + response.status + '. Check the configured model and account.');
 try {
  return await response.json();
 } catch {
  throw Error(payload ? 'The Claude response was incomplete. Usage is unknown. Check the account before starting again.' : 'Claude model discovery returned an unreadable response.');
 }
}

async function discover(signal) {
 const {model} = settings();
 const info = await request('/v1/models/' + encodeURIComponent(model), key, signal);
 if (info.type !== 'model' || !modelId.test(info.id || '') ||
     !Number.isSafeInteger(info.max_tokens) || info.max_tokens < 4096) {
  throw Error('Claude model discovery did not confirm the required output capacity.');
 }
 return {provider:'claude', model:info.id};
}

async function generate({crewId, model, messages, format, signal, maxOutput, onModel}) {
 if (crewId !== 'luffy' || !modelId.test(model || '') || messages[0]?.role !== 'system') {
  throw Error('Claude is bound only to the selected captain.');
 }
 settings();
 await onModel({provider:'claude',model});
 const result = await request('/v1/messages', key, signal, {
  model, max_tokens:maxOutput, system:messages[0].content, messages:messages.slice(1),
  tools:[{name:'return_crew_result',description:'Return the requested crew decision as structured data.',input_schema:format}],
  tool_choice:{type:'tool',name:'return_crew_result',disable_parallel_tool_use:true},
 });
 signal.throwIfAborted();
 const blocks = result.content?.filter(item=>item.type==='tool_use') || [];
 if (result.model !== model || result.stop_reason !== 'tool_use' || blocks.length !== 1 ||
     blocks[0].name !== 'return_crew_result' || !blocks[0].input || typeof blocks[0].input !== 'object') {
  throw Error('Claude returned an incomplete or unexpected coordinator decision.');
 }
 const counts = result.usage;
 const usage = counts && [counts.input_tokens,counts.output_tokens].every(n=>Number.isSafeInteger(n)&&n>=0)
  ? {inputTokens:counts.input_tokens,outputTokens:counts.output_tokens} : undefined;
 return {done:true, message:{role:'assistant',content:JSON.stringify(blocks[0].input)}, usage};
}

module.exports = {claimDesktopCredential,settings,discover,generate};
