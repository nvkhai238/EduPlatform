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

async function post(path, body) {
  const response = await fetch(`${BASE_URL()}${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${API_KEY()}`,
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(Number(process.env.LLM_TIMEOUT_MS || 60000)),
  });

  if (!response.ok) {
    const text = await response.text().catch(() => '');
    throw new Error(`LLM_HTTP_${response.status}: ${text.slice(0, 300)}`);
  }

  return response.json();
}

/** Returns the assistant message ({ content, tool_calls }). */
async function chatCompletion({ messages, tools, temperature = 0.3 }) {
  const data = await post('/chat/completions', {
    model: process.env.LLM_MODEL || process.env.OPENAI_MODEL || 'gpt-4o-mini',
    temperature,
    messages,
    ...(tools?.length ? { tools, tool_choice: 'auto' } : {}),
  });
  return data.choices?.[0]?.message || { content: '' };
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

module.exports = { chatCompletion, embed, isLlmEnabled, isEmbeddingEnabled };
