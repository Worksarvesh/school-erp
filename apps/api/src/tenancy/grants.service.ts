import { HttpStatus, Injectable } from '@nestjs/common';
import { AuditService } from '../audit/audit.service.js';
import { dbCall } from '../common/db-errors.js';
import { ApiException } from '../common/errors.js';
import { PrismaService } from '../database/prisma.service.js';
import { withSchoolContext } from '../database/school-context.js';
import type { Role } from '../generated/prisma/enums.js';
import { UsersService } from '../users/users.service.js';
import type { CreateGrantDto, ListGrantsQuery, RevokeGrantDto } from './grants.dto.js';
import type { TenantContext } from './tenant-request.js';

const STAFF_ROLES: Role[] = ['school_admin', 'vice_principal', 'teacher', 'non_teaching_staff'];

const SELECT = {
  id: true,
  userId: true,
  reason: true,
  grantedBy: true,
  grantedAt: true,
  revokedAt: true,
  revokedBy: true,
  revokeReason: true,
  permission: { select: { key: true, description: true } },
} as const;

/**
 * Per-member permission grants (`user_permission_grants`, owned by tenancy with the permission
 * catalogue). Only grantable keys, only to active staff of the school (database trigger), one
 * open grant per member and key. Never deleted: revoked. The guard reads them on every request.
 */
@Injectable()
export class GrantsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly users: UsersService,
  ) {}

  async list(tenant: TenantContext, query: ListGrantsQuery) {
    const [rows, grantable] = await withSchoolContext(this.prisma, tenant.schoolId, async (tx) => [
      await tx.userPermissionGrant.findMany({
        where: { userId: query.userId, ...(!query.includeRevoked && { revokedAt: null }) },
        orderBy: { id: 'desc' },
        take: 500,
        select: SELECT,
      }),
      await tx.permission.findMany({
        where: { grantable: true },
        orderBy: { key: 'asc' },
        select: { key: true, description: true },
      }),
    ]);
    const names = await this.users.findNames(tenant.schoolId, [
      ...new Set(
        rows.flatMap((r) => [r.userId, r.grantedBy, ...(r.revokedBy ? [r.revokedBy] : [])]),
      ),
    ]);
    return { items: rows.map((r) => present(r, names)), grantable };
  }

  async grant(tenant: TenantContext, dto: CreateGrantDto) {
    const key = dto.permission.trim();
    const row = await dbCall(
      () =>
        withSchoolContext(this.prisma, tenant.schoolId, async (tx) => {
          const permission = await tx.permission.findUnique({
            where: { key },
            select: { id: true, grantable: true },
          });
          if (!permission?.grantable) {
            throw new ApiException(
              HttpStatus.BAD_REQUEST,
              'not_grantable',
              'This permission cannot be given to individual members',
            );
          }
          // Same rule as the database trigger (active staff record), checked here through the
          // membership for a clear error.
          const staff = await tx.schoolMembership.count({
            where: { userId: dto.userId, status: 'active', role: { in: STAFF_ROLES } },
          });
          if (staff === 0) {
            throw new ApiException(
              HttpStatus.BAD_REQUEST,
              'invalid_member',
              'Choose an active staff member of this school',
            );
          }
          const created = await tx.userPermissionGrant.create({
            data: {
              schoolId: tenant.schoolId,
              userId: dto.userId,
              permissionId: permission.id,
              reason: dto.reason?.trim() || null,
              grantedBy: tenant.userId,
            },
            select: SELECT,
          });
          await this.audit.recordIn(tx, {
            action: 'permissions.granted',
            schoolId: tenant.schoolId,
            actorUserId: tenant.userId,
            category: 'security',
            targetType: 'permission_grant',
            targetId: created.id,
            newValue: { permission: key, userId: dto.userId },
          });
          return created;
        }),
      { conflict: 'This member already has this permission' },
    );
    return this.presentOne(tenant, row);
  }

  async revoke(tenant: TenantContext, grantId: string, dto: RevokeGrantDto) {
    const row = await withSchoolContext(this.prisma, tenant.schoolId, async (tx) => {
      const done = await tx.userPermissionGrant.updateMany({
        where: { id: grantId, revokedAt: null },
        data: {
          revokedAt: new Date(),
          revokedBy: tenant.userId,
          revokeReason: dto.reason?.trim() ?? null,
        },
      });
      const current = await tx.userPermissionGrant.findUnique({
        where: { id: grantId },
        select: SELECT,
      });
      if (!current) {
        throw new ApiException(HttpStatus.NOT_FOUND, 'not_found', 'Grant not found');
      }
      if (done.count === 0) {
        throw new ApiException(
          HttpStatus.CONFLICT,
          'already_revoked',
          'This permission was already taken back',
        );
      }
      await this.audit.recordIn(tx, {
        action: 'permissions.revoked',
        schoolId: tenant.schoolId,
        actorUserId: tenant.userId,
        category: 'security',
        targetType: 'permission_grant',
        targetId: grantId,
        oldValue: { permission: current.permission.key, userId: current.userId },
        reason: dto.reason?.trim(),
      });
      return current;
    });
    return this.presentOne(tenant, row);
  }

  private async presentOne(tenant: TenantContext, row: GrantRow) {
    const names = await this.users.findNames(tenant.schoolId, [
      row.userId,
      row.grantedBy,
      ...(row.revokedBy ? [row.revokedBy] : []),
    ]);
    return present(row, names);
  }
}

interface GrantRow {
  id: string;
  userId: string;
  reason: string | null;
  grantedBy: string;
  grantedAt: Date;
  revokedAt: Date | null;
  revokedBy: string | null;
  revokeReason: string | null;
  permission: { key: string; description: string };
}

function present(row: GrantRow, names: Map<string, string>) {
  const { permission, ...rest } = row;
  return {
    ...rest,
    permission: permission.key,
    permissionDescription: permission.description,
    userName: names.get(row.userId) ?? null,
    grantedByName: names.get(row.grantedBy) ?? null,
    revokedByName: row.revokedBy ? (names.get(row.revokedBy) ?? null) : null,
    open: row.revokedAt === null,
  };
}
