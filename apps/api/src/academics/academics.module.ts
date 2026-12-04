import { Module } from '@nestjs/common';
import {
  AcademicYearsController,
  ClassesController,
  SectionsController,
  SubjectsController,
} from './academics.controller.js';
import { AcademicsService } from './academics.service.js';

/**
 * Academic setup. Owns `academic_years`, `school_timings`, `classes`, `sections`, `subjects` and
 * `class_subjects`. Other modules read sections through AcademicsService only.
 */
@Module({
  controllers: [AcademicYearsController, ClassesController, SectionsController, SubjectsController],
  providers: [AcademicsService],
  exports: [AcademicsService],
})
export class AcademicsModule {}
