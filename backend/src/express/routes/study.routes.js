const { Router } = require('express');
const { requireAuth } = require('../middlewares/auth.middleware');
const { aiLimit, requireAiQuota } = require('../middlewares/ai-quota.middleware');
const { asyncHandler } = require('../middlewares/error.middleware');
const { validateBody } = require('../middlewares/validation.middleware');
const { coursesService } = require('../services/courses.service');
const { studyService } = require('../services/study.service');
const { cardReviewSchema, flashcardSchema, noteSchema } = require('../validation/schemas');

const studyRouter = Router();

studyRouter.get('/notes', requireAuth, asyncHandler(async (req, res) => {
  res.json(await studyService.listNotes(req.user.userId));
}));

studyRouter.get('/lessons/:id/note', requireAuth, asyncHandler(async (req, res) => {
  res.json(await studyService.getNote(req.user.userId, req.params.id));
}));

studyRouter.put('/lessons/:id/note', requireAuth, validateBody(noteSchema), asyncHandler(async (req, res) => {
  res.json(await studyService.saveNote(req.user, req.params.id, req.body.content));
}));

studyRouter.get('/flashcards', requireAuth, asyncHandler(async (req, res) => {
  res.json(await studyService.listCards(req.user.userId));
}));

studyRouter.post('/flashcards', requireAuth, validateBody(flashcardSchema), asyncHandler(async (req, res) => {
  res.status(201).json(await studyService.createCard(req.user, req.body));
}));

studyRouter.delete('/flashcards/:id', requireAuth, asyncHandler(async (req, res) => {
  await studyService.deleteCard(req.user.userId, req.params.id);
  res.status(204).end();
}));

studyRouter.post('/flashcards/:id/review', requireAuth, validateBody(cardReviewSchema), asyncHandler(async (req, res) => {
  res.json(await studyService.reviewCard(req.user.userId, req.params.id, req.body.grade));
}));

studyRouter.post('/lessons/:id/flashcards/draft', requireAuth, aiLimit, requireAiQuota, asyncHandler(async (req, res) => {
  res.status(201).json(await studyService.draftCards(req.user, req.params.id));
}));

studyRouter.get('/saved-courses', requireAuth, asyncHandler(async (req, res) => {
  res.json(await coursesService.listSaved(req.user.userId));
}));

studyRouter.put('/saved-courses/:courseId', requireAuth, asyncHandler(async (req, res) => {
  await coursesService.saveCourse(req.user.userId, req.params.courseId);
  res.status(204).end();
}));

studyRouter.delete('/saved-courses/:courseId', requireAuth, asyncHandler(async (req, res) => {
  await coursesService.unsaveCourse(req.user.userId, req.params.courseId);
  res.status(204).end();
}));

module.exports = { studyRouter };
