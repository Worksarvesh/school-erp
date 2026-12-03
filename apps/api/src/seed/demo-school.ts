import type { PrismaClient } from '../generated/prisma/client.js';
import { DEMO_SCHOOLS } from './demo-data.js';

/**
 * Demo school setup for Sunrise (sch0001): academic year, timings, classes, sections, subjects and
 * designations. No staff or students: the Principal adds them in the app.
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

export async function seedDemoSchool(prisma: PrismaClient): Promise<void> {
  const schoolId = SUNRISE.id;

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
  for (let grade = 1; grade <= 10; grade++) {
    const cid = id(200 + grade);
    const cls = { schoolId, name: `Class ${grade}`, grade, displayOrder: grade };
    await prisma.class.upsert({ where: { id: cid }, create: { id: cid, ...cls }, update: cls });
    for (const [j, name] of SECTIONS(grade).entries()) {
      const secId = id(300 + grade * 10 + j);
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
  for (const [i, name] of DESIGNATIONS.entries()) {
    const did = id(400 + i);
    await prisma.staffDesignation.upsert({
      where: { id: did },
      create: { id: did, schoolId, name },
      update: { name },
    });
  }
}
