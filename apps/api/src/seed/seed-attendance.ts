/**
 * pnpm --filter api run seed:attendance
 * Adds sample daily attendance for Sunrise (see demo-attendance.ts). Runs as the owner role
 * (MIGRATION_DATABASE_URL). Refuses to run when APP_ENV=production. Safe to run again.
 */
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client.js';
import { seedDemoAttendance } from './demo-attendance.js';

async function main(): Promise<void> {
  if (process.env.APP_ENV === 'production') {
    throw new Error('Refusing to seed demo data when APP_ENV=production');
  }
  const url = process.env.MIGRATION_DATABASE_URL;
  if (!url) {
    throw new Error('Set MIGRATION_DATABASE_URL in .env (see .env.example)');
  }
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
  try {
    const { sheets } = await seedDemoAttendance(prisma);
    console.log(`Sample attendance: ${sheets} daily sheets added (days already taken were kept).`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
