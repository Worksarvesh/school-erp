import { Get, HttpCode, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { RequirePermission } from '../tenancy/require-permission.decorator.js';
import { CurrentTenant, SchoolController } from '../tenancy/school-controller.decorator.js';
import type { TenantContext } from '../tenancy/tenant-request.js';
import { NotificationsService } from './notifications.service.js';

/** /v1/schools/:schoolId/notifications: the signed-in member's own in-app notifications. */
@ApiTags('notifications')
@ApiBearerAuth()
@SchoolController('notifications')
export class NotificationsController {
  constructor(private readonly notifications: NotificationsService) {}

  @Get()
  @RequirePermission('notifications.read')
  mine(@CurrentTenant() tenant: TenantContext) {
    return this.notifications.mine(tenant);
  }

  @Post('read-all')
  @HttpCode(200)
  @RequirePermission('notifications.read')
  readAll(@CurrentTenant() tenant: TenantContext) {
    return this.notifications.markAllRead(tenant);
  }

  @Post(':notificationId/read')
  @HttpCode(200)
  @RequirePermission('notifications.read')
  read(
    @CurrentTenant() tenant: TenantContext,
    @Param('notificationId', new ParseUUIDPipe()) id: string,
  ) {
    return this.notifications.markRead(tenant, id);
  }
}
