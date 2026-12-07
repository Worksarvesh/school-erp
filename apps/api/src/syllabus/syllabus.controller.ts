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
  CreateChapterDto,
  CreateSyllabusDto,
  ImportSyllabusDto,
  ListSyllabiQuery,
  ReorderChaptersDto,
  SuggestionsQuery,
  UpdateChapterDto,
} from './syllabus.dto.js';
import { SyllabusService } from './syllabus.service.js';

const id = new ParseUUIDPipe();

/** /v1/schools/:schoolId/syllabi: the school's syllabus per class subject and medium. */
@ApiTags('syllabus')
@ApiBearerAuth()
@SchoolController('syllabi')
export class SyllabiController {
  constructor(private readonly syllabi: SyllabusService) {}

  @Get()
  @RequirePermission('academics.read')
  list(@CurrentTenant() tenant: TenantContext, @Query() query: ListSyllabiQuery) {
    return this.syllabi.list(tenant, query);
  }

  @Post()
  @RequirePermission('academics.manage')
  create(@CurrentTenant() tenant: TenantContext, @Body() body: CreateSyllabusDto) {
    return this.syllabi.create(tenant, body);
  }

  @Get(':syllabusId')
  @RequirePermission('academics.read')
  get(@CurrentTenant() tenant: TenantContext, @Param('syllabusId', id) syllabusId: string) {
    return this.syllabi.get(tenant, syllabusId);
  }

  @Delete(':syllabusId')
  @HttpCode(204)
  @RequirePermission('academics.manage')
  remove(@CurrentTenant() tenant: TenantContext, @Param('syllabusId', id) syllabusId: string) {
    return this.syllabi.remove(tenant, syllabusId);
  }

  /** Copies a catalogue book's clean chapters. 409 syllabus_has_chapters unless replace is true. */
  @Post(':syllabusId/import')
  @HttpCode(200)
  @RequirePermission('academics.manage')
  importBook(
    @CurrentTenant() tenant: TenantContext,
    @Param('syllabusId', id) syllabusId: string,
    @Body() body: ImportSyllabusDto,
  ) {
    return this.syllabi.importBook(tenant, syllabusId, body.bookId, body.replace ?? false);
  }

  @Post(':syllabusId/publish')
  @HttpCode(200)
  @RequirePermission('academics.manage')
  publish(@CurrentTenant() tenant: TenantContext, @Param('syllabusId', id) syllabusId: string) {
    return this.syllabi.setPublished(tenant, syllabusId, true);
  }

  @Post(':syllabusId/unpublish')
  @HttpCode(200)
  @RequirePermission('academics.manage')
  unpublish(@CurrentTenant() tenant: TenantContext, @Param('syllabusId', id) syllabusId: string) {
    return this.syllabi.setPublished(tenant, syllabusId, false);
  }

  @Post(':syllabusId/chapters')
  @RequirePermission('academics.manage')
  addChapter(
    @CurrentTenant() tenant: TenantContext,
    @Param('syllabusId', id) syllabusId: string,
    @Body() body: CreateChapterDto,
  ) {
    return this.syllabi.addChapter(tenant, syllabusId, body);
  }

  /** The full ordered list of chapter ids. */
  @Put(':syllabusId/chapters/order')
  @RequirePermission('academics.manage')
  reorder(
    @CurrentTenant() tenant: TenantContext,
    @Param('syllabusId', id) syllabusId: string,
    @Body() body: ReorderChaptersDto,
  ) {
    return this.syllabi.reorder(tenant, syllabusId, body.chapterIds);
  }

  @Patch(':syllabusId/chapters/:chapterId')
  @RequirePermission('academics.manage')
  updateChapter(
    @CurrentTenant() tenant: TenantContext,
    @Param('syllabusId', id) syllabusId: string,
    @Param('chapterId', id) chapterId: string,
    @Body() body: UpdateChapterDto,
  ) {
    return this.syllabi.updateChapter(tenant, syllabusId, chapterId, body);
  }

  @Delete(':syllabusId/chapters/:chapterId')
  @HttpCode(204)
  @RequirePermission('academics.manage')
  deleteChapter(
    @CurrentTenant() tenant: TenantContext,
    @Param('syllabusId', id) syllabusId: string,
    @Param('chapterId', id) chapterId: string,
  ) {
    return this.syllabi.deleteChapter(tenant, syllabusId, chapterId);
  }
}

/** GET /v1/schools/:schoolId/syllabus-suggestions: catalogue books for a class subject and medium. */
@ApiTags('syllabus')
@ApiBearerAuth()
@SchoolController('syllabus-suggestions')
export class SyllabusSuggestionsController {
  constructor(private readonly syllabi: SyllabusService) {}

  @Get()
  @RequirePermission('academics.read')
  list(@CurrentTenant() tenant: TenantContext, @Query() query: SuggestionsQuery) {
    return this.syllabi.suggestions(tenant, query);
  }
}

/** GET /v1/schools/:schoolId/my-syllabi: a student's published syllabi. */
@ApiTags('syllabus')
@ApiBearerAuth()
@SchoolController('my-syllabi')
export class MySyllabiController {
  constructor(private readonly syllabi: SyllabusService) {}

  @Get()
  @RequirePermission('syllabus.view_own')
  list(@CurrentTenant() tenant: TenantContext) {
    return this.syllabi.mine(tenant);
  }
}
