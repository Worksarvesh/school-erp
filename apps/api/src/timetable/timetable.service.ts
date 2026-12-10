import { HttpStatus, Injectable } from '@nestjs/common';
import { AcademicsService } from '../academics/academics.service.js';
import { AuditService } from '../audit/audit.service.js';
import { dbCall } from '../common/db-errors.js';
import { ApiException } from '../common/errors.js';
import { PrismaService } from '../database/prisma.service.js';
import { withSchoolContext } from '../database/school-context.js';
import { StaffService } from '../staff/staff.service.js';
import { StudentsService } from '../students/students.service.js';
import type { TenantContext } from '../tenancy/tenant-request.js';
import type { SaveTimetableDto } from './timetable.dto.js';

export interface Slot {
  sectionId: string;
  day: number;
  periodNo: number;
  staffId: string;
  subjectId: string | null;
}

export interface TimetableConfig {
  periods: number;
  periodMinutes: number;
  startsAt: string;
  breakAfter: number;
  breakMinutes: number;
}

const SLOT = {
  sectionId: true,
  day: true,
  periodNo: true,
  staffId: true,
  subjectId: true,
} as const;
const CONFIG = {
  periods: true,
  periodMinutes: true,
  startsAt: true,
  breakAfter: true,
  breakMinutes: true,
} as const;

/** Used until the school saves its own settings (7 periods of 45 min from 08:00, break after 4). */
export const DEFAULT_CONFIG: TimetableConfig = {
  periods: 7,
  periodMinutes: 45,
  startsAt: '08:00',
  breakAfter: 4,
  breakMinutes: 30,
};

const bad = (code: string, message: string) =>
  new ApiException(HttpStatus.BAD_REQUEST, code, message);

/**
 * The school's weekly timetable (`timetable_config`, `timetable_slots`, owned by this module).
 * Saved whole by the Admin timetable screen; a teacher is never booked in two sections at once.
 */
@Injectable()
export class TimetableService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly staff: StaffService,
    private readonly academics: AcademicsService,
    private readonly students: StudentsService,
  ) {}

  async get(tenant: TenantContext) {
    const [config, slots] = await withSchoolContext(this.prisma, tenant.schoolId, (tx) =>
      Promise.all([
        tx.timetableConfig.findUnique({ where: { schoolId: tenant.schoolId }, select: CONFIG }),
        tx.timetableSlot.findMany({
          orderBy: [{ sectionId: 'asc' }, { day: 'asc' }, { periodNo: 'asc' }],
          select: SLOT,
        }),
      ]),
    );
    return { config: config ?? DEFAULT_CONFIG, saved: !!config, slots };
  }

  /**
   * The signed-in student's own section: the period settings and that section's periods with
   * times, subject and teacher names. No slots when the caller is not an enrolled student.
   */
  async own(tenant: TenantContext) {
    const { sectionId } = await this.students.studentSectionOf(tenant.schoolId, tenant.userId);
    const config = await this.config(tenant.schoolId);
    if (!sectionId) return { config, sectionId: null, slots: [] };
    const slots = await this.slots(tenant.schoolId, { sectionId });
    const [teachers, subjects] = await Promise.all([
      this.staff.brief(tenant.schoolId, { ids: [...new Set(slots.map((s) => s.staffId))] }),
      this.academics.subjectLabels(
        tenant.schoolId,
        slots.flatMap((s) => (s.subjectId ? [s.subjectId] : [])),
      ),
    ]);
    const names = new Map(teachers.map((t) => [t.id, t.fullName]));
    return {
      config,
      sectionId,
      slots: slots.map((s) => ({
        day: s.day,
        periodNo: s.periodNo,
        ...periodTimes(config, s.periodNo),
        subjectName: s.subjectId ? (subjects.get(s.subjectId) ?? '') : '',
        teacherName: names.get(s.staffId) ?? '',
      })),
    };
  }

  async save(tenant: TenantContext, dto: SaveTimetableDto) {
    const c = dto.config;
    if (c.breakAfter >= c.periods) {
      throw bad('bad_break', 'The break must come after a period before the last one');
    }
    const seenSlot = new Set<string>();
    const seenTeacher = new Map<string, string>();
    for (const s of dto.slots) {
      if (s.periodNo > c.periods) {
        throw bad('period_out_of_range', `Period ${s.periodNo} is after the last period`);
      }
      const k = `${s.sectionId}|${s.day}|${s.periodNo}`;
      if (seenSlot.has(k)) throw bad('duplicate_slot', 'A period is listed twice');
      seenSlot.add(k);
      const t = `${s.staffId}|${s.day}|${s.periodNo}`;
      const other = seenTeacher.get(t);
      if (other && other !== s.sectionId) {
        throw new ApiException(
          HttpStatus.CONFLICT,
          'teacher_clash',
          `A teacher is booked in two classes on day ${s.day + 1}, period ${s.periodNo}`,
        );
      }
      seenTeacher.set(t, s.sectionId);
    }
    const staffIds = [...new Set(dto.slots.map((s) => s.staffId))];
    const teachers = await this.staff.brief(tenant.schoolId, { ids: staffIds, teachingOnly: true });
    if (teachers.length !== staffIds.length) {
      throw bad('not_a_teacher', 'Only active teaching staff can take a period');
    }
    await dbCall(() =>
      withSchoolContext(this.prisma, tenant.schoolId, async (tx) => {
        const data = { ...c, updatedBy: tenant.userId };
        await tx.timetableConfig.upsert({
          where: { schoolId: tenant.schoolId },
          create: { schoolId: tenant.schoolId, ...c, createdBy: tenant.userId },
          update: data,
        });
        await tx.timetableSlot.deleteMany({});
        if (dto.slots.length) {
          await tx.timetableSlot.createMany({
            data: dto.slots.map((s) => ({
              schoolId: tenant.schoolId,
              sectionId: s.sectionId,
              day: s.day,
              periodNo: s.periodNo,
              staffId: s.staffId,
              subjectId: s.subjectId ?? null,
              createdBy: tenant.userId,
            })),
          });
        }
        await this.audit.recordIn(tx, {
          action: 'timetable.saved',
          schoolId: tenant.schoolId,
          actorUserId: tenant.userId,
          targetType: 'timetable',
          targetId: tenant.schoolId,
          metadata: { periods: c.periods, slots: dto.slots.length },
        });
      }),
    );
    return this.get(tenant);
  }

  /**
   * The class and subject pairs the signed-in teacher takes this year, from their periods. A period
   * saved without a subject counts for the subjects assigned to the teacher.
   */
  async pairsOf(tenant: TenantContext): Promise<{ sectionId: string; subjectId: string }[]> {
    const [me] = await this.staff.brief(tenant.schoolId, {
      userId: tenant.userId,
      teachingOnly: true,
    });
    const year = await this.academics.activeYear(tenant.schoolId);
    if (!me || !year) return [];
    const pairs = new Map<string, { sectionId: string; subjectId: string }>();
    for (const slot of await this.slots(tenant.schoolId, { staffId: me.id })) {
      if (!year.sectionIds.has(slot.sectionId)) continue;
      const subjects = slot.subjectId ? [slot.subjectId] : me.subjects.map((s) => s.id);
      for (const subjectId of subjects) {
        pairs.set(`${slot.sectionId}|${subjectId}`, { sectionId: slot.sectionId, subjectId });
      }
    }
    return [...pairs.values()];
  }

  /** For the leave module: the settings and the slots matching a filter. */
  async config(schoolId: string): Promise<TimetableConfig> {
    const row = await withSchoolContext(this.prisma, schoolId, (tx) =>
      tx.timetableConfig.findUnique({ where: { schoolId }, select: CONFIG }),
    );
    return row ?? DEFAULT_CONFIG;
  }

  async slots(
    schoolId: string,
    where: { staffId?: string; day?: number; periodNo?: number; sectionId?: string },
  ): Promise<Slot[]> {
    return withSchoolContext(this.prisma, schoolId, (tx) =>
      tx.timetableSlot.findMany({
        where,
        orderBy: [{ day: 'asc' }, { periodNo: 'asc' }],
        select: SLOT,
      }),
    );
  }
}

/** 'HH:MM' start and end of a period (1-based), with the break after `breakAfter`. */
export function periodTimes(c: TimetableConfig, periodNo: number): { from: string; to: string } {
  const [h, m] = c.startsAt.split(':').map(Number) as [number, number];
  const i = periodNo - 1;
  const start =
    h * 60 + m + i * c.periodMinutes + (c.breakAfter > 0 && i >= c.breakAfter ? c.breakMinutes : 0);
  const f = (x: number) =>
    `${String(Math.floor(x / 60) % 24).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`;
  return { from: f(start), to: f(start + c.periodMinutes) };
}
