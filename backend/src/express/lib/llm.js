const { providers, providerStatus, providerError, withFallback } = require('./llm-routing');
const { responsesBody, responsesMessage } = require('./llm-responses');
// Minimal client for any OpenAI-compatible API (OpenAI, Groq, OpenRouter, Ollama, Gemini's OpenAI endpoint...).
const API_KEY = () => process.env.LLM_API_KEY || process.env.OPENAI_API_KEY;
const BASE_URL = () =>
  (process.env.LLM_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, '');
// Some chat providers (DeepSeek, Groq) have no embeddings API, so embeddings may use another provider.
const EMBEDDING_KEY = () => process.env.EMBEDDING_API_KEY || API_KEY();
const EMBEDDING_URL = () => (process.env.EMBEDDING_BASE_URL || BASE_URL()).replace(/\/$/, '');

function isLlmEnabled() {
  return providers().length > 0;
}

function isEmbeddingEnabled() {
  return Boolean(EMBEDDING_KEY()) && process.env.EMBEDDING_MODEL !== 'none';
}

async function request(path, body, signal, { url = BASE_URL(), key = API_KEY(), timeoutMs = Number(process.env.LLM_TIMEOUT_MS || 60000) } = {}) {
  const timeout = AbortSignal.timeout(timeoutMs);
  const response = await fetch(`${url}${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${key}`,
    },
    body: JSON.stringify(body),
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
  });

  if (!response.ok) {
    const text = await response.text().catch(() => '');
    throw providerError(response.status, text);
  }
  return response;
}

const post = async (path, body, signal, target) => (await request(path, body, signal, target)).json();

// DeepSeek rejects tool calls made by another provider unless they carry reasoning_content.
const historyFor = (url, messages) =>
  url.includes('api.deepseek.com') ? messages.map((m) => (m.tool_calls ? { reasoning_content: '', ...m } : m)) : messages;

const chatBody = ({ url, model, messages, tools, temperature }) => ({
  model,
  temperature,
  messages: historyFor(url, messages),
  ...(tools?.length ? { tools, tool_choice: 'auto' } : {}),
});

/** Rough count (3 characters per token) for calls whose usage the provider did not report. */
const estimateTokens = (...parts) => Math.ceil(JSON.stringify(parts).length / 3);

/** Returns the assistant message ({ content, tool_calls }); onUsage gets the tokens spent. */
function chatCompletion(args) {
  return withFallback(provider => complete(provider, args), args.signal);
}

async function complete(provider, { messages, tools, temperature = 0.3, signal, timeoutMs, onUsage = () => {} }) {
  const responses = provider.id === 'kimi';
  const args = { url: provider.url, model: provider.model, messages, tools, temperature };
  const data = await post(responses ? '/responses' : '/chat/completions',
    responses ? responsesBody(args) : chatBody(args), signal, { ...provider, timeoutMs }).catch((error) => {
    // A stopped request never reports usage but may still be billed, so charge the prompt.
    if (signal?.aborted) onUsage(estimateTokens(messages, tools));
    throw error;
  });
  if (data.error) throw providerError(502, JSON.stringify(data.error));
  const message = responses ? responsesMessage(data) : data.choices?.[0]?.message;
  if (!message?.content && !message?.tool_calls?.length) throw providerError(502, '');
  onUsage(data.usage?.total_tokens || estimateTokens(messages, tools, message));
  return message;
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
function chatCompletionStream(args) {
  let emitted = false;
  const onDelta = text => {
    emitted = true;
    args.onDelta(text);
  };
  return withFallback(async provider => {
    if (provider.id !== 'kimi') {
      try {
        return await stream(provider, { ...args, onDelta });
      } catch (error) {
        if (emitted || args.signal?.aborted || error.state || error.cause?.code || error.name === 'TimeoutError') throw error;
        // Some gateways reject stream_options or only support JSON.
      }
    }
    const reply = await complete(provider, args);
    if (reply.content) onDelta(reply.content);
    return reply;
  }, args.signal, () => emitted);
}

async function stream(provider, { messages, tools, temperature = 0.3, signal, timeoutMs, onDelta, onUsage = () => {} }) {
  let accepted = false;
  let tokens = 0;
  const acc = createStreamAccumulator(onDelta);
  function result() {
    const message = acc.result();
    if (!message.content && !message.tool_calls) throw new Error('LLM_EMPTY_STREAM');
    return message;
  }
  try {
    const response = await request(
      '/chat/completions',
      { ...chatBody({ url: provider.url, model: provider.model, messages, tools, temperature }), stream: true, stream_options: { include_usage: true } },
      signal,
      { ...provider, timeoutMs },
    );
    accepted = true;
    const decoder = new TextDecoder();
    let buffer = '';
    for await (const bytes of response.body) {
      const { data, rest } = parseSseLines(buffer + decoder.decode(bytes, { stream: true }));
      buffer = rest;
      for (const payload of data) {
        if (payload === '[DONE]') return result();
        const chunk = JSON.parse(payload);
        if (chunk.error) throw providerError(chunk.error.status || 502, JSON.stringify(chunk.error));
        tokens = chunk.usage?.total_tokens || tokens;
        acc.push(chunk);
      }
    }
    return result();
  } finally {
    // A stopped answer never reports usage but is still billed, so estimate it.
    if (accepted && (tokens || acc.message.content || acc.message.tool_calls.length || signal?.aborted)) onUsage(tokens || estimateTokens(messages, tools, acc.message));
  }
}

/** Returns one vector per input text, or null when embeddings are unavailable. */
async function embed(texts) {
  if (!isEmbeddingEnabled() || !texts.length) {
    return null;
  }

  try {
    const data = await post(
      '/embeddings',
      {
        model: process.env.EMBEDDING_MODEL || 'text-embedding-3-small',
        input: texts,
        // The knowledge_chunks vector column is vector(1536).
        dimensions: 1536,
      },
      undefined,
      { url: EMBEDDING_URL(), key: EMBEDDING_KEY() },
    );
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
  providerStatus,
  isEmbeddingEnabled,
};
