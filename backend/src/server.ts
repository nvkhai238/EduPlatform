import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import swaggerUi from 'swagger-ui-express';
import { apiRouter } from './express/routes';
import {
  errorHandler,
  notFoundHandler,
} from './express/middlewares/error.middleware';
import { prisma } from './express/lib/prisma';
import { openApiDocument } from './express/docs/openapi';

async function bootstrap() {
  const app = express();

  app.use(
    cors({
      origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
      credentials: true,
    }),
  );

  app.use(express.json());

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
