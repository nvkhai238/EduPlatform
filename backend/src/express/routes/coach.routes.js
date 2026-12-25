// AI practice features: practice from mistakes, mock interviews, graded assignments, course from a document.
const { Router } = require('express');
const { UserRole } = require('@prisma/client');
const { requireAuth, requireRoles } = require('../middlewares/auth.middleware');
const { aiLimit, requireAiQuota } = require('../middlewares/ai-quota.middleware');
const { asyncHandler } = require('../middlewares/error.middleware');
const { validateBody } = require('../middlewares/validation.middleware');
const { aiCourseService } = require('../services/ai-course.service');
const { assignmentsService } = require('../services/assignments.service');
const { interviewService } = require('../services/interview.service');
const { practiceService } = require('../services/practice.service');
const {
  assignmentSchema,
  documentSchema,
  gradeSchema,
  interviewAnswerSchema,
  interviewSchema,
  practiceSchema,
  quizAttemptSchema,
  submissionSchema,
} = require('../validation/schemas');

const coachRouter = Router();
const useAi = [requireAuth, aiLimit, requireAiQuota];
const staffOnly = [requireAuth, requireRoles(UserRole.TEACHER, UserRole.ADMIN)];
const staffAi = [...staffOnly, aiLimit, requireAiQuota];

coachRouter.get('/practice', requireAuth, asyncHandler(async (req, res) => {
  res.json(await practiceService.overview(req.user.userId));
}));

coachRouter.post('/practice', ...useAi, validateBody(practiceSchema), asyncHandler(async (req, res) => {
  res.status(201).json(await practiceService.create(req.user, req.body));
}));

coachRouter.post('/practice/:id/submit', requireAuth, validateBody(quizAttemptSchema), asyncHandler(async (req, res) => {
  res.json(await practiceService.submit(req.user.userId, req.params.id, req.body.answers));
}));

coachRouter.get('/interviews', requireAuth, asyncHandler(async (req, res) => {
  res.json(await interviewService.list(req.user.userId));
}));

coachRouter.post('/interviews', ...useAi, validateBody(interviewSchema), asyncHandler(async (req, res) => {
  res.status(201).json(await interviewService.start(req.user.userId, req.body));
}));

coachRouter.get('/interviews/:id', requireAuth, asyncHandler(async (req, res) => {
  res.json(await interviewService.get(req.user.userId, req.params.id));
}));

coachRouter.post('/interviews/:id/answers', ...useAi, validateBody(interviewAnswerSchema), asyncHandler(async (req, res) => {
  res.json(await interviewService.answer(req.user, req.params.id, req.body));
}));

coachRouter.post('/interviews/:id/finish', ...useAi, asyncHandler(async (req, res) => {
  res.json(await interviewService.finish(req.user, req.params.id));
}));

coachRouter.delete('/interviews/:id', requireAuth, asyncHandler(async (req, res) => {
  await interviewService.remove(req.user.userId, req.params.id);
  res.status(204).end();
}));

coachRouter.get('/lessons/:id/assignment', requireAuth, asyncHandler(async (req, res) => {
  res.json(await assignmentsService.get(req.user, req.params.id));
}));

coachRouter.put('/lessons/:id/assignment', ...staffOnly, validateBody(assignmentSchema), asyncHandler(async (req, res) => {
  res.json(await assignmentsService.save(req.user, req.params.id, req.body));
}));

coachRouter.post('/lessons/:id/submissions', ...useAi, validateBody(submissionSchema), asyncHandler(async (req, res) => {
  res.status(201).json(await assignmentsService.submit(req.user, req.params.id, req.body.content));
}));

coachRouter.get('/submissions', ...staffOnly, asyncHandler(async (req, res) => {
  res.json(await assignmentsService.listForTeacher(req.user));
}));

coachRouter.patch('/submissions/:id', ...staffOnly, validateBody(gradeSchema), asyncHandler(async (req, res) => {
  res.json(await assignmentsService.gradeByTeacher(req.user, req.params.id, req.body));
}));

// The browser calls these one by one: outline first, then each lesson and quiz, so progress is visible.
coachRouter.post('/ai/courses', ...staffAi, validateBody(documentSchema), asyncHandler(async (req, res) => {
  res.status(201).json(await aiCourseService.outline(req.user, req.body.text));
}));

coachRouter.post('/lessons/:id/rewrite', ...staffAi, asyncHandler(async (req, res) => {
  res.json(await aiCourseService.writeLesson(req.user, req.params.id));
}));

coachRouter.post('/sections/:id/quiz', ...staffAi, asyncHandler(async (req, res) => {
  res.status(201).json(await aiCourseService.writeQuiz(req.user, req.params.id));
}));

module.exports = { coachRouter };
