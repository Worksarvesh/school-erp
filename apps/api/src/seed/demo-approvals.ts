import type { PrismaClient } from '../generated/prisma/client.js';
import type { ApprovalStatus, ApprovalType, Role } from '../generated/prisma/enums.js';
import { PasswordService } from '../auth/password.service.js';
import { DEMO_SCHOOLS, DEMO_USERS } from './demo-data.js';

/**
 * Demo approvals for Sunrise (sch0001), so the Approval Center has something to show on a fresh
 * database. Two sign-in users who send requests (a Vice Principal and a teacher: school
 * memberships only, no staff records, so the school still has no staff until the Principal adds
 * them) and five requests in every state. Types that would create accounts are left out.
 * Runs as the owner role. Idempotent: fixed ids, upserts.
 */
const SUNRISE = DEMO_SCHOOLS[0];
const id = (n: number) => `0197de00-0000-7000-8002-${n.toString(16).padStart(12, '0')}`;

export const DEMO_REQUESTERS = [
  {
    id: id(1),
    fullName: 'Meera Kulkarni (Demo)',
    email: 'vp.sunrise@demo.school-erp.test',
    phone: '+919000011001',
    role: 'vice_principal' as Role,
  },
  {
    id: id(2),
    fullName: 'Rahul Deshmukh (Demo)',
    email: 'teacher.sunrise@demo.school-erp.test',
    phone: '+919000011002',
    role: 'teacher' as Role,
  },
] as const;

interface DemoRequest {
  n: number;
  by: 'vp' | 'teacher';
  type: ApprovalType;
  title: string;
  scope: string;
  detail: string;
  payload: Record<string, string>;
  status: ApprovalStatus;
  decidedBy?: 'vp' | 'principal';
  note?: string;
  reason?: string;
}

const REQUESTS: DemoRequest[] = [
  {
    n: 101,
    by: 'teacher',
    type: 'staff_leave',
    title: 'Staff leave, 2 days',
    scope: 'Classes 9-A, 9-B, 10-A',
    detail: 'Casual leave on 10–11 Dec for a family function. 9 periods need substitutes.',
    payload: { from: '2026-12-10', to: '2026-12-11', kind: 'casual', cls: '9-A, 9-B, 10-A' },
    status: 'pending',
  },
  {
    n: 102,
    by: 'teacher',
    type: 'room_swap',
    title: 'Room swap request',
    scope: '10-A Science, Friday period 3',
    detail: 'Swap Lab 1 with R-204 for 10-A Science on Friday, period 3.',
    payload: { from: 'Lab 1', to: 'R-204', cls: 'Lab 1 → R-204' },
    status: 'pending',
  },
  {
    n: 103,
    by: 'vp',
    type: 'holiday',
    title: 'New holiday, Founders day',
    scope: 'Whole school',
    detail: 'Founders day on 15 Jan, whole school. Only the Principal can approve a VP request.',
    payload: { name: 'Founders day', from: '2027-01-15', kind: 'School holiday', cls: '15 Jan' },
    status: 'pending',
  },
  {
    n: 104,
    by: 'vp',
    type: 'results_publication',
    title: 'Results publication',
    scope: 'Class 10, Unit Test 2',
    detail: 'Unit Test 2 results for 10-A and 10-B. All marks verified by subject teachers.',
    payload: { cls: '10-A, 10-B' },
    status: 'approved',
    decidedBy: 'principal',
    note: 'Publish on Monday',
  },
  {
    n: 105,
    by: 'teacher',
    type: 'staff_leave',
    title: 'Staff leave, 1 day',
    scope: 'Class 8-B',
    detail: 'Casual leave on 28 Nov.',
    payload: { from: '2026-11-28', to: '2026-11-28', kind: 'casual', cls: '8-B' },
    status: 'rejected',
    decidedBy: 'vp',
    reason: 'Sports meet that day; every teacher is needed. Please pick another date.',
  },
];

export async function seedDemoApprovals(prisma: PrismaClient, password: string): Promise<void> {
  const schoolId = SUNRISE.id;
  const passwords = new PasswordService();
  const memberships: Record<'vp' | 'teacher' | 'principal', string> = {} as never;

  for (const u of DEMO_REQUESTERS) {
    const profile = {
      fullName: u.fullName,
      phone: u.phone,
      email: u.email,
      status: 'active' as const,
    };
    await prisma.user.upsert({
      where: { id: u.id },
      create: { id: u.id, ...profile },
      update: profile,
    });
    const passwordHash = await passwords.hash(password);
    await prisma.credential.upsert({
      where: { userId: u.id },
      create: { userId: u.id, passwordHash, passwordChangedAt: new Date() },
      update: { passwordHash, passwordChangedAt: new Date() },
    });
    const m = await prisma.schoolMembership.upsert({
      where: { userId_schoolId_role: { userId: u.id, schoolId, role: u.role } },
      create: { userId: u.id, schoolId, role: u.role, status: 'active' },
      update: { status: 'active' },
      select: { id: true },
    });
    memberships[u.role === 'vice_principal' ? 'vp' : 'teacher'] = m.id;
  }
  const principal = DEMO_USERS.find((u) => u.email.startsWith('principal.sunrise'))!;
  const p = await prisma.schoolMembership.findUniqueOrThrow({
    where: { userId_schoolId_role: { userId: principal.id, schoolId, role: 'principal' } },
    select: { id: true },
  });
  memberships.principal = p.id;

  for (const r of REQUESTS) {
    const decided = r.status !== 'pending';
    const data = {
      schoolId,
      type: r.type,
      title: r.title,
      scope: r.scope,
      detail: r.detail,
      payload: r.payload,
      requestedByMembership: memberships[r.by],
      requesterRole: (r.by === 'vp' ? 'vice_principal' : 'teacher') as Role,
      status: r.status,
      decidedByMembership: decided ? memberships[r.decidedBy!] : null,
      decidedRole: decided
        ? ((r.decidedBy === 'vp' ? 'vice_principal' : 'principal') as Role)
        : null,
      decidedAt: decided ? new Date('2026-12-01T10:30:00Z') : null,
      decisionNote: r.note ?? null,
      rejectReason: r.reason ?? null,
    };
    await prisma.approvalRequest.upsert({
      where: { id: id(r.n) },
      create: { id: id(r.n), ...data },
      update: data,
    });
  }
}
