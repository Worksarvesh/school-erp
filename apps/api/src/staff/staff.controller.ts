import { Body, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { RequirePermission } from '../tenancy/require-permission.decorator.js';
import { CurrentTenant, SchoolController } from '../tenancy/school-controller.decorator.js';
import type { TenantContext } from '../tenancy/tenant-request.js';
import { ListAssignmentsQuery } from './assignments.dto.js';
import { AssignmentsService } from './assignments.service.js';
import {
  CreateDesignationDto,
  CreateStaffDto,
  ListStaffQuery,
  ResetPasswordDto,
  UpdateDesignationDto,
  UpdateStaffDto,
} from './staff.dto.js';
import { StaffService } from './staff.service.js';

const id = new ParseUUIDPipe();

/** /v1/schools/:schoolId/staff-designations */
@ApiTags('staff')
@ApiBearerAuth()
@SchoolController('staff-designations')
export class StaffDesignationsController {
  constructor(private readonly staff: StaffService) {}

  @Get()
  @RequirePermission('staff.read')
  list(@CurrentTenant() tenant: TenantContext) {
    return this.staff.listDesignations(tenant);
  }

  @Post()
  @RequirePermission('staff.manage')
  create(@CurrentTenant() tenant: TenantContext, @Body() body: CreateDesignationDto) {
    return this.staff.createDesignation(tenant, body);
  }

  @Patch(':designationId')
  @RequirePermission('staff.manage')
  update(
    @CurrentTenant() tenant: TenantContext,
    @Param('designationId', id) designationId: string,
    @Body() body: UpdateDesignationDto,
  ) {
    return this.staff.updateDesignation(tenant, designationId, body);
  }
}

/** /v1/schools/:schoolId/staff-directory: names and roles of active staff, no contact details. */
@ApiTags('staff')
@ApiBearerAuth()
@SchoolController('staff-directory')
export class StaffDirectoryController {
  constructor(private readonly staff: StaffService) {}

  @Get()
  @RequirePermission('academics.read')
  list(@CurrentTenant() tenant: TenantContext) {
    return this.staff.directory(tenant);
  }
}

/**
 * /v1/schools/:schoolId/teacher-assignments: who is class teacher and subject teacher of each
 * section (names only). Every staff member may read it. Changes go through approvals
 * (teacher_assignment_change).
 */
@ApiTags('staff')
@ApiBearerAuth()
@SchoolController('teacher-assignments')
export class TeacherAssignmentsController {
  constructor(private readonly assignments: AssignmentsService) {}

  @Get()
  @RequirePermission('academics.read')
  list(@CurrentTenant() tenant: TenantContext, @Query() query: ListAssignmentsQuery) {
    return this.assignments.list(tenant, query);
  }
}

/** /v1/schools/:schoolId/staff */
@ApiTags('staff')
@ApiBearerAuth()
@SchoolController('staff')
export class StaffController {
  constructor(private readonly staff: StaffService) {}

  @Get()
  @RequirePermission('staff.read')
  list(@CurrentTenant() tenant: TenantContext, @Query() query: ListStaffQuery) {
    return this.staff.list(tenant, query);
  }

  /** The caller's own staff record. Every member may read their own. */
  @Get('me')
  @RequirePermission('school.read')
  mine(@CurrentTenant() tenant: TenantContext) {
    return this.staff.getMine(tenant);
  }

  @Get(':staffId')
  @RequirePermission('staff.read')
  get(@CurrentTenant() tenant: TenantContext, @Param('staffId', id) staffId: string) {
    return this.staff.get(tenant, staffId);
  }

  /**
   * Admin and Vice Principal also need `staff.leadership.manage` (Principal). An Admin is created
   * in a new school of their own (Admin workspace) under this main school; `schoolId` in the
   * response is the school the new record belongs to.
   */
  @Post()
  @RequirePermission('staff.manage')
  create(@CurrentTenant() tenant: TenantContext, @Body() body: CreateStaffDto) {
    return this.staff.create(tenant, body);
  }

  @Patch(':staffId')
  @RequirePermission('staff.manage')
  update(
    @CurrentTenant() tenant: TenantContext,
    @Param('staffId', id) staffId: string,
    @Body() body: UpdateStaffDto,
  ) {
    return this.staff.update(tenant, staffId, body);
  }

  @Post(':staffId/reset-password')
  @RequirePermission('credentials.reset')
  resetPassword(
    @CurrentTenant() tenant: TenantContext,
    @Param('staffId', id) staffId: string,
    @Body() body: ResetPasswordDto,
  ) {
    return this.staff.resetPassword(tenant, staffId, body.reason, body.password);
  }
}
