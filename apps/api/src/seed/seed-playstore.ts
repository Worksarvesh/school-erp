/**
 * pnpm --filter api run seed:playstore
 * Creates (or refreshes) the "Play Store Demo School" and its demo accounts for Google Play review
 * and testing: Principal (mobile 9146324098), Vice Principal, Admin, 2 teachers, 1 non-teaching
 * staff and 10 students. Prints every sign-in. Runs as the owner role (MIGRATION_DATABASE_URL).
 * Password (every account except the Principal, who signs in by mobile + OTP only):
 * PLAYSTORE_DEMO_PASSWORD if set, otherwise Demo@12345.
 * Refuses to run when APP_ENV=production.
 */
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client.js';
import { PLAYSTORE_SCHOOL_ID, seedPlayStoreDemo } from './playstore-demo.js';

async function main(): Promise<void> {
  if (process.env.APP_ENV === 'production') {
    throw new Error('Refusing to seed demo data when APP_ENV=production');
  }
  const url = process.env.MIGRATION_DATABASE_URL;
  if (!url) {
    throw new Error('Set MIGRATION_DATABASE_URL in .env (see .env.example)');
  }
  const password = process.env.PLAYSTORE_DEMO_PASSWORD || 'Demo@12345';
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
  try {
    const accounts = await seedPlayStoreDemo(prisma, password);
    const school = await prisma.school.findUniqueOrThrow({
      where: { id: PLAYSTORE_SCHOOL_ID },
      select: { name: true, code: true },
    });
    console.log(
      `${school.name} (${school.code.toUpperCase()}) is ready. ${accounts.length} accounts:`,
    );
    for (const a of accounts) {
      console.log(
        `  ${a.app.padEnd(12)} ${a.role.padEnd(30)} ${a.fullName.padEnd(30)} ${a.signIn}`,
      );
    }
    console.log(
      'Every account except the Principal uses the same password (PLAYSTORE_DEMO_PASSWORD, default Demo@12345).',
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
