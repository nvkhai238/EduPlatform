const { Router } = require('express');
const { authRouter } = require('./auth.routes');
const { usersRouter } = require('./users.routes');
const { aiRouter } = require('./ai.routes');
const { coursesRouter, curriculumRouter } = require('./courses.routes');
const { articlesRouter } = require('./articles.routes');
const { enrollmentsRouter } = require('./enrollments.routes');
const { progressRouter, dashboardRouter } = require('./progress.routes');
const { videosRouter } = require('./videos.routes');
const { lessonsRouter } = require('./lessons.routes');
const { paymentsRouter } = require('./payments.routes');
const { contactRouter } = require('./contact.routes');
const { communityRouter } = require('./community.routes');
const { studyRouter } = require('./study.routes');
const { coachRouter } = require('./coach.routes');

const apiRouter = Router();

apiRouter.use('/auth', authRouter);
apiRouter.use('/users', usersRouter);
apiRouter.use('/ai', aiRouter);
apiRouter.use('/courses', coursesRouter);
apiRouter.use('/articles', articlesRouter);
apiRouter.use('/enrollments', enrollmentsRouter);
apiRouter.use('/progress', progressRouter);
apiRouter.use('/dashboard', dashboardRouter);
apiRouter.use('/videos', videosRouter);
apiRouter.use('/payments', paymentsRouter);
apiRouter.use('/contact', contactRouter);
apiRouter.use(lessonsRouter);
// Before curriculumRouter, which only lets staff past /lessons and /sections.
apiRouter.use(communityRouter);
apiRouter.use(studyRouter);
apiRouter.use(coachRouter);
apiRouter.use(curriculumRouter);

module.exports = { apiRouter };
