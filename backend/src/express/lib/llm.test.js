const test = require('node:test');
const assert = require('node:assert/strict');
const { createStreamAccumulator, parseSseLines } = require('./llm');

test('parseSseLines returns complete data lines and keeps the partial tail', () => {
  const { data, rest } = parseSseLines('data: {"a":1}\n\n: ping\ndata: [DONE]\ndata: {"b"');
  assert.deepEqual(data, ['{"a":1}', '[DONE]']);
  assert.equal(rest, 'data: {"b"');
});

test('stream accumulator emits content deltas and joins tool call fragments', () => {
  const deltas = [];
  const acc = createStreamAccumulator((t) => deltas.push(t));
  acc.push({ choices: [{ delta: { content: 'Hel' } }] });
  acc.push({ choices: [{ delta: { content: 'lo' } }] });
  assert.deepEqual(deltas, ['Hel', 'lo']);
  assert.deepEqual(acc.result(), { content: 'Hello' });

  const tools = createStreamAccumulator(() => {});
  tools.push({ choices: [{ delta: { tool_calls: [{ index: 0, id: 'c1', function: { name: 'search_', arguments: '{"que' } }] } }] });
  tools.push({ choices: [{ delta: { tool_calls: [{ index: 0, function: { name: 'knowledge', arguments: 'ry":"x"}' } }] } }] });
  const { tool_calls: calls } = tools.result();
  assert.equal(calls.length, 1);
  assert.equal(calls[0].id, 'c1');
  assert.equal(calls[0].function.name, 'search_knowledge');
  assert.deepEqual(JSON.parse(calls[0].function.arguments), { query: 'x' });
});
