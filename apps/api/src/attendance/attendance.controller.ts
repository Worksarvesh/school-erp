import { Body, Get, HttpCode, Post, Put, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiTags } from '@nestjs/swagger';
import { RequirePermission } from '../tenancy/require-permission.decorator.js';
import { CurrentTenant, SchoolController } from '../tenancy/school-controller.decorator.js';
import type { TenantContext } from '../tenancy/tenant-request.js';
import { PeriodRefDto, RegistersQuery, SaveDailyDto, SavePeriodDto } from './attendance.dto.js';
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

  @Get('registers')
  @RequirePermission('attendance.read')
  registers(@CurrentTenant() tenant: TenantContext, @Query() query: RegistersQuery) {
    return this.attendance.registers(tenant, query.sectionId, query.date);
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
}
