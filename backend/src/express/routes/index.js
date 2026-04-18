const { Router } = require('express');
const { authRouter } = require('./auth.routes');
const { usersRouter } = require('./users.routes');
const { aiRouter } = require('./ai.routes');
const { coursesRouter } = require('./courses.routes');
const { enrollmentsRouter } = require('./enrollments.routes');
const { videosRouter } = require('./videos.routes');

const apiRouter = Router();

apiRouter.use('/auth', authRouter);
apiRouter.use('/users', usersRouter);
apiRouter.use('/ai', aiRouter);
apiRouter.use('/courses', coursesRouter);
apiRouter.use('/enrollments', enrollmentsRouter);
apiRouter.use('/videos', videosRouter);

module.exports = { apiRouter };
