import { HttpStatus, Injectable } from '@nestjs/common';
import { AuditService } from '../audit/audit.service.js';
import { fromDbDate, toDbDate, todayInIndia } from '../common/dates.js';
import { ApiException } from '../common/errors.js';
import { PrismaService } from '../database/prisma.service.js';
import { withSchoolContext } from '../database/school-context.js';
import type { Prisma } from '../generated/prisma/client.js';
import type { TenantContext } from '../tenancy/tenant-request.js';
import type {
  CalendarAudienceKey,
  CreateEventDto,
  HolidayKind,
  HolidayPayload,
} from './calendar.dto.js';

type Tx = Prisma.TransactionClient;

const SELECT = {
  id: true,
  name: true,
  kind: true,
  audience: true,
  startsOn: true,
  endsOn: true,
  description: true,
  status: true,
  approvalRequestId: true,
  createdAt: true,
} as const;
type Row = Prisma.CalendarEventGetPayload<{ select: typeof SELECT }>;

const KIND_BY_LABEL: Record<string, HolidayKind> = {
  'public holiday': 'public_holiday',
  'school holiday': 'school_holiday',
  vacation: 'vacation',
  'exam break': 'exam_break',
};
const AUDIENCE_BY_LABEL: Record<string, CalendarAudienceKey> = {
  'whole school': 'whole_school',
  'students only': 'students',
  'staff only': 'staff',
};
const MULTI_DAY: HolidayKind[] = ['vacation', 'exam_break'];

const bad = (code: string, message: string) =>
  new ApiException(HttpStatus.BAD_REQUEST, code, message);

/**
 * The school calendar (`calendar_events`, owned by this module): holidays from approved holiday
 * requests, and events added directly by members with calendar.manage. Entries are cancelled,
 * never deleted.
 */
@Injectable()
export class CalendarService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async list(tenant: TenantContext, from: string, to: string, includeCancelled = false) {
    if (to < from) {
      throw bad('bad_range', '"to" must be on or after "from"');
    }
    if (Date.parse(to) - Date.parse(from) > 400 * 86_400_000) {
      throw bad('range_too_long', 'Ask for at most 400 days at a time');
    }
    const rows = await withSchoolContext(this.prisma, tenant.schoolId, (tx) =>
      tx.calendarEvent.findMany({
        where: {
          startsOn: { lte: toDbDate(to) },
          endsOn: { gte: toDbDate(from) },
          ...(!includeCancelled && { status: 'active' }),
        },
        orderBy: [{ startsOn: 'asc' }, { id: 'asc' }],
        take: 500,
        select: SELECT,
      }),
    );
    return { from, to, items: rows.map(present) };
  }

  async createEvent(tenant: TenantContext, dto: CreateEventDto) {
    const endsOn = dto.endsOn ?? dto.startsOn;
    if (endsOn < dto.startsOn) {
      throw bad('bad_range', 'End date must be on or after the start date');
    }
    if (endsOn < todayInIndia()) {
      throw bad('past_date', 'An event must end today or later');
    }
    const row = await withSchoolContext(this.prisma, tenant.schoolId, async (tx) => {
      const created = await tx.calendarEvent.create({
        data: {
          schoolId: tenant.schoolId,
          name: dto.name,
          kind: 'event',
          audience: dto.audience ?? 'whole_school',
          startsOn: toDbDate(dto.startsOn),
          endsOn: toDbDate(endsOn),
          description: dto.description || null,
          createdBy: tenant.userId,
        },
        select: SELECT,
      });
      await this.audit.recordIn(tx, {
        action: 'calendar.event_added',
        schoolId: tenant.schoolId,
        actorUserId: tenant.userId,
        targetType: 'calendar_event',
        targetId: created.id,
      });
      return created;
    });
    return present(row);
  }

  async cancel(tenant: TenantContext, id: string) {
    const row = await withSchoolContext(this.prisma, tenant.schoolId, async (tx) => {
      const found = await tx.calendarEvent.findUnique({ where: { id }, select: { status: true } });
      if (!found) {
        throw new ApiException(HttpStatus.NOT_FOUND, 'not_found', 'Calendar entry not found');
      }
      if (found.status === 'cancelled') {
        throw new ApiException(HttpStatus.CONFLICT, 'already_cancelled', 'Already cancelled');
      }
      const updated = await tx.calendarEvent.update({
        where: { id },
        data: { status: 'cancelled', cancelledAt: new Date(), cancelledBy: tenant.userId },
        select: SELECT,
      });
      await this.audit.recordIn(tx, {
        action: 'calendar.cancelled',
        schoolId: tenant.schoolId,
        actorUserId: tenant.userId,
        targetType: 'calendar_event',
        targetId: id,
      });
      return updated;
    });
    return present(row);
  }

  /**
   * For the approvals module, inside its decision transaction: adds the holiday of an approved
   * holiday request, or changes the one named by eventId. Returns the calendar entry id.
   */
  async applyHoliday(
    tx: Tx,
    tenant: TenantContext,
    p: HolidayPayload,
    approvalRequestId: string,
  ): Promise<string> {
    const kind =
      KIND_BY_LABEL[
        String(p.kind ?? '')
          .trim()
          .toLowerCase()
      ] ?? 'school_holiday';
    const audience =
      AUDIENCE_BY_LABEL[
        String(p.audience ?? '')
          .trim()
          .toLowerCase()
      ] ?? 'whole_school';
    const endsOn = MULTI_DAY.includes(kind) && p.to ? p.to : p.from;
    if (endsOn < p.from) {
      throw new ApiException(
        HttpStatus.CONFLICT,
        'bad_range',
        'The holiday ends before it starts; reject this request',
      );
    }
    const data = {
      name: p.name.trim().slice(0, 200),
      kind,
      audience,
      startsOn: toDbDate(p.from),
      endsOn: toDbDate(endsOn),
      description: p.note?.trim().slice(0, 1000) || null,
      approvalRequestId,
      updatedBy: tenant.userId,
    };
    if (p.eventId) {
      const found = await tx.calendarEvent.findUnique({
        where: { id: p.eventId },
        select: { status: true, kind: true },
      });
      if (!found || found.status !== 'active' || found.kind === 'event') {
        throw new ApiException(
          HttpStatus.CONFLICT,
          'holiday_gone',
          'The holiday this request changes no longer exists',
        );
      }
      await tx.calendarEvent.update({ where: { id: p.eventId }, data });
      await this.audit.recordIn(tx, {
        action: 'calendar.holiday_changed',
        schoolId: tenant.schoolId,
        actorUserId: tenant.userId,
        targetType: 'calendar_event',
        targetId: p.eventId,
      });
      return p.eventId;
    }
    const created = await tx.calendarEvent.create({
      data: { ...data, schoolId: tenant.schoolId, createdBy: tenant.userId },
      select: { id: true },
    });
    await this.audit.recordIn(tx, {
      action: 'calendar.holiday_added',
      schoolId: tenant.schoolId,
      actorUserId: tenant.userId,
      targetType: 'calendar_event',
      targetId: created.id,
      newValue: { kind, audience },
    });
    return created.id;
  }

  /** For the attendance module: the active holiday for students on that day, if any. */
  async studentHolidayOn(schoolId: string, date: string): Promise<string | null> {
    const row = await withSchoolContext(this.prisma, schoolId, (tx) =>
      tx.calendarEvent.findFirst({
        where: {
          status: 'active',
          kind: { not: 'event' },
          audience: { in: ['whole_school', 'students'] },
          startsOn: { lte: toDbDate(date) },
          endsOn: { gte: toDbDate(date) },
        },
        select: { name: true },
      }),
    );
    return row?.name ?? null;
  }
}

function present(r: Row) {
  return {
    id: r.id,
    name: r.name,
    kind: r.kind,
    holiday: r.kind !== 'event',
    audience: r.audience,
    startsOn: fromDbDate(r.startsOn),
    endsOn: fromDbDate(r.endsOn),
    description: r.description,
    status: r.status,
    approvalRequestId: r.approvalRequestId,
    createdAt: r.createdAt.toISOString(),
  };
}
