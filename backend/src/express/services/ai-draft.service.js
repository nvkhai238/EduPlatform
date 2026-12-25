const { chatCompletion, isLlmEnabled } = require('../lib/llm');
const { recordAiTokens } = require('../middlewares/ai-quota.middleware');

/** Asks the LLM for strict JSON; null when it is unavailable or returns something unusable. */
async function draftJson({ userId, schema, system, user }) {
  if (!isLlmEnabled()) return null;
  try {
    const reply = await chatCompletion({
      temperature: 0.2,
      onUsage: (tokens) => recordAiTokens(userId, tokens),
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
    });
    const json = String(reply.content || '').replace(/^```(json)?|```$/g, '').trim();
    return schema.parse(JSON.parse(json));
  } catch (error) {
    console.warn('LLM draft failed, using offline draft:', error.message);
    return null;
  }
}

module.exports = { draftJson };
