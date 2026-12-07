'use strict';
// num_predict includes hidden reasoning. Reserve it only when answer-only mode
// is unavailable; never infer support from a model's name.
function localModelOptions(info, { contextLimit = 16384, maxOutput = 2048 } = {}) {
 const values = info?.thinking?.values;
 const answerOnly = Array.isArray(values) && values.includes(false);
 const reasoning = !answerOnly && (info?.capabilities?.includes('thinking') || (Array.isArray(values) && values.length > 0));
 const declared = Object.entries(info?.model_info || {}).filter(([key, value]) => key.endsWith('.context_length') && Number.isSafeInteger(value) && value > 0).map(([, value]) => value);
 const contextTokens = Math.min(contextLimit, ...(declared.length ? declared : [16384]));
 const outputTokens = maxOutput + (reasoning ? 6144 : 0);
 if (!Number.isSafeInteger(maxOutput) || maxOutput < 1 || outputTokens + 512 >= contextTokens) throw Error('Local model has insufficient context for a bounded answer.');
 return { ...(answerOnly ? { think: false } : {}), options: { num_ctx: contextTokens, num_predict: outputTokens, temperature: 0 } };
}
function assertLocalInput(messages, settings, maxBytes = 28000) {
 const bytes = Buffer.byteLength(JSON.stringify(messages), 'utf8');
 if (bytes > Math.min(maxBytes, settings.options.num_ctx - settings.options.num_predict - 512)) throw Error('Complete local context exceeds the safe input budget. Use less input or a model with answer-only support.');
}
module.exports = { localModelOptions, assertLocalInput };
