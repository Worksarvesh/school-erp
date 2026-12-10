import { HttpStatus, Injectable } from '@nestjs/common';
import { fromDbDate, toDbDate, todayInIndia } from '../common/dates.js';
import { ApiException } from '../common/errors.js';
import { PrismaService } from '../database/prisma.service.js';
import { withSchoolContext } from '../database/school-context.js';
import type { Prisma } from '../generated/prisma/client.js';
import type { TenantContext } from '../tenancy/tenant-request.js';
import type { ListAssignmentsQuery, TeacherAssignmentChangeDto } from './assignments.dto.js';

type Tx = Prisma.TransactionClient;

const SELECT = {
  id: true,
  type: true,
  validFrom: true,
  validTo: true,
  approvalRequestId: true,
  academicYearId: true,
  staff: { select: { id: true, fullName: true } },
  section: { select: { id: true, name: true, class: { select: { id: true, name: true } } } },
  subject: { select: { id: true, name: true } },
} as const;

const conflict = (code: string, message: string) =>
  new ApiException(HttpStatus.CONFLICT, code, message);

/**
 * Class teacher and subject teacher assignments (`teacher_assignments`, owned by the staff
 * module). History is never overwritten: a change closes the open row and inserts a new one.
 * `staff.class_teacher_section_id` is kept in step with the open class-teacher row until a later
 * release removes it (expand, then contract).
 */
@Injectable()
export class AssignmentsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(tenant: TenantContext, query: ListAssignmentsQuery) {
    const rows = await withSchoolContext(this.prisma, tenant.schoolId, (tx) =>
      tx.teacherAssignment.findMany({
        where: {
          staffId: query.staffId,
          sectionId: query.sectionId,
          ...(!query.includeEnded && { validTo: null }),
        },
        orderBy: [{ validFrom: 'desc' }, { id: 'desc' }],
        take: 500,
        select: SELECT,
      }),
    );
    return { items: rows.map(present) };
  }

  /**
   * For the attendance module: what the signed-in member teaches. The class-teacher section comes
   * from the staff row (kept in step with the open class-teacher assignment); subjects from open
   * subject-teacher assignments. Empty when the member has no active staff record.
   */
  async teachingOf(
    schoolId: string,
    userId: string,
  ): Promise<{
    classTeacherSectionId: string | null;
    subjects: { sectionId: string; subjectId: string }[];
  }> {
    return withSchoolContext(this.prisma, schoolId, async (tx) => {
      const staff = await tx.staff.findFirst({
        where: { userId, status: 'active' },
        select: { id: true, classTeacherSectionId: true },
      });
      if (!staff) {
        return { classTeacherSectionId: null, subjects: [] };
      }
      const rows = await tx.teacherAssignment.findMany({
        where: {
          staffId: staff.id,
          type: 'subject_teacher',
          validTo: null,
          subjectId: { not: null },
        },
        select: { sectionId: true, subjectId: true },
      });
      return {
        classTeacherSectionId: staff.classTeacherSectionId,
        subjects: rows.map((r) => ({ sectionId: r.sectionId, subjectId: r.subjectId! })),
      };
    });
  }

  /** First class-teacher assignment of a new teacher (teacher addition, direct or approved). */
  async openClassTeacher(
    tx: Tx,
    tenant: TenantContext,
    staffId: string,
    sectionId: string,
    approvalRequestId?: string,
  ): Promise<string> {
    const section = await this.section(tx, sectionId);
    const row = await tx.teacherAssignment.create({
      data: {
        schoolId: tenant.schoolId,
        academicYearId: section.academicYearId,
        staffId,
        sectionId,
        type: 'class_teacher',
        validFrom: toDbDate(todayInIndia()),
        approvalRequestId: approvalRequestId ?? null,
        createdBy: tenant.userId,
      },
      select: { id: true },
    });
    return row.id;
  }

  /**
   * Applies an approved teacher_assignment_change inside the decision's transaction. Conflicts
   * (section already has a class teacher, nothing to end) throw 409, so the request stays pending.
   * Returns the id of the assignment row created or closed.
   */
  async applyChange(
    tx: Tx,
    tenant: TenantContext,
    dto: TeacherAssignmentChangeDto,
    approvalRequestId: string,
  ): Promise<string> {
    const staff = await tx.staff.findUnique({
      where: { id: dto.staffId },
      select: { staffType: true, status: true },
    });
    if (!staff || staff.staffType !== 'teaching' || staff.status !== 'active') {
      throw new ApiException(
        HttpStatus.BAD_REQUEST,
        'invalid_teacher',
        'Choose an active teacher of this school',
      );
    }
    const subjectId = dto.role === 'subject_teacher' ? dto.subjectId : undefined;
    if (dto.action === 'end') {
      const open = await tx.teacherAssignment.findFirst({
        where: {
          staffId: dto.staffId,
          sectionId: dto.sectionId,
          type: dto.role,
          subjectId: subjectId ?? null,
          validTo: null,
        },
        select: { id: true },
      });
      if (!open) {
        throw conflict('not_assigned', 'This teacher does not have this assignment');
      }
      await this.close(tx, tenant, open.id);
      if (dto.role === 'class_teacher') {
        await this.syncClassTeacher(tx, tenant, dto.staffId, null);
      }
      return open.id;
    }

    const section = await this.section(tx, dto.sectionId);
    if (dto.role === 'class_teacher') {
      const taken = await tx.teacherAssignment.findFirst({
        where: { sectionId: dto.sectionId, type: 'class_teacher', validTo: null },
        select: { staffId: true },
      });
      if (taken) {
        throw conflict(
          taken.staffId === dto.staffId ? 'already_assigned' : 'section_has_class_teacher',
          taken.staffId === dto.staffId
            ? 'This teacher is already class teacher of this section'
            : 'This section already has a class teacher',
        );
      }
      // A teacher is class teacher of one section at a time: the old one ends today.
      const previous = await tx.teacherAssignment.findFirst({
        where: { staffId: dto.staffId, type: 'class_teacher', validTo: null },
        select: { id: true },
      });
      if (previous) {
        await this.close(tx, tenant, previous.id);
      }
    } else {
      const taken = await tx.teacherAssignment.findFirst({
        where: {
          sectionId: dto.sectionId,
          subjectId,
          type: 'subject_teacher',
          validTo: null,
        },
        select: { staffId: true },
      });
      if (taken) {
        throw conflict(
          taken.staffId === dto.staffId ? 'already_assigned' : 'subject_has_teacher',
          taken.staffId === dto.staffId
            ? 'This teacher already teaches this subject in this section'
            : 'This subject already has a teacher in this section',
        );
      }
    }
    const row = await tx.teacherAssignment.create({
      data: {
        schoolId: tenant.schoolId,
        academicYearId: section.academicYearId,
        staffId: dto.staffId,
        sectionId: dto.sectionId,
        subjectId: subjectId ?? null,
        type: dto.role,
        validFrom: toDbDate(todayInIndia()),
        approvalRequestId,
        createdBy: tenant.userId,
      },
      select: { id: true },
    });
    if (dto.role === 'class_teacher') {
      await this.syncClassTeacher(tx, tenant, dto.staffId, dto.sectionId);
    }
    return row.id;
  }

  /** Ends the teacher's open class-teacher row (class teacher cleared on the staff record). */
  async endClassTeacher(tx: Tx, tenant: TenantContext, staffId: string): Promise<void> {
    const open = await tx.teacherAssignment.findMany({
      where: { staffId, type: 'class_teacher', validTo: null },
      select: { id: true },
    });
    for (const row of open) {
      await this.close(tx, tenant, row.id);
    }
  }

  /** Ends every open assignment of a teacher (staff member deactivated). */
  async endAll(tx: Tx, tenant: TenantContext, staffId: string): Promise<void> {
    await tx.teacherAssignment.updateMany({
      where: { staffId, validTo: null },
      data: { validTo: toDbDate(todayInIndia()), endedBy: tenant.userId },
    });
  }

  private async close(tx: Tx, tenant: TenantContext, id: string) {
    await tx.teacherAssignment.update({
      where: { id },
      data: { validTo: toDbDate(todayInIndia()), endedBy: tenant.userId },
      select: { id: true },
    });
  }

  private async syncClassTeacher(
    tx: Tx,
    tenant: TenantContext,
    staffId: string,
    sectionId: string | null,
  ) {
    await tx.staff.update({
      where: { id: staffId },
      data: { classTeacherSectionId: sectionId, updatedBy: tenant.userId },
      select: { id: true },
    });
  }

  private async section(tx: Tx, sectionId: string) {
    const section = await tx.section.findUnique({
      where: { id: sectionId },
      select: { academicYearId: true, status: true },
    });
    if (section?.status !== 'active') {
      throw new ApiException(
        HttpStatus.BAD_REQUEST,
        'invalid_section',
        'Choose an active section of this school',
      );
    }
    return section;
  }
}

function present(row: { validFrom: Date; validTo: Date | null; [key: string]: unknown }) {
  return {
    ...row,
    validFrom: fromDbDate(row.validFrom),
    validTo: fromDbDate(row.validTo),
    current: row.validTo === null,
  };
}
