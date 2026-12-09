import { HttpStatus, Injectable } from '@nestjs/common';
import { AcademicsService } from '../academics/academics.service.js';
import { AuditService } from '../audit/audit.service.js';
import { TimetableService } from '../timetable/timetable.service.js';
import { fromDbDate, toDbDate, todayInIndia } from '../common/dates.js';
import { ApiException } from '../common/errors.js';
import { PrismaService } from '../database/prisma.service.js';
import { withSchoolContext } from '../database/school-context.js';
import type { Prisma } from '../generated/prisma/client.js';
import { AssignmentsService } from '../staff/assignments.service.js';
import { StudentsService } from '../students/students.service.js';
import { TenancyService } from '../tenancy/tenancy.service.js';
import type { TenantContext } from '../tenancy/tenant-request.js';
import type {
  CreateNoticeDto,
  ListNoticesQuery,
  NoticeAudience,
  NoticeState,
  UpdateNoticeDto,
} from './notices.dto.js';

const SELECT = {
  id: true,
  title: true,
  body: true,
  category: true,
  audience: true,
  important: true,
  publishOn: true,
  expiresOn: true,
  status: true,
  createdAt: true,
  createdBy: true,
  withdrawnAt: true,
  sections: { select: { sectionId: true } },
} as const;
type Row = Prisma.NoticeGetPayload<{ select: typeof SELECT }>;

const bad = (code: string, message: string) =>
  new ApiException(HttpStatus.BAD_REQUEST, code, message);

/**
 * School notices (`notices`, `notice_sections`, owned by this module). Members with
 * notices.publish (Principal, Vice Principal, Admin) publish and withdraw; everyone reads current
 * notices meant for them: students see notices for everyone, for students or for their own section;
 * teachers see notices for everyone, for staff, for teaching staff and for the class sections they
 * teach (class teacher or subject teacher);
 * non-teaching staff see notices for everyone, for staff and for non-teaching staff.
 */
@Injectable()
export class NoticesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly tenancy: TenancyService,
    private readonly students: StudentsService,
    private readonly academics: AcademicsService,
    private readonly assignments: AssignmentsService,
    private readonly timetable: TimetableService,
  ) {}

  async list(tenant: TenantContext, query: ListNoticesQuery) {
    const state: NoticeState = query.state ?? 'current';
    const publisher =
      (await this.tenancy.checkAccess(tenant.schoolId, tenant.userId, 'notices.publish')) ===
      'allowed';
    if (!publisher && (state === 'scheduled' || state === 'withdrawn')) {
      throw new ApiException(
        HttpStatus.FORBIDDEN,
        'forbidden',
        'Only people who publish notices see scheduled and withdrawn notices',
      );
    }
    const today = toDbDate(todayInIndia());
    const byState: Record<NoticeState, Prisma.NoticeWhereInput> = {
      current: {
        status: 'published',
        publishOn: { lte: today },
        OR: [{ expiresOn: null }, { expiresOn: { gte: today } }],
      },
      scheduled: { status: 'published', publishOn: { gt: today } },
      expired: { status: 'published', expiresOn: { lt: today } },
      withdrawn: { status: 'withdrawn' },
    };
    const forMe = publisher ? undefined : await this.audienceFilter(tenant);
    const rows = await withSchoolContext(this.prisma, tenant.schoolId, (tx) =>
      tx.notice.findMany({
        where: { AND: [byState[state], ...(forMe ? [forMe] : [])] },
        orderBy: [{ publishOn: 'desc' }, { id: 'desc' }],
        take: 200,
        select: SELECT,
      }),
    );
    return { state, items: rows.map((r) => present(r, today)) };
  }

  async create(tenant: TenantContext, dto: CreateNoticeDto) {
    const today = todayInIndia();
    const publishOn = dto.publishOn ?? today;
    if (publishOn < today) {
      throw bad('past_date', 'Publish date must be today or later');
    }
    if (dto.expiresOn && dto.expiresOn < publishOn) {
      throw bad('expiry_before_publish', 'Expiry date must be on or after the publish date');
    }
    const sectionIds = dto.sectionIds ?? [];
    if ((dto.audience === 'sections') !== sectionIds.length > 0) {
      throw bad(
        'sections_mismatch',
        dto.audience === 'sections'
          ? 'Choose at least one class section'
          : 'Class sections are only for a notice to selected classes',
      );
    }
    const row = await withSchoolContext(this.prisma, tenant.schoolId, async (tx) => {
      if (sectionIds.length) {
        const found = await this.academics.sectionLabelsIn(tx, sectionIds);
        if (found.size !== sectionIds.length) {
          throw bad('section_not_found', 'A chosen section does not exist');
        }
      }
      const created = await tx.notice.create({
        data: {
          schoolId: tenant.schoolId,
          title: dto.title,
          body: dto.body || null,
          category: dto.category ?? 'general',
          audience: dto.audience,
          important: dto.important ?? false,
          publishOn: toDbDate(publishOn),
          expiresOn: dto.expiresOn ? toDbDate(dto.expiresOn) : null,
          createdBy: tenant.userId,
        },
        select: { id: true },
      });
      if (sectionIds.length) {
        await tx.noticeSection.createMany({
          data: sectionIds.map((sectionId) => ({
            schoolId: tenant.schoolId,
            noticeId: created.id,
            sectionId,
          })),
        });
      }
      await this.audit.recordIn(tx, {
        action: 'notices.published',
        schoolId: tenant.schoolId,
        actorUserId: tenant.userId,
        targetType: 'notice',
        targetId: created.id,
        newValue: { audience: dto.audience, important: dto.important ?? false },
      });
      return tx.notice.findUniqueOrThrow({ where: { id: created.id }, select: SELECT });
    });
    return present(row, toDbDate(today));
  }

  /** Which notices a member without notices.publish may read, from their roles. */
  private async audienceFilter(tenant: TenantContext): Promise<Prisma.NoticeWhereInput> {
    const roles = await this.tenancy.rolesOf(tenant.schoolId, tenant.userId);
    const audiences = new Set<NoticeAudience>(['all']);
    const or: Prisma.NoticeWhereInput[] = [];
    if (roles.includes('teacher')) {
      ['staff', 'teaching_staff'].forEach((a) => audiences.add(a as NoticeAudience));
      // Section notices: only for the sections this teacher teaches (user decision 2026-12-09),
      // from assignments or the timetable, as homework and marks use.
      const t = await this.assignments.teachingOf(tenant.schoolId, tenant.userId);
      const slots = await this.timetable.pairsOf(tenant);
      const mine = [
        ...new Set([
          ...(t.classTeacherSectionId ? [t.classTeacherSectionId] : []),
          ...t.subjects.map((x) => x.sectionId),
          ...slots.map((x) => x.sectionId),
        ]),
      ];
      if (mine.length) {
        or.push({ audience: 'sections', sections: { some: { sectionId: { in: mine } } } });
      }
    }
    if (roles.some((r) => r !== 'teacher' && r !== 'student' && r !== 'parent')) {
      ['staff', 'non_teaching_staff'].forEach((a) => audiences.add(a as NoticeAudience));
    }
    if (roles.includes('school_admin')) audiences.add('admins');
    if (roles.includes('student')) {
      audiences.add('students');
      const me = await this.students.studentSectionOf(tenant.schoolId, tenant.userId);
      if (me.sectionId) {
        or.push({ audience: 'sections', sections: { some: { sectionId: me.sectionId } } });
      }
    }
    return { OR: [{ audience: { in: [...audiences] } }, ...or] };
  }

  async update(tenant: TenantContext, id: string, dto: UpdateNoticeDto) {
    const today = todayInIndia();
    const row = await withSchoolContext(this.prisma, tenant.schoolId, async (tx) => {
      const found = await tx.notice.findUnique({ where: { id }, select: SELECT });
      if (!found) {
        throw new ApiException(HttpStatus.NOT_FOUND, 'not_found', 'Notice not found');
      }
      if (found.status === 'withdrawn') {
        throw new ApiException(HttpStatus.CONFLICT, 'withdrawn', 'This notice was withdrawn');
      }
      const oldPublish = fromDbDate(found.publishOn);
      const publishOn = dto.publishOn ?? oldPublish;
      if (publishOn < today && publishOn !== oldPublish) {
        throw bad('past_date', 'Publish date must be today or later');
      }
      const expiresOn =
        dto.expiresOn === undefined
          ? found.expiresOn && fromDbDate(found.expiresOn)
          : dto.expiresOn;
      if (expiresOn && expiresOn < publishOn) {
        throw bad('expiry_before_publish', 'Expiry date must be on or after the publish date');
      }
      const audience = dto.audience ?? found.audience;
      if ((audience === 'sections') !== (found.audience === 'sections')) {
        throw bad('sections_fixed', 'The class sections of a notice cannot be changed');
      }
      const updated = await tx.notice.update({
        where: { id },
        data: {
          title: dto.title,
          body: dto.body === undefined ? undefined : dto.body || null,
          category: dto.category,
          audience,
          important: dto.important,
          publishOn: toDbDate(publishOn),
          expiresOn: expiresOn ? toDbDate(expiresOn) : null,
        },
        select: SELECT,
      });
      await this.audit.recordIn(tx, {
        action: 'notices.updated',
        schoolId: tenant.schoolId,
        actorUserId: tenant.userId,
        targetType: 'notice',
        targetId: id,
        oldValue: { title: found.title, audience: found.audience, publishOn: oldPublish },
        newValue: { title: updated.title, audience, publishOn },
      });
      return updated;
    });
    return present(row, toDbDate(today));
  }

  async withdraw(tenant: TenantContext, id: string) {
    const row = await withSchoolContext(this.prisma, tenant.schoolId, async (tx) => {
      const found = await tx.notice.findUnique({ where: { id }, select: { status: true } });
      if (!found) {
        throw new ApiException(HttpStatus.NOT_FOUND, 'not_found', 'Notice not found');
      }
      if (found.status === 'withdrawn') {
        throw new ApiException(
          HttpStatus.CONFLICT,
          'already_withdrawn',
          'Notice already withdrawn',
        );
      }
      const updated = await tx.notice.update({
        where: { id },
        data: { status: 'withdrawn', withdrawnAt: new Date(), withdrawnBy: tenant.userId },
        select: SELECT,
      });
      await this.audit.recordIn(tx, {
        action: 'notices.withdrawn',
        schoolId: tenant.schoolId,
        actorUserId: tenant.userId,
        targetType: 'notice',
        targetId: id,
      });
      return updated;
    });
    return present(row, toDbDate(todayInIndia()));
  }
}

function present(r: Row, today: Date) {
  const state: NoticeState =
    r.status === 'withdrawn'
      ? 'withdrawn'
      : r.publishOn > today
        ? 'scheduled'
        : r.expiresOn && r.expiresOn < today
          ? 'expired'
          : 'current';
  return {
    id: r.id,
    title: r.title,
    body: r.body,
    category: r.category,
    audience: r.audience,
    sectionIds: r.sections.map((s) => s.sectionId),
    important: r.important,
    publishOn: fromDbDate(r.publishOn),
    expiresOn: fromDbDate(r.expiresOn),
    status: r.status,
    state,
    createdBy: r.createdBy,
    createdAt: r.createdAt.toISOString(),
  };
}
