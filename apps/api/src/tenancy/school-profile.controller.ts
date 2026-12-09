import { Body, Get, Put } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service.js';
import { withSchoolContext } from '../database/school-context.js';
import { RequirePermission } from './require-permission.decorator.js';
import { PROFILE_SELECT, SaveSchoolProfileDto } from './school-profile.dto.js';
import { CurrentTenant, SchoolController } from './school-controller.decorator.js';
import type { TenantContext } from './tenant-request.js';
import { TenancyService } from './tenancy.service.js';

/** GET /v1/schools/:schoolId, GET and PUT /v1/schools/:schoolId/profile */
@SchoolController()
export class SchoolProfileController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tenancy: TenancyService,
  ) {}

  @Get()
  @RequirePermission('school.read')
  get(@CurrentTenant() tenant: TenantContext) {
    return withSchoolContext(this.prisma, tenant.schoolId, (tx) =>
      tx.school.findUniqueOrThrow({
        where: { id: tenant.schoolId },
        select: { id: true, name: true, code: true, udiseCode: true, status: true },
      }),
    );
  }

  /** Board and minority status. Every field is null until Academic Setup saves it. */
  @Get('profile')
  @RequirePermission('school.read')
  profile(@CurrentTenant() tenant: TenantContext) {
    return withSchoolContext(this.prisma, tenant.schoolId, (tx) =>
      tx.school.findUniqueOrThrow({ where: { id: tenant.schoolId }, select: PROFILE_SELECT }),
    );
  }

  @Put('profile')
  @RequirePermission('academics.manage')
  saveProfile(@CurrentTenant() tenant: TenantContext, @Body() body: SaveSchoolProfileDto) {
    return this.tenancy.saveProfile(tenant, body);
  }
}
