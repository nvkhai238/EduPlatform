// Deterministic stand-ins for external services during E2E runs, on one port:
//  - an OpenAI-compatible API (/v1/chat/completions with and without stream, /v1/embeddings)
//  - a VNPay gateway (/vnpay) that "pays" at once: it sends a signed IPN to the API, then
//    redirects the browser to the return URL, like the real sandbox does.
// No dependencies, so it starts in milliseconds and never calls the internet.
const http = require('node:http');
const crypto = require('node:crypto');
const { sign } = require('../../backend/src/express/lib/vnpay');
const { fold } = require('../../backend/src/express/lib/text');

const PORT = Number(process.env.FAKE_LLM_PORT || 4010);
const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:3100';
const DIMENSIONS = 1536;

/** Hashed bag of words: texts sharing words get similar vectors, which is all retrieval needs. */
function embedding(text) {
  const vector = new Array(DIMENSIONS).fill(0);
  for (const word of fold(text).split(/[^a-z0-9]+/).filter((w) => w.length > 2)) {
    vector[crypto.createHash('md5').update(word).digest().readUInt16BE(0) % DIMENSIONS] += 1;
  }
  const norm = Math.sqrt(vector.reduce((sum, x) => sum + x * x, 0)) || 1;
  if (norm === 1 && !vector.some(Boolean)) vector[0] = 1;
  return vector.map((x) => x / norm);
}

const QUIZ_JSON = JSON.stringify({
  questions: [
    { prompt: 'Fake LLM question: what does useState return?', options: ['A value and a setter', 'A promise', 'A DOM node', 'Nothing'], correctIndex: 0, explanation: 'It returns the value and its setter.' },
    { prompt: 'Fake LLM question: which prop do list items need?', options: ['id', 'key', 'ref', 'name'], correctIndex: 1, explanation: 'Keys let React track items.' },
  ],
});

const CARDS_JSON = JSON.stringify({
  cards: [
    { front: 'Fake LLM card: what does a primary key do?', back: 'It identifies each row.' },
    { front: 'Fake LLM card: what does JOIN do?', back: 'It combines rows from two tables.' },
  ],
});

const PRACTICE_JSON = JSON.stringify({
  questions: [1, 2].map((n) => ({ source: 1, prompt: `Fake LLM practice ${n}: pick the right one`, options: ['right', 'wrong a', 'wrong b', 'wrong c'], correctIndex: 0, explanation: 'Because it is right.' })),
});

/** First question, graded turns or the final report, told apart by the JSON shape each prompt asks for. */
function interviewReply(system, question) {
  if (system.includes('Write the report')) {
    return JSON.stringify({ summary: 'Fake LLM report.', strengths: ['Clear answers'], improvements: ['Give an example'], study: ['primary key and JOIN'] });
  }
  const next = `Fake LLM interview question ${(question.match(/^Q\d+:/gm) || []).length + 1}?`;
  if (!system.includes('Judge only')) return JSON.stringify({ question: next });
  return JSON.stringify({ score: 8, feedback: 'Fake LLM feedback.', better: 'Fake LLM sample answer.', question: next });
}

/** Full marks when the submission contains "return", none otherwise. */
function gradeReply(user) {
  const maxima = [...user.matchAll(/\(max (\d+)\)/g)].map((m) => Number(m[1]));
  const good = user.split('<submission>')[1].includes('return');
  return JSON.stringify({
    criteria: maxima.map((max) => ({ points: good ? max : 0, comment: good ? 'Works.' : 'Missing a result.' })),
    summary: good ? 'Fake LLM: well done.' : 'Fake LLM: not there yet.',
    suggestions: good ? [] : ['Return the result.'],
  });
}

const OUTLINE_JSON = JSON.stringify({
  title: 'Fake LLM course',
  description: 'Made from a document.',
  level: 'BEGINNER',
  sections: [{ title: 'Basics', lessons: [{ title: 'First steps', parts: [1] }, { title: 'Next steps', parts: [2] }] }],
});

/** Decides the assistant turn from the conversation, the way a tool-using model would. */
function reply(body) {
  const messages = body.messages || [];
  const last = messages.at(-1) || {};
  const question = String([...messages].reverse().find((m) => m.role === 'user')?.content || '');
  const system = String(messages[0]?.content || '');

  if (system.includes('multiple-choice quizzes')) return { content: QUIZ_JSON };
  if (system.includes('flashcards for spaced repetition')) return { content: CARDS_JSON };
  if (system.includes('targeted practice')) return { content: PRACTICE_JSON };
  if (system.includes('technical interviewer')) return { content: interviewReply(system, question) };
  if (system.includes('You grade')) return { content: gradeReply(question) };
  if (system.includes('outline of an online course')) return { content: OUTLINE_JSON };
  if (system.includes('You rewrite source text')) return { content: 'Fake LLM lesson text. '.repeat(10) };
  if (body.tools?.length && last.role === 'user') {
    return {
      content: '',
      tool_calls: [
        {
          id: `call_${crypto.randomBytes(4).toString('hex')}`,
          type: 'function',
          function: { name: 'search_knowledge', arguments: JSON.stringify({ query: question.replace('[slow]', '').trim() }) },
        },
      ],
    };
  }
  const grounded = last.role === 'tool' && last.content !== '[]';
  // The lesson widget puts the open lesson's text in the system prompt; a real model answers from it.
  const lesson = system.match(/has lesson "([^"]+)" open/)?.[1];
  const base = grounded
    ? `According to the course material [1], here is the answer about "${question}".`
    : lesson
      ? `Based on the lesson "${lesson}" you have open, here is the answer about "${question}".`
      : `Here is a general answer about "${question}".`;
  const long = question.includes('[slow]') ? ' This answer keeps going so it can be stopped.'.repeat(40) : ' Keep practicing with a small example.';
  return { content: base + long, slow: question.includes('[slow]') };
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function streamReply(res, message) {
  res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' });
  const send = (delta, finish = null) =>
    res.write(`data: ${JSON.stringify({ choices: [{ index: 0, delta, finish_reason: finish }] })}\n\n`);

  if (message.tool_calls) {
    // Split the arguments in two chunks, as real providers do.
    const [call] = message.tool_calls;
    const half = Math.floor(call.function.arguments.length / 2);
    send({ tool_calls: [{ index: 0, id: call.id, type: 'function', function: { name: call.function.name, arguments: call.function.arguments.slice(0, half) } }] });
    send({ tool_calls: [{ index: 0, function: { arguments: call.function.arguments.slice(half) } }] }, 'tool_calls');
  } else {
    for (const word of message.content.match(/\S+\s*/g) || []) {
      if (res.destroyed) return;
      send({ content: word });
      await sleep(message.slow ? 120 : 15);
    }
    send({}, 'stop');
  }
  res.end('data: [DONE]\n\n');
}

async function fakeVnpay(req, res, url) {
  const params = Object.fromEntries(url.searchParams);
  const callback = sign(
    {
      vnp_TmnCode: params.vnp_TmnCode,
      vnp_TxnRef: params.vnp_TxnRef,
      vnp_Amount: params.vnp_Amount,
      vnp_OrderInfo: params.vnp_OrderInfo,
      vnp_ResponseCode: '00',
      vnp_TransactionStatus: '00',
      vnp_TransactionNo: String(Date.now()),
      vnp_BankCode: 'NCB',
      vnp_PayDate: params.vnp_CreateDate,
    },
    process.env.VNPAY_HASH_SECRET,
  );
  const query = new URLSearchParams(callback).toString();
  const ipn = await fetch(`${BACKEND_URL}/api/payments/vnpay/ipn?${query}`).then((r) => r.json());
  if (ipn.RspCode !== '00') console.error('Fake VNPay: IPN rejected', ipn);
  res.writeHead(302, { Location: `${params.vnp_ReturnUrl}?${query}` });
  res.end();
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  try {
    if (req.method === 'GET' && url.pathname === '/health') return res.end('ok');
    if (req.method === 'GET' && url.pathname === '/vnpay') return await fakeVnpay(req, res, url);

    let raw = '';
    for await (const chunk of req) raw += chunk;
    const body = raw ? JSON.parse(raw) : {};

    if (url.pathname === '/v1/embeddings') {
      const inputs = Array.isArray(body.input) ? body.input : [body.input];
      res.writeHead(200, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ data: inputs.map((text, index) => ({ index, embedding: embedding(text) })) }));
    }
    if (url.pathname === '/v1/chat/completions') {
      const { slow: _slow, ...message } = reply(body);
      if (body.stream) return await streamReply(res, { ...message, slow: _slow });
      res.writeHead(200, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ choices: [{ index: 0, message: { role: 'assistant', ...message } }] }));
    }
    res.writeHead(404).end();
  } catch (error) {
    console.error('Fake LLM error:', error);
    if (!res.headersSent) res.writeHead(500);
    res.end();
  }
});

server.listen(PORT, () => console.log(`Fake LLM and VNPay on http://localhost:${PORT}`));
