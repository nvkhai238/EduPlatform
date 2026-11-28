const express = require('express');
const cors = require('cors');
const swaggerUi = require('swagger-ui-express');
const { apiRouter } = require('./routes');
const { errorHandler, notFoundHandler } = require('./middlewares/error.middleware');
const { openApiDocument } = require('./docs/openapi');

/** Builds the Express app without listening, so API tests can drive it with supertest. */
function createApp() {
  const app = express();

  // Behind a reverse proxy req.ip must come from X-Forwarded-For (VNPay needs the client IP).
  app.set('trust proxy', process.env.TRUST_PROXY === 'true');

  app.use(
    cors({
      origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
      credentials: true,
    }),
  );

  app.use(express.json());

  app.use((_req, res, next) => {
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
    return next();
  });

  app.get('/', (_req, res) => {
    res.send('Welcome to EduPlatform API!');
  });

  app.get('/health', (_req, res) => {
    res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
    });
  });

  app.get('/api/docs.json', (_req, res) => {
    res.json(openApiDocument);
  });

  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openApiDocument));

  app.use('/api', apiRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
