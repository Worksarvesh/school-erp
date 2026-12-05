import { BadRequestException, HttpStatus, Injectable, NotFoundException } from '@nestjs/common';
import { AuditService } from '../audit/audit.service.js';
import { ApiException } from '../common/errors.js';
import { PrismaService } from '../database/prisma.service.js';
import { SchoolDirectoryService } from '../school-directory/school-directory.service.js';
import { withPlatformContext, withUserContext } from '../database/school-context.js';
import { Prisma } from '../generated/prisma/client.js';
import type { VerificationStatus } from '../generated/prisma/enums.js';
import { type NewSchool, TenancyService } from '../tenancy/tenancy.service.js';
import { UsersService } from '../users/users.service.js';
import type { PlatformStaffContext } from './platform.guard.js';
import type {
  ListVerificationRequestsQuery,
  SubmitVerificationRequestDto,
} from './verification.dto.js';

/** What the principal sees about their own requests. */
const OWN_FIELDS = {
  id: true,
  schoolId: true,
  principalName: true,
  proposedName: true,
  proposedAddress: true,
  proposedPinCode: true,
  udiseCode: true,
  udiseSnapshot: true,
  status: true,
  decidedAt: true,
  decisionReason: true,
  previousRequestId: true,
  submittedAt: true,
  school: { select: { name: true, code: true } },
} satisfies Prisma.SchoolVerificationRequestSelect;

/** The directory row as the principal picked it; the verifier checks it, approval builds from it. */
// A type alias, not an interface, so Prisma accepts it as JSON input.
type UdiseSnapshot = {
  name: string | null;
  village: string | null;
  district: string | null;
  state: string | null;
  pincode: number | null;
};

const PIN_CODE = /^[1-9][0-9]{5}$/;

/** The verifier's view: the principal's contact, and the platform school's city. */
const PLATFORM_FIELDS = {
  ...OWN_FIELDS,
  principalUserId: true,
  school: { select: { name: true, code: true, city: true } },
  principal: { select: { fullName: true, phone: true } },
} satisfies Prisma.SchoolVerificationRequestSelect;

const alreadyDecided = () =>
  new ApiException(HttpStatus.CONFLICT, 'already_decided', 'This request has already been decided');

/**
 * The platform module owns `school_verification_requests`: a principal claims a school (on the
 * platform, from the UDISE directory, or described as not listed) and a School Verifier approves or
 * rejects it. Approval asks the tenancy module to activate (or create) the school and add the
 * principal, in the same transaction. Submitting never creates a school.
 */
@Injectable()
export class VerificationRequestsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tenancy: TenancyService,
    private readonly users: UsersService,
    private readonly audit: AuditService,
    private readonly directory: SchoolDirectoryService,
  ) {}

  async submit(userId: string, dto: SubmitVerificationRequestDto, ip: string | null) {
    const listed = dto.schoolId !== undefined;
    const udiseCode = dto.udiseCode;
    const unlisted = [dto.proposedName, dto.proposedAddress, dto.proposedPinCode];
    const picked = listed || udiseCode !== undefined;
    if (
      (listed && udiseCode !== undefined) ||
      (picked ? unlisted.some((v) => v !== undefined) : unlisted.some((v) => v === undefined))
    ) {
      throw new BadRequestException(
        'Send exactly one of schoolId, udiseCode, or proposedName, proposedAddress and proposedPinCode',
      );
    }

    let udiseSnapshot: UdiseSnapshot | null = null;
    if (udiseCode !== undefined) {
      const entry = await this.directory.findOne(udiseCode); // 404 not_found when unknown
      const [check] = await this.prisma.$queryRaw<{ taken: boolean }[]>`
        SELECT public.udise_school_has_principal(${udiseCode}) AS taken`;
      if (check?.taken) {
        throw new ApiException(
          HttpStatus.CONFLICT,
          'already_registered',
          'This school is already registered with a verified principal',
        );
      }
      const { name, village, district, state, pincode } = entry;
      udiseSnapshot = { name, village, district, state, pincode };
    }

    const created = await withUserContext(this.prisma, userId, async (tx) => {
      if (dto.previousRequestId) {
        const previous = await tx.schoolVerificationRequest.findUnique({
          where: { id: dto.previousRequestId },
          select: { status: true, nextRequest: { select: { id: true } } },
        });
        // RLS shows only the caller's own requests, so someone else's id looks missing.
        if (!previous || previous.status !== 'rejected' || previous.nextRequest) {
          throw new BadRequestException('previousRequestId must be your own rejected request');
        }
      }
      try {
        return await tx.schoolVerificationRequest.create({
          data: {
            principalUserId: userId,
            principalName: dto.principalName.trim(),
            schoolId: dto.schoolId ?? null,
            udiseCode: udiseCode ?? null,
            udiseSnapshot: udiseSnapshot ?? Prisma.DbNull,
            proposedName: dto.proposedName?.trim() ?? null,
            proposedAddress: dto.proposedAddress?.trim() ?? null,
            proposedPinCode: dto.proposedPinCode ?? null,
            previousRequestId: dto.previousRequestId ?? null,
          },
          select: OWN_FIELDS,
        });
      } catch (error) {
        throw mapSubmitError(error);
      }
    });

    await this.users.setOwnName(userId, dto.principalName.trim());
    await this.audit.record({
      action: 'verification.submitted',
      actorUserId: userId,
      targetType: 'school_verification_request',
      targetId: created.id,
      ip,
      metadata: { listed, ...(udiseCode !== undefined && { udiseCode }) },
    });
    return created;
  }

  listOwn(userId: string) {
    return withUserContext(this.prisma, userId, async (tx) => ({
      items: await tx.schoolVerificationRequest.findMany({
        where: { principalUserId: userId },
        orderBy: { id: 'desc' },
        select: OWN_FIELDS,
      }),
    }));
  }

  async listForPlatform(staff: PlatformStaffContext, query: ListVerificationRequestsQuery) {
    const { status, limit, cursor } = query;
    // UUIDv7 ids are time-ordered, so id order is submission order.
    const newest = query.order === 'newest';
    const rows = await withPlatformContext(this.prisma, staff.userId, staff.role, (tx) =>
      tx.schoolVerificationRequest.findMany({
        where: { status, ...(cursor && { id: newest ? { lt: cursor } : { gt: cursor } }) },
        orderBy: { id: newest ? 'desc' : 'asc' },
        take: limit + 1,
        select: PLATFORM_FIELDS,
      }),
    );
    const page = rows.slice(0, limit);
    return {
      items: page,
      nextCursor: rows.length > limit ? (page.at(-1)?.id ?? null) : null,
    };
  }

  /**
   * One request, plus what the verifier needs to decide: the live UDISE directory row (block,
   * management, board, classes; null when the code is no longer in the directory) and conflicts.
   */
  async getForPlatform(staff: PlatformStaffContext, id: string) {
    const found = await withPlatformContext(this.prisma, staff.userId, staff.role, async (tx) => {
      const row = await tx.schoolVerificationRequest.findUnique({
        where: { id },
        select: { ...PLATFORM_FIELDS, decidedByUserId: true },
      });
      if (!row) {
        return null;
      }
      // The school this request names: by id, or by UDISE code once it is on the platform.
      const schoolId =
        row.schoolId ??
        (row.udiseCode === null
          ? null
          : ((
              await tx.school.findUnique({
                where: { udiseCode: row.udiseCode },
                select: { id: true },
              })
            )?.id ?? null));
      const principals =
        schoolId === null
          ? []
          : await tx.schoolMembership.findMany({
              where: { schoolId, role: 'principal', status: 'active' },
              select: { userId: true },
            });
      const sameSchool = [
        ...(row.schoolId ? [{ schoolId: row.schoolId }] : []),
        ...(row.udiseCode ? [{ udiseCode: row.udiseCode }] : []),
      ];
      const rivals =
        sameSchool.length === 0
          ? []
          : await tx.schoolVerificationRequest.findMany({
              where: { status: 'pending', id: { not: id }, OR: sameSchool },
              orderBy: { id: 'asc' },
              select: { id: true, principalName: true, submittedAt: true },
            });
      return {
        row,
        conflicts: {
          // Another principal is already verified for this school (approving gives 409).
          schoolHasPrincipal: principals.some((p) => p.userId !== row.principalUserId),
          otherPendingRequests: rivals,
        },
      };
    });
    if (!found) {
      throw new NotFoundException();
    }
    const directory =
      found.row.udiseCode === null
        ? null
        : await this.directory.findOne(found.row.udiseCode).catch(() => null);
    return { ...found.row, directory, conflicts: found.conflicts };
  }

  async approve(staff: PlatformStaffContext, id: string, ip: string | null) {
    const result = await this.approveInTransaction(staff, id).catch((error: unknown) => {
      // Two rival UDISE requests approved at once: the second school insert hits the unique index.
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ApiException(
          HttpStatus.CONFLICT,
          'school_has_principal',
          'This school already has an active principal',
        );
      }
      throw error;
    });
    const { schoolId } = result;
    if (!result.changed) {
      return { id, status: 'approved' as const, schoolId };
    }

    await this.audit.record({
      action: 'verification.approved',
      schoolId,
      actorUserId: staff.userId,
      actorRole: staff.role,
      targetType: 'school_verification_request',
      targetId: id,
      newValue: { status: 'approved', schoolId },
      sessionId: staff.sessionId,
      ip,
    });
    return { id, status: 'approved' as const, schoolId };
  }

  /**
   * Idempotent: approving an approved request answers with its school again, and does nothing.
   * The row lock makes a second click (or a second verifier) wait for the first to finish.
   */
  private approveInTransaction(
    staff: PlatformStaffContext,
    id: string,
  ): Promise<{ schoolId: string; changed: boolean }> {
    return withPlatformContext(this.prisma, staff.userId, staff.role, async (tx) => {
      const [locked] = await tx.$queryRaw<
        { status: VerificationStatus; schoolId: string | null }[]
      >`
        SELECT status, school_id AS "schoolId" FROM school_verification_requests
        WHERE id = ${id}::uuid FOR UPDATE`;
      if (locked?.status === 'approved' && locked.schoolId) {
        return { schoolId: locked.schoolId, changed: false };
      }
      const request = await tx.schoolVerificationRequest.findUnique({
        where: { id },
        select: {
          status: true,
          principalUserId: true,
          schoolId: true,
          proposedName: true,
          proposedAddress: true,
          proposedPinCode: true,
          udiseCode: true,
          udiseSnapshot: true,
        },
      });
      if (!request) {
        throw new NotFoundException();
      }
      if (request.status !== 'pending') {
        throw alreadyDecided();
      }

      const common = { principalUserId: request.principalUserId, approvedBy: staff.userId };
      const activated = await this.tenancy.activateSchoolWithPrincipal(
        tx,
        request.schoolId
          ? { ...common, schoolId: request.schoolId }
          : { ...common, newSchool: newSchoolOf(request) },
      );
      // Conditional: of two verifiers deciding at once, only one wins.
      const { count } = await tx.schoolVerificationRequest.updateMany({
        where: { id, status: 'pending' },
        data: {
          status: 'approved',
          schoolId: activated,
          decidedByUserId: staff.userId,
          decidedAt: new Date(),
        },
      });
      if (count === 0) {
        throw alreadyDecided();
      }
      return { schoolId: activated, changed: true };
    });
  }

  async reject(staff: PlatformStaffContext, id: string, reason: string, ip: string | null) {
    const trimmed = reason.trim();
    if (trimmed.length < 10) {
      throw new BadRequestException('reason must be at least 10 characters');
    }
    await withPlatformContext(this.prisma, staff.userId, staff.role, async (tx) => {
      const { count } = await tx.schoolVerificationRequest.updateMany({
        where: { id, status: 'pending' },
        data: {
          status: 'rejected',
          decisionReason: trimmed,
          decidedByUserId: staff.userId,
          decidedAt: new Date(),
        },
      });
      if (count === 0) {
        const exists = await tx.schoolVerificationRequest.count({ where: { id } });
        throw exists ? alreadyDecided() : new NotFoundException();
      }
    });

    await this.audit.record({
      action: 'verification.rejected',
      actorUserId: staff.userId,
      actorRole: staff.role,
      targetType: 'school_verification_request',
      targetId: id,
      newValue: { status: 'rejected' },
      reason: trimmed,
      sessionId: staff.sessionId,
      ip,
    });
    return { id, status: 'rejected' as const };
  }
}

/** The school to create on approval: the unlisted description, or the UDISE snapshot. */
function newSchoolOf(request: {
  proposedName: string | null;
  proposedAddress: string | null;
  proposedPinCode: string | null;
  udiseCode: string | null;
  udiseSnapshot: Prisma.JsonValue;
}): NewSchool {
  if (request.udiseCode === null) {
    return {
      name: request.proposedName!,
      addressLine: request.proposedAddress!,
      pinCode: request.proposedPinCode!,
    };
  }
  const snap = request.udiseSnapshot as unknown as UdiseSnapshot;
  const pin = snap.pincode === null ? null : String(snap.pincode);
  return {
    udiseCode: request.udiseCode,
    name: snap.name ?? `UDISE ${request.udiseCode}`,
    addressLine: snap.village,
    city: snap.district, // schools has no district column (decision 2026-12-04)
    state: snap.state,
    pinCode: pin !== null && PIN_CODE.test(pin) ? pin : null,
  };
}

function mapSubmitError(error: unknown): unknown {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2002') {
      return new ApiException(
        HttpStatus.CONFLICT,
        'request_pending',
        'You already have a request waiting for verification',
      );
    }
    if (error.code === 'P2003') {
      return new BadRequestException('Unknown school');
    }
  }
  return error;
}
