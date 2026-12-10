import { Body, Get, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { RequirePermission } from '../tenancy/require-permission.decorator.js';
import { CurrentTenant, SchoolController } from '../tenancy/school-controller.decorator.js';
import type { TenantContext } from '../tenancy/tenant-request.js';
import { SaveTimetableDto } from './timetable.dto.js';
import { TimetableService } from './timetable.service.js';

/** /v1/schools/:schoolId/timetable */
@ApiTags('timetable')
@ApiBearerAuth()
@SchoolController('timetable')
export class TimetableController {
  constructor(private readonly timetable: TimetableService) {}

  @Get()
  @RequirePermission('timetable.read')
  get(@CurrentTenant() tenant: TenantContext) {
    return this.timetable.get(tenant);
  }

  /** The signed-in student's own class timetable (Student App). */
  @Get('mine')
  @RequirePermission('timetable.view_own')
  own(@CurrentTenant() tenant: TenantContext) {
    return this.timetable.own(tenant);
  }

  /** Replaces the period settings and every slot (the Admin timetable screen saves it whole). */
  @Put()
  @RequirePermission('timetable.manage')
  save(@CurrentTenant() tenant: TenantContext, @Body() dto: SaveTimetableDto) {
    return this.timetable.save(tenant, dto);
  }
}
