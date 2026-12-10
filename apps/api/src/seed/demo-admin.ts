import type { PrismaClient } from '../generated/prisma/client.js';
import { PasswordService } from '../auth/password.service.js';
import { DEMO_SCHOOLS, DEMO_USERS } from './demo-data.js';

/**
 * One demo Admin for Sunrise (sch0001), so the Admin login can be tried on a fresh database.
 * It is set up the way the app adds an Admin (decision "Admin workspaces"): a workspace school of
 * its own under Sunrise, every Sunrise Principal also a Principal there, then the Admin account
 * (school username, kind `a`), its school_admin membership and its staff record. The workspace
 * starts empty. The password is SEED_DEMO_PASSWORD and does not need changing at first sign-in.
 * Runs as the owner role. Idempotent: fixed ids, upserts; the school code is taken once and kept,
 * and the username counter is never lowered.
 */
const SUNRISE = DEMO_SCHOOLS[0];
const id = (n: number) => `0197de00-0000-7000-8003-${n.toString(16).padStart(12, '0')}`;

export const DEMO_ADMIN = {
  userId: id(1),
  workspaceSchoolId: id(2),
  staffId: id(3),
  fullName: 'Priya Joshi (Demo)',
};

/** Returns the Admin's username as typed at sign-in (e.g. SCH0004A0001). */
export async function seedDemoAdmin(prisma: PrismaClient, password: string): Promise<string> {
  const principal = DEMO_USERS.find((u) => u.email.startsWith('principal.sunrise'))!;
  const main = await prisma.school.findUniqueOrThrow({
    where: { id: SUNRISE.id },
    select: {
      name: true,
      addressLine: true,
      city: true,
      state: true,
      pinCode: true,
      timezone: true,
    },
  });

  // Workspace school: keeps the code it was given the first time.
  const existing = await prisma.school.findUnique({
    where: { id: DEMO_ADMIN.workspaceSchoolId },
    select: { code: true },
  });
  const code =
    existing?.code ??
    (await prisma.$queryRaw<{ code: string }[]>`SELECT next_school_code() AS code`)[0]!.code;
  const workspace = {
    name: `${main.name} · ${DEMO_ADMIN.fullName}`,
    parentSchoolId: SUNRISE.id,
    status: 'active' as const,
    addressLine: main.addressLine,
    city: main.city,
    state: main.state,
    pinCode: main.pinCode,
    timezone: main.timezone,
    createdBy: principal.id,
  };
  await prisma.school.upsert({
    where: { id: DEMO_ADMIN.workspaceSchoolId },
    create: { id: DEMO_ADMIN.workspaceSchoolId, code, ...workspace },
    update: workspace,
  });

  // Every active Principal of Sunrise is also a Principal of the workspace.
  const principals = await prisma.schoolMembership.findMany({
    where: { schoolId: SUNRISE.id, role: 'principal', status: 'active' },
    select: { userId: true },
  });
  for (const { userId } of principals) {
    await prisma.schoolMembership.upsert({
      where: {
        userId_schoolId_role: { userId, schoolId: DEMO_ADMIN.workspaceSchoolId, role: 'principal' },
      },
      create: {
        userId,
        schoolId: DEMO_ADMIN.workspaceSchoolId,
        role: 'principal',
        status: 'active',
        createdBy: principal.id,
      },
      update: { status: 'active' },
    });
  }

  // Admin account: first Admin username of the workspace; the counter only moves forward.
  const username = `${code}a0001`;
  await prisma.$executeRaw`
    INSERT INTO username_sequences (school_id, kind, next_value, updated_at)
    VALUES (${DEMO_ADMIN.workspaceSchoolId}::uuid, 'a'::username_kind, 2, now())
    ON CONFLICT (school_id, kind)
    DO UPDATE SET next_value = GREATEST(username_sequences.next_value, 2), updated_at = now()`;
  const profile = { fullName: DEMO_ADMIN.fullName, username, status: 'active' as const };
  await prisma.user.upsert({
    where: { id: DEMO_ADMIN.userId },
    create: { id: DEMO_ADMIN.userId, ...profile },
    update: profile,
  });
  const passwordHash = await new PasswordService().hash(password);
  const credential = {
    passwordHash,
    mustChangePassword: false,
    passwordChangedAt: new Date(),
    tempPasswordIssuedAt: null,
  };
  await prisma.credential.upsert({
    where: { userId: DEMO_ADMIN.userId },
    create: { userId: DEMO_ADMIN.userId, ...credential },
    update: credential,
  });
  await prisma.schoolMembership.upsert({
    where: {
      userId_schoolId_role: {
        userId: DEMO_ADMIN.userId,
        schoolId: DEMO_ADMIN.workspaceSchoolId,
        role: 'school_admin',
      },
    },
    create: {
      userId: DEMO_ADMIN.userId,
      schoolId: DEMO_ADMIN.workspaceSchoolId,
      role: 'school_admin',
      status: 'active',
      createdBy: principal.id,
    },
    update: { status: 'active' },
  });
  const staff = {
    schoolId: DEMO_ADMIN.workspaceSchoolId,
    userId: DEMO_ADMIN.userId,
    fullName: DEMO_ADMIN.fullName,
    staffType: 'admin' as const,
    status: 'active' as const,
    createdBy: principal.id,
  };
  await prisma.staff.upsert({
    where: { id: DEMO_ADMIN.staffId },
    create: { id: DEMO_ADMIN.staffId, ...staff },
    update: staff,
  });
  return username.toUpperCase();
}
