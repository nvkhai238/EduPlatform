const { PrismaClient } = require('@prisma/client');
const { PrismaPg } = require('@prisma/adapter-pg');

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('DATABASE_URL is not set for PrismaClient initialization.');
}

let parsedUrl;
try {
  parsedUrl = new URL(connectionString);
} catch {
  throw new Error(
    'DATABASE_URL is invalid. Expected format: postgresql://USER:PASSWORD@HOST:PORT/DB?sslmode=require',
  );
}

if (!parsedUrl.hostname || /\s|\//.test(parsedUrl.hostname)) {
  throw new Error(
    `DATABASE_URL hostname is invalid: "${parsedUrl.hostname}". Check USER/PASSWORD delimiters and URL encoding.`,
  );
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

module.exports = { prisma };
