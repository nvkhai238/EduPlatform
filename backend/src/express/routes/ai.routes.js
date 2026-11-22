const { Router } = require('express');
const { UserRole } = require('@prisma/client');
const { requireAuth, requireRoles } = require('../middlewares/auth.middleware');
const { validateBody } = require('../middlewares/validation.middleware');
const { aiService } = require('../services/ai.service');
const { knowledgeService } = require('../services/knowledge.service');
const {
  aiChatSchema,
  aiRecommendSchema,
  aiSearchSchema,
  aiLearningPathSchema,
} = require('../validation/schemas');

const aiRouter = Router();

aiRouter.use(requireAuth);

aiRouter.get('/status', (_req, res) => res.json(aiService.status()));

aiRouter.get('/history', async (req, res, next) => {
  try {
    const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 200);
    return res.json(await aiService.getHistory(req.user.userId, limit));
  } catch (error) {
    return next(error);
  }
});

aiRouter.delete('/history', async (req, res, next) => {
  try {
    await aiService.clearHistory(req.user.userId);
    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
});

aiRouter.post('/chat', validateBody(aiChatSchema), async (req, res, next) => {
  try {
    const { message, courseId } = req.body;
    return res.json(await aiService.chat(req.user, message, { courseId }));
  } catch (error) {
    return next(error);
  }
});

aiRouter.post('/recommend', validateBody(aiRecommendSchema), async (req, res, next) => {
  try {
    return res.json(await aiService.recommend(req.user.userId, req.body));
  } catch (error) {
    return next(error);
  }
});

aiRouter.post('/learning-path', validateBody(aiLearningPathSchema), async (req, res, next) => {
  try {
    return res.json(await aiService.learningPath(req.user.userId, req.body));
  } catch (error) {
    return next(error);
  }
});

aiRouter.post('/search', validateBody(aiSearchSchema), async (req, res, next) => {
  try {
    const { query, courseId } = req.body;
    return res.json({ query, results: await aiService.search(query, courseId) });
  } catch (error) {
    return next(error);
  }
});

aiRouter.get(
  '/insights',
  requireRoles(UserRole.TEACHER, UserRole.ADMIN),
  async (req, res, next) => {
    try {
      return res.json({ courses: await aiService.classInsights(req.user, {}) });
    } catch (error) {
      return next(error);
    }
  },
);

aiRouter.get('/knowledge', requireRoles(UserRole.ADMIN), async (_req, res, next) => {
  try {
    return res.json({ ...(await knowledgeService.stats()), ...aiService.status() });
  } catch (error) {
    return next(error);
  }
});

aiRouter.post('/knowledge/reindex', requireRoles(UserRole.ADMIN), async (_req, res, next) => {
  try {
    return res.json(await knowledgeService.reindexAll());
  } catch (error) {
    return next(error);
  }
});

module.exports = { aiRouter };
