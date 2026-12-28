process.env.LLM_ORDER = 'primary';
// Daily token quota against a real database, with the LLM's HTTP call replaced.
process.env.LLM_API_KEY = 'test';
process.env.LLM_BASE_URL = 'https://llm.test';
process.env.EMBEDDING_MODEL = 'none';
process.env.RAG_SERVICE_URL = '';
process.env.AI_DAILY_TOKENS = '100';

const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const jwt = require('jsonwebtoken');
const request = require('supertest');
const { createApp } = require('../app');
const { chatCompletionStream } = require('../lib/llm');
const { prisma } = require('../lib/prisma');

const app = createApp();
const users = [];

async function newUser() {
  const email = `quota-${crypto.randomBytes(4).toString('hex')}@test.dev`;
  const user = await prisma.user.create({ data: { name: 'Q', email, password: 'x' } });
  users.push(user.id);
  return { id: user.id, auth: { Authorization: `Bearer ${jwt.sign({ sub: user.id }, process.env.JWT_SECRET)}` } };
}

/** Usage is stored just after the answer goes out, so wait for the expected total. */
async function assertSpent(userId, expected) {
  let tokens;
  for (let i = 0; i < 40 && tokens !== expected; i += 1) {
    await new Promise((resolve) => setTimeout(resolve, 25));
    tokens = (await prisma.aiUsage.findFirst({ where: { userId } }))?.tokens;
  }
  assert.equal(tokens, expected);
}

const sse = (...chunks) => new Response(chunks.map((c) => `data: ${JSON.stringify(c)}\n\n`).join('') + 'data: [DONE]\n\n');

test.after(async () => {
  await prisma.chatMessage.deleteMany({ where: { userId: { in: users } } });
  await prisma.conversation.deleteMany({ where: { userId: { in: users } } });
  await prisma.user.deleteMany({ where: { id: { in: users } } });
  await prisma.$disconnect();
});

test('tokens add up per user, block both chat routes at the limit, and leave other users alone', async (t) => {
  t.mock.method(globalThis, 'fetch', async (_url, options) =>
    JSON.parse(options.body).stream
      ? sse({ choices: [{ delta: { content: 'Hi' } }] }, { choices: [], usage: { total_tokens: 60 } })
      : Response.json({ choices: [{ message: { content: 'Hi' } }], usage: { total_tokens: 60 } }),
  );
  const heavy = await newUser();
  const ask = (user, path) => request(app).post(`/api/ai/${path}`).set(user.auth).send({ message: 'hello' });

  await ask(heavy, 'chat').expect(200);
  await assertSpent(heavy.id, 60);
  await ask(heavy, 'chat/stream').expect(200);
  await assertSpent(heavy.id, 120);

  const blocked = await ask(heavy, 'chat').expect(429);
  assert.equal(blocked.body.code, 'AI_DAILY_QUOTA');
  await ask(heavy, 'chat/stream').expect(429);
  await ask(await newUser(), 'chat').expect(200);

  // Yesterday's usage does not count today.
  await prisma.aiUsage.updateMany({ where: { userId: heavy.id }, data: { day: '2000-01-01' } });
  await ask(heavy, 'chat').expect(200);
});

test('a stopped answer is still charged, by estimate', async (t) => {
  const controller = new AbortController();
  t.mock.method(globalThis, 'fetch', async () => {
    return { ok: true, body: stoppedAfterFirstChunk(controller.signal) };
  });
  let charged = 0;
  const messages = [{ role: 'user', content: 'x'.repeat(300) }];
  await assert.rejects(
    chatCompletionStream({ messages, signal: controller.signal, onDelta: () => controller.abort(), onUsage: (n) => (charged += n) }),
  );
  assert.ok(charged > 100, `charged ${charged}`);
});

/** One chunk, then the abort error a real fetch body throws. */
async function* stoppedAfterFirstChunk(signal) {
  yield new TextEncoder().encode('data: {"choices":[{"delta":{"content":"partial"}}]}\n\n');
  signal.throwIfAborted();
}
