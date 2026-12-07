const PREVIEW_CHARS = 4000;
const PAGE_CHARS = 8000;

const tool = {
 type: 'function', name: 'sunny_assignment_read',
 description: 'Read omitted text from a completed assignment belonging to this captain conversation. Read relevant omitted evidence before judging the result. This does not start or retry work.',
 inputSchema: {type:'object', additionalProperties:false, required:['taskId','offset'], properties:{
  taskId:{type:'string',minLength:1,maxLength:200}, offset:{type:'integer',minimum:0},
 }},
};

function answer(task) {
 return [...task.messages].reverse().find(message => message.role === 'assistant') || {text:''};
}

function preview(task, compact = true) {
 const message = answer(task), text = message.text;
 const truncated = text.length > PREVIEW_CHARS;
 if (!compact) return {taskId:task.id, crewId:task.crewId, status:task.status, model:task.model, effort:task.effort,
  tokenUsage:task.tokenUsage?.total, result:text.slice(-16000), error:task.error || null};
 return {
  taskId:task.id, crewId:task.crewId, status:task.status, model:task.model, effort:task.effort,
  tokenUsage:task.tokenUsage?.total, result:text.slice(0, PREVIEW_CHARS), error:task.error || null,
  resultDetails:{messageId:message.id || null, totalCharacters:text.length, returnedCharacters:Math.min(text.length, PREVIEW_CHARS), truncated,
   next:truncated ? {tool:tool.name, arguments:{taskId:task.id, offset:PREVIEW_CHARS}} : null},
 };
}

function read(hub, captain, request) {
 hub.assertOpenForEffect();
 const parents = hub.state.tasks.filter(task => task.threadId === request.threadId), parent = parents[0];
 if (parents.length !== 1 || !parent.captain || parent.crewId !== 'luffy' || parent.external ||
     request.turnId !== parent.turnId || !request.turnId || !['working','waiting'].includes(parent.status) ||
     captain.stopping.has(parent.id) || (request.namespace != null && request.namespace !== '')) {
  throw Error('Assignment reads require the active captain turn.');
 }
 const args = request.arguments;
 if (!args || typeof args !== 'object' || Array.isArray(args) || Object.keys(args).some(key => !['taskId','offset'].includes(key)) ||
     typeof args.taskId !== 'string' || !args.taskId || args.taskId.length > 200 || !Number.isSafeInteger(args.offset) || args.offset < 0) {
  throw Error('Provide an assignment taskId and nonnegative integer offset.');
 }
 const children = hub.state.tasks.filter(task => task.id === args.taskId), child = children[0];
 if (children.length !== 1 || child.parentTaskId !== parent.id || child.projectId !== parent.projectId || child.external ||
     !parent.delegations?.some(record => record.childId === child.id && record.result) ||
     !['finished','failed','interrupted'].includes(child.status)) {
  throw Error('Only settled assignments in this captain conversation can be read.');
 }
 const record = parent.delegations.find(record => record.childId === child.id && record.result);
 const receipt = JSON.parse(record.result.contentItems[0].text), saved = receipt.resultDetails;
 if (!saved?.messageId) throw Error('This historical assignment has no bound result; open its conversation.');
 const message = child.messages.find(message => message.id === saved.messageId && message.role === 'assistant');
 if (!message || message.text.length !== saved.totalCharacters) throw Error('Assignment result changed or is unavailable; open its conversation.');
 const text = message.text;
 if (args.offset > text.length) throw Error('Assignment offset exceeds the available result.');
 const end = Math.min(text.length, args.offset + PAGE_CHARS);
 return {taskId:child.id, status:receipt.status, messageId:message.id || null, offset:args.offset,
  result:text.slice(args.offset, end), totalCharacters:text.length, nextOffset:end < text.length ? end : null,
  error:receipt.error || null};
}

module.exports = {tool, preview, read, PREVIEW_CHARS, PAGE_CHARS};
