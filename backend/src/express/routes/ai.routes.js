const { providerStatus } = require('../lib/llm');
const { Router } = require('express');
const { UserRole } = require('@prisma/client');
const { requireAuth, requireRoles } = require('../middlewares/auth.middleware');
const { aiLimit, aiUsage, requireAiQuota } = require('../middlewares/ai-quota.middleware');
const { asyncHandler } = require('../middlewares/error.middleware');
const { validateBody } = require('../middlewares/validation.middleware');
const { aiService } = require('../services/ai.service');
const { knowledgeService } = require('../services/knowledge.service');
const {
  aiChatSchema,
  conversationSchema,
  aiRecommendSchema,
  aiSearchSchema,
  aiLearningPathSchema,
} = require('../validation/schemas');

const aiRouter = Router();

aiRouter.use(requireAuth);

aiRouter.get('/status', (_req, res) => res.json(aiService.status()));

aiRouter.get('/usage', asyncHandler(async (req, res) => {
  res.json(await aiUsage(req.user.userId));
}));

aiRouter.get('/conversations', async (req, res, next) => {
  try {
    const lessonId = typeof req.query.lessonId === 'string' ? req.query.lessonId : undefined;
    return res.json(await aiService.listConversations(req.user.userId, { lessonId }));
  } catch (error) {
    return next(error);
  }
});

aiRouter.post('/conversations', validateBody(conversationSchema.partial()), async (req, res, next) => {
  try {
    return res.status(201).json(await aiService.createConversation(req.user.userId, req.body));
  } catch (error) {
    return next(error);
  }
});

aiRouter.patch('/conversations/:id', validateBody(conversationSchema), async (req, res, next) => {
  try {
    return res.json(await aiService.renameConversation(req.user.userId, req.params.id, req.body.title));
  } catch (error) {
    return next(error);
  }
});

aiRouter.delete('/conversations/:id', async (req, res, next) => {
  try {
    await aiService.deleteConversation(req.user.userId, req.params.id);
    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
});

aiRouter.get('/conversations/:id/messages', async (req, res, next) => {
  try {
    const limit = Math.min(Math.max(Number(req.query.limit) || 100, 1), 200);
    return res.json(await aiService.getMessages(req.user.userId, req.params.id, limit));
  } catch (error) {
    return next(error);
  }
});

aiRouter.post('/chat', aiLimit, requireAiQuota, validateBody(aiChatSchema), async (req, res, next) => {
  try {
    return res.json(await aiService.chat(req.user, req.body));
  } catch (error) {
    return next(error);
  }
});

// Server-sent events: conversation, tool, delta (many), done, or error. See SPEC.md 7.9.
aiRouter.post('/chat/stream', aiLimit, requireAiQuota, validateBody(aiChatSchema), async (req, res) => {
  const controller = new AbortController();
  // res "close" before the response finished means the client went away (Stop button, closed tab).
  res.on('close', () => {
    if (!res.writableFinished) controller.abort();
  });

  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });
  res.flushHeaders();
  const emit = (event, data) => res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  const ping = setInterval(() => res.write(': ping\n\n'), 15000);

  try {
    await aiService.chatStream(req.user, req.body, { emit, signal: controller.signal });
  } catch (error) {
    if (!controller.signal.aborted) {
      const known = error?.status >= 400 && error.status < 500;
      if (!known) console.error('AI stream failed:', error);
      emit('error', { message: known ? error.message : 'The tutor could not answer. Please try again.', status: error?.status || 500 });
    }
  } finally {
    clearInterval(ping);
    res.end();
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

aiRouter.post('/search', aiLimit, validateBody(aiSearchSchema), async (req, res, next) => {
  try {
    const { query, courseId } = req.body;
    return res.json({ query, results: await aiService.search(req.user, query, courseId) });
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
    return res.json({ ...(await knowledgeService.stats()), ...aiService.status(), providers: providerStatus() });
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
