const path = require('node:path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '..', '.env') });
const { createApp } = require('./express/app');
const { prisma } = require('./express/lib/prisma');

async function bootstrap() {
  const app = createApp();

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
