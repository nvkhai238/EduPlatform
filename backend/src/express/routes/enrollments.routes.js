const { Router } = require('express');
const { requireAuth } = require('../middlewares/auth.middleware');
const { validateBody } = require('../middlewares/validation.middleware');
const { enrollmentsService } = require('../services/enrollments.service');
const { enrollSchema } = require('../validation/schemas');

const enrollmentsRouter = Router();

enrollmentsRouter.use(requireAuth);

enrollmentsRouter.post(
  '/',
  validateBody(enrollSchema),
  async (req, res, next) => {
    try {
      const { courseId } = req.body;
      const enrollment = await enrollmentsService.enroll(
        req.user.userId,
        courseId,
      );
      return res.status(201).json(enrollment);
    } catch (error) {
      if (error instanceof Error && error.message === 'ALREADY_ENROLLED') {
        return res.status(409).json({ message: 'Already enrolled' });
      }
      if (error instanceof Error && error.message === 'PAYMENT_REQUIRED') {
        return res.status(402).json({ message: 'This course must be purchased first' });
      }
      if (error instanceof Error && error.message === 'COURSE_NOT_FOUND') {
        return res.status(404).json({ message: 'Course not found' });
      }
      return next(error);
    }
  },
);

enrollmentsRouter.get('/my', async (req, res, next) => {
  try {
    const enrollments = await enrollmentsService.listMyEnrollments(
      req.user.userId,
    );
    return res.json(enrollments);
  } catch (error) {
    return next(error);
  }
});

enrollmentsRouter.delete('/:courseId', async (req, res, next) => {
  try {
    await enrollmentsService.dropCourse(req.user.userId, req.params.courseId);
    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
});

module.exports = { enrollmentsRouter };
