const path = require('node:path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '..', '.env') });
const express = require('express');
const cors = require('cors');
const swaggerUi = require('swagger-ui-express');
const { apiRouter } = require('./express/routes');
const {
  errorHandler,
  notFoundHandler,
} = require('./express/middlewares/error.middleware');
const { prisma } = require('./express/lib/prisma');
const { openApiDocument } = require('./express/docs/openapi');

async function bootstrap() {
  const app = express();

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

  await prisma.$connect();

  const port = Number(process.env.PORT || 3000);
  app.listen(port, () => {
    console.log(`Server is running on http://localhost:${port}`);
  });

  const shutdown = async () => {
    await prisma.$disconnect();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

bootstrap().catch((error) => {
  console.error('Failed to start server', error);
  process.exit(1);
});
