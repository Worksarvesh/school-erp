import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthenticatedGuard } from '../auth/authenticated.guard.js';
import { CurriculumSubjectsQuery, CurriculumTextbooksQuery } from './curriculum.dto.js';
import { CurriculumService } from './curriculum.service.js';

/**
 * GET /v1/curriculum: Maharashtra Board textbooks and chapters (eBalbharati), read-only, for any
 * signed-in user. Not tenant data, so no /schools/:schoolId prefix.
 */
@ApiTags('curriculum')
@ApiBearerAuth()
@Controller('curriculum')
@UseGuards(AuthenticatedGuard)
export class CurriculumController {
  constructor(private readonly curriculum: CurriculumService) {}

  @Get('textbooks')
  textbooks(@Query() query: CurriculumTextbooksQuery) {
    return this.curriculum.listTextbooks(query);
  }

  @Get('textbooks/:bookId')
  textbook(@Param('bookId') bookId: string) {
    return this.curriculum.findTextbook(bookId);
  }

  @Get('subjects')
  subjects(@Query() query: CurriculumSubjectsQuery) {
    return this.curriculum.listSubjects(query);
  }
}
