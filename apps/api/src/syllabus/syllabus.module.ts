import { Module } from '@nestjs/common';
import { AcademicsModule } from '../academics/academics.module.js';
import { CurriculumModule } from '../curriculum/curriculum.module.js';
import { StudentsModule } from '../students/students.module.js';
import {
  MySyllabiController,
  SyllabiController,
  SyllabusSuggestionsController,
} from './syllabus.controller.js';
import { SyllabusService } from './syllabus.service.js';

/** The school's own syllabus. Owns `syllabi` and `syllabus_chapters`. */
@Module({
  imports: [AcademicsModule, StudentsModule, CurriculumModule],
  controllers: [SyllabiController, SyllabusSuggestionsController, MySyllabiController],
  providers: [SyllabusService],
  exports: [SyllabusService],
})
export class SyllabusModule {}
