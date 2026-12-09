import { Body, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { RequirePermission } from '../tenancy/require-permission.decorator.js';
import { CurrentTenant, SchoolController } from '../tenancy/school-controller.decorator.js';
import type { TenantContext } from '../tenancy/tenant-request.js';
import {
  ApplyLeaveDto,
  AssignSubstituteDto,
  ChangeSubstituteDto,
  DateQuery,
  FreeTeachersQuery,
  ListLeaveQuery,
  RejectLeaveDto,
} from './leave.dto.js';
import { LeaveService } from './leave.service.js';

const ID = new ParseUUIDPipe();

/** /v1/schools/:schoolId/leave */
@ApiTags('leave')
@ApiBearerAuth()
@SchoolController('leave')
export class LeaveController {
  constructor(private readonly leave: LeaveService) {}

  @Post()
  @RequirePermission('leave.apply')
  apply(@CurrentTenant() tenant: TenantContext, @Body() dto: ApplyLeaveDto) {
    return this.leave.apply(tenant, dto);
  }

  @Get('mine')
  @RequirePermission('leave.apply')
  mine(@CurrentTenant() tenant: TenantContext) {
    return this.leave.mine(tenant);
  }

  @Get()
  @RequirePermission('leave.decide')
  list(@CurrentTenant() tenant: TenantContext, @Query() query: ListLeaveQuery) {
    return this.leave.list(tenant, query.status);
  }

  /** One request with every period it leaves uncovered (and the cover assigned so far). */
  @Get(':leaveId')
  @RequirePermission('leave.decide')
  detail(@CurrentTenant() tenant: TenantContext, @Param('leaveId', ID) id: string) {
    return this.leave.detail(tenant, id);
  }

  @Post(':leaveId/approve')
  @HttpCode(200)
  @RequirePermission('leave.decide')
  approve(@CurrentTenant() tenant: TenantContext, @Param('leaveId', ID) id: string) {
    return this.leave.approve(tenant, id);
  }

  @Post(':leaveId/reject')
  @HttpCode(200)
  @RequirePermission('leave.decide')
  reject(
    @CurrentTenant() tenant: TenantContext,
    @Param('leaveId', ID) id: string,
    @Body() dto: RejectLeaveDto,
  ) {
    return this.leave.reject(tenant, id, dto.reason);
  }

  /** The applicant withdraws a request that is still pending. */
  @Post(':leaveId/cancel')
  @HttpCode(200)
  @RequirePermission('leave.apply')
  cancel(@CurrentTenant() tenant: TenantContext, @Param('leaveId', ID) id: string) {
    return this.leave.cancel(tenant, id);
  }
}

/** /v1/schools/:schoolId/substitutions */
@ApiTags('leave')
@ApiBearerAuth()
@SchoolController('substitutions')
export class SubstitutionsController {
  constructor(private readonly leave: LeaveService) {}

  /** Every period left by approved leave on a date (default today), covered or not. */
  @Get()
  @RequirePermission('substitutions.manage')
  day(@CurrentTenant() tenant: TenantContext, @Query() query: DateQuery) {
    return this.leave.day(tenant, query.date);
  }

  @Get('free')
  @RequirePermission('substitutions.manage')
  free(@CurrentTenant() tenant: TenantContext, @Query() query: FreeTeachersQuery) {
    return this.leave.free(tenant, query.date, query.periodNo, query.subjectId);
  }

  /** The signed-in teacher's own cover on a date (default today). */
  @Get('mine')
  @RequirePermission('attendance.mark')
  mine(@CurrentTenant() tenant: TenantContext, @Query() query: DateQuery) {
    return this.leave.mineSubs(tenant, query.date);
  }

  @Post()
  @RequirePermission('substitutions.manage')
  assign(@CurrentTenant() tenant: TenantContext, @Body() dto: AssignSubstituteDto) {
    return this.leave.assign(tenant, dto);
  }

  @Patch(':substitutionId')
  @RequirePermission('substitutions.manage')
  change(
    @CurrentTenant() tenant: TenantContext,
    @Param('substitutionId', ID) id: string,
    @Body() dto: ChangeSubstituteDto,
  ) {
    return this.leave.change(tenant, id, dto.substituteStaffId);
  }

  @Post(':substitutionId/cancel')
  @HttpCode(200)
  @RequirePermission('substitutions.manage')
  cancel(@CurrentTenant() tenant: TenantContext, @Param('substitutionId', ID) id: string) {
    return this.leave.cancelSub(tenant, id);
  }
}
