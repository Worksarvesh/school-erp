import { HttpStatus, Injectable, NotFoundException } from '@nestjs/common';
import { AuditService } from '../audit/audit.service.js';
import { ApiException } from '../common/errors.js';
import { PrismaService } from '../database/prisma.service.js';
import { withPlatformContext, withUserContext } from '../database/school-context.js';
import type { ListDeletionRequestsQuery } from './account-deletion.dto.js';
import type { PlatformStaffContext } from './platform.guard.js';

const OWN_FIELDS = { id: true, status: true, createdAt: true, completedAt: true } as const;

/**
 * Account deletion (docs/play-store/AUDIT.md finding 8). Requests come from the app (own account)
 * or the public web form (no account lookup, so the form never reveals whether an account exists).
 * A Super Admin closes them; an account is erased by public.platform_erase_account().
 */
@Injectable()
export class AccountDeletionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  /** The signed-in user's request; an open one is returned again instead of a second row. */
  async requestOwn(userId: string, sessionId: string, note: string | undefined, ip: string | null) {
    const { row, created } = await withUserContext(this.prisma, userId, async (tx) => {
      const open = await tx.accountDeletionRequest.findFirst({
        where: { userId, status: 'pending' },
        select: OWN_FIELDS,
      });
      if (open) return { row: open, created: false };
      const made = await tx.accountDeletionRequest.create({
        data: { userId, source: 'app', note: note?.trim() || null },
        select: OWN_FIELDS,
      });
      return { row: made, created: true };
    });
    if (created) {
      await this.audit.record({
        action: 'account.deletion_requested',
        actorUserId: userId,
        category: 'security',
        targetType: 'account_deletion_request',
        targetId: row.id,
        sessionId,
        ip,
        metadata: { source: 'app' },
      });
    }
    return row;
  }

  /** Public form. Always the same answer; the contact is stored as typed, never looked up. */
  async requestFromWeb(contact: string, note: string | undefined, ip: string | null) {
    // createMany: an INSERT without RETURNING, since RLS hides web rows from the app role.
    await this.prisma.accountDeletionRequest.createMany({
      data: [{ source: 'web', contact: contact.trim(), note: note?.trim() || null }],
    });
    await this.audit.record({
      action: 'account.deletion_requested',
      category: 'security',
      ip,
      metadata: { source: 'web' },
    });
    return { received: true };
  }

  async list(staff: PlatformStaffContext, query: ListDeletionRequestsQuery) {
    const { status, limit, cursor } = query;
    const rows = await withPlatformContext(this.prisma, staff.userId, staff.role, (tx) =>
      tx.accountDeletionRequest.findMany({
        where: { status, ...(cursor && { id: { gt: cursor } }) },
        orderBy: { id: 'asc' },
        take: limit + 1,
        select: {
          ...OWN_FIELDS,
          source: true,
          contact: true,
          note: true,
          userId: true,
          user: { select: { fullName: true, username: true } },
        },
      }),
    );
    const page = rows.slice(0, limit);
    return { items: page, nextCursor: rows.length > limit ? (page.at(-1)?.id ?? null) : null };
  }

  /**
   * Closes a pending request: erases the account (the request's own, or the one the Super Admin
   * matched to a web request) and clears the contact and note. Platform staff are never erased here.
   */
  async complete(
    staff: PlatformStaffContext,
    id: string,
    matchedUserId: string | undefined,
    ip: string | null,
  ) {
    const result = await withPlatformContext(this.prisma, staff.userId, staff.role, async (tx) => {
      const request = await tx.accountDeletionRequest.findUnique({
        where: { id },
        select: { status: true, source: true, userId: true },
      });
      if (!request) throw new NotFoundException();
      if (request.status !== 'pending') {
        throw new ApiException(
          HttpStatus.CONFLICT,
          'already_closed',
          'This request is already closed',
        );
      }
      if (request.userId && matchedUserId && matchedUserId !== request.userId) {
        throw new ApiException(
          HttpStatus.BAD_REQUEST,
          'validation_failed',
          'An in-app request is for the account that sent it',
        );
      }
      const userId = request.userId ?? matchedUserId ?? null;
      if (userId) {
        const staffRow = await tx.platformStaff.findUnique({
          where: { userId },
          select: { userId: true },
        });
        if (staffRow) {
          throw new ApiException(
            HttpStatus.BAD_REQUEST,
            'validation_failed',
            'Platform staff accounts are not erased here',
          );
        }
        const [erased] = await tx.$queryRaw<{ ok: boolean }[]>`
          SELECT public.platform_erase_account(${userId}::uuid) AS ok`;
        if (!erased?.ok) throw new NotFoundException();
      }
      const status = userId ? 'completed' : 'closed';
      await tx.accountDeletionRequest.update({
        where: { id },
        data: {
          status,
          completedAt: new Date(),
          completedBy: staff.userId,
          contact: null,
          note: null,
        },
      });
      return { id, status, userId };
    });
    await this.audit.record({
      action: result.userId ? 'account.erased' : 'account.deletion_closed',
      actorUserId: staff.userId,
      actorRole: staff.role,
      category: 'security',
      targetType: result.userId ? 'user' : 'account_deletion_request',
      targetId: result.userId ?? id,
      sessionId: staff.sessionId,
      ip,
      metadata: { requestId: id },
    });
    return { id: result.id, status: result.status };
  }
}
