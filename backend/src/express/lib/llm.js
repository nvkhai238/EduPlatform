// Minimal client for any OpenAI-compatible API (OpenAI, Groq, OpenRouter, Ollama, Gemini's OpenAI endpoint...).
const API_KEY = () => process.env.LLM_API_KEY || process.env.OPENAI_API_KEY;
const BASE_URL = () =>
  (process.env.LLM_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, '');

function isLlmEnabled() {
  return Boolean(API_KEY());
}

function isEmbeddingEnabled() {
  return isLlmEnabled() && process.env.EMBEDDING_MODEL !== 'none';
}

const MODEL = () => process.env.LLM_MODEL || process.env.OPENAI_MODEL || 'gpt-4o-mini';

async function request(path, body, signal) {
  const timeout = AbortSignal.timeout(Number(process.env.LLM_TIMEOUT_MS || 60000));
  const response = await fetch(`${BASE_URL()}${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${API_KEY()}`,
    },
    body: JSON.stringify(body),
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
  });

  if (!response.ok) {
    const text = await response.text().catch(() => '');
    throw new Error(`LLM_HTTP_${response.status}: ${text.slice(0, 300)}`);
  }
  return response;
}

const post = async (path, body, signal) => (await request(path, body, signal)).json();

const chatBody = ({ messages, tools, temperature }) => ({
  model: MODEL(),
  temperature,
  messages,
  ...(tools?.length ? { tools, tool_choice: 'auto' } : {}),
});

/** Returns the assistant message ({ content, tool_calls }). */
async function chatCompletion({ messages, tools, temperature = 0.3, signal }) {
  const data = await post('/chat/completions', chatBody({ messages, tools, temperature }), signal);
  return data.choices?.[0]?.message || { content: '' };
}

/**
 * Folds OpenAI-style stream chunks into one assistant message. Content deltas are passed to
 * onDelta as they arrive; tool call fragments are joined by index.
 */
function createStreamAccumulator(onDelta) {
  const message = { content: '', tool_calls: [] };
  return {
    message,
    push(chunk) {
      const delta = chunk.choices?.[0]?.delta || {};
      if (delta.content) {
        message.content += delta.content;
        onDelta(delta.content);
      }
      for (const part of delta.tool_calls || []) {
        const call = (message.tool_calls[part.index ?? 0] ||= {
          id: '',
          type: 'function',
          function: { name: '', arguments: '' },
        });
        if (part.id) call.id = part.id;
        if (part.function?.name) call.function.name += part.function.name;
        if (part.function?.arguments) call.function.arguments += part.function.arguments;
      }
    },
    result() {
      const calls = message.tool_calls.filter(Boolean);
      return calls.length ? { content: message.content, tool_calls: calls } : { content: message.content };
    },
  };
}

/** Splits a server-sent events buffer into complete "data:" payloads plus the unfinished rest. */
function parseSseLines(buffer) {
  const lines = buffer.split('\n');
  const rest = lines.pop();
  const data = lines
    .map((line) => line.trim())
    .filter((line) => line.startsWith('data:'))
    .map((line) => line.slice(5).trim());
  return { data, rest };
}

/**
 * Streaming chat completion with the same return shape as chatCompletion. If the provider cannot
 * stream and nothing was emitted yet, falls back to one non-streamed call emitted as a single delta.
 */
async function chatCompletionStream({ messages, tools, temperature = 0.3, signal, onDelta }) {
  let emitted = false;
  const acc = createStreamAccumulator((text) => {
    emitted = true;
    onDelta(text);
  });
  try {
    const response = await request(
      '/chat/completions',
      { ...chatBody({ messages, tools, temperature }), stream: true },
      signal,
    );
    const decoder = new TextDecoder();
    let buffer = '';
    for await (const bytes of response.body) {
      const { data, rest } = parseSseLines(buffer + decoder.decode(bytes, { stream: true }));
      buffer = rest;
      for (const payload of data) {
        if (payload === '[DONE]') return acc.result();
        acc.push(JSON.parse(payload));
      }
    }
    return acc.result();
  } catch (error) {
    if (emitted || signal?.aborted) throw error;
    console.warn('LLM streaming failed, retrying without stream:', error.message);
    const reply = await chatCompletion({ messages, tools, temperature, signal });
    if (reply.content) onDelta(reply.content);
    return reply;
  }
}

/** Returns one vector per input text, or null when embeddings are unavailable. */
async function embed(texts) {
  if (!isEmbeddingEnabled() || !texts.length) {
    return null;
  }

  try {
    const data = await post('/embeddings', {
      model: process.env.EMBEDDING_MODEL || 'text-embedding-3-small',
      input: texts,
    });
    return data.data.map((item) => item.embedding);
  } catch (error) {
    console.warn('Embedding request failed, using lexical retrieval:', error.message);
    return null;
  }
}

module.exports = {
  chatCompletion,
  chatCompletionStream,
  createStreamAccumulator,
  parseSseLines,
  embed,
  isLlmEnabled,
  isEmbeddingEnabled,
};
