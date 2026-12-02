import { Body, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ResetPasswordDto } from '../staff/staff.dto.js';
import { RequirePermission } from '../tenancy/require-permission.decorator.js';
import { CurrentTenant, SchoolController } from '../tenancy/school-controller.decorator.js';
import type { TenantContext } from '../tenancy/tenant-request.js';
import {
  CreateStudentDto,
  EnrollStudentDto,
  ListStudentsQuery,
  UpdateStudentDto,
} from './students.dto.js';
import { StudentsService } from './students.service.js';

const id = new ParseUUIDPipe();

/** /v1/schools/:schoolId/students */
@ApiTags('students')
@ApiBearerAuth()
@SchoolController('students')
export class StudentsController {
  constructor(private readonly students: StudentsService) {}

  @Get()
  @RequirePermission('students.read')
  list(@CurrentTenant() tenant: TenantContext, @Query() query: ListStudentsQuery) {
    return this.students.list(tenant, query);
  }

  @Get(':studentId')
  @RequirePermission('students.read')
  get(@CurrentTenant() tenant: TenantContext, @Param('studentId', id) studentId: string) {
    return this.students.get(tenant, studentId);
  }

  @Post()
  @RequirePermission('students.manage')
  create(@CurrentTenant() tenant: TenantContext, @Body() body: CreateStudentDto) {
    return this.students.create(tenant, body);
  }

  @Patch(':studentId')
  @RequirePermission('students.manage')
  update(
    @CurrentTenant() tenant: TenantContext,
    @Param('studentId', id) studentId: string,
    @Body() body: UpdateStudentDto,
  ) {
    return this.students.update(tenant, studentId, body);
  }

  @Post(':studentId/enrollment')
  @RequirePermission('students.manage')
  enroll(
    @CurrentTenant() tenant: TenantContext,
    @Param('studentId', id) studentId: string,
    @Body() body: EnrollStudentDto,
  ) {
    return this.students.enroll(tenant, studentId, body);
  }

  @Post(':studentId/reset-password')
  @RequirePermission('credentials.reset')
  resetPassword(
    @CurrentTenant() tenant: TenantContext,
    @Param('studentId', id) studentId: string,
    @Body() body: ResetPasswordDto,
  ) {
    return this.students.resetPassword(tenant, studentId, body.reason, body.password);
  }
}
