import { Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { RequirePermission } from '../tenancy/require-permission.decorator.js';
import { CurrentTenant, SchoolController } from '../tenancy/school-controller.decorator.js';
import type { TenantContext } from '../tenancy/tenant-request.js';
import { ListAuditLogsQuery } from './audit-logs.dto.js';
import { AuditService } from './audit.service.js';

/** /v1/schools/:schoolId/audit-logs: the school's own audit entries, read-only. */
@ApiTags('audit')
@ApiBearerAuth()
@SchoolController('audit-logs')
export class AuditLogsController {
  constructor(private readonly audit: AuditService) {}

  @Get()
  @RequirePermission('audit.read')
  list(@CurrentTenant() tenant: TenantContext, @Query() query: ListAuditLogsQuery) {
    return this.audit.list(tenant, query);
  }
}
