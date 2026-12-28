const test = require('node:test');
const assert = require('node:assert/strict');
const { chatCompletion, chatCompletionStream, providerStatus } = require('./llm');
const messages = [{ role: 'user', content: 'test' }];
const success = () => Response.json({ choices: [{ message: { content: 'ok' } }] });

function setup(t, fetch, refill = 'manual') {
  const previous = process.env;
  t.after(() => { process.env = previous; });
  process.env = {
    LLM_ORDER: 'primary,backup,kimi',
    LLM_API_KEY: 'secret-' + t.name, LLM_BASE_URL: 'https://primary.test', LLM_REFILL: refill,
    LLM_BACKUP_KEY: 'second-' + t.name, LLM_BACKUP_BASE_URL: 'https://backup.test/v1', LLM_BACKUP_MODEL: 'second',
  };
  t.mock.method(globalThis, 'fetch', fetch);
}

test('exhaustion switches keys and skips depleted manual slot until key replacement', async t => {
  const calls = [];
  setup(t, async (url, options) => {
    calls.push([url, options.headers.Authorization, JSON.parse(options.body).model]);
    return calls.length === 1 ? new Response('', { status: 402 }) : success();
  });
  for (let i = 0; i < 2; i++) assert.equal((await chatCompletion({ messages })).content, 'ok');
  assert.equal(calls.length, 3);
  assert.deepEqual(calls[1], ['https://backup.test/v1/chat/completions', 'Bearer second-' + t.name, 'second']);
  assert.equal(providerStatus()[0].review, true);
  assert.ok(!JSON.stringify(providerStatus()).includes('secret-'));
  process.env.LLM_API_KEY = 'replacement';
  assert.equal(providerStatus()[0].state, 'ready');
});

test('monthly quota returns on first of month', async t => {
  let now = Date.UTC(2026, 11, 30);
  t.mock.method(Date, 'now', () => now);
  setup(t, async url => url.includes('primary') ? new Response('insufficient_quota', { status: 429 }) : success(), 'monthly');
  await chatCompletion({ messages });
  assert.equal(providerStatus()[0].review, false);
  assert.equal(providerStatus()[0].retryAt, '2027-01-01T00:00:00.000Z');
  now = Date.UTC(2027, 0, 1);
  assert.equal(providerStatus()[0].state, 'ready');
});

test('rate limit and denied credentials do not trigger removal, Kimi uses Responses', async t => {
  setup(t, async (url, options) => {
    if (url.includes('primary')) return new Response('', { status: 429 });
    if (url.includes('backup')) return new Response('', { status: 401 });
    assert.equal(url, 'https://kimi.test/v1/responses');
    assert.deepEqual(JSON.parse(options.body).input, messages);
    return Response.json({ output: [{ type: 'message', content: [{ type: 'output_text', text: 'ok' }] }] });
  });
  Object.assign(process.env, { LLM_BACKUP_KEY_KIMI: 'third', LLM_KIMI_BASE_URL: 'https://kimi.test/v1', LLM_KIMI_MODEL: 'kimi-k3' });
  const deltas = [];
  await chatCompletionStream({ messages, onDelta: text => deltas.push(text) });
  assert.deepEqual(deltas, ['ok']);
  assert.deepEqual(providerStatus().map(p => p.state), ['temporary', 'denied', 'ready']);
  assert.ok(providerStatus().every(p => !p.review));
});

test('stream switches before output and never replays partial text', async t => {
  let calls = 0;
  setup(t, async () => {
    calls++;
    return new Response((calls === 1 ? '' : 'data: {"choices":[{"delta":{"content":"part"}}]}\n\n') +
      'data: {"error":{"code":"insufficient_balance"}}\n\n');
  });
  const deltas = [];
  await assert.rejects(chatCompletionStream({ messages, onDelta: text => deltas.push(text) }));
  assert.deepEqual(deltas, ['part']);
  assert.equal(calls, 2);
});

test('cancellation does not call any provider', async t => {
  let calls = 0;
  setup(t, async () => { calls++; return new Response('', { status: 400 }); });
  await assert.rejects(chatCompletion({ messages, signal: AbortSignal.abort() }));
  assert.equal(calls, 0);
});

test('a rejected request tries the next provider without pausing the slot', async t => {
  for (const status of [400, 413, 422]) {
    await t.test(String(status), async t => {
      setup(t, async url => (url.includes('primary') ? new Response('', { status }) : success()));
      const deltas = [];
      assert.equal((await chatCompletion({ messages })).content, 'ok');
      await chatCompletionStream({ messages, onDelta: text => deltas.push(text) });
      assert.deepEqual(deltas, ['ok']);
      assert.equal(providerStatus()[0].state, 'ready');
    });
  }
});

test('a request every provider rejects fails with the last error after one call each', async t => {
  let calls = 0;
  setup(t, async () => { calls++; return new Response('', { status: 400 }); });
  await assert.rejects(chatCompletion({ messages }), /LLM_HTTP_400/);
  assert.equal(calls, 2);
});

test('a missing model switches and pauses the slot', async t => {
  setup(t, async url => (url.includes('primary') ? new Response('', { status: 404 }) : success()));
  assert.equal((await chatCompletion({ messages })).content, 'ok');
  assert.equal(providerStatus()[0].state, 'denied');
});

test('DeepSeek can continue a tool call started by Kimi, other providers get it unchanged', async t => {
  const sent = [];
  setup(t, async (url, options) => {
    sent.push(JSON.parse(options.body).messages[0]);
    return url.includes('deepseek') ? new Response('', { status: 402 }) : success();
  });
  process.env.LLM_BASE_URL = 'https://api.deepseek.com';
  const call = { role: 'assistant', content: '', tool_calls: [{ id: 'k1', type: 'function', function: { name: 'f', arguments: '{}' } }] };
  await chatCompletion({ messages: [call] });
  assert.deepEqual(sent, [{ reasoning_content: '', ...call }, call]);
});

test('stopping while Kimi is answering is charged and does not switch', async t => {
  const controller = new AbortController();
  let calls = 0;
  let charged = 0;
  setup(t, async () => { calls++; controller.abort(); throw controller.signal.reason; });
  Object.assign(process.env, { LLM_ORDER: 'kimi,primary', LLM_BACKUP_KEY_KIMI: 'k', LLM_KIMI_BASE_URL: 'https://kimi.test/v1', LLM_KIMI_MODEL: 'kimi-k3' });
  await assert.rejects(chatCompletionStream({ messages, signal: controller.signal, onDelta() {}, onUsage: n => { charged += n; } }));
  assert.equal(calls, 1);
  assert.ok(charged > 0);
});
