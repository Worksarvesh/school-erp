import { todayInIndia } from '../common/dates.js';
import { uuidv7 } from '../common/uuid.js';
import type { PrismaClient } from '../generated/prisma/client.js';
import { DEMO_SCHOOLS } from './demo-data.js';

/**
 * Sample daily attendance for Sunrise (sch0001), so the monthly and history screens have
 * something to show: every section with students and a class teacher gets a daily sheet for each
 * working day (Monday-Saturday, no student holiday) from the start of the academic year to
 * yesterday. Each student has their own absence rate (3-27%), so percentages differ, and a
 * student's mark for a day is always the same. Days that already have a daily sheet are left
 * alone, so running it again changes nothing and real attendance is never overwritten.
 * Runs as the owner role.
 */
const SUNRISE = DEMO_SCHOOLS[0];
const YEAR_START = '2026-04-01';

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const iso = (d: Date) => d.toISOString().slice(0, 10);
const day = (s: string) => new Date(`${s}T00:00:00.000Z`);

export async function seedDemoAttendance(prisma: PrismaClient): Promise<{ sheets: number }> {
  const schoolId = SUNRISE.id;
  const yesterday = iso(new Date(day(todayInIndia()).getTime() - 86_400_000));
  if (yesterday < YEAR_START) return { sheets: 0 };

  const teachers = await prisma.staff.findMany({
    where: { schoolId, status: 'active', classTeacherSectionId: { not: null } },
    select: { userId: true, classTeacherSectionId: true },
  });
  const holidays = await prisma.calendarEvent.findMany({
    where: {
      schoolId,
      status: 'active',
      kind: { not: 'event' },
      audience: { in: ['whole_school', 'students'] },
      endsOn: { gte: day(YEAR_START) },
    },
    select: { startsOn: true, endsOn: true },
  });
  const off = (d: string) => holidays.some((h) => iso(h.startsOn) <= d && d <= iso(h.endsOn));

  let sheets = 0;
  for (const t of teachers) {
    const sectionId = t.classTeacherSectionId!;
    const students = (
      await prisma.studentEnrollment.findMany({
        where: { schoolId, sectionId, status: 'active' },
        select: { studentId: true },
      })
    ).map((e) => e.studentId);
    if (!students.length) continue;
    const taken = new Set(
      (
        await prisma.attendanceRegister.findMany({
          where: { schoolId, sectionId, kind: 'daily' },
          select: { date: true },
        })
      ).map((r) => iso(r.date)),
    );
    const registers: {
      id: string;
      schoolId: string;
      sectionId: string;
      date: Date;
      kind: 'daily';
      takenBy: string;
      createdBy: string;
    }[] = [];
    const marks: {
      schoolId: string;
      registerId: string;
      studentId: string;
      status: 'present' | 'absent';
    }[] = [];
    for (let d = day(YEAR_START); iso(d) <= yesterday; d = new Date(d.getTime() + 86_400_000)) {
      const date = iso(d);
      if (d.getUTCDay() === 0 || off(date) || taken.has(date)) continue;
      const id = uuidv7();
      registers.push({
        id,
        schoolId,
        sectionId,
        date: d,
        kind: 'daily',
        takenBy: t.userId,
        createdBy: t.userId,
      });
      for (const studentId of students) {
        const rate = 3 + (hash(studentId) % 25);
        const absent = hash(`${studentId}|${date}`) % 100 < rate;
        marks.push({ schoolId, registerId: id, studentId, status: absent ? 'absent' : 'present' });
      }
    }
    if (!registers.length) continue;
    await prisma.$transaction([
      prisma.attendanceRegister.createMany({ data: registers }),
      prisma.attendanceMark.createMany({ data: marks }),
    ]);
    sheets += registers.length;
  }
  return { sheets };
}
