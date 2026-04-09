const { PrismaClient } = require('@prisma/client');
const { PrismaPg } = require('@prisma/adapter-pg');

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('DATABASE_URL is not set for PrismaClient initialization.');
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

module.exports = { prisma };
