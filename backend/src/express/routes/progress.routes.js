const { Router } = require('express');
const { UserRole } = require('@prisma/client');
const { requireAuth } = require('../middlewares/auth.middleware');
const { validateBody } = require('../middlewares/validation.middleware');
const { progressService } = require('../services/progress.service');
const { achievementsService } = require('../services/achievements.service');
const { aiService } = require('../services/ai.service');
const { prisma } = require('../lib/prisma');
const { progressSchema } = require('../validation/schemas');

const progressRouter = Router();
progressRouter.use(requireAuth);

progressRouter.post('/lessons/:lessonId', validateBody(progressSchema), async (req, res, next) => {
  try {
    const result = await progressService.setLessonCompletion(
      req.user.userId,
      req.params.lessonId,
      req.body.completed,
    );
    return res.json(result);
  } catch (error) {
    if (error.message === 'LESSON_NOT_FOUND') {
      return res.status(404).json({ message: 'Lesson not found' });
    }
    if (error.message === 'NOT_ENROLLED') {
      return res.status(403).json({ message: 'Enroll in the course first' });
    }
    return next(error);
  }
});

const dashboardRouter = Router();
dashboardRouter.use(requireAuth);

dashboardRouter.get('/', async (req, res, next) => {
  try {
    const [learning, achievements] = await Promise.all([
      progressService.learningStatus(req.user.userId),
      achievementsService.summary(req.user.userId),
    ]);
    const response = {
      role: req.user.role,
      learning: {
        ...learning,
        ...achievements,
        enrolled: learning.courses.length,
        completedCourses: learning.courses.filter((c) => c.status === 'COMPLETED').length,
      },
    };

    if (req.user.role !== UserRole.STUDENT) {
      const [courses, articles] = await Promise.all([
        aiService.classInsights(req.user, {}),
        prisma.article.count({
          where: req.user.role === UserRole.ADMIN ? {} : { authorId: req.user.userId },
        }),
      ]);
      const students = courses.reduce((sum, c) => sum + c.students, 0);
      response.teaching = {
        courses,
        totalCourses: courses.length,
        publishedCourses: courses.filter((c) => c.published).length,
        totalStudents: students,
        averageProgress: students
          ? Math.round(courses.reduce((sum, c) => sum + c.averageProgress * c.students, 0) / students)
          : 0,
        articles,
      };
    }

    return res.json(response);
  } catch (error) {
    return next(error);
  }
});

module.exports = { progressRouter, dashboardRouter };
