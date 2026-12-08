import { Body, Get, Put } from '@nestjs/common';
import { AuditService } from '../audit/audit.service.js';
import { dbCall } from '../common/db-errors.js';
import { PrismaService } from '../database/prisma.service.js';
import { withSchoolContext } from '../database/school-context.js';
import { RequirePermission } from './require-permission.decorator.js';
import { normalizeProfile, SaveSchoolProfileDto } from './school-profile.dto.js';
import { CurrentTenant, SchoolController } from './school-controller.decorator.js';
import type { TenantContext } from './tenant-request.js';

const PROFILE_SELECT = {
  board: true,
  boardState: true,
  boardOther: true,
  minorityStatus: true,
  minorityDetail: true,
} as const;

/** GET /v1/schools/:schoolId, GET and PUT /v1/schools/:schoolId/profile */
@SchoolController()
export class SchoolProfileController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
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
  async saveProfile(@CurrentTenant() tenant: TenantContext, @Body() body: SaveSchoolProfileDto) {
    const data = normalizeProfile(body);
    const saved = await dbCall(() =>
      withSchoolContext(this.prisma, tenant.schoolId, (tx) =>
        tx.school.update({
          where: { id: tenant.schoolId },
          data: { ...data, updatedBy: tenant.userId },
          select: PROFILE_SELECT,
        }),
      ),
    );
    // Board and minority status describe the school, not a person: safe in audit metadata.
    await this.audit.record({
      action: 'school.profile_updated',
      schoolId: tenant.schoolId,
      actorUserId: tenant.userId,
      targetType: 'school',
      targetId: tenant.schoolId,
      newValue: {
        board: saved.board,
        boardState: saved.boardState,
        minorityStatus: saved.minorityStatus,
      },
    });
    return saved;
  }
}
