const { Router } = require('express');
const { authRouter } = require('./auth.routes');
const { usersRouter } = require('./users.routes');
const { coursesRouter } = require('./courses.routes');
const { enrollmentsRouter } = require('./enrollments.routes');
const { videosRouter } = require('./videos.routes');

const apiRouter = Router();

apiRouter.use('/auth', authRouter);
apiRouter.use('/users', usersRouter);
apiRouter.use('/courses', coursesRouter);
apiRouter.use('/enrollments', enrollmentsRouter);
apiRouter.use('/videos', videosRouter);

module.exports = { apiRouter };
