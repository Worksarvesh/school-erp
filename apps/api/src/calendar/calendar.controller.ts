import { Body, Get, HttpCode, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { RequirePermission } from '../tenancy/require-permission.decorator.js';
import { CurrentTenant, SchoolController } from '../tenancy/school-controller.decorator.js';
import type { TenantContext } from '../tenancy/tenant-request.js';
import { CreateEventDto, ListCalendarQuery } from './calendar.dto.js';
import { CalendarService } from './calendar.service.js';

/** /v1/schools/:schoolId/calendar-events */
@ApiTags('calendar')
@ApiBearerAuth()
@SchoolController('calendar-events')
export class CalendarController {
  constructor(private readonly calendar: CalendarService) {}

  @Get()
  @RequirePermission('calendar.read')
  list(@CurrentTenant() tenant: TenantContext, @Query() query: ListCalendarQuery) {
    return this.calendar.list(tenant, query.from, query.to, query.includeCancelled);
  }

  @Post()
  @RequirePermission('calendar.manage')
  create(@CurrentTenant() tenant: TenantContext, @Body() dto: CreateEventDto) {
    return this.calendar.createEvent(tenant, dto);
  }

  @Post(':eventId/cancel')
  @HttpCode(200)
  @RequirePermission('calendar.manage')
  cancel(
    @CurrentTenant() tenant: TenantContext,
    @Param('eventId', new ParseUUIDPipe()) id: string,
  ) {
    return this.calendar.cancel(tenant, id);
  }
}
