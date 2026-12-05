import { Body, Get, HttpCode, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CreateGrantDto, ListGrantsQuery, RevokeGrantDto } from './grants.dto.js';
import { GrantsService } from './grants.service.js';
import { RequirePermission } from './require-permission.decorator.js';
import { CurrentTenant, SchoolController } from './school-controller.decorator.js';
import type { TenantContext } from './tenant-request.js';

/**
 * /v1/schools/:schoolId/permission-grants: extra permissions for individual staff members
 * (grantable keys only, e.g. inventory.manage). Principal and Admin.
 */
@ApiTags('permissions')
@ApiBearerAuth()
@SchoolController('permission-grants')
export class GrantsController {
  constructor(private readonly grants: GrantsService) {}

  /** Grants, plus the keys that can be granted (`grantable`). */
  @Get()
  @RequirePermission('permissions.grant')
  list(@CurrentTenant() tenant: TenantContext, @Query() query: ListGrantsQuery) {
    return this.grants.list(tenant, query);
  }

  @Post()
  @RequirePermission('permissions.grant')
  create(@CurrentTenant() tenant: TenantContext, @Body() body: CreateGrantDto) {
    return this.grants.grant(tenant, body);
  }

  @Post(':grantId/revoke')
  @HttpCode(200)
  @RequirePermission('permissions.grant')
  revoke(
    @CurrentTenant() tenant: TenantContext,
    @Param('grantId', new ParseUUIDPipe()) grantId: string,
    @Body() body: RevokeGrantDto,
  ) {
    return this.grants.revoke(tenant, grantId, body);
  }
}
