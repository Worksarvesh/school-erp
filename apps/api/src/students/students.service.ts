import { HttpStatus, Injectable } from '@nestjs/common';
import { AcademicsService } from '../academics/academics.service.js';
import { AuditService } from '../audit/audit.service.js';
import {
  AccountsService,
  type IssuedCredentials,
  type PreparedPassword,
} from '../auth/accounts.service.js';
import { normalizePhone } from '../auth/identifier.js';
import { dbCall } from '../common/db-errors.js';
import { fromDbDate, toDbDate, todayInIndia } from '../common/dates.js';
import { ApiException } from '../common/errors.js';
import { PrismaService } from '../database/prisma.service.js';
import { withSchoolContext, withUserContext } from '../database/school-context.js';
import type { Prisma } from '../generated/prisma/client.js';
import type { TenantContext } from '../tenancy/tenant-request.js';
import { logoUrl, TenancyService } from '../tenancy/tenancy.service.js';
import { UsersService } from '../users/users.service.js';
import type {
  CreateStudentDto,
  EnrollStudentDto,
  ListStudentsQuery,
  UpdateStudentDto,
} from './students.dto.js';

type Tx = Prisma.TransactionClient;

const STUDENT_SELECT = {
  id: true,
  userId: true,
  fullName: true,
  admissionNumber: true,
  dateOfBirth: true,
  gender: true,
  status: true,
  guardianName: true,
  guardianPhone: true,
  guardianRelation: true,
  address: true,
  admittedAt: true,
  enrollments: {
    where: { status: 'active' },
    take: 1,
    select: { id: true, academicYearId: true, sectionId: true, rollNumber: true, startedOn: true },
  },
} as const;

type StudentRow = Prisma.StudentGetPayload<{ select: typeof STUDENT_SELECT }>;

const notFound = () => new ApiException(HttpStatus.NOT_FOUND, 'not_found', 'Student not found');
const badSection = () =>
  new ApiException(
    HttpStatus.BAD_REQUEST,
    'invalid_section',
    'Choose an active section of this school',
  );
const rollTaken = { conflict: 'This roll number is already used in the section' };

/**
 * Students and enrollments. Owns `students` and `student_enrollments`. Creating a student is the
 * admission (status admitted); the first active enrollment makes the student active.
 */
@Injectable()
export class StudentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly accounts: AccountsService,
    private readonly tenancy: TenancyService,
    private readonly users: UsersService,
    private readonly academics: AcademicsService,
  ) {}

  async list(tenant: TenantContext, query: ListStudentsQuery) {
    const { rows, usernames, sections } = await withSchoolContext(
      this.prisma,
      tenant.schoolId,
      async (tx) => {
        const rows = await tx.student.findMany({
          where: {
            status: query.status,
            ...(query.sectionId && {
              enrollments: { some: { sectionId: query.sectionId, status: 'active' } },
            }),
            ...(query.q && {
              OR: [
                { fullName: { contains: query.q, mode: 'insensitive' } },
                { admissionNumber: { contains: query.q, mode: 'insensitive' } },
              ],
            }),
            ...(query.cursor && { id: { gt: query.cursor } }),
          },
          orderBy: { id: 'asc' },
          take: query.limit + 1,
          select: STUDENT_SELECT,
        });
        const page = rows.slice(0, query.limit);
        return {
          rows,
          usernames: await this.users.findUsernamesIn(
            tx,
            page.map((r) => r.userId),
          ),
          sections: await this.academics.sectionLabelsIn(
            tx,
            page.flatMap((r) => r.enrollments.map((e) => e.sectionId)),
          ),
        };
      },
    );
    const page = rows.slice(0, query.limit);
    return {
      items: presentStudents(page, usernames, sections),
      nextCursor: rows.length > query.limit ? (page.at(-1)?.id ?? null) : null,
    };
  }

  async get(tenant: TenantContext, studentId: string) {
    const row = await withSchoolContext(this.prisma, tenant.schoolId, (tx) =>
      tx.student.findUnique({ where: { id: studentId }, select: STUDENT_SELECT }),
    );
    if (!row) {
      throw notFound();
    }
    return (await this.present(tenant, [row]))[0]!;
  }

  /** Admits a student with a login account (and optionally a section). Credentials shown once. */
  async create(
    tenant: TenantContext,
    dto: CreateStudentDto,
  ): Promise<{
    student: Awaited<ReturnType<StudentsService['get']>>;
    credentials: IssuedCredentials;
  }> {
    const guardianPhone = this.phone(dto.guardianPhone);
    const prepared = await this.accounts.prepare();
    const result = await dbCall(
      () =>
        withSchoolContext(this.prisma, tenant.schoolId, async (tx) => {
          const { studentId, credentials } = await this.insertStudent(
            tx,
            tenant,
            dto,
            prepared,
            guardianPhone,
          );
          const row = await tx.student.findUniqueOrThrow({
            where: { id: studentId },
            select: STUDENT_SELECT,
          });
          return { row, credentials };
        }),
      { conflict: 'Admission number or roll number already used in this school' },
    );
    await this.audit.record({
      action: 'students.created',
      schoolId: tenant.schoolId,
      actorUserId: tenant.userId,
      targetType: 'student',
      targetId: result.row.id,
      newValue: { status: result.row.status, enrolled: Boolean(dto.sectionId) },
    });
    const [student] = await this.present(tenant, [result.row]);
    return { student: student!, credentials: result.credentials };
  }

  /**
   * Admits a student inside an open school-context transaction, for an approved request (approvals
   * engine). `tenant` is the requester, who holds students.manage; the caller writes the audit
   * entries.
   */
  async createForApproval(
    tx: Tx,
    tenant: TenantContext,
    dto: CreateStudentDto,
    prepared: PreparedPassword,
  ): Promise<{ studentId: string; credentials: IssuedCredentials }> {
    return this.insertStudent(tx, tenant, dto, prepared, this.phone(dto.guardianPhone));
  }

  /** Account, membership, student row and (optionally) the enrollment. */
  private async insertStudent(
    tx: Tx,
    tenant: TenantContext,
    dto: CreateStudentDto,
    prepared: PreparedPassword,
    guardianPhone: string | null,
  ): Promise<{ studentId: string; credentials: IssuedCredentials }> {
    const account = await this.accounts.issue(tx, {
      schoolId: tenant.schoolId,
      actorUserId: tenant.userId,
      kind: 's',
      fullName: dto.fullName,
      permission: 'students.manage',
      prepared,
    });
    await this.tenancy.addMembership(tx, {
      schoolId: tenant.schoolId,
      userId: account.userId,
      role: 'student',
      createdBy: tenant.userId,
    });
    const student = await tx.student.create({
      data: {
        schoolId: tenant.schoolId,
        userId: account.userId,
        fullName: dto.fullName.trim(),
        admissionNumber: dto.admissionNumber.trim(),
        dateOfBirth: dto.dateOfBirth ? toDbDate(dto.dateOfBirth) : null,
        gender: dto.gender ?? null,
        guardianName: dto.guardianName?.trim() ?? null,
        guardianPhone,
        guardianRelation: dto.guardianRelation ?? null,
        address: dto.address?.trim() ?? null,
        createdBy: tenant.userId,
      },
      select: { id: true },
    });
    if (dto.sectionId) {
      await this.enrollInTx(tx, tenant, student.id, dto.sectionId, dto.rollNumber);
    }
    return { studentId: student.id, credentials: account.credentials };
  }

  async update(tenant: TenantContext, studentId: string, dto: UpdateStudentDto) {
    const guardianPhone =
      dto.guardianPhone !== undefined ? this.phone(dto.guardianPhone) : undefined;
    const { before, row } = await dbCall(() =>
      withSchoolContext(this.prisma, tenant.schoolId, async (tx) => {
        const current = await tx.student.findUnique({
          where: { id: studentId },
          select: { status: true, userId: true },
        });
        if (!current) {
          throw notFound();
        }
        const updated = await tx.student.update({
          where: { id: studentId },
          data: {
            fullName: dto.fullName?.trim(),
            dateOfBirth: dto.dateOfBirth ? toDbDate(dto.dateOfBirth) : undefined,
            gender: dto.gender,
            guardianName: dto.guardianName?.trim(),
            guardianPhone,
            guardianRelation: dto.guardianRelation,
            address: dto.address?.trim(),
            status: dto.status,
            updatedBy: tenant.userId,
          },
          select: STUDENT_SELECT,
        });
        if (dto.status && dto.status !== current.status) {
          const away = dto.status === 'inactive' || dto.status === 'transferred';
          await this.tenancy.setMembershipStatus(tx, {
            schoolId: tenant.schoolId,
            userId: current.userId,
            role: 'student',
            status: away ? 'suspended' : 'active',
          });
        }
        return { before: current.status, row: updated };
      }),
    );
    await this.audit.record({
      action: 'students.updated',
      schoolId: tenant.schoolId,
      actorUserId: tenant.userId,
      targetType: 'student',
      targetId: studentId,
      oldValue: { status: before },
      newValue: { status: row.status },
    });
    return (await this.present(tenant, [row]))[0]!;
  }

  /**
   * Puts the student in a section. Same academic year: the year's enrollment moves to the new
   * section. Another year: the active enrollment is closed (completed) and a new one starts.
   */
  async enroll(tenant: TenantContext, studentId: string, dto: EnrollStudentDto) {
    const row = await dbCall(
      () =>
        withSchoolContext(this.prisma, tenant.schoolId, async (tx) => {
          if (!(await tx.student.count({ where: { id: studentId } }))) {
            throw notFound();
          }
          await this.enrollInTx(tx, tenant, studentId, dto.sectionId, dto.rollNumber);
          return tx.student.findUniqueOrThrow({ where: { id: studentId }, select: STUDENT_SELECT });
        }),
      rollTaken,
    );
    await this.audit.record({
      action: 'students.enrolled',
      schoolId: tenant.schoolId,
      actorUserId: tenant.userId,
      targetType: 'student',
      targetId: studentId,
      newValue: { sectionId: dto.sectionId },
    });
    return (await this.present(tenant, [row]))[0]!;
  }

  async resetPassword(
    tenant: TenantContext,
    studentId: string,
    reason?: string,
    password?: string,
  ) {
    const student = await this.get(tenant, studentId);
    const prepared = await this.accounts.prepare(password);
    const credentials = await withSchoolContext(this.prisma, tenant.schoolId, (tx) =>
      this.accounts.reset(tx, {
        schoolId: tenant.schoolId,
        actorUserId: tenant.userId,
        userId: student.userId,
        permission: 'credentials.reset',
        prepared,
        reason,
      }),
    );
    await this.audit.record({
      action: 'students.password_reset',
      schoolId: tenant.schoolId,
      actorUserId: tenant.userId,
      category: 'security',
      targetType: 'student',
      targetId: studentId,
      reason,
    });
    return { credentials };
  }

  // Helpers -----------------------------------------------------------------------------------------

  /**
   * For the notices module: whether the member is a student of this school, and their current
   * section (null when not enrolled).
   */
  /** For notices to a class: the user ids of the students enrolled in a section. */
  async userIdsOfSection(schoolId: string, sectionId: string): Promise<string[]> {
    const rows = await withSchoolContext(this.prisma, schoolId, (tx) =>
      tx.studentEnrollment.findMany({
        where: { sectionId, status: 'active' },
        select: { student: { select: { userId: true } } },
      }),
    );
    return rows.flatMap((r) => (r.student.userId ? [r.student.userId] : []));
  }

  /** The student record of a signed-in member, or null. */
  async studentIdOf(schoolId: string, userId: string): Promise<string | null> {
    const row = await withSchoolContext(this.prisma, schoolId, (tx) =>
      tx.student.findUnique({ where: { userId }, select: { id: true, schoolId: true } }),
    );
    return row && row.schoolId === schoolId ? row.id : null;
  }

  async studentSectionOf(
    schoolId: string,
    userId: string,
  ): Promise<{ student: boolean; sectionId: string | null }> {
    return withSchoolContext(this.prisma, schoolId, async (tx) => {
      const st = await tx.student.findUnique({
        where: { userId },
        select: {
          schoolId: true,
          enrollments: { where: { status: 'active' }, select: { sectionId: true }, take: 1 },
        },
      });
      if (!st || st.schoolId !== schoolId) {
        return { student: false, sectionId: null };
      }
      return { student: true, sectionId: st.enrollments[0]?.sectionId ?? null };
    });
  }

  /**
   * For the attendance module: students with an active enrollment in a section, by roll number.
   * Null when the section does not exist in this school.
   */
  async roster(
    schoolId: string,
    sectionId: string,
  ): Promise<
    | { studentId: string; fullName: string; admissionNumber: string; rollNumber: number | null }[]
    | null
  > {
    return withSchoolContext(this.prisma, schoolId, async (tx) => {
      const section = await tx.section.findUnique({
        where: { id: sectionId },
        select: { id: true },
      });
      if (!section) {
        return null;
      }
      const rows = await tx.studentEnrollment.findMany({
        where: { sectionId, status: 'active' },
        orderBy: [{ rollNumber: { sort: 'asc', nulls: 'last' } }, { id: 'asc' }],
        select: {
          rollNumber: true,
          student: { select: { id: true, fullName: true, admissionNumber: true } },
        },
      });
      return rows.map((r) => ({
        studentId: r.student.id,
        fullName: r.student.fullName,
        admissionNumber: r.student.admissionNumber,
        rollNumber: r.rollNumber,
      }));
    });
  }

  private async enrollInTx(
    tx: Tx,
    tenant: TenantContext,
    studentId: string,
    sectionId: string,
    rollNumber?: number,
  ) {
    const section = await this.academics.sectionForEnrollment(tx, sectionId);
    if (!section) {
      throw badSection();
    }
    const today = toDbDate(todayInIndia());
    const sameYear = await tx.studentEnrollment.findFirst({
      where: { studentId, academicYearId: section.academicYearId },
      select: { id: true },
    });
    if (sameYear) {
      await tx.studentEnrollment.update({
        where: { id: sameYear.id },
        data: {
          sectionId,
          rollNumber: rollNumber ?? null,
          status: 'active',
          endedOn: null,
          endReason: null,
        },
        select: { id: true },
      });
    } else {
      await tx.studentEnrollment.updateMany({
        where: { studentId, status: 'active' },
        data: { status: 'completed', endedOn: today, endReason: 'Moved to a new academic year' },
      });
      await tx.studentEnrollment.create({
        data: {
          schoolId: tenant.schoolId,
          studentId,
          academicYearId: section.academicYearId,
          sectionId,
          rollNumber: rollNumber ?? null,
          startedOn: today,
          createdBy: tenant.userId,
        },
        select: { id: true },
      });
    }
    await tx.student.updateMany({
      where: { id: studentId, status: 'admitted' },
      data: { status: 'active' },
    });
  }

  private phone(raw?: string): string | null {
    if (!raw?.trim()) {
      return null;
    }
    const phone = normalizePhone(raw);
    if (!phone) {
      throw new ApiException(
        HttpStatus.BAD_REQUEST,
        'invalid_phone',
        'Enter a valid mobile number',
      );
    }
    return phone;
  }

  private async present(tenant: TenantContext, rows: StudentRow[]) {
    const [usernames, sections] = await Promise.all([
      this.users.findUsernames(
        tenant.schoolId,
        rows.map((r) => r.userId),
      ),
      this.academics.sectionLabels(
        tenant.schoolId,
        rows.flatMap((r) => r.enrollments.map((e) => e.sectionId)),
      ),
    ]);
    return presentStudents(rows, usernames, sections);
  }

  /**
   * Student App (GET /v1/me/student): the signed-in student's own record, with class, academic
   * year and the school's name and contacts. Null when the caller is not an active student.
   */
  async myStudentProfile(userId: string) {
    const memberships = await withUserContext(this.prisma, userId, (tx) =>
      tx.schoolMembership.findMany({
        where: { userId, role: 'student', status: 'active' },
        orderBy: { createdAt: 'asc' },
        select: { schoolId: true },
      }),
    );
    for (const { schoolId } of memberships) {
      const tenant = { schoolId, userId };
      const found = await withSchoolContext(this.prisma, schoolId, async (tx) => {
        const row = await tx.student.findFirst({
          where: { userId, status: { in: ['admitted', 'active'] } },
          select: STUDENT_SELECT,
        });
        if (!row) {
          return null;
        }
        const yearId = row.enrollments[0]?.academicYearId;
        const [school, year] = await Promise.all([
          tx.school.findUniqueOrThrow({
            where: { id: schoolId },
            select: {
              id: true,
              name: true,
              code: true,
              city: true,
              contactPhone: true,
              contactEmail: true,
              logoKey: true,
            },
          }),
          yearId
            ? tx.academicYear.findUnique({ where: { id: yearId }, select: { name: true } })
            : null,
        ]);
        return { row, school, yearName: year?.name ?? null };
      });
      if (found) {
        // The user id stays inside the API.
        const [card] = (await this.present(tenant, [found.row])).map(
          ({ userId: _userId, enrollment, ...student }) => ({
            ...student,
            enrollment: enrollment && { ...enrollment, academicYearName: found.yearName },
            school: (({ logoKey, ...school }) => ({
              ...school,
              logoUrl: logoUrl(schoolId, logoKey),
            }))(found.school),
          }),
        );
        return card!;
      }
    }
    return null;
  }

  /**
   * For the syllabus module, inside its school-context transaction: the caller's own student
   * record and its active enrollment. Null when the caller is not a student of this school.
   */
  async ownEnrollment(
    tx: Tx,
    userId: string,
  ): Promise<{
    studentId: string;
    enrollment: { academicYearId: string; sectionId: string } | null;
  } | null> {
    const student = await tx.student.findUnique({
      where: { userId },
      select: {
        id: true,
        enrollments: {
          where: { status: 'active' },
          take: 1,
          select: { academicYearId: true, sectionId: true },
        },
      },
    });
    return student ? { studentId: student.id, enrollment: student.enrollments[0] ?? null } : null;
  }
}

/** API shape of student rows, with usernames and section labels looked up by the caller. */
function presentStudents(
  rows: StudentRow[],
  usernames: Map<string, string>,
  sections: Map<string, { className: string; name: string; grade: number }>,
) {
  return rows.map(({ enrollments, ...r }) => {
    const e = enrollments[0];
    const section = e ? sections.get(e.sectionId) : undefined;
    return {
      ...r,
      dateOfBirth: fromDbDate(r.dateOfBirth),
      username: usernames.get(r.userId) ?? null,
      enrollment: e
        ? {
            id: e.id,
            academicYearId: e.academicYearId,
            sectionId: e.sectionId,
            rollNumber: e.rollNumber,
            startedOn: fromDbDate(e.startedOn),
            className: section?.className ?? null,
            sectionName: section?.name ?? null,
            grade: section?.grade ?? null,
          }
        : null,
    };
  });
}
