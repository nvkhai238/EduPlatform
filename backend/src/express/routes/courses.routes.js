const { Router } = require('express');
const { CourseLevel, UserRole } = require('@prisma/client');
const {
  optionalAuth,
  requireAuth,
  requireRoles,
} = require('../middlewares/auth.middleware');
const { validateBody } = require('../middlewares/validation.middleware');
const { coursesService } = require('../services/courses.service');
const { progressService } = require('../services/progress.service');
const {
  createCourseSchema,
  updateCourseSchema,
  sectionSchema,
  lessonSchema,
} = require('../validation/schemas');

const coursesRouter = Router();
const staffOnly = [requireAuth, requireRoles(UserRole.TEACHER, UserRole.ADMIN)];

coursesRouter.get('/', async (req, res, next) => {
  try {
    const level = Object.values(CourseLevel).includes(req.query.level)
      ? req.query.level
      : undefined;
    const courses = await coursesService.listCourses({
      q: typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 100) : undefined,
      level,
      category: typeof req.query.category === 'string' ? req.query.category : undefined,
    });
    return res.json(courses);
  } catch (error) {
    return next(error);
  }
});

coursesRouter.get('/categories', async (_req, res, next) => {
  try {
    return res.json(await coursesService.listCategories());
  } catch (error) {
    return next(error);
  }
});

coursesRouter.get('/teacher/me', ...staffOnly, async (req, res, next) => {
  try {
    return res.json(await coursesService.listCoursesForTeacher(req.user));
  } catch (error) {
    return next(error);
  }
});

coursesRouter.get('/:id', optionalAuth, async (req, res, next) => {
  try {
    const course = await coursesService.getCourseForViewer(req.params.id, req.user);
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }
    return res.json(course);
  } catch (error) {
    return next(error);
  }
});

coursesRouter.get('/:id/progress', requireAuth, async (req, res, next) => {
  try {
    return res.json(await progressService.getCourseProgress(req.user.userId, req.params.id));
  } catch (error) {
    return next(error);
  }
});

coursesRouter.post('/', ...staffOnly, validateBody(createCourseSchema), async (req, res, next) => {
  try {
    const created = await coursesService.createCourse({
      ...req.body,
      teacherId: req.user.userId,
    });
    return res.status(201).json(created);
  } catch (error) {
    return next(error);
  }
});

/** Rejects with 403 unless the user owns the course (or is admin). */
async function ensureCourseOwner(req, res, next) {
  try {
    const canManage = await coursesService.canManageCourse(
      req.user.userId,
      req.user.role,
      req.params.id,
    );
    return canManage ? next() : res.status(403).json({ message: 'Forbidden' });
  } catch (error) {
    return next(error);
  }
}

coursesRouter.patch(
  '/:id',
  ...staffOnly,
  ensureCourseOwner,
  validateBody(updateCourseSchema),
  async (req, res, next) => {
    try {
      return res.json(await coursesService.updateCourse(req.params.id, req.body));
    } catch (error) {
      return next(error);
    }
  },
);

coursesRouter.delete('/:id', ...staffOnly, ensureCourseOwner, async (req, res, next) => {
  try {
    await coursesService.deleteCourse(req.params.id);
    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
});

coursesRouter.post(
  '/:id/sections',
  ...staffOnly,
  ensureCourseOwner,
  validateBody(sectionSchema),
  async (req, res, next) => {
    try {
      return res.status(201).json(await coursesService.createSection(req.params.id, req.body));
    } catch (error) {
      return next(error);
    }
  },
);

// Section and lesson management, mounted at /api.
const curriculumRouter = Router();
curriculumRouter.use(['/sections', '/lessons'], ...staffOnly);

function withSectionOwner(handler) {
  return async (req, res, next) => {
    try {
      const courseId = await coursesService.manageableCourseIdForSection(req.user, req.params.id);
      if (!courseId) return res.status(404).json({ message: 'Section not found' });
      return await handler(req, res, courseId);
    } catch (error) {
      return next(error);
    }
  };
}

function withLessonOwner(handler) {
  return async (req, res, next) => {
    try {
      const courseId = await coursesService.manageableCourseIdForLesson(req.user, req.params.id);
      if (!courseId) return res.status(404).json({ message: 'Lesson not found' });
      return await handler(req, res, courseId);
    } catch (error) {
      return next(error);
    }
  };
}

curriculumRouter.patch(
  '/sections/:id',
  validateBody(sectionSchema.partial()),
  withSectionOwner(async (req, res, courseId) =>
    res.json(await coursesService.updateSection(req.params.id, courseId, req.body)),
  ),
);

curriculumRouter.delete(
  '/sections/:id',
  withSectionOwner(async (req, res, courseId) => {
    await coursesService.deleteSection(req.params.id, courseId);
    return res.status(204).send();
  }),
);

curriculumRouter.post(
  '/sections/:id/lessons',
  validateBody(lessonSchema),
  withSectionOwner(async (req, res, courseId) =>
    res.status(201).json(await coursesService.createLesson(req.params.id, courseId, req.body)),
  ),
);

curriculumRouter.patch(
  '/lessons/:id',
  validateBody(lessonSchema.partial()),
  withLessonOwner(async (req, res, courseId) =>
    res.json(await coursesService.updateLesson(req.params.id, courseId, req.body)),
  ),
);

curriculumRouter.delete(
  '/lessons/:id',
  withLessonOwner(async (req, res, courseId) => {
    await coursesService.deleteLesson(req.params.id, courseId);
    return res.status(204).send();
  }),
);

module.exports = { coursesRouter, curriculumRouter };
