const test = require('node:test');
const assert = require('node:assert/strict');
const { createStreamAccumulator, embed, isEmbeddingEnabled, parseSseLines } = require('./llm');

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

test('embeddings use their own provider when set, and the chat provider otherwise', async (t) => {
  const names = ['LLM_API_KEY', 'LLM_BASE_URL', 'EMBEDDING_API_KEY', 'EMBEDDING_BASE_URL', 'EMBEDDING_MODEL'];
  const saved = names.map((name) => [name, process.env[name]]);
  t.after(() => saved.forEach(([name, value]) => (value === undefined ? delete process.env[name] : (process.env[name] = value))));
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push([url, options.headers.Authorization, JSON.parse(options.body).dimensions]);
    return Response.json({ data: [{ embedding: [1] }] });
  });
  names.forEach((name) => delete process.env[name]);
  Object.assign(process.env, { LLM_API_KEY: 'chat', LLM_BASE_URL: 'https://chat.test/' });

  await embed(['x']);
  Object.assign(process.env, { EMBEDDING_API_KEY: 'vec', EMBEDDING_BASE_URL: 'https://vec.test/v1/' });
  await embed(['x']);
  assert.deepEqual(calls, [
    ['https://chat.test/embeddings', 'Bearer chat', 1536],
    ['https://vec.test/v1/embeddings', 'Bearer vec', 1536],
  ]);
  process.env.EMBEDDING_MODEL = 'none';
  assert.equal(isEmbeddingEnabled(), false);
});
