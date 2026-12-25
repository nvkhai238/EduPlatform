const { isLlmEnabled } = require('../lib/llm');
const { localDay } = require('../lib/day');
const { prisma } = require('../lib/prisma');
const { mailService } = require('../services/mail.service');
const { rateLimit } = require('./rate-limit.middleware');

const dailyLimit = () => Number(process.env.AI_DAILY_TOKENS || 200000);
// Enough to try the tutor; stops throwaway addresses from getting a full quota each.
const unverifiedLimit = () => Number(process.env.AI_UNVERIFIED_DAILY_TOKENS || 20000);
// Ceiling for everybody together, so mass sign-ups cannot run up the bill.
const siteLimit = () => Number(process.env.AI_SITE_DAILY_TOKENS || 2000000);

// Every call behind this is billed by the LLM or embedding provider: 30 per user per 15 minutes in total.
const aiLimit = rateLimit({ max: 30, key: (req) => req.user.userId });

/** What the user has spent today, and the limit. Days are Vietnamese, so quotas reset at local midnight. */
async function aiUsage(userId) {
  const [usage, user] = await Promise.all([
    prisma.aiUsage.findUnique({ where: { userId_day: { userId, day: localDay() } } }),
    prisma.user.findUnique({ where: { id: userId }, select: { emailVerifiedAt: true } }),
  ]);
  // Without a mail server nobody can verify, so nobody is limited for it.
  const mustVerify = mailService.isEnabled() && !user?.emailVerifiedAt;
  return { used: usage?.tokens || 0, limit: mustVerify ? Math.min(unverifiedLimit(), dailyLimit()) : dailyLimit(), mustVerify };
}

/**
 * Refuses LLM calls once the user has spent the daily token quota. Usage is known only after an
 * answer, so the last one may go slightly over.
 */
async function requireAiQuota(req, res, next) {
  if (!isLlmEnabled()) return next();
  try {
    const { used, limit, mustVerify } = await aiUsage(req.user.userId);
    if (used >= limit) {
      return res.status(429).json(
        mustVerify
          ? { code: 'AI_VERIFY_EMAIL', message: 'Verify your email address to get the full daily AI quota' }
          : { code: 'AI_DAILY_QUOTA', message: 'Daily AI quota reached, it resets at midnight (GMT+7)' },
      );
    }
    const site = await prisma.aiUsage.aggregate({ where: { day: localDay() }, _sum: { tokens: true } });
    if ((site._sum.tokens || 0) < siteLimit()) return next();
    console.warn('Site-wide AI quota reached');
    return res.status(429).json({ code: 'AI_SITE_QUOTA', message: 'The AI is resting for today, it is back at midnight (GMT+7)' });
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
