/**
 * pnpm --filter api run seed:passwords
 * Local demo only: sets the password of every Sunrise (sch0001...) username account back to
 * SEED_DEMO_PASSWORD, with no forced change, so testers always sign in with one known password
 * even after a reset or a change in the app. Runs as the owner role (MIGRATION_DATABASE_URL).
 * Refuses to run when APP_ENV=production. Never prints the password.
 */
import { PrismaPg } from '@prisma/adapter-pg';
import { PasswordService } from '../auth/password.service.js';
import { PrismaClient } from '../generated/prisma/client.js';

async function main(): Promise<void> {
  if (process.env.APP_ENV === 'production') {
    throw new Error('Refusing to reset demo passwords when APP_ENV=production');
  }
  const url = process.env.MIGRATION_DATABASE_URL;
  const password = process.env.SEED_DEMO_PASSWORD;
  if (!url || !password) {
    throw new Error('Set MIGRATION_DATABASE_URL and SEED_DEMO_PASSWORD in .env (see .env.example)');
  }
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
  try {
    const users = await prisma.user.findMany({
      where: { username: { startsWith: 'sch0001' } },
      select: { id: true },
    });
    const passwordHash = await new PasswordService().hash(password);
    const { count } = await prisma.credential.updateMany({
      where: { userId: { in: users.map((u) => u.id) } },
      data: {
        passwordHash,
        passwordChangedAt: new Date(),
        mustChangePassword: false,
        tempPasswordIssuedAt: null,
      },
    });
    console.log(`Demo passwords: ${count} Sunrise accounts now use SEED_DEMO_PASSWORD.`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
