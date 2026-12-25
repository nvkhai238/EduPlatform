const { isLlmEnabled } = require('../lib/llm');
const { localDay } = require('../lib/day');
const { prisma } = require('../lib/prisma');
const { rateLimit } = require('./rate-limit.middleware');

const dailyLimit = () => Number(process.env.AI_DAILY_TOKENS || 200000);

// Every call behind this is billed by the LLM or embedding provider: 30 per user per 15 minutes in total.
const aiLimit = rateLimit({ max: 30, key: (req) => req.user.userId });

/** What the user has spent today, and the limit. Days are Vietnamese, so quotas reset at local midnight. */
async function aiUsage(userId) {
  const usage = await prisma.aiUsage.findUnique({ where: { userId_day: { userId, day: localDay() } } });
  return { used: usage?.tokens || 0, limit: dailyLimit() };
}

/**
 * Refuses LLM calls once the user has spent the daily token quota. Usage is known only after an
 * answer, so the last one may go slightly over.
 */
async function requireAiQuota(req, res, next) {
  if (!isLlmEnabled()) return next();
  try {
    const { used, limit } = await aiUsage(req.user.userId);
    if (used < limit) return next();
    return res.status(429).json({ code: 'AI_DAILY_QUOTA', message: 'Daily AI quota reached, it resets at midnight (GMT+7)' });
  } catch (error) {
    return next(error);
  }
}

/** Adds spent tokens to today's total. A failure is logged only: the answer is already paid for. */
async function recordAiTokens(userId, tokens) {
  const day = localDay();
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

module.exports = { aiLimit, aiUsage, requireAiQuota, recordAiTokens };
