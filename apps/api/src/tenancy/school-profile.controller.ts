import { Body, Get, Put, Req, Res } from '@nestjs/common';
import type { Request, Response } from 'express';
import { PrismaService } from '../database/prisma.service.js';
import { withSchoolContext } from '../database/school-context.js';
import { RequirePermission } from './require-permission.decorator.js';
import { PROFILE_SELECT, SaveSchoolProfileDto } from './school-profile.dto.js';
import { CurrentTenant, SchoolController } from './school-controller.decorator.js';
import type { TenantContext } from './tenant-request.js';
import { logoUrl, TenancyService } from './tenancy.service.js';

/** GET /v1/schools/:schoolId, GET and PUT /v1/schools/:schoolId/profile and /logo */
@SchoolController()
export class SchoolProfileController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tenancy: TenancyService,
  ) {}

  @Get()
  @RequirePermission('school.read')
  async get(@CurrentTenant() tenant: TenantContext) {
    const { logoKey, ...school } = await withSchoolContext(this.prisma, tenant.schoolId, (tx) =>
      tx.school.findUniqueOrThrow({
        where: { id: tenant.schoolId },
        select: { id: true, name: true, code: true, udiseCode: true, status: true, logoKey: true },
      }),
    );
    return { ...school, logoUrl: logoUrl(tenant.schoolId, logoKey) };
  }

  /** The school logo image for every member (204 when the school has none). */
  @Get('logo')
  @RequirePermission('school.read')
  async logo(@CurrentTenant() tenant: TenantContext, @Res() res: Response) {
    const file = await this.tenancy.readLogo(tenant.schoolId);
    if (!file) {
      res.status(204).end();
      return;
    }
    res
      .status(200)
      .set({
        'Content-Type': file.contentType,
        'Cache-Control': 'private, max-age=86400',
        'Content-Security-Policy': "default-src 'none'",
      })
      .send(file.bytes);
  }

  /**
   * Replaces the logo: the raw image is the body (Content-Type image/png, image/jpeg or
   * image/webp, at most 512 KB). Principal and Admin, applied directly and audited.
   */
  @Put('logo')
  @RequirePermission('school.logo.manage')
  saveLogo(@CurrentTenant() tenant: TenantContext, @Req() req: Request) {
    return this.tenancy.saveLogo(tenant, req.body, req.headers['content-type']);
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
