import { Body, Get, HttpCode, Param, ParseUUIDPipe, Post, Put, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { RequirePermission } from '../tenancy/require-permission.decorator.js';
import { CurrentTenant, SchoolController } from '../tenancy/school-controller.decorator.js';
import type { TenantContext } from '../tenancy/tenant-request.js';
import { CreateExamDto, ExamQuery, SaveSheetDto, SheetQuery } from './exams.dto.js';
import { ExamsService } from './exams.service.js';

/** /v1/schools/:schoolId/exams */
@ApiTags('exams')
@ApiBearerAuth()
@SchoolController('exams')
export class ExamsController {
  constructor(private readonly exams: ExamsService) {}

  @Get()
  @RequirePermission('marks.read')
  list(@CurrentTenant() tenant: TenantContext) {
    return this.exams.list(tenant);
  }

  @Post()
  @RequirePermission('exams.manage')
  create(@CurrentTenant() tenant: TenantContext, @Body() dto: CreateExamDto) {
    return this.exams.create(tenant, dto);
  }

  /** The signed-in student's published results (Student App). */
  @Get('my-results')
  @RequirePermission('results.view_own')
  myResults(@CurrentTenant() tenant: TenantContext) {
    return this.exams.myResults(tenant);
  }

  /** Students see the exam's submitted marks from now on (Principal, VP, Admin). */
  @Post(':examId/publish-results')
  @HttpCode(200)
  @RequirePermission('results.publish')
  publishResults(
    @CurrentTenant() tenant: TenantContext,
    @Param('examId', new ParseUUIDPipe()) examId: string,
  ) {
    return this.exams.publishResults(tenant, examId);
  }
}

/** /v1/schools/:schoolId/marks */
@ApiTags('marks')
@ApiBearerAuth()
@SchoolController('marks')
export class MarksController {
  constructor(private readonly exams: ExamsService) {}

  @Get('mine')
  @RequirePermission('marks.read')
  mine(@CurrentTenant() tenant: TenantContext) {
    return this.exams.mine(tenant);
  }

  @Get('sheets')
  @RequirePermission('marks.read')
  sheets(@CurrentTenant() tenant: TenantContext, @Query() query: ExamQuery) {
    return this.exams.sheets(tenant, query.examId);
  }

  @Get('sheet')
  @RequirePermission('marks.read')
  sheet(@CurrentTenant() tenant: TenantContext, @Query() query: SheetQuery) {
    return this.exams.sheet(tenant, query);
  }

  /** A teacher's marks for their own class and subject, until submitted. */
  @Put('sheet')
  @RequirePermission('marks.enter')
  save(@CurrentTenant() tenant: TenantContext, @Body() dto: SaveSheetDto) {
    return this.exams.save(tenant, dto, 'enter');
  }

  /** The Admin's correction of a submitted sheet (audited with old and new marks). */
  @Put('sheet/correction')
  @RequirePermission('marks.correct')
  correct(@CurrentTenant() tenant: TenantContext, @Body() dto: SaveSheetDto) {
    return this.exams.save(tenant, dto, 'correct');
  }
}
