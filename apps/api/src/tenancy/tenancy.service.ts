import { HttpStatus, Injectable } from '@nestjs/common';
import { ApiException } from '../common/errors.js';
import { isUuid, uuidv7 } from '../common/uuid.js';
import { PrismaService } from '../database/prisma.service.js';
import { withSchoolContext, withUserContext } from '../database/school-context.js';
import type { Prisma } from '../generated/prisma/client.js';
import type { Role } from '../generated/prisma/enums.js';
import { AuditService } from '../audit/audit.service.js';
import { dbCall } from '../common/db-errors.js';
import type { PermissionKey } from './permissions.js';
import {
  normalizeProfile,
  PROFILE_SELECT,
  type SaveSchoolProfileDto,
} from './school-profile.dto.js';
import { checkLogo } from './school-logo.js';
import type { TenantContext } from './tenant-request.js';
import { FileStorage } from '../files/file-storage.js';

export type SchoolAccess = 'allowed' | 'not_member' | 'missing_permission';

@Injectable()
export class TenancyService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly files: FileStorage,
  ) {}

  /** Replaces the school logo (Principal and Admin, no approval). The old object is removed after. */
  async saveLogo(tenant: TenantContext, body: unknown, declaredType: string | undefined) {
    const { contentType, ext } = checkLogo(body, declaredType);
    const bytes = body as Buffer;
    const key = `${tenant.schoolId}/logo/${uuidv7()}.${ext}`;
    await this.files.put(key, bytes, contentType);
    const old = await dbCall(() =>
      withSchoolContext(this.prisma, tenant.schoolId, async (tx) => {
        const before = await tx.school.findUniqueOrThrow({
          where: { id: tenant.schoolId },
          select: { logoKey: true },
        });
        await tx.school.update({
          where: { id: tenant.schoolId },
          data: { logoKey: key, updatedBy: tenant.userId },
        });
        await this.audit.recordIn(tx, {
          action: 'school.logo_updated',
          schoolId: tenant.schoolId,
          actorUserId: tenant.userId,
          targetType: 'school',
          targetId: tenant.schoolId,
          newValue: { contentType, bytes: bytes.length },
        });
        return before.logoKey;
      }),
    ).catch(async (e: unknown) => {
      await this.files.delete(key).catch(() => undefined);
      throw e;
    });
    if (old) await this.files.delete(old).catch(() => undefined);
    return { logoUrl: logoUrl(tenant.schoolId, key) };
  }

  /** The logo bytes, or null when the school has none. Read with the caller's checked school. */
  async readLogo(schoolId: string) {
    const school = await withSchoolContext(this.prisma, schoolId, (tx) =>
      tx.school.findUniqueOrThrow({ where: { id: schoolId }, select: { logoKey: true } }),
    );
    return school.logoKey ? this.files.get(school.logoKey) : null;
  }

  /** Board and minority status. With `outer`, inside that transaction (an approved setup change). */
  async saveProfile(
    tenant: TenantContext,
    dto: SaveSchoolProfileDto,
    outer?: Prisma.TransactionClient,
  ) {
    const data = normalizeProfile(dto);
    const write = async (tx: Prisma.TransactionClient) => {
      const saved = await tx.school.update({
        where: { id: tenant.schoolId },
        data: { ...data, updatedBy: tenant.userId },
        select: PROFILE_SELECT,
      });
      // Board and minority status describe the school, not a person: safe in audit metadata.
      await this.audit.recordIn(tx, {
        action: 'school.profile_updated',
        schoolId: tenant.schoolId,
        actorUserId: tenant.userId,
        targetType: 'school',
        targetId: tenant.schoolId,
        newValue: {
          board: saved.board,
          boardState: saved.boardState,
          minorityStatus: saved.minorityStatus,
        },
      });
      return saved;
    };
    return outer
      ? write(outer)
      : dbCall(() => withSchoolContext(this.prisma, tenant.schoolId, write));
  }

  /**
   * The Admin workspaces under `schoolId` where the user has an active membership (none when
   * `schoolId` is itself a workspace: they never nest). Read in the user's own context.
   */
  async myWorkspacesUnder(userId: string, schoolId: string) {
    const rows = await withUserContext(this.prisma, userId, (tx) =>
      tx.schoolMembership.findMany({
        where: { userId, status: 'active', school: { parentSchoolId: schoolId } },
        distinct: ['schoolId'],
        orderBy: { schoolId: 'asc' },
        select: { school: { select: { id: true, name: true } } },
      }),
    );
    return rows.map((r) => r.school);
  }

  /**
   * Does the user have an active membership in the school whose role grants `permission`, or an
   * open per-member grant of it? Both are read on every request, so a revoke applies at once.
   */
  checkAccess(schoolId: string, userId: string, permission: PermissionKey): Promise<SchoolAccess> {
    // One statement (one round trip), still under the school's RLS context like every tenant read.
    return withSchoolContext(this.prisma, schoolId, async (tx) => {
      const [row] = await tx.$queryRaw<{ member: boolean; allowed: boolean }[]>`
        SELECT
          EXISTS (SELECT 1 FROM school_memberships m
                  WHERE m.user_id = ${userId}::uuid AND m.status = 'active') AS member,
          EXISTS (SELECT 1 FROM school_memberships m
                  JOIN role_permissions rp ON rp.role = m.role
                  JOIN permissions p ON p.id = rp.permission_id
                  WHERE m.user_id = ${userId}::uuid AND m.status = 'active' AND p.key = ${permission})
          OR EXISTS (SELECT 1 FROM user_permission_grants g
                  JOIN permissions p ON p.id = g.permission_id
                  WHERE g.user_id = ${userId}::uuid AND g.revoked_at IS NULL AND p.key = ${permission})
            AS allowed`;
      if (!row?.member) {
        return 'not_member';
      }
      return row.allowed ? 'allowed' : 'missing_permission';
    });
  }

  /** Roles of the user's active memberships in the school (empty when not a member). */
  /** User ids of active members whose role grants `key` (who to notify, e.g. leave deciders). */
  async membersWithPermission(schoolId: string, key: PermissionKey): Promise<string[]> {
    const rows = await withSchoolContext(this.prisma, schoolId, async (tx) => {
      const roles = await tx.rolePermission.findMany({
        where: { permission: { key } },
        select: { role: true },
      });
      return tx.schoolMembership.findMany({
        where: { status: 'active', role: { in: roles.map((r) => r.role) } },
        select: { userId: true },
      });
    });
    return [...new Set(rows.map((r) => r.userId))];
  }

  async rolesOf(schoolId: string, userId: string): Promise<Role[]> {
    const rows = await withSchoolContext(this.prisma, schoolId, (tx) =>
      tx.schoolMembership.findMany({ where: { userId, status: 'active' }, select: { role: true } }),
    );
    return rows.map((r) => r.role);
  }

  /**
   * School directory for signed-in principals who are not members yet: name or PIN search through
   * the directory_search_schools() SECURITY DEFINER function (public fields only, no suspended
   * schools). Keyset pagination on (name, id).
   */
  async searchDirectory(query: string, limit: number, after?: { name: string; id: string }) {
    // The function matches with ILIKE: escape the wildcards so the query is taken literally.
    const pattern = query.replace(/[\\%_]/g, (c) => `\\${c}`);
    const rows = await this.prisma.$queryRaw<DirectorySchool[]>`
      SELECT id, name, code, city, pin_code AS "pinCode"
      FROM directory_search_schools(${pattern}, ${after?.name ?? null}, ${after?.id ?? null}::uuid,
        ${limit + 1}::integer)`;
    const page = rows.slice(0, limit);
    const last = page.at(-1);
    return {
      items: page,
      nextCursor: rows.length > limit && last ? encodeCursor(last) : null,
    };
  }

  /**
   * Called by the platform module inside its platform-context transaction when a verifier
   * approves a principal: activates (or, for an unlisted school, creates) the school and adds the
   * active principal membership. A UDISE school is found by its udise_code, or created. Returns the
   * school id; 409 school_has_principal when the school already has an active principal.
   */
  async activateSchoolWithPrincipal(
    tx: Prisma.TransactionClient,
    input: ActivateSchoolInput,
  ): Promise<string> {
    let schoolId = input.schoolId;
    const udiseCode = input.newSchool?.udiseCode;
    if (schoolId === undefined && udiseCode !== undefined) {
      // A UDISE school may already be on the platform (added earlier, or a previous principal).
      const existing = await tx.school.findUnique({ where: { udiseCode }, select: { id: true } });
      schoolId = existing?.id;
    }
    if (schoolId !== undefined) {
      const principals = await tx.schoolMembership.count({
        where: { schoolId, role: 'principal', status: 'active' },
      });
      if (principals > 0) {
        throw new ApiException(
          HttpStatus.CONFLICT,
          'school_has_principal',
          'This school already has an active principal',
        );
      }
      await tx.school.update({
        where: { id: schoolId },
        data: { status: 'active', updatedBy: input.approvedBy },
        select: { id: true },
      });
    } else {
      const { newSchool } = input as { newSchool: NewSchool };
      const school = await tx.school.create({
        data: {
          name: newSchool.name,
          code: await nextSchoolCode(tx),
          udiseCode: newSchool.udiseCode ?? null,
          addressLine: newSchool.addressLine,
          city: newSchool.city ?? null,
          state: newSchool.state ?? null,
          pinCode: newSchool.pinCode,
          status: 'active',
          createdBy: input.approvedBy,
        },
        select: { id: true },
      });
      schoolId = school.id;
    }
    await tx.schoolMembership.create({
      data: {
        schoolId,
        userId: input.principalUserId,
        role: 'principal',
        status: 'active',
        createdBy: input.approvedBy,
      },
      select: { id: true },
    });
    return schoolId;
  }

  /** Platform: add a school to the directory before any principal claims it. */
  async addDirectorySchool(
    tx: Prisma.TransactionClient,
    input: {
      name: string;
      city?: string;
      pinCode?: string;
      addressLine?: string;
      createdBy: string;
    },
  ) {
    return tx.school.create({
      data: {
        name: input.name,
        code: await nextSchoolCode(tx),
        city: input.city ?? null,
        pinCode: input.pinCode ?? null,
        addressLine: input.addressLine ?? null,
        status: 'unclaimed',
        createdBy: input.createdBy,
      },
      select: { id: true, name: true, code: true, city: true, pinCode: true, status: true },
    });
  }

  /** Schools where the user has an active membership, with their roles there (for GET /v1/me). */
  async listMySchools(userId: string): Promise<MySchool[]> {
    const [memberships, myGrants] = await withUserContext(this.prisma, userId, async (tx) => [
      await tx.schoolMembership.findMany({
        where: { userId, status: 'active' },
        orderBy: [{ schoolId: 'asc' }, { role: 'asc' }],
        select: {
          role: true,
          school: { select: { id: true, name: true, code: true, parentSchoolId: true } },
        },
      }),
      // Open per-member grants (own_grants policy: a user reads their own rows).
      await tx.userPermissionGrant.findMany({
        where: { userId, revokedAt: null },
        select: { schoolId: true, permission: { select: { key: true } } },
      }),
    ]);
    const grants = await this.prisma.rolePermission.findMany({
      where: { role: { in: [...new Set(memberships.map((m) => m.role))] } },
      select: { role: true, permission: { select: { key: true } } },
    });
    const bySchool = new Map<string, MySchool>();
    for (const { role, school } of memberships) {
      const entry = bySchool.get(school.id) ?? {
        schoolId: school.id,
        name: school.name,
        code: school.code,
        parentSchoolId: school.parentSchoolId,
        roles: [],
        permissions: [],
      };
      entry.roles.push(role);
      bySchool.set(school.id, entry);
    }
    // What each school's roles grant, so the app can show the right modules (UX only: the API
    // checks every route on its own).
    for (const entry of bySchool.values()) {
      const keys = grants.filter((g) => entry.roles.includes(g.role)).map((g) => g.permission.key);
      const granted = myGrants
        .filter((g) => g.schoolId === entry.schoolId)
        .map((g) => g.permission.key);
      entry.permissions = [...new Set([...keys, ...granted])].sort() as PermissionKey[];
    }
    return [...bySchool.values()];
  }

  /**
   * True when the user is active staff (Admin, Vice Principal, teaching or non-teaching) or an
   * active student of the school; without `schoolId`, of any school, also a staff account still
   * waiting for approval (invited: it has no school access anyway). Parents and the Principal are
   * not: they never skip the first password change (TemporaryPasswordGuard).
   */
  async mayKeepTemporaryPassword(userId: string, schoolId?: string): Promise<boolean> {
    const row = await withUserContext(this.prisma, userId, (tx) =>
      tx.schoolMembership.findFirst({
        where: {
          userId,
          status: schoolId ? 'active' : { in: ['active', 'invited'] },
          role: {
            in: ['school_admin', 'vice_principal', 'teacher', 'non_teaching_staff', 'student'],
          },
          ...(schoolId ? { schoolId } : {}),
        },
        select: { id: true },
      }),
    );
    return row !== null;
  }

  /**
   * Staff accounts the Admin created that wait for the Principal or Vice Principal (invited), or
   * that they refused (revoked), for GET /v1/me: the app shows "verification pending" instead of
   * the school. Nothing here grants access; every school route still needs an active membership.
   */
  async listMyPendingSchools(userId: string): Promise<PendingSchool[]> {
    const rows = await withUserContext(this.prisma, userId, (tx) =>
      tx.schoolMembership.findMany({
        where: { userId, status: { in: ['invited', 'revoked'] } },
        orderBy: { createdAt: 'desc' },
        select: { schoolId: true, role: true, status: true, createdAt: true },
      }),
    );
    if (rows.length === 0) return [];
    // member_schools only shows schools of active memberships: read each name in its own context.
    const names = new Map<string, string>();
    for (const schoolId of new Set(rows.map((m) => m.schoolId))) {
      const school = await withSchoolContext(this.prisma, schoolId, (tx) =>
        tx.school.findUnique({ where: { id: schoolId }, select: { name: true } }),
      );
      names.set(schoolId, school?.name ?? '');
    }
    return rows.map((m) => ({
      schoolId: m.schoolId,
      name: names.get(m.schoolId)!,
      role: m.role,
      status: m.status === 'invited' ? 'pending' : 'rejected',
      addedAt: m.createdAt,
    }));
  }

  /**
   * Admins are added in a main school only: an existing Admin workspace (decisions.md 2026-12-03,
   * superseded 2026-12-09) gets no further Admins. Runs inside that school's context.
   */
  async requireMainSchool(tx: Prisma.TransactionClient, schoolId: string): Promise<void> {
    const school = await tx.school.findUnique({
      where: { id: schoolId },
      select: { parentSchoolId: true },
    });
    if (!school) {
      throw new ApiException(HttpStatus.NOT_FOUND, 'not_found', 'School not found');
    }
    if (school.parentSchoolId) {
      throw new ApiException(
        HttpStatus.CONFLICT,
        'main_school_only',
        'Add Admins from your main school',
      );
    }
  }

  /**
   * Gives a newly issued account its role in the school. Called by the staff and students modules
   * inside their school-context transaction, so the account and its membership commit together.
   */
  async addMembership(
    tx: Prisma.TransactionClient,
    input: { schoolId: string; userId: string; role: Role; createdBy: string },
    // invited: a staff account sent for approval; it signs in but gets no school access yet.
    status: 'active' | 'invited' = 'active',
  ): Promise<void> {
    await tx.schoolMembership.create({
      data: { ...input, status },
      select: { id: true },
    });
  }

  /**
   * Suspends or restores a member's access to the school (staff or student deactivated);
   * activates an invited member on approval, or revokes them when the request is refused.
   */
  async setMembershipStatus(
    tx: Prisma.TransactionClient,
    input: {
      schoolId: string;
      userId: string;
      role: Role;
      status: 'active' | 'suspended' | 'revoked';
    },
  ): Promise<void> {
    await tx.schoolMembership.updateMany({
      where: { schoolId: input.schoolId, userId: input.userId, role: input.role },
      data: { status: input.status },
    });
  }
}

export interface DirectorySchool {
  id: string;
  name: string;
  code: string;
  city: string | null;
  pinCode: string | null;
}

export type ActivateSchoolInput = { principalUserId: string; approvedBy: string } & (
  { schoolId: string; newSchool?: undefined } | { schoolId?: undefined; newSchool: NewSchool }
);

/** An unlisted school (name, address, PIN), or a UDISE directory school (udiseCode set). */
export interface NewSchool {
  name: string;
  addressLine: string | null;
  pinCode: string | null;
  city?: string | null;
  state?: string | null;
  udiseCode?: string;
}

/** sch0001, sch0002, ... from school_code_seq. */
async function nextSchoolCode(tx: Prisma.TransactionClient): Promise<string> {
  const rows = await tx.$queryRaw<{ code: string }[]>`SELECT next_school_code() AS code`;
  return rows[0]!.code;
}

/** Opaque directory cursor: the last row's (name, id). */
function encodeCursor(row: { name: string; id: string }): string {
  return Buffer.from(JSON.stringify([row.name, row.id])).toString('base64url');
}

export function decodeDirectoryCursor(cursor: string): { name: string; id: string } | null {
  try {
    const value: unknown = JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8'));
    if (
      Array.isArray(value) &&
      value.length === 2 &&
      typeof value[0] === 'string' &&
      isUuid(value[1])
    ) {
      return { name: value[0], id: value[1] };
    }
  } catch {
    // fall through
  }
  return null;
}

export interface MySchool {
  schoolId: string;
  name: string;
  code: string;
  /** Set for an Admin workspace: the Principal's main school it belongs to. */
  parentSchoolId: string | null;
  roles: Role[];
  permissions: PermissionKey[];
}

export interface PendingSchool {
  schoolId: string;
  name: string;
  role: Role;
  status: 'pending' | 'rejected';
  addedAt: Date;
}

/** The authenticated API path of a school's logo (null without one); the key part busts caches. */
export function logoUrl(schoolId: string, logoKey: string | null) {
  return logoKey
    ? `/v1/schools/${schoolId}/logo?v=${logoKey.split('/').pop()!.split('.')[0]}`
    : null;
}
