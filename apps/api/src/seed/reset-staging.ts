/**
 * pnpm --filter api run reset:staging
 * Starts the staging database clean for the pilot: deletes every school, user, session and record,
 * then creates one Super Admin from the environment. Keeps reference data: the migrations table,
 * permissions, role_permissions, the school directory and the curriculum catalogue.
 * Runs as the owner role (MIGRATION_DATABASE_URL), in one transaction (all or nothing).
 *
 * Refuses unless APP_ENV=staging and RESET_STAGING_CONFIRM is the database's host name, so it
 * cannot wipe a database by accident. Super Admin: SUPER_ADMIN_NAME, SUPER_ADMIN_EMAIL,
 * SUPER_ADMIN_PASSWORD (signs in with email + password), optional SUPER_ADMIN_PHONE (+91...).
 */
import { PrismaPg } from '@prisma/adapter-pg';
import { PasswordService } from '../auth/password.service.js';
import { uuidv7 } from '../common/uuid.js';
import { PrismaClient } from '../generated/prisma/client.js';

/** Reference data loaded by migrations or out of band; never deleted. */
export const KEEP_TABLES = [
  '_prisma_migrations',
  'permissions',
  'role_permissions',
  'school_directory',
  'curriculum_textbooks',
  'curriculum_chapters',
];

export interface ResetPlan {
  url: string;
  admin: { fullName: string; email: string; phone: string | null; password: string };
}

/** Checks the guards and the Super Admin variables; throws with the first problem. */
export function resetPlan(env: NodeJS.ProcessEnv): ResetPlan {
  if (env.APP_ENV !== 'staging') {
    throw new Error('reset:staging runs only with APP_ENV=staging');
  }
  // The store builds point at this server: wiping it would delete real schools' data.
  if (env.STORE_BUILD_LIVE === 'true') {
    throw new Error(
      'reset:staging is refused: STORE_BUILD_LIVE=true (a store build uses this server)',
    );
  }
  const url = env.MIGRATION_DATABASE_URL;
  if (!url) throw new Error('Set MIGRATION_DATABASE_URL (owner role) for the staging database');
  const host = new URL(url).hostname;
  if (env.RESET_STAGING_CONFIRM !== host) {
    throw new Error(`Set RESET_STAGING_CONFIRM=${host} to confirm that this database is wiped`);
  }
  const fullName = env.SUPER_ADMIN_NAME?.trim();
  const email = env.SUPER_ADMIN_EMAIL?.trim().toLowerCase();
  const password = env.SUPER_ADMIN_PASSWORD ?? '';
  const phone = env.SUPER_ADMIN_PHONE?.trim() || null;
  if (!fullName || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Set SUPER_ADMIN_NAME and a valid SUPER_ADMIN_EMAIL');
  }
  if (!new PasswordService().isAcceptable(password)) {
    throw new Error('SUPER_ADMIN_PASSWORD is too weak (see PASSWORD_MIN_LENGTH)');
  }
  if (phone && !/^\+91\d{10}$/.test(phone)) {
    throw new Error('SUPER_ADMIN_PHONE must look like +919876543210');
  }
  return { url, admin: { fullName, email, phone, password } };
}

async function main(): Promise<void> {
  const { url, admin } = resetPlan(process.env);
  const passwordHash = await new PasswordService().hash(admin.password);
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
  try {
    const wiped = await prisma.$transaction(
      async (tx) => {
        const rows = await tx.$queryRaw<{ tablename: string }[]>`
          SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename`;
        const tables = rows.map((r) => r.tablename).filter((t) => !KEEP_TABLES.includes(t));
        await tx.$executeRawUnsafe(
          `TRUNCATE ${tables.map((t) => `"${t.replace(/"/g, '""')}"`).join(', ')} CASCADE`,
        );
        const id = uuidv7();
        await tx.user.create({
          data: {
            id,
            fullName: admin.fullName,
            email: admin.email,
            phone: admin.phone,
            status: 'active',
          },
        });
        await tx.credential.create({
          data: { userId: id, passwordHash, passwordChangedAt: new Date() },
        });
        await tx.platformStaff.create({
          data: { userId: id, role: 'super_admin', status: 'active' },
        });
        return tables.length;
      },
      { timeout: 120_000 },
    );
    console.log(`Staging reset: ${wiped} tables emptied; kept ${KEEP_TABLES.join(', ')}.`);
    console.log(`Super Admin ${admin.fullName} <${admin.email}> created; sign in with that email.`);
  } finally {
    await prisma.$disconnect();
  }
}

// Only when run as the script, not when the unit test imports resetPlan.
if (process.argv[1]?.endsWith('reset-staging.js')) {
  main().catch((e: unknown) => {
    console.error(e instanceof Error ? e.message : e);
    process.exitCode = 1;
  });
}
