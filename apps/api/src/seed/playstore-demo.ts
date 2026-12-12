import type { Prisma, PrismaClient } from '../generated/prisma/client.js';
import type { Gender, Role, StaffType, UsernameKind } from '../generated/prisma/enums.js';
import { PasswordService } from '../auth/password.service.js';

/**
 * Google Play review demo: one separate school with every kind of account, so reviewers (and the
 * team) can sign in to the School App and the Student App.
 *
 *  - Principal: mobile +91 9146324098 + OTP only (fixed code only through OTP_FIXED_PHONES); no
 *    password and no email (user's decision 2026-12-12)
 *  - Vice Principal, Admin, 2 teachers, 1 non-teaching staff: school username + password
 *  - 10 students in Class 5 A: school username + password (Student App)
 *
 * Every password is the one passed in (PLAYSTORE_DEMO_PASSWORD, default in seed-playstore.ts) and
 * never has to be changed at first sign-in. Runs as the owner role. Idempotent: fixed ids and
 * upserts; the school code is taken once and kept; username counters are never lowered.
 * Fictional people; only the Principal's mobile is real (the product owner's).
 */
const id = (n: number) => `0197de00-0000-7000-8f00-${n.toString(16).padStart(12, '0')}`;

export const PLAYSTORE_SCHOOL_ID = id(1);
const YEAR_ID = id(2);
const TIMING_ID = id(3);
export const PLAYSTORE_PRINCIPAL = {
  userId: id(10),
  fullName: 'Demo Principal',
  phone: '+919146324098',
};

const SUBJECTS = [
  ['Mathematics', 'MATH'],
  ['Science', 'SCI'],
  ['English', 'ENG'],
  ['Hindi', 'HIN'],
  ['Marathi', 'MAR'],
  ['Social Science', 'SST'],
  ['Computer', 'COMP'],
] as const;
const DESIGNATIONS = ['Librarian', 'Office assistant', 'Lab assistant'];
/** Class 5 A: the section every demo student is in. */
const CLASS5_A = id(300 + 5 * 10);

interface StaffSeed {
  n: number;
  fullName: string;
  kind: UsernameKind;
  role: Role;
  staffType: StaffType;
  gender: Gender;
  designation?: string;
  subjects?: string[];
  classTeacherOf?: string;
}

const STAFF: StaffSeed[] = [
  {
    n: 20,
    fullName: 'Rajesh Kulkarni (Demo VP)',
    kind: 'vp',
    role: 'vice_principal',
    staffType: 'vice_principal',
    gender: 'male',
  },
  {
    n: 21,
    fullName: 'Sneha Patil (Demo Admin)',
    kind: 'a',
    role: 'school_admin',
    staffType: 'admin',
    gender: 'female',
  },
  {
    n: 22,
    fullName: 'Amit Deshmukh (Demo Teacher)',
    kind: 'ts',
    role: 'teacher',
    staffType: 'teaching',
    gender: 'male',
    subjects: ['MATH', 'SCI'],
    classTeacherOf: CLASS5_A,
  },
  {
    n: 23,
    fullName: 'Pooja Shinde (Demo Teacher)',
    kind: 'ts',
    role: 'teacher',
    staffType: 'teaching',
    gender: 'female',
    subjects: ['ENG', 'HIN'],
  },
  {
    n: 24,
    fullName: 'Suresh Jadhav (Demo Staff)',
    kind: 'nts',
    role: 'non_teaching_staff',
    staffType: 'non_teaching',
    gender: 'male',
    designation: 'Librarian',
  },
];

const STUDENTS: [string, Gender, string][] = [
  ['Aarav Sharma', 'male', 'Rohit Sharma'],
  ['Ananya Joshi', 'female', 'Kiran Joshi'],
  ['Vihaan Patil', 'male', 'Sachin Patil'],
  ['Diya Kulkarni', 'female', 'Mahesh Kulkarni'],
  ['Arjun Deshpande', 'male', 'Vinod Deshpande'],
  ['Isha More', 'female', 'Prakash More'],
  ['Kabir Pawar', 'male', 'Nitin Pawar'],
  ['Saanvi Gaikwad', 'female', 'Ganesh Gaikwad'],
  ['Reyansh Bhosale', 'male', 'Anil Bhosale'],
  ['Myra Chavan', 'female', 'Sunil Chavan'],
];

export interface DemoAccount {
  role: string;
  fullName: string;
  signIn: string;
  app: 'School App' | 'Student App';
}

type Tx = Prisma.TransactionClient;

export async function seedPlayStoreDemo(
  prisma: PrismaClient,
  password: string,
): Promise<DemoAccount[]> {
  const passwords = new PasswordService();
  if (!passwords.isAcceptable(password)) {
    throw new Error('The demo password must be 10-128 characters');
  }
  const passwordHash = await passwords.hash(password);
  const P = PLAYSTORE_PRINCIPAL;

  // The Principal's mobile must be free or already this demo account: never take over somebody
  // else's account.
  const clash = await prisma.user.findFirst({
    where: { phone: P.phone, NOT: { id: P.userId } },
    select: { id: true },
  });
  if (clash) {
    throw new Error(
      `Mobile ${P.phone} already belongs to another account (${clash.id}). ` +
        'Remove that account or change PLAYSTORE_PRINCIPAL in playstore-demo.ts, then run again.',
    );
  }

  // School: keeps the code it was given the first time.
  const existing = await prisma.school.findUnique({
    where: { id: PLAYSTORE_SCHOOL_ID },
    select: { code: true },
  });
  const code =
    existing?.code ??
    (await prisma.$queryRaw<{ code: string }[]>`SELECT next_school_code() AS code`)[0]!.code;
  const school = {
    name: 'Play Store Demo School',
    status: 'active' as const,
    addressLine: '1 Demo Road',
    city: 'Pune',
    state: 'Maharashtra',
    pinCode: '411001',
    timezone: 'Asia/Kolkata',
  };
  await prisma.school.upsert({
    where: { id: PLAYSTORE_SCHOOL_ID },
    create: { id: PLAYSTORE_SCHOOL_ID, code, ...school },
    update: school,
  });

  return prisma.$transaction(
    async (tx) => {
      const accounts: DemoAccount[] = [];
      const schoolId = PLAYSTORE_SCHOOL_ID;

      // Principal: mobile + OTP only. No email and no password; a re-run removes both if an
      // earlier version of this seed created them.
      const profile = {
        fullName: P.fullName,
        phone: P.phone,
        phoneVerifiedAt: new Date(),
        email: null,
        status: 'active' as const,
      };
      await tx.user.upsert({
        where: { id: P.userId },
        create: { id: P.userId, ...profile },
        update: profile,
      });
      await tx.credential.deleteMany({ where: { userId: P.userId } });
      await membership(tx, schoolId, P.userId, 'principal', P.userId);
      accounts.push({
        role: 'Principal',
        fullName: P.fullName,
        signIn: 'Mobile 9146324098 + OTP (no password)',
        app: 'School App',
      });

      await seedSetup(tx, schoolId, P.userId);

      // Staff: VP, Admin, teachers, non-teaching.
      for (const s of STAFF) {
        const userId = id(s.n);
        const staffId = id(s.n + 100);
        const username = await username_(tx, schoolId, code, s.kind, userId, s.fullName);
        await setPassword(tx, userId, passwordHash);
        await membership(tx, schoolId, userId, s.role, P.userId);
        const designationId = s.designation ? id(400 + DESIGNATIONS.indexOf(s.designation)) : null;
        const staff = {
          schoolId,
          userId,
          fullName: s.fullName,
          staffType: s.staffType,
          gender: s.gender,
          designationId,
          joiningDate: new Date('2026-04-01T00:00:00Z'),
          status: 'active' as const,
          classTeacherSectionId: s.classTeacherOf ?? null,
          createdBy: P.userId,
        };
        await tx.staff.upsert({
          where: { id: staffId },
          create: { id: staffId, ...staff },
          update: staff,
        });
        for (const codeOf of s.subjects ?? []) {
          const subjectId = id(100 + SUBJECTS.findIndex(([, c]) => c === codeOf));
          await tx.staffSubject.upsert({
            where: { schoolId_staffId_subjectId: { schoolId, staffId, subjectId } },
            create: { schoolId, staffId, subjectId, createdBy: P.userId },
            update: {},
          });
        }
        if (s.classTeacherOf) {
          const assignmentId = id(s.n + 200);
          const open = await tx.teacherAssignment.findFirst({
            where: { schoolId, sectionId: s.classTeacherOf, type: 'class_teacher', validTo: null },
            select: { id: true },
          });
          if (!open) {
            await tx.teacherAssignment.create({
              data: {
                id: assignmentId,
                schoolId,
                academicYearId: YEAR_ID,
                staffId,
                sectionId: s.classTeacherOf,
                type: 'class_teacher',
                validFrom: new Date('2026-04-01T00:00:00Z'),
                createdBy: P.userId,
              },
              select: { id: true },
            });
          }
        }
        accounts.push({
          role: ROLE_LABEL[s.role]!,
          fullName: s.fullName,
          signIn: username,
          app: 'School App',
        });
      }

      // Students: Class 5 A, roll numbers 1-10.
      for (const [i, [fullName, gender, guardian]] of STUDENTS.entries()) {
        const userId = id(500 + i);
        const studentId = id(600 + i);
        const username = await username_(tx, schoolId, code, 's', userId, fullName);
        await setPassword(tx, userId, passwordHash);
        await membership(tx, schoolId, userId, 'student', P.userId);
        const student = {
          schoolId,
          userId,
          fullName,
          admissionNumber: `DEMO${String(i + 1).padStart(3, '0')}`,
          dateOfBirth: new Date(`2016-0${(i % 9) + 1}-1${i % 9}T00:00:00Z`),
          gender,
          status: 'active' as const,
          guardianName: guardian,
          guardianPhone: null,
          guardianRelation: 'father' as const,
          address: 'Pune, Maharashtra',
          createdBy: P.userId,
        };
        await tx.student.upsert({
          where: { id: studentId },
          create: { id: studentId, ...student },
          update: student,
        });
        const enrollment = {
          schoolId,
          studentId,
          academicYearId: YEAR_ID,
          sectionId: CLASS5_A,
          rollNumber: i + 1,
          status: 'active' as const,
          startedOn: new Date('2026-06-15T00:00:00Z'),
          createdBy: P.userId,
        };
        await tx.studentEnrollment.upsert({
          where: { id: id(700 + i) },
          create: { id: id(700 + i), ...enrollment },
          update: enrollment,
        });
        accounts.push({
          role: `Student (Class 5 A, roll ${i + 1})`,
          fullName,
          signIn: username,
          app: 'Student App',
        });
      }
      return accounts;
    },
    { timeout: 120_000, maxWait: 30_000 },
  );
}

const ROLE_LABEL: Partial<Record<Role, string>> = {
  vice_principal: 'Vice Principal',
  school_admin: 'Admin',
  teacher: 'Teacher',
  non_teaching_staff: 'Non-teaching staff',
};

/** Year, timings, subjects, classes 1-10 with sections A and B, class subjects, designations. */
async function seedSetup(tx: Tx, schoolId: string, by: string) {
  const year = {
    schoolId,
    name: '2026–27',
    startsOn: new Date('2026-04-01T00:00:00Z'),
    endsOn: new Date('2027-03-31T00:00:00Z'),
    status: 'active' as const,
  };
  await tx.academicYear.upsert({
    where: { id: YEAR_ID },
    create: { id: YEAR_ID, ...year },
    update: year,
  });
  const timing = {
    schoolId,
    academicYearId: YEAR_ID,
    workingDays: [1, 2, 3, 4, 5, 6],
    dayStart: new Date('1970-01-01T08:00:00Z'),
    dayEnd: new Date('1970-01-01T14:00:00Z'),
    periodMinutes: 40,
    periodCount: 7,
  };
  await tx.schoolTiming.upsert({
    where: { id: TIMING_ID },
    create: { id: TIMING_ID, ...timing },
    update: timing,
  });

  const subjectIds: string[] = [];
  for (const [i, [name, code]] of SUBJECTS.entries()) {
    const sid = id(100 + i);
    subjectIds.push(sid);
    await tx.subject.upsert({
      where: { id: sid },
      create: { id: sid, schoolId, name, code },
      update: { name, code },
    });
  }
  for (let grade = 1; grade <= 10; grade++) {
    const cid = id(200 + grade);
    const cls = { schoolId, name: `Class ${grade}`, grade, displayOrder: grade };
    await tx.class.upsert({ where: { id: cid }, create: { id: cid, ...cls }, update: cls });
    for (const [j, name] of ['A', 'B'].entries()) {
      const secId = id(300 + grade * 10 + j);
      const section = { schoolId, academicYearId: YEAR_ID, classId: cid, name, capacity: 40 };
      await tx.section.upsert({
        where: { id: secId },
        create: { id: secId, ...section },
        update: section,
      });
    }
    for (const [k, sid] of subjectIds.entries()) {
      const code = SUBJECTS[k]![1];
      if ((code === 'MAR' && grade < 3) || (code === 'COMP' && grade < 5)) continue;
      await tx.classSubject.upsert({
        where: { schoolId_classId_subjectId: { schoolId, classId: cid, subjectId: sid } },
        create: { schoolId, classId: cid, subjectId: sid },
        update: {},
      });
    }
  }
  for (const [i, name] of DESIGNATIONS.entries()) {
    const did = id(400 + i);
    await tx.staffDesignation.upsert({
      where: { id: did },
      create: { id: did, schoolId, name },
      update: { name },
    });
  }
  void by;
}

/** The account's username (kept if it exists), with the school's counter moved past it. */
async function username_(
  tx: Tx,
  schoolId: string,
  code: string,
  kind: UsernameKind,
  userId: string,
  fullName: string,
): Promise<string> {
  const found = await tx.user.findUnique({ where: { id: userId }, select: { username: true } });
  let username = found?.username ?? null;
  if (!username) {
    const rows = await tx.$queryRaw<{ n: number }[]>`
      INSERT INTO username_sequences AS q (school_id, kind, next_value, updated_at)
      VALUES (${schoolId}::uuid, ${kind}::username_kind, 2, now())
      ON CONFLICT (school_id, kind)
      DO UPDATE SET next_value = q.next_value + 1, updated_at = now()
      RETURNING (q.next_value - 1)::int AS n`;
    username = `${code}${kind}${String(rows[0]!.n).padStart(4, '0')}`;
  }
  const profile = { fullName, username, status: 'active' as const };
  await tx.user.upsert({
    where: { id: userId },
    create: { id: userId, ...profile },
    update: profile,
  });
  return username.toUpperCase();
}

async function setPassword(tx: Tx, userId: string, passwordHash: string) {
  const credential = {
    passwordHash,
    mustChangePassword: false,
    passwordChangedAt: new Date(),
    tempPasswordIssuedAt: null,
  };
  await tx.credential.upsert({
    where: { userId },
    create: { userId, ...credential },
    update: credential,
  });
}

async function membership(tx: Tx, schoolId: string, userId: string, role: Role, by: string) {
  await tx.schoolMembership.upsert({
    where: { userId_schoolId_role: { userId, schoolId, role } },
    create: { userId, schoolId, role, status: 'active', createdBy: by },
    update: { status: 'active' },
  });
}
