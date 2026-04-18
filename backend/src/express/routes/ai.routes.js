const { Router } = require('express');
const { requireAuth } = require('../middlewares/auth.middleware');
const { validateBody } = require('../middlewares/validation.middleware');
const { aiService } = require('../services/ai.service');
const {
  aiChatSchema,
  aiRecommendSchema,
  aiSearchSchema,
  aiSummarySchema,
} = require('../validation/schemas');

const aiRouter = Router();

aiRouter.use(requireAuth);

aiRouter.get('/history', async (req, res, next) => {
  try {
    const rawLimit = Number(req.query.limit || 20);
    const limit = Number.isFinite(rawLimit)
      ? Math.min(Math.max(rawLimit, 1), 100)
      : 20;

    const response = await aiService.getChatHistory(req.user.userId, limit);
    return res.json(response);
  } catch (error) {
    return next(error);
  }
});

aiRouter.post('/chat', validateBody(aiChatSchema), async (req, res, next) => {
  try {
    const { message } = req.body;
    const response = await aiService.chat(req.user.userId, message);
    return res.json(response);
  } catch (error) {
    return next(error);
  }
});

aiRouter.post(
  '/recommend',
  validateBody(aiRecommendSchema),
  async (req, res, next) => {
    try {
      const userId = req.body.userId || req.user.userId;
      const limit = req.body.limit || 6;
      const response = await aiService.recommendCourses(userId, limit);
      return res.json(response);
    } catch (error) {
      return next(error);
    }
  },
);

aiRouter.post(
  '/search',
  validateBody(aiSearchSchema),
  async (req, res, next) => {
    try {
      const { query, limit } = req.body;
      const response = await aiService.semanticSearch(
        req.user.userId,
        query,
        limit || 8,
      );
      return res.json(response);
    } catch (error) {
      return next(error);
    }
  },
);

aiRouter.post(
  '/summarize',
  validateBody(aiSummarySchema),
  async (req, res, next) => {
    try {
      const response = await aiService.summarizeCourse(
        req.user.userId,
        req.body.courseId,
      );
      return res.json(response);
    } catch (error) {
      if (error instanceof Error && error.message === 'COURSE_NOT_FOUND') {
        return res.status(404).json({ message: 'Course not found' });
      }
      return next(error);
    }
  },
);

aiRouter.get('/learning-path', async (req, res, next) => {
  try {
    const userId = (req.query.userId || req.user.userId).toString();
    const response = await aiService.personalizedLearningPath(userId);
    return res.json(response);
  } catch (error) {
    return next(error);
  }
});

module.exports = { aiRouter };
