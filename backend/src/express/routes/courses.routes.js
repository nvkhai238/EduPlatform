const { Router } = require('express');
const { UserRole } = require('@prisma/client');
const { requireAuth, requireRoles } = require('../middlewares/auth.middleware');
const { validateBody } = require('../middlewares/validation.middleware');
const { coursesService } = require('../services/courses.service');
const {
  createCourseSchema,
  updateCourseSchema,
} = require('../validation/schemas');

const coursesRouter = Router();

coursesRouter.get('/', async (_req, res, next) => {
  try {
    const courses = await coursesService.listCourses();
    return res.json(courses);
  } catch (error) {
    return next(error);
  }
});

coursesRouter.get('/teacher/me', requireAuth, async (req, res, next) => {
  try {
    const courses = await coursesService.listCoursesForTeacher(req.user.userId);
    return res.json(courses);
  } catch (error) {
    return next(error);
  }
});

coursesRouter.get('/:id', async (req, res, next) => {
  try {
    const course = await coursesService.findCourseById(req.params.id);
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    return res.json(course);
  } catch (error) {
    return next(error);
  }
});

coursesRouter.post(
  '/',
  requireAuth,
  requireRoles(UserRole.TEACHER, UserRole.ADMIN),
  validateBody(createCourseSchema),
  async (req, res, next) => {
    try {
      const created = await coursesService.createCourse({
        ...req.body,
        teacherId: req.user.userId,
      });
      return res.status(201).json(created);
    } catch (error) {
      return next(error);
    }
  },
);

coursesRouter.patch(
  '/:id',
  requireAuth,
  requireRoles(UserRole.TEACHER, UserRole.ADMIN),
  validateBody(updateCourseSchema),
  async (req, res, next) => {
    try {
      const canManage = await coursesService.canManageCourse(
        req.user.userId,
        req.user.role,
        req.params.id,
      );

      if (!canManage) {
        return res.status(403).json({ message: 'Forbidden' });
      }

      const updated = await coursesService.updateCourse(
        req.params.id,
        req.body,
      );
      return res.json(updated);
    } catch (error) {
      return next(error);
    }
  },
);

coursesRouter.delete(
  '/:id',
  requireAuth,
  requireRoles(UserRole.TEACHER, UserRole.ADMIN),
  async (req, res, next) => {
    try {
      const canManage = await coursesService.canManageCourse(
        req.user.userId,
        req.user.role,
        req.params.id,
      );

      if (!canManage) {
        return res.status(403).json({ message: 'Forbidden' });
      }

      await coursesService.deleteCourse(req.params.id);
      return res.status(204).send();
    } catch (error) {
      return next(error);
    }
  },
);

module.exports = { coursesRouter };
