import { Body, Get, HttpCode, Param, ParseUUIDPipe, Post, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { RequirePermission } from '../tenancy/require-permission.decorator.js';
import { CurrentTenant, SchoolController } from '../tenancy/school-controller.decorator.js';
import type { TenantContext } from '../tenancy/tenant-request.js';
import { CreateHomeworkDto, SaveRecordsDto } from './homework.dto.js';
import { HomeworkService } from './homework.service.js';

/** /v1/schools/:schoolId/homework */
@ApiTags('homework')
@ApiBearerAuth()
@SchoolController('homework')
export class HomeworkController {
  constructor(private readonly homework: HomeworkService) {}

  @Get('targets')
  @RequirePermission('homework.manage')
  targets(@CurrentTenant() tenant: TenantContext) {
    return this.homework.targets(tenant);
  }

  @Get('mine')
  @RequirePermission('homework.own')
  mine(@CurrentTenant() tenant: TenantContext) {
    return this.homework.mine(tenant);
  }

  @Get()
  @RequirePermission('homework.read')
  list(@CurrentTenant() tenant: TenantContext) {
    return this.homework.list(tenant);
  }

  @Post()
  @RequirePermission('homework.manage')
  create(@CurrentTenant() tenant: TenantContext, @Body() dto: CreateHomeworkDto) {
    return this.homework.create(tenant, dto);
  }

  @Get(':homeworkId')
  @RequirePermission('homework.read')
  get(
    @CurrentTenant() tenant: TenantContext,
    @Param('homeworkId', new ParseUUIDPipe()) homeworkId: string,
  ) {
    return this.homework.get(tenant, homeworkId);
  }

  /** The signed-in student marks their own assignment done (Student App). */
  @Post(':homeworkId/done')
  @HttpCode(200)
  @RequirePermission('homework.own')
  markOwnDone(
    @CurrentTenant() tenant: TenantContext,
    @Param('homeworkId', new ParseUUIDPipe()) homeworkId: string,
  ) {
    return this.homework.markOwnDone(tenant, homeworkId);
  }

  @Put(':homeworkId/records')
  @RequirePermission('homework.manage')
  record(
    @CurrentTenant() tenant: TenantContext,
    @Param('homeworkId', new ParseUUIDPipe()) homeworkId: string,
    @Body() dto: SaveRecordsDto,
  ) {
    return this.homework.record(tenant, homeworkId, dto);
  }
}
