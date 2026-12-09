import { Body, Get, HttpCode, Param, ParseUUIDPipe, Post, Put, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiTags } from '@nestjs/swagger';
import { RequirePermission } from '../tenancy/require-permission.decorator.js';
import { CurrentTenant, SchoolController } from '../tenancy/school-controller.decorator.js';
import type { TenantContext } from '../tenancy/tenant-request.js';
import {
  MonthQuery,
  PeriodRefDto,
  ResetMarkDto,
  RegistersQuery,
  SaveDailyDto,
  SavePeriodDto,
  SectionQuery,
  StudentHistoryQuery,
  DailyStatusQuery,
} from './attendance.dto.js';
import { AttendanceService } from './attendance.service.js';

const IDEMPOTENCY = {
  name: 'Idempotency-Key',
  required: false,
  description: 'Accepted for retries; saving replaces the whole sheet, so a repeat changes nothing',
};

/** /v1/schools/:schoolId/attendance */
@ApiTags('attendance')
@ApiBearerAuth()
@SchoolController('attendance')
export class AttendanceController {
  constructor(private readonly attendance: AttendanceService) {}

  @Get('mine')
  @RequirePermission('attendance.mark')
  mine(@CurrentTenant() tenant: TenantContext) {
    return this.attendance.mine(tenant);
  }

  /** The signed-in student's own attendance (Student App). */
  @Get('my')
  @RequirePermission('attendance.view_own')
  own(@CurrentTenant() tenant: TenantContext) {
    return this.attendance.own(tenant);
  }

  @Get('registers')
  @RequirePermission('attendance.read')
  registers(@CurrentTenant() tenant: TenantContext, @Query() query: RegistersQuery) {
    return this.attendance.registers(tenant, query.sectionId, query.date);
  }

  /** One month of daily attendance for a section: per day, per student and overall percentage. */
  @Get('month')
  @RequirePermission('attendance.read')
  month(@CurrentTenant() tenant: TenantContext, @Query() query: MonthQuery) {
    return this.attendance.month(tenant, query.sectionId, query.month);
  }

  /** Each month of the section's academic year so far: days taken and present percentage. */
  @Get('months')
  @RequirePermission('attendance.read')
  months(@CurrentTenant() tenant: TenantContext, @Query() query: SectionQuery) {
    return this.attendance.months(tenant, query.sectionId);
  }

  /** One student of a section: present percentage per month and overall; with month, its days. */
  @Get('students/:studentId')
  @RequirePermission('attendance.read')
  student(
    @CurrentTenant() tenant: TenantContext,
    @Param('studentId', new ParseUUIDPipe()) studentId: string,
    @Query() query: StudentHistoryQuery,
  ) {
    return this.attendance.studentHistory(tenant, query.sectionId, studentId, query.month);
  }

  /** The class a substitute covers today: roster and daily sheet. */
  @Get('substitute/:substitutionId')
  @RequirePermission('attendance.mark')
  substituteClass(
    @CurrentTenant() tenant: TenantContext,
    @Param('substitutionId', new ParseUUIDPipe()) id: string,
  ) {
    return this.attendance.substituteClass(tenant, id);
  }

  @Get('daily-status')
  @RequirePermission('attendance.read')
  dailyStatus(@CurrentTenant() tenant: TenantContext, @Query() query: DailyStatusQuery) {
    return this.attendance.dailyStatus(tenant, query.date);
  }

  @Put('daily')
  @RequirePermission('attendance.mark')
  @ApiHeader(IDEMPOTENCY)
  saveDaily(@CurrentTenant() tenant: TenantContext, @Body() dto: SaveDailyDto) {
    return this.attendance.saveDaily(tenant, dto);
  }

  @Put('period')
  @RequirePermission('attendance.mark')
  @ApiHeader(IDEMPOTENCY)
  savePeriod(@CurrentTenant() tenant: TenantContext, @Body() dto: SavePeriodDto) {
    return this.attendance.savePeriod(tenant, dto);
  }

  @Post('period/copy-from-daily')
  @HttpCode(200)
  @RequirePermission('attendance.mark')
  @ApiHeader(IDEMPOTENCY)
  copyFromDaily(@CurrentTenant() tenant: TenantContext, @Body() dto: PeriodRefDto) {
    return this.attendance.copyFromDaily(tenant, dto);
  }

  /** Clears one student's mark for the day (or one period): back to unmarked. */
  @Post('reset')
  @HttpCode(200)
  @RequirePermission('attendance.mark')
  resetMark(@CurrentTenant() tenant: TenantContext, @Body() dto: ResetMarkDto) {
    return this.attendance.resetMark(tenant, dto);
  }
}
