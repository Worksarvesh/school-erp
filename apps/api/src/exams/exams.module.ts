import { Module } from '@nestjs/common';
import { AcademicsModule } from '../academics/academics.module.js';
import { StudentsModule } from '../students/students.module.js';
import { TimetableModule } from '../timetable/timetable.module.js';
import { ExamsController, MarksController } from './exams.controller.js';
import { ExamsService } from './exams.service.js';

/** Exams and marks. Owns `exams`, `mark_sheets` and `mark_entries`. */
@Module({
  imports: [AcademicsModule, StudentsModule, TimetableModule],
  controllers: [ExamsController, MarksController],
  providers: [ExamsService],
  exports: [ExamsService],
})
export class ExamsModule {}
