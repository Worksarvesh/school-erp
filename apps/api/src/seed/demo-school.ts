import type { PrismaClient } from '../generated/prisma/client.js';
import type { Role, StaffType, UsernameKind } from '../generated/prisma/enums.js';
import { PasswordService } from '../auth/password.service.js';
import { DEMO_SCHOOLS } from './demo-data.js';

/**
 * Demo school setup for Sunrise (sch0001): academic year, timings, classes, sections, subjects,
 * designations, and username accounts for staff and students (names from the HTML prototype).
 * Demo accounts get the seed password and no forced change, so testers can sign in directly.
 * Runs as the owner role. Idempotent: fixed ids, upserts.
 */
const SUNRISE = DEMO_SCHOOLS[0];
const id = (n: number) => `0197de00-0000-7000-8001-${n.toString(16).padStart(12, '0')}`;

const YEAR_ID = id(1);
const SUBJECTS = [
  ['Mathematics', 'MATH'],
  ['Science', 'SCI'],
  ['English', 'ENG'],
  ['Hindi', 'HIN'],
  ['Marathi', 'MAR'],
  ['Social Science', 'SST'],
  ['Computer', 'COMP'],
  ['Physical education', 'PE'],
  ['Art', 'ART'],
] as const;
const DESIGNATIONS = ['Lab assistant', 'Librarian', 'Office assistant', 'Security', 'Maintenance'];
/** Classes 1-10, sections A and B; classes 8-10 also have C. */
const SECTIONS = (grade: number) => (grade >= 8 ? ['A', 'B', 'C'] : ['A', 'B']);

type DemoStaff = [name: string, type: StaffType, designation?: string, mobile?: string];
export const DEMO_STAFF: DemoStaff[] = [
  ['Kavita Joshi', 'admin', undefined, '+919000020001'],
  ['Meera Kulkarni', 'vice_principal', undefined, '+919000020002'],
  ['Rahul Deshmukh', 'teaching', undefined, '+919000020003'],
  ['Swati Barapatre', 'teaching', undefined, '+919000020004'],
  ['Anjali Patil', 'teaching', undefined, '+919000020005'],
  ['Pooja Bhende', 'teaching', undefined, '+919000020006'],
  ['Nitin Raut', 'teaching', undefined, '+919000020007'],
  ['Sneha Wankhede', 'teaching', undefined, '+919000020008'],
  ['Prakash Wagh', 'non_teaching', 'Lab assistant', '+919000020009'],
  ['Shobha Meshram', 'non_teaching', 'Librarian', '+919000020010'],
  ['Ganesh Ingle', 'non_teaching', 'Security', '+919000020011'],
];

/** Class 8-B roster from the prototype, then a few more across sections. */
export const DEMO_STUDENTS: [name: string, grade: number, section: string][] = [
  ...[
    'Aarav Bhoyar',
    'Ananya Gawande',
    'Arjun Thakre',
    'Bhakti Raut',
    'Chinmay Pande',
    'Diya Meshram',
    'Eshan Kale',
    'Gauri Ingle',
    'Harsh Lonare',
    'Ishita Dhote',
    'Jay Wasnik',
    'Kavya Barde',
    'Krish Nagpure',
    'Mansi Chaudhari',
    'Neel Bawane',
    'Ojas Shende',
    'Pari Zade',
    'Pranav Hatwar',
    'Riya Khobragade',
    'Sahil Dongre',
    'Sanika Tidke',
    'Shaurya Bhagat',
    'Tanvi Mohod',
    'Vedant Ghodmare',
    'Yash Sontakke',
  ].map((n): [string, number, string] => [n, 8, 'B']),
  ['Aditi Kawale', 8, 'A'],
  ['Rohit Bisen', 8, 'A'],
  ['Sakshi Uike', 9, 'A'],
  ['Om Chavhan', 9, 'B'],
  ['Nidhi Wadhai', 10, 'A'],
  ['Kunal Gedam', 7, 'A'],
];

const ROLE: Record<StaffType, { role: Role; kind: UsernameKind }> = {
  admin: { role: 'school_admin', kind: 'a' },
  vice_principal: { role: 'vice_principal', kind: 'vp' },
  teaching: { role: 'teacher', kind: 'ts' },
  non_teaching: { role: 'non_teaching_staff', kind: 'nts' },
};

const username = (kind: UsernameKind, n: number) =>
  `${SUNRISE.code}${kind}${String(n).padStart(4, '0')}`;

export async function seedDemoSchool(prisma: PrismaClient, password: string): Promise<void> {
  const schoolId = SUNRISE.id;
  const passwordHash = await new PasswordService().hash(password);

  // Year and timings.
  const year = {
    schoolId,
    name: '2026–27',
    startsOn: new Date('2026-04-01T00:00:00Z'),
    endsOn: new Date('2027-03-31T00:00:00Z'),
    status: 'active' as const,
  };
  await prisma.academicYear.upsert({
    where: { id: YEAR_ID },
    create: { id: YEAR_ID, ...year },
    update: year,
  });
  const timing = {
    schoolId,
    academicYearId: YEAR_ID,
    workingDays: [1, 2, 3, 4, 5, 6],
    dayStart: new Date('1970-01-01T08:10:00Z'),
    dayEnd: new Date('1970-01-01T14:30:00Z'),
    periodMinutes: 45,
    periodCount: 7,
  };
  await prisma.schoolTiming.upsert({
    where: { id: id(2) },
    create: { id: id(2), ...timing },
    update: timing,
  });

  // Subjects.
  const subjectIds: string[] = [];
  for (const [i, [name, code]] of SUBJECTS.entries()) {
    const sid = id(100 + i);
    subjectIds.push(sid);
    await prisma.subject.upsert({
      where: { id: sid },
      create: { id: sid, schoolId, name, code },
      update: { name, code },
    });
  }

  // Classes 1-10, their sections, and their subjects (no Marathi before class 3, no Computer before 5).
  const sectionId = new Map<string, string>();
  for (let grade = 1; grade <= 10; grade++) {
    const cid = id(200 + grade);
    const cls = { schoolId, name: `Class ${grade}`, grade, displayOrder: grade };
    await prisma.class.upsert({ where: { id: cid }, create: { id: cid, ...cls }, update: cls });
    for (const [j, name] of SECTIONS(grade).entries()) {
      const secId = id(300 + grade * 10 + j);
      sectionId.set(`${grade}-${name}`, secId);
      const section = { schoolId, academicYearId: YEAR_ID, classId: cid, name, capacity: 40 };
      await prisma.section.upsert({
        where: { id: secId },
        create: { id: secId, ...section },
        update: section,
      });
    }
    for (const [k, sid] of subjectIds.entries()) {
      const code = SUBJECTS[k]![1];
      if ((code === 'MAR' && grade < 3) || (code === 'COMP' && grade < 5)) {
        continue;
      }
      await prisma.classSubject.upsert({
        where: { schoolId_classId_subjectId: { schoolId, classId: cid, subjectId: sid } },
        create: { schoolId, classId: cid, subjectId: sid },
        update: {},
      });
    }
  }

  // Designations.
  const designationId = new Map<string, string>();
  for (const [i, name] of DESIGNATIONS.entries()) {
    const did = id(400 + i);
    designationId.set(name, did);
    await prisma.staffDesignation.upsert({
      where: { id: did },
      create: { id: did, schoolId, name },
      update: { name },
    });
  }

  // Staff accounts.
  const counters: Partial<Record<UsernameKind, number>> = {};
  for (const [i, [fullName, staffType, designation, mobile]] of DEMO_STAFF.entries()) {
    const { role, kind } = ROLE[staffType];
    counters[kind] = (counters[kind] ?? 0) + 1;
    const userId = id(1000 + i);
    await upsertAccount(prisma, userId, fullName, username(kind, counters[kind]!), passwordHash);
    await membership(prisma, schoolId, userId, role);
    const staff = {
      schoolId,
      userId,
      fullName,
      staffType,
      designationId: designation ? designationId.get(designation)! : null,
      mobile: mobile ?? null,
      joiningDate: new Date('2019-06-15T00:00:00Z'),
      status: 'active' as const,
    };
    await prisma.staff.upsert({
      where: { id: id(1500 + i) },
      create: { id: id(1500 + i), ...staff },
      update: staff,
    });
  }

  // Students, enrolled in this year's sections with roll numbers in order.
  const rolls = new Map<string, number>();
  for (const [i, [fullName, grade, section]] of DEMO_STUDENTS.entries()) {
    counters.s = (counters.s ?? 0) + 1;
    const userId = id(2000 + i);
    await upsertAccount(prisma, userId, fullName, username('s', counters.s), passwordHash);
    await membership(prisma, schoolId, userId, 'student');
    const studentId = id(2500 + i);
    const student = {
      schoolId,
      userId,
      fullName,
      admissionNumber: `SPS-2026-${String(i + 1).padStart(3, '0')}`,
      status: 'active' as const,
      guardianPhone: `+9190000${String(30000 + i)}`,
    };
    await prisma.student.upsert({
      where: { id: studentId },
      create: { id: studentId, ...student },
      update: student,
    });
    const key = `${grade}-${section}`;
    const roll = (rolls.get(key) ?? 0) + 1;
    rolls.set(key, roll);
    const enrollment = {
      schoolId,
      studentId,
      academicYearId: YEAR_ID,
      sectionId: sectionId.get(key)!,
      rollNumber: roll,
      status: 'active' as const,
      startedOn: new Date('2026-04-01T00:00:00Z'),
    };
    await prisma.studentEnrollment.upsert({
      where: { id: id(3000 + i) },
      create: { id: id(3000 + i), ...enrollment },
      update: enrollment,
    });
  }

  // New accounts continue after the highest number in use. A re-run never moves a counter back:
  // accounts added through the API since the last run hold numbers above the seeded ones.
  for (const [kind, last] of Object.entries(counters) as [UsernameKind, number][]) {
    const current = await prisma.usernameSequence.findUnique({
      where: { schoolId_kind: { schoolId, kind } },
      select: { nextValue: true },
    });
    const prefix = `${SUNRISE.code}${kind}`;
    const [inUse] = await prisma.$queryRaw<{ max: number | null }[]>`
      SELECT max(substring(username from ${'^' + prefix + '([0-9]+)$'})::int) AS max
      FROM users WHERE username ~ ${'^' + prefix + '[0-9]+$'}`;
    const nextValue = Math.max(current?.nextValue ?? 0, last + 1, (inUse?.max ?? 0) + 1);
    await prisma.usernameSequence.upsert({
      where: { schoolId_kind: { schoolId, kind } },
      create: { schoolId, kind, nextValue },
      update: { nextValue },
    });
  }
}

async function upsertAccount(
  prisma: PrismaClient,
  userId: string,
  fullName: string,
  name: string,
  passwordHash: string,
) {
  await prisma.user.upsert({
    where: { id: userId },
    create: { id: userId, fullName, username: name, status: 'active' },
    update: { fullName, username: name, status: 'active' },
  });
  await prisma.credential.upsert({
    where: { userId },
    create: { userId, passwordHash, passwordChangedAt: new Date() },
    update: { passwordHash, mustChangePassword: false, passwordChangedAt: new Date() },
  });
}

async function membership(prisma: PrismaClient, schoolId: string, userId: string, role: Role) {
  await prisma.schoolMembership.upsert({
    where: { userId_schoolId_role: { userId, schoolId, role } },
    create: { userId, schoolId, role, status: 'active' },
    update: { status: 'active' },
  });
}
