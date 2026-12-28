// Adapt the tutor's tool history to the Responses API used by Kimi.
function responsesBody({ model, messages, tools }) {
  const input = messages.flatMap(message => {
    if (message.role === 'tool') {
      return [{ type: 'function_call_output', call_id: message.tool_call_id, output: message.content }];
    }
    if (!message.tool_calls) return [message];
    const calls = message.tool_calls.map(call => ({
      type: 'function_call', call_id: call.id, name: call.function.name, arguments: call.function.arguments,
    }));
    return message.content ? [{ role: 'assistant', content: message.content }, ...calls] : calls;
  });
  return { model, input, tools: tools?.map(tool => ({ type: 'function', ...tool.function, strict: false })) };
}

function responsesMessage(data) {
  const output = data.output || [];
  const content = output.flatMap(item => item.content || []).filter(part => part.type === 'output_text')
    .map(part => part.text).join('');
  const calls = output.filter(item => item.type === 'function_call').map(call => ({
    id: call.call_id, type: 'function', function: { name: call.name, arguments: call.arguments },
  }));
  return calls.length ? { content, tool_calls: calls } : { content };
}

module.exports = { responsesBody, responsesMessage };
