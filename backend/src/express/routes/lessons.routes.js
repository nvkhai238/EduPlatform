// Learner-facing lesson endpoints (video links, quizzes). Mounted before the staff-only curriculum
// router, which guards every other /lessons route.
const jwt = require('jsonwebtoken');
const { Router } = require('express');
const { optionalAuth, requireAuth } = require('../middlewares/auth.middleware');
const { aiLimit, requireAiQuota } = require('../middlewares/ai-quota.middleware');
const { validateBody } = require('../middlewares/validation.middleware');
const { lessonAccess } = require('../lib/access');
const { quizService } = require('../services/quiz.service');
const { quizSchema, quizAttemptSchema } = require('../validation/schemas');

const STREAM_PREFIX = '/api/videos/stream/';
// Long enough to watch and seek through a long video: every seek is a new Range request on the same URL.
const VIDEO_TOKEN_TTL = '4h';

const lessonsRouter = Router();

lessonsRouter.get('/lessons/:id/video-url', optionalAuth, async (req, res, next) => {
  try {
    const access = await lessonAccess(req.user, req.params.id);
    if (!access || !access.lesson.videoUrl) return res.status(404).json({ message: 'Video not found' });
    if (!access.allowed) return res.status(403).json({ message: 'Enroll in this course to watch' });

    const { videoUrl } = access.lesson;
    if (!videoUrl.startsWith(STREAM_PREFIX)) return res.json({ url: videoUrl });

    const file = videoUrl.slice(STREAM_PREFIX.length);
    const token = jwt.sign({ file, scope: 'video' }, process.env.JWT_SECRET, {
      subject: req.user?.userId || 'guest',
      expiresIn: VIDEO_TOKEN_TTL,
    });
    return res.json({ url: `${videoUrl}?token=${encodeURIComponent(token)}` });
  } catch (error) {
    return next(error);
  }
});

lessonsRouter.get('/lessons/:id/quiz', optionalAuth, async (req, res, next) => {
  try {
    return res.json(await quizService.getQuiz(req.user, req.params.id));
  } catch (error) {
    return next(error);
  }
});

lessonsRouter.put('/lessons/:id/quiz', requireAuth, validateBody(quizSchema), async (req, res, next) => {
  try {
    return res.json(await quizService.replaceQuiz(req.user, req.params.id, req.body.questions));
  } catch (error) {
    return next(error);
  }
});

lessonsRouter.post('/lessons/:id/quiz/draft', requireAuth, aiLimit, requireAiQuota, async (req, res, next) => {
  try {
    return res.json(await quizService.draft(req.user, req.params.id));
  } catch (error) {
    return next(error);
  }
});

lessonsRouter.post(
  '/lessons/:id/quiz/attempts',
  requireAuth,
  validateBody(quizAttemptSchema),
  async (req, res, next) => {
    try {
      return res.status(201).json(await quizService.submit(req.user, req.params.id, req.body.answers));
    } catch (error) {
      return next(error);
    }
  },
);

/** Checks a signed video link; used by the stream route. */
function verifyVideoToken(token, file) {
  try {
    const payload = jwt.verify(String(token || ''), process.env.JWT_SECRET);
    return payload.scope === 'video' && payload.file === file;
  } catch {
    return false;
  }
}

module.exports = { lessonsRouter, verifyVideoToken };
