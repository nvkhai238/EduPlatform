const { isLlmEnabled } = require('../lib/llm');
const { prisma } = require('../lib/prisma');

const dailyLimit = () => Number(process.env.AI_DAILY_TOKENS || 200000);

/** Calendar day in Vietnam (GMT+7), so quotas reset at local midnight. */
const today = () => new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10);

/**
 * Refuses LLM calls once the user has spent the daily token quota. Usage is known only after an
 * answer, so the last one may go slightly over.
 */
async function requireAiQuota(req, res, next) {
  if (!isLlmEnabled()) return next();
  try {
    const { userId } = req.user;
    const usage = await prisma.aiUsage.findUnique({ where: { userId_day: { userId, day: today() } } });
    if ((usage?.tokens || 0) < dailyLimit()) return next();
    return res.status(429).json({ code: 'AI_DAILY_QUOTA', message: 'Daily AI quota reached, it resets at midnight (GMT+7)' });
  } catch (error) {
    return next(error);
  }
}

/** Adds spent tokens to today's total. A failure is logged only: the answer is already paid for. */
async function recordAiTokens(userId, tokens) {
  const day = today();
  try {
    await prisma.aiUsage.upsert({
      where: { userId_day: { userId, day } },
      create: { userId, day, tokens },
      update: { tokens: { increment: tokens } },
    });
  } catch (error) {
    console.error('Recording AI usage failed:', error.message);
  }
}

module.exports = { requireAiQuota, recordAiTokens };
