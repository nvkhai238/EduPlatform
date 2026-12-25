const { Router } = require('express');
const { requireAuth } = require('../middlewares/auth.middleware');
const { asyncHandler, httpError } = require('../middlewares/error.middleware');
const { rateLimit } = require('../middlewares/rate-limit.middleware');
const { validateBody } = require('../middlewares/validation.middleware');
const { certificatesService } = require('../services/certificates.service');
const { communityService } = require('../services/community.service');
const { coursesService } = require('../services/courses.service');
const { notificationsService } = require('../services/notifications.service');
const { announcementSchema, commentSchema, reviewSchema } = require('../validation/schemas');

const communityRouter = Router();

// Each of these writes text that other people see or are notified about.
const postLimit = rateLimit({ max: 20, key: (req) => req.user.userId });

communityRouter.get('/courses/:id/reviews', asyncHandler(async (req, res) => {
  res.json(await communityService.listReviews(req.params.id));
}));

communityRouter.put('/courses/:id/reviews/mine', requireAuth, postLimit, validateBody(reviewSchema), asyncHandler(async (req, res) => {
  res.json(await communityService.saveReview(req.user, req.params.id, req.body));
}));

communityRouter.delete('/reviews/:id', requireAuth, asyncHandler(async (req, res) => {
  await communityService.deleteReview(req.user, req.params.id);
  res.status(204).end();
}));

communityRouter.get('/lessons/:id/comments', requireAuth, asyncHandler(async (req, res) => {
  res.json(await communityService.listComments(req.user, req.params.id));
}));

communityRouter.post('/lessons/:id/comments', requireAuth, postLimit, validateBody(commentSchema), asyncHandler(async (req, res) => {
  res.status(201).json(await communityService.addComment(req.user, req.params.id, req.body));
}));

communityRouter.delete('/comments/:id', requireAuth, asyncHandler(async (req, res) => {
  await communityService.deleteComment(req.user, req.params.id);
  res.status(204).end();
}));

communityRouter.get('/courses/:id/announcements', requireAuth, asyncHandler(async (req, res) => {
  res.json(await communityService.listAnnouncements(req.user, req.params.id));
}));

communityRouter.post('/courses/:id/announcements', requireAuth, postLimit, validateBody(announcementSchema), asyncHandler(async (req, res) => {
  const { userId, role } = req.user;
  if (!(await coursesService.canManageCourse(userId, role, req.params.id))) throw httpError(404, 'Course not found');
  res.status(201).json(await communityService.announce(req.user, req.params.id, req.body));
}));

communityRouter.delete('/announcements/:id', requireAuth, asyncHandler(async (req, res) => {
  await communityService.deleteAnnouncement(req.user, req.params.id);
  res.status(204).end();
}));

communityRouter.get('/notifications', requireAuth, asyncHandler(async (req, res) => {
  res.json(await notificationsService.list(req.user.userId));
}));

communityRouter.post('/notifications/read', requireAuth, asyncHandler(async (req, res) => {
  await notificationsService.markAllRead(req.user.userId);
  res.status(204).end();
}));

communityRouter.get('/certificates', requireAuth, asyncHandler(async (req, res) => {
  res.json(await certificatesService.listMine(req.user.userId));
}));

communityRouter.get('/certificates/:code', asyncHandler(async (req, res) => {
  const certificate = await certificatesService.verify(req.params.code);
  if (!certificate) throw httpError(404, 'Certificate not found');
  res.json(certificate);
}));

module.exports = { communityRouter };
