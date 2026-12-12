import { HttpStatus, Injectable } from '@nestjs/common';
import { AuditService } from '../audit/audit.service.js';
import {
  AccountsService,
  type IssuedCredentials,
  type PreparedPassword,
} from '../auth/accounts.service.js';
import { normalizePhone } from '../auth/identifier.js';
import { dbCall } from '../common/db-errors.js';
import { fromDbDate, toDbDate } from '../common/dates.js';
import { ApiException } from '../common/errors.js';
import { PrismaService } from '../database/prisma.service.js';
import { withSchoolContext } from '../database/school-context.js';
import type { Role, UsernameKind } from '../generated/prisma/enums.js';
import type { PermissionKey } from '../tenancy/permissions.js';
import type { TenantContext } from '../tenancy/tenant-request.js';
import { TenancyService } from '../tenancy/tenancy.service.js';
import { UsersService } from '../users/users.service.js';
import { AssignmentsService } from './assignments.service.js';
import type {
  CreateDesignationDto,
  CreateStaffDto,
  ListStaffQuery,
  StaffTypeKey,
  UpdateDesignationDto,
  UpdateStaffDto,
} from './staff.dto.js';

/** What each staff type is in the school: membership role, username code, permission to add. */
const TYPE: Record<StaffTypeKey, { role: Role; kind: UsernameKind; permission: PermissionKey }> = {
  admin: { role: 'school_admin', kind: 'a', permission: 'staff.leadership.manage' },
  vice_principal: { role: 'vice_principal', kind: 'vp', permission: 'staff.leadership.manage' },
  teaching: { role: 'teacher', kind: 'ts', permission: 'staff.manage' },
  non_teaching: { role: 'non_teaching_staff', kind: 'nts', permission: 'staff.manage' },
};

const STAFF_SELECT = {
  id: true,
  userId: true,
  fullName: true,
  staffType: true,
  mobile: true,
  email: true,
  joiningDate: true,
  status: true,
  gender: true,
  classTeacherSectionId: true,
  createdAt: true,
  designation: { select: { id: true, name: true } },
  subjects: {
    select: { subject: { select: { id: true, name: true } } },
    orderBy: { createdAt: 'asc' },
  },
} as const;

type StaffRow = {
  userId: string;
  joiningDate: Date | null;
  subjects?: { subject: { id: string; name: string } }[];
} & Record<string, unknown>;
type Tx = Parameters<Parameters<typeof withSchoolContext>[2]>[0];

const notFound = () =>
  new ApiException(HttpStatus.NOT_FOUND, 'not_found', 'Staff member not found');
const forbidden = () =>
  new ApiException(
    HttpStatus.FORBIDDEN,
    'forbidden',
    'Only the Principal can add or change Admin and Vice Principal accounts',
  );

/** Staff records and designations. Owns `staff` and `staff_designations`. */
@Injectable()
export class StaffService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly accounts: AccountsService,
    private readonly tenancy: TenancyService,
    private readonly users: UsersService,
    private readonly assignments: AssignmentsService,
  ) {}

  // Designations ------------------------------------------------------------------------------------

  async listDesignations(tenant: TenantContext) {
    const rows = await withSchoolContext(this.prisma, tenant.schoolId, (tx) =>
      tx.staffDesignation.findMany({
        orderBy: { name: 'asc' },
        select: { id: true, name: true, status: true, _count: { select: { staff: true } } },
      }),
    );
    return { items: rows.map(({ _count, ...d }) => ({ ...d, staffCount: _count.staff })) };
  }

  async createDesignation(tenant: TenantContext, dto: CreateDesignationDto) {
    const created = await dbCall(
      () =>
        withSchoolContext(this.prisma, tenant.schoolId, (tx) =>
          tx.staffDesignation.create({
            data: { schoolId: tenant.schoolId, name: dto.name.trim(), createdBy: tenant.userId },
            select: { id: true, name: true, status: true },
          }),
        ),
      { conflict: 'A designation with this name already exists' },
    );
    await this.record(tenant, 'staff.designation_created', 'staff_designation', created.id);
    return created;
  }

  async updateDesignation(tenant: TenantContext, designationId: string, dto: UpdateDesignationDto) {
    const updated = await dbCall(
      () =>
        withSchoolContext(this.prisma, tenant.schoolId, (tx) =>
          tx.staffDesignation.update({
            where: { id: designationId },
            data: { name: dto.name?.trim(), status: dto.status, updatedBy: tenant.userId },
            select: { id: true, name: true, status: true },
          }),
        ),
      { conflict: 'A designation with this name already exists' },
    );
    await this.record(tenant, 'staff.designation_updated', 'staff_designation', designationId, {
      status: updated.status,
    });
    return updated;
  }

  // Staff -------------------------------------------------------------------------------------------

  async list(tenant: TenantContext, query: ListStaffQuery) {
    const { rows, names } = await withSchoolContext(this.prisma, tenant.schoolId, async (tx) => {
      const rows = await tx.staff.findMany({
        where: {
          staffType: query.staffType,
          status: query.status,
          ...(query.q && { fullName: { contains: query.q, mode: 'insensitive' } }),
          ...(query.cursor && { id: { gt: query.cursor } }),
        },
        orderBy: { id: 'asc' },
        take: query.limit + 1,
        select: STAFF_SELECT,
      });
      const usernames = rows.slice(0, query.limit).map((r) => r.userId);
      return { rows, names: await this.users.findUsernamesIn(tx, usernames) };
    });
    const page = rows.slice(0, query.limit);
    return {
      items: present(page, names),
      nextCursor: rows.length > query.limit ? (page.at(-1)?.id ?? null) : null,
    };
  }

  async get(tenant: TenantContext, staffId: string) {
    const row = await withSchoolContext(this.prisma, tenant.schoolId, (tx) =>
      tx.staff.findUnique({ where: { id: staffId }, select: STAFF_SELECT }),
    );
    if (!row) {
      throw notFound();
    }
    return (await this.withUsernames(tenant, [row]))[0]!;
  }

  /**
   * Names only, for every staff member (timetables, cover, homework): no contact details. All
   * active staff can read it, unlike the full records behind staff.read.
   */
  async directory(tenant: TenantContext) {
    const items = await withSchoolContext(this.prisma, tenant.schoolId, (tx) =>
      tx.staff.findMany({
        where: { status: 'active' },
        // Creation order (UUIDv7); apps sort for display.
        orderBy: { id: 'asc' },
        select: {
          id: true,
          fullName: true,
          staffType: true,
          designation: { select: { name: true } },
        },
      }),
    );
    return {
      items: items.map(({ designation, ...s }) => ({
        ...s,
        designation: designation?.name ?? null,
      })),
    };
  }

  /**
   * For other modules (timetable, leave cover): active staff with their user id, name, type and
   * subjects. `ids` limits the rows; `teachingOnly` keeps teaching staff only.
   */
  async brief(
    schoolId: string,
    opts: { ids?: string[]; teachingOnly?: boolean; userId?: string; userIds?: string[] } = {},
  ): Promise<StaffBrief[]> {
    const rows = await withSchoolContext(this.prisma, schoolId, (tx) =>
      tx.staff.findMany({
        where: {
          status: 'active',
          ...(opts.ids && { id: { in: opts.ids } }),
          ...(opts.userId && { userId: opts.userId }),
          ...(opts.userIds && { userId: { in: opts.userIds } }),
          ...(opts.teachingOnly && { staffType: 'teaching' }),
        },
        orderBy: { fullName: 'asc' },
        select: {
          id: true,
          userId: true,
          fullName: true,
          staffType: true,
          classTeacherSectionId: true,
          subjects: { select: { subject: { select: { id: true, name: true } } } },
        },
      }),
    );
    return rows.map(({ subjects, ...r }) => ({ ...r, subjects: subjects.map((x) => x.subject) }));
  }

  /** The signed-in member's own staff record (profile screens); null for e.g. a Principal. */
  async getMine(tenant: TenantContext) {
    const row = await withSchoolContext(this.prisma, tenant.schoolId, (tx) =>
      tx.staff.findFirst({ where: { userId: tenant.userId }, select: STAFF_SELECT }),
    );
    return { staff: row ? (await this.withUsernames(tenant, [row]))[0]! : null };
  }

  /**
   * Adds a staff member with a login account. The credentials are returned once, here only.
   *
   * An Admin joins the Principal's main school (decisions.md 2026-12-09 "Admins work in the
   * Principal's school"); no new Admin workspace is opened, and none is added inside an existing one.
   * `schoolId` (kept for older clients) is always this school.
   */
  async create(
    tenant: TenantContext,
    dto: CreateStaffDto,
  ): Promise<{
    staff: Awaited<ReturnType<StaffService['get']>>;
    credentials: IssuedCredentials;
    schoolId: string;
  }> {
    await this.requireTypePermission(tenant, dto.staffType);
    const designationId = this.checkDesignation(dto.staffType, dto.designationId);
    this.checkTeaching(dto.staffType, dto);
    const mobile = this.mobile(dto.mobile);
    const prepared = await this.accounts.prepare();

    const result = await dbCall(
      () =>
        withSchoolContext(this.prisma, tenant.schoolId, async (tx) => {
          const schoolId = tenant.schoolId;
          if (dto.staffType === 'admin') {
            await this.tenancy.requireMainSchool(tx, schoolId);
          }
          const { staffId, credentials } = await this.insertStaff(tx, tenant, schoolId, dto, {
            designationId,
            mobile,
            prepared,
          });
          const full = await tx.staff.findUniqueOrThrow({
            where: { id: staffId },
            select: STAFF_SELECT,
          });
          return { staff: full, credentials, schoolId };
        }),
      {
        conflict:
          'This person already has a staff record, or the section already has a class teacher',
      },
    );

    await this.audit.record({
      action: 'staff.created',
      schoolId: result.schoolId,
      actorUserId: tenant.userId,
      category: dto.staffType === 'admin' ? 'admin_account' : 'general',
      targetType: 'staff',
      targetId: result.staff.id,
      newValue: { staffType: dto.staffType },
    });
    const [staff] = await this.withUsernames({ ...tenant, schoolId: result.schoolId }, [
      result.staff,
    ]);
    // Always set here: no pendingUserId, so insertStaff issued a new account.
    return { staff: staff!, credentials: result.credentials!, schoolId: result.schoolId };
  }

  /**
   * Adds a teaching or non-teaching staff member inside an open school-context transaction, for an
   * approved request (approvals engine). `tenant` is the requester, who holds staff.manage; the
   * caller writes the audit entries. Returns the new staff id and the one-time credentials.
   */
  async createForApproval(
    tx: Tx,
    tenant: TenantContext,
    dto: CreateStaffDto,
    prepared: PreparedPassword | undefined,
    approvalRequestId?: string,
    pendingUserId?: string,
  ): Promise<{ staffId: string; credentials?: IssuedCredentials }> {
    const { designationId, mobile } = this.checkApprovalDto(dto);
    return this.insertStaff(tx, tenant, tenant.schoolId, dto, {
      designationId,
      mobile,
      prepared,
      approvalRequestId,
      pendingUserId,
    });
  }

  /**
   * The account of a teaching or non-teaching staff request, made when the request is sent: an
   * invited membership signs in but has no school access until approval (createForApproval with
   * pendingUserId activates it). Returns the user id and the one-time credentials for the Admin.
   */
  async issuePendingAccount(
    tx: Tx,
    tenant: TenantContext,
    dto: CreateStaffDto,
    prepared: PreparedPassword,
  ): Promise<{ userId: string; credentials: IssuedCredentials }> {
    const { designationId } = this.checkApprovalDto(dto);
    if (designationId) {
      await this.assertActiveDesignation(tx, designationId);
    }
    const type = TYPE[dto.staffType];
    const account = await this.accounts.issue(tx, {
      schoolId: tenant.schoolId,
      actorUserId: tenant.userId,
      kind: type.kind,
      fullName: dto.fullName,
      permission: type.permission,
      prepared,
    });
    await this.tenancy.addMembership(
      tx,
      {
        schoolId: tenant.schoolId,
        userId: account.userId,
        role: type.role,
        createdBy: tenant.userId,
      },
      'invited',
    );
    return account;
  }

  /** The approved request's staff account is refused: it keeps no access to the school. */
  async revokePendingAccount(
    tx: Tx,
    tenant: TenantContext,
    staffType: StaffTypeKey,
    userId: string,
  ) {
    await this.tenancy.setMembershipStatus(tx, {
      schoolId: tenant.schoolId,
      userId,
      role: TYPE[staffType].role,
      status: 'revoked',
    });
  }

  private checkApprovalDto(dto: CreateStaffDto) {
    if (dto.staffType !== 'teaching' && dto.staffType !== 'non_teaching') {
      throw forbidden();
    }
    const designationId = this.checkDesignation(dto.staffType, dto.designationId);
    this.checkTeaching(dto.staffType, dto);
    return { designationId, mobile: this.mobile(dto.mobile) };
  }

  /** Account, membership, staff row and subjects, in the given school's context. */
  private async insertStaff(
    tx: Tx,
    tenant: TenantContext,
    schoolId: string,
    dto: CreateStaffDto,
    opts: {
      designationId: string | null;
      mobile: string | null;
      prepared?: PreparedPassword;
      approvalRequestId?: string;
      /** The account made when the request was sent (issuePendingAccount): activate it. */
      pendingUserId?: string;
    },
  ): Promise<{ staffId: string; credentials?: IssuedCredentials }> {
    const type = TYPE[dto.staffType];
    const { designationId, mobile, prepared } = opts;
    if (designationId) {
      await this.assertActiveDesignation(tx, designationId);
    }
    let userId: string;
    let credentials: IssuedCredentials | undefined;
    if (opts.pendingUserId) {
      userId = opts.pendingUserId;
      await this.tenancy.setMembershipStatus(tx, {
        schoolId,
        userId,
        role: type.role,
        status: 'active',
      });
    } else {
      const account = await this.accounts.issue(tx, {
        schoolId,
        actorUserId: tenant.userId,
        kind: type.kind,
        fullName: dto.fullName,
        permission: type.permission,
        prepared: prepared!,
      });
      userId = account.userId;
      credentials = account.credentials;
      await this.tenancy.addMembership(tx, {
        schoolId,
        userId,
        role: type.role,
        createdBy: tenant.userId,
      });
    }
    const staff = await tx.staff.create({
      data: {
        schoolId,
        userId,
        fullName: dto.fullName.trim(),
        staffType: dto.staffType,
        designationId,
        mobile,
        email: dto.email?.trim().toLowerCase() ?? null,
        joiningDate: dto.joiningDate ? toDbDate(dto.joiningDate) : null,
        gender: dto.gender ?? null,
        classTeacherSectionId: dto.classTeacherOfSectionId ?? null,
        createdBy: tenant.userId,
      },
      select: { id: true },
    });
    if (dto.subjectIds?.length) {
      await this.setSubjects(tx, tenant, staff.id, dto.subjectIds);
    }
    if (dto.classTeacherOfSectionId) {
      await this.assignments.openClassTeacher(
        tx,
        { ...tenant, schoolId },
        staff.id,
        dto.classTeacherOfSectionId,
        opts.approvalRequestId,
      );
    }
    return { staffId: staff.id, credentials };
  }

  async update(tenant: TenantContext, staffId: string, dto: UpdateStaffDto) {
    const current = await this.get(tenant, staffId);
    await this.requireTypePermission(tenant, current.staffType as StaffTypeKey);
    if (dto.designationId !== undefined) {
      this.checkDesignation(current.staffType as StaffTypeKey, dto.designationId);
    }
    this.checkTeaching(current.staffType as StaffTypeKey, dto);
    // A new class-teacher section needs a teacher_assignment_change request; clearing ends it.
    if (
      dto.classTeacherOfSectionId &&
      dto.classTeacherOfSectionId !== current.classTeacherSectionId
    ) {
      throw new ApiException(
        HttpStatus.CONFLICT,
        'assignment_change_required',
        'Changing a class teacher needs a Teacher assignment change request',
      );
    }
    const inactive = dto.status === 'inactive';
    const clearClass = inactive || dto.classTeacherOfSectionId === null;
    const mobile = dto.mobile !== undefined ? this.mobile(dto.mobile) : undefined;
    const role = TYPE[current.staffType as StaffTypeKey].role;

    const updated = await dbCall(
      () =>
        withSchoolContext(this.prisma, tenant.schoolId, async (tx) => {
          if (dto.designationId) {
            await this.assertActiveDesignation(tx, dto.designationId);
          }
          // A removed teacher's assignments end today, which frees their section.
          if (inactive) {
            await this.assignments.endAll(tx, tenant, staffId);
          } else if (clearClass) {
            await this.assignments.endClassTeacher(tx, tenant, staffId);
          }
          const row = await tx.staff.update({
            where: { id: staffId },
            data: {
              fullName: dto.fullName?.trim(),
              designationId: dto.designationId,
              mobile,
              email:
                dto.email === undefined ? undefined : (dto.email?.trim().toLowerCase() ?? null),
              joiningDate: dto.joiningDate ? toDbDate(dto.joiningDate) : undefined,
              status: dto.status,
              gender: dto.gender,
              classTeacherSectionId: clearClass ? null : undefined,
              updatedBy: tenant.userId,
            },
            select: STAFF_SELECT,
          });
          if (dto.subjectIds !== undefined) {
            await this.setSubjects(tx, tenant, staffId, dto.subjectIds);
          }
          if (dto.status) {
            await this.tenancy.setMembershipStatus(tx, {
              schoolId: tenant.schoolId,
              userId: row.userId,
              role,
              status: dto.status === 'active' ? 'active' : 'suspended',
            });
          }
          return dto.subjectIds !== undefined
            ? tx.staff.findUniqueOrThrow({ where: { id: staffId }, select: STAFF_SELECT })
            : row;
        }),
      { conflict: 'This section already has a class teacher' },
    );
    await this.audit.record({
      action: 'staff.updated',
      schoolId: tenant.schoolId,
      actorUserId: tenant.userId,
      category: current.staffType === 'admin' ? 'admin_account' : 'general',
      targetType: 'staff',
      targetId: staffId,
      oldValue: { status: current.status as string },
      newValue: { status: updated.status },
    });
    return (await this.withUsernames(tenant, [updated]))[0]!;
  }

  /** New temporary password, shown once. The old one stops working immediately. */
  async resetPassword(tenant: TenantContext, staffId: string, reason?: string, password?: string) {
    const current = await this.get(tenant, staffId);
    await this.requireTypePermission(tenant, current.staffType as StaffTypeKey);
    const prepared = await this.accounts.prepare(password);
    const credentials = await withSchoolContext(this.prisma, tenant.schoolId, (tx) =>
      this.accounts.reset(tx, {
        schoolId: tenant.schoolId,
        actorUserId: tenant.userId,
        userId: current.userId,
        permission: 'credentials.reset',
        prepared,
        reason,
      }),
    );
    await this.audit.record({
      action: 'staff.password_reset',
      schoolId: tenant.schoolId,
      actorUserId: tenant.userId,
      category: 'security',
      targetType: 'staff',
      targetId: staffId,
      reason,
    });
    return { credentials };
  }

  // Helpers -----------------------------------------------------------------------------------------

  /** Admin and Vice Principal accounts need staff.leadership.manage on top of the route's key. */
  private async requireTypePermission(tenant: TenantContext, staffType: StaffTypeKey) {
    const permission = TYPE[staffType].permission;
    if (permission === 'staff.manage') {
      return;
    }
    const access = await this.tenancy.checkAccess(tenant.schoolId, tenant.userId, permission);
    if (access !== 'allowed') {
      throw forbidden();
    }
  }

  private checkDesignation(staffType: StaffTypeKey, designationId?: string): string | null {
    if (staffType === 'non_teaching' && !designationId) {
      throw new ApiException(
        HttpStatus.BAD_REQUEST,
        'designation_required',
        'Choose a designation for non-teaching staff',
      );
    }
    if (staffType !== 'non_teaching' && designationId) {
      throw new ApiException(
        HttpStatus.BAD_REQUEST,
        'designation_not_allowed',
        'Only non-teaching staff have a designation',
      );
    }
    return designationId ?? null;
  }

  /** Subjects and class teacher apply to teaching staff only. */
  private checkTeaching(
    staffType: StaffTypeKey,
    dto: { subjectIds?: string[]; classTeacherOfSectionId?: string | null },
  ) {
    if (staffType === 'teaching') {
      return;
    }
    if (dto.subjectIds?.length || dto.classTeacherOfSectionId) {
      throw new ApiException(
        HttpStatus.BAD_REQUEST,
        'teaching_only',
        'Only teaching staff have subjects or a class',
      );
    }
  }

  /** Replaces a teacher's subjects. Unknown subject ids fail on the foreign key (400). */
  private async setSubjects(tx: Tx, tenant: TenantContext, staffId: string, subjectIds: string[]) {
    await tx.staffSubject.deleteMany({ where: { staffId } });
    const unique = [...new Set(subjectIds)];
    if (unique.length) {
      await tx.staffSubject.createMany({
        data: unique.map((subjectId) => ({
          schoolId: tenant.schoolId,
          staffId,
          subjectId,
          createdBy: tenant.userId,
        })),
      });
    }
  }

  private async assertActiveDesignation(tx: Tx, designationId: string) {
    const designation = await tx.staffDesignation.findUnique({
      where: { id: designationId },
      select: { status: true },
    });
    if (designation?.status !== 'active') {
      throw new ApiException(
        HttpStatus.BAD_REQUEST,
        'invalid_designation',
        'Choose an active designation of this school',
      );
    }
  }

  private mobile(raw?: string): string | null {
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

  private async withUsernames<T extends StaffRow>(tenant: TenantContext, rows: T[]) {
    const names = await this.users.findUsernames(
      tenant.schoolId,
      rows.map((r) => r.userId),
    );
    return present(rows, names);
  }

  private record(
    tenant: TenantContext,
    action: 'staff.designation_created' | 'staff.designation_updated',
    targetType: string,
    targetId: string,
    newValue?: Record<string, string>,
  ) {
    return this.audit.record({
      action,
      schoolId: tenant.schoolId,
      actorUserId: tenant.userId,
      targetType,
      targetId,
      newValue,
    });
  }
}

function present<T extends StaffRow>(rows: T[], names: Map<string, string>) {
  return rows.map((row) => {
    const { subjects, ...r } = row;
    return {
      ...r,
      joiningDate: fromDbDate(row.joiningDate),
      subjects: (subjects ?? []).map((s) => s.subject),
      username: names.get(row.userId) ?? null,
    };
  });
}

export interface StaffBrief {
  id: string;
  userId: string;
  fullName: string;
  staffType: string;
  classTeacherSectionId: string | null;
  subjects: { id: string; name: string }[];
}
