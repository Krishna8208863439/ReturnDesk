import { beforeAll, afterAll, beforeEach } from 'vitest';
import { prisma } from '../lib/db';

beforeAll(async () => {
  // Ensure we're connected to test database
  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl?.includes('returndesk')) {
    throw new Error('Not using test database! Set DATABASE_URL to returndesk database');
  }
});

beforeEach(async () => {
  // Clean database before each test using TRUNCATE to bypass triggers
  await prisma.$executeRawUnsafe('TRUNCATE TABLE "ReturnNote" CASCADE');
  await prisma.$executeRawUnsafe('TRUNCATE TABLE "ReturnRequest" CASCADE');
  await prisma.$executeRawUnsafe('TRUNCATE TABLE "ReferenceSequence" CASCADE');
});

afterAll(async () => {
  await prisma.$disconnect();
});
