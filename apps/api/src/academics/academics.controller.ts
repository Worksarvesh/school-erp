import {
  Body,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { RequirePermission } from '../tenancy/require-permission.decorator.js';
import { CurrentTenant, SchoolController } from '../tenancy/school-controller.decorator.js';
import type { TenantContext } from '../tenancy/tenant-request.js';
import {
  AddMediumDto,
  BulkSetupClassesDto,
  CreateAcademicYearDto,
  CreateClassDto,
  CreateSectionDto,
  CreateSubjectDto,
  ListSectionsQuery,
  SaveTimingsDto,
  SetClassSubjectsDto,
  UpdateAcademicYearDto,
  UpdateClassDto,
  UpdateSectionDto,
  UpdateSubjectDto,
} from './academics.dto.js';
import { AcademicsService } from './academics.service.js';

const id = new ParseUUIDPipe();

/** /v1/schools/:schoolId/setup-status */
@ApiTags('academics')
@ApiBearerAuth()
@SchoolController('setup-status')
export class SetupStatusController {
  constructor(private readonly academics: AcademicsService) {}

  /** `pending: true` while the school has no academic year or no class (the setup wizard). */
  @Get()
  @RequirePermission('academics.read')
  get(@CurrentTenant() tenant: TenantContext) {
    return this.academics.setupStatus(tenant);
  }
}

/** /v1/schools/:schoolId/academic-years */
@ApiTags('academics')
@ApiBearerAuth()
@SchoolController('academic-years')
export class AcademicYearsController {
  constructor(private readonly academics: AcademicsService) {}

  @Get()
  @RequirePermission('academics.read')
  list(@CurrentTenant() tenant: TenantContext) {
    return this.academics.listYears(tenant);
  }

  @Post()
  @RequirePermission('academics.manage')
  create(@CurrentTenant() tenant: TenantContext, @Body() body: CreateAcademicYearDto) {
    return this.academics.createYear(tenant, body);
  }

  @Patch(':yearId')
  @RequirePermission('academics.manage')
  update(
    @CurrentTenant() tenant: TenantContext,
    @Param('yearId', id) yearId: string,
    @Body() body: UpdateAcademicYearDto,
  ) {
    return this.academics.updateYear(tenant, yearId, body);
  }

  @Get(':yearId/timings')
  @RequirePermission('academics.read')
  timings(@CurrentTenant() tenant: TenantContext, @Param('yearId', id) yearId: string) {
    return this.academics.getTimings(tenant, yearId);
  }

  @Put(':yearId/timings')
  @RequirePermission('academics.manage')
  saveTimings(
    @CurrentTenant() tenant: TenantContext,
    @Param('yearId', id) yearId: string,
    @Body() body: SaveTimingsDto,
  ) {
    return this.academics.saveTimings(tenant, yearId, body);
  }
}

/** /v1/schools/:schoolId/classes */
@ApiTags('academics')
@ApiBearerAuth()
@SchoolController('classes')
export class ClassesController {
  constructor(private readonly academics: AcademicsService) {}

  @Get()
  @RequirePermission('academics.read')
  list(@CurrentTenant() tenant: TenantContext) {
    return this.academics.listClasses(tenant);
  }

  @Post()
  @RequirePermission('academics.manage')
  create(@CurrentTenant() tenant: TenantContext, @Body() body: CreateClassDto) {
    return this.academics.createClass(tenant, body);
  }

  /** Setup wizard: several classes and their sections in one call. */
  @Post('bulk')
  @RequirePermission('academics.manage')
  bulk(@CurrentTenant() tenant: TenantContext, @Body() body: BulkSetupClassesDto) {
    return this.academics.bulkSetup(tenant, body);
  }

  @Patch(':classId')
  @RequirePermission('academics.manage')
  update(
    @CurrentTenant() tenant: TenantContext,
    @Param('classId', id) classId: string,
    @Body() body: UpdateClassDto,
  ) {
    return this.academics.updateClass(tenant, classId, body);
  }

  @Get(':classId/subjects')
  @RequirePermission('academics.read')
  subjects(@CurrentTenant() tenant: TenantContext, @Param('classId', id) classId: string) {
    return this.academics.listClassSubjects(tenant, classId);
  }

  @Put(':classId/subjects')
  @RequirePermission('academics.manage')
  setSubjects(
    @CurrentTenant() tenant: TenantContext,
    @Param('classId', id) classId: string,
    @Body() body: SetClassSubjectsDto,
  ) {
    return this.academics.setClassSubjects(tenant, classId, body.subjectIds);
  }
}

/** /v1/schools/:schoolId/sections */
@ApiTags('academics')
@ApiBearerAuth()
@SchoolController('sections')
export class SectionsController {
  constructor(private readonly academics: AcademicsService) {}

  @Get()
  @RequirePermission('academics.read')
  list(@CurrentTenant() tenant: TenantContext, @Query() query: ListSectionsQuery) {
    return this.academics.listSections(tenant, query);
  }

  @Post()
  @RequirePermission('academics.manage')
  create(@CurrentTenant() tenant: TenantContext, @Body() body: CreateSectionDto) {
    return this.academics.createSection(tenant, body);
  }

  @Patch(':sectionId')
  @RequirePermission('academics.manage')
  update(
    @CurrentTenant() tenant: TenantContext,
    @Param('sectionId', id) sectionId: string,
    @Body() body: UpdateSectionDto,
  ) {
    return this.academics.updateSection(tenant, sectionId, body);
  }
}

/** /v1/schools/:schoolId/subjects */
@ApiTags('academics')
@ApiBearerAuth()
@SchoolController('subjects')
export class SubjectsController {
  constructor(private readonly academics: AcademicsService) {}

  @Get()
  @RequirePermission('academics.read')
  list(@CurrentTenant() tenant: TenantContext) {
    return this.academics.listSubjects(tenant);
  }

  @Post()
  @RequirePermission('academics.manage')
  create(@CurrentTenant() tenant: TenantContext, @Body() body: CreateSubjectDto) {
    return this.academics.createSubject(tenant, body);
  }

  @Patch(':subjectId')
  @RequirePermission('academics.manage')
  update(
    @CurrentTenant() tenant: TenantContext,
    @Param('subjectId', id) subjectId: string,
    @Body() body: UpdateSubjectDto,
  ) {
    return this.academics.updateSubject(tenant, subjectId, body);
  }
}

/** /v1/schools/:schoolId/mediums: the mediums of instruction the school offers. */
@ApiTags('academics')
@ApiBearerAuth()
@SchoolController('mediums')
export class MediumsController {
  constructor(private readonly academics: AcademicsService) {}

  @Get()
  @RequirePermission('academics.read')
  list(@CurrentTenant() tenant: TenantContext) {
    return this.academics.listMediums(tenant);
  }

  @Post()
  @RequirePermission('academics.manage')
  add(@CurrentTenant() tenant: TenantContext, @Body() body: AddMediumDto) {
    return this.academics.addMedium(tenant, body);
  }

  /** 409 medium_in_use while a section or syllabus uses it. */
  @Delete(':mediumId')
  @HttpCode(204)
  @RequirePermission('academics.manage')
  remove(@CurrentTenant() tenant: TenantContext, @Param('mediumId', id) mediumId: string) {
    return this.academics.removeMedium(tenant, mediumId);
  }
}
