import { HttpStatus, Injectable } from '@nestjs/common';
import { ApiException } from '../common/errors.js';
import { PrismaService } from '../database/prisma.service.js';
import { withSchoolContext } from '../database/school-context.js';
import type { Prisma } from '../generated/prisma/client.js';
import type { TenantContext } from '../tenancy/tenant-request.js';

type Tx = Prisma.TransactionClient;

export interface NewNotification {
  kind: string;
  title: string;
  body?: string;
  data?: Record<string, unknown>;
}

const SELECT = {
  id: true,
  kind: true,
  title: true,
  body: true,
  data: true,
  readAt: true,
  createdAt: true,
} as const;

/**
 * In-app notifications (`notifications`, owned by this module). Other modules call `notifyIn`
 * inside their own transaction, so a notice of a change is written with the change. Push comes
 * with the notifications slice (outbox, worker, push tokens).
 */
@Injectable()
export class NotificationsService {
  constructor(private readonly prisma: PrismaService) {}

  async notifyIn(
    tx: Tx,
    tenant: TenantContext,
    userIds: string[],
    n: NewNotification,
  ): Promise<void> {
    const to = [...new Set(userIds)].filter((u) => u !== tenant.userId);
    if (!to.length) return;
    await tx.notification.createMany({
      data: to.map((userId) => ({
        schoolId: tenant.schoolId,
        userId,
        kind: n.kind,
        title: n.title,
        body: n.body ?? null,
        data: (n.data ?? undefined) as Prisma.InputJsonValue | undefined,
        createdBy: tenant.userId,
      })),
    });
  }

  /** The signed-in member's newest notifications (at most 50) and how many are unread. */
  async mine(tenant: TenantContext) {
    return withSchoolContext(this.prisma, tenant.schoolId, async (tx) => {
      const [items, unread] = await Promise.all([
        tx.notification.findMany({
          where: { userId: tenant.userId },
          orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
          take: 50,
          select: SELECT,
        }),
        tx.notification.count({ where: { userId: tenant.userId, readAt: null } }),
      ]);
      return {
        unread,
        items: items.map((x) => ({
          ...x,
          readAt: x.readAt?.toISOString() ?? null,
          createdAt: x.createdAt.toISOString(),
        })),
      };
    });
  }

  async markRead(tenant: TenantContext, id: string) {
    const { count } = await withSchoolContext(this.prisma, tenant.schoolId, (tx) =>
      tx.notification.updateMany({
        where: { id, userId: tenant.userId, readAt: null },
        data: { readAt: new Date() },
      }),
    );
    if (!count) {
      const exists = await withSchoolContext(this.prisma, tenant.schoolId, (tx) =>
        tx.notification.count({ where: { id, userId: tenant.userId } }),
      );
      if (!exists) {
        throw new ApiException(HttpStatus.NOT_FOUND, 'not_found', 'Notification not found');
      }
    }
    return { ok: true };
  }

  async markAllRead(tenant: TenantContext) {
    const { count } = await withSchoolContext(this.prisma, tenant.schoolId, (tx) =>
      tx.notification.updateMany({
        where: { userId: tenant.userId, readAt: null },
        data: { readAt: new Date() },
      }),
    );
    return { marked: count };
  }
}
