import { Body, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { RequirePermission } from '../tenancy/require-permission.decorator.js';
import { CurrentTenant, SchoolController } from '../tenancy/school-controller.decorator.js';
import type { TenantContext } from '../tenancy/tenant-request.js';
import { CreateNoticeDto, ListNoticesQuery, UpdateNoticeDto } from './notices.dto.js';
import { NoticesService } from './notices.service.js';

/** /v1/schools/:schoolId/notices */
@ApiTags('notices')
@ApiBearerAuth()
@SchoolController('notices')
export class NoticesController {
  constructor(private readonly notices: NoticesService) {}

  @Get()
  @RequirePermission('notices.read')
  list(@CurrentTenant() tenant: TenantContext, @Query() query: ListNoticesQuery) {
    return this.notices.list(tenant, query);
  }

  @Post()
  @RequirePermission('notices.publish')
  create(@CurrentTenant() tenant: TenantContext, @Body() dto: CreateNoticeDto) {
    return this.notices.create(tenant, dto);
  }

  @Patch(':noticeId')
  @RequirePermission('notices.publish')
  update(
    @CurrentTenant() tenant: TenantContext,
    @Param('noticeId', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateNoticeDto,
  ) {
    return this.notices.update(tenant, id, dto);
  }

  @Post(':noticeId/withdraw')
  @HttpCode(200)
  @RequirePermission('notices.publish')
  withdraw(
    @CurrentTenant() tenant: TenantContext,
    @Param('noticeId', new ParseUUIDPipe()) id: string,
  ) {
    return this.notices.withdraw(tenant, id);
  }
}
