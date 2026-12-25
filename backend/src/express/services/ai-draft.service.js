const { chatCompletion, isLlmEnabled } = require('../lib/llm');
const { recordAiTokens } = require('../middlewares/ai-quota.middleware');
const { httpError } = require('../middlewares/error.middleware');

/** One prompt, one text answer, charged to the user. Null when the LLM is off or fails. */
async function draftText({ userId, system, user, temperature = 0.2, timeoutMs }) {
  if (!isLlmEnabled()) return null;
  try {
    const reply = await chatCompletion({
      temperature,
      timeoutMs,
      onUsage: (tokens) => recordAiTokens(userId, tokens),
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
    });
    return String(reply.content || '').trim() || null;
  } catch (error) {
    console.warn('LLM draft failed:', error.message);
    return null;
  }
}

/** Asks for strict JSON, once more if the first answer does not fit the schema. Null when unavailable. */
async function draftJson({ schema, ...prompt }) {
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    const text = await draftText(prompt);
    if (!text) return null;
    try {
      return schema.parse(JSON.parse(text.replace(/^```(json)?|```$/g, '').trim()));
    } catch (error) {
      console.warn(`LLM returned unusable JSON (attempt ${attempt}):`, error.message.slice(0, 300));
    }
  }
  return null;
}

const aiUnavailable = () => httpError(503, 'The AI is not available right now, please try again');

module.exports = { draftText, draftJson, aiUnavailable };
