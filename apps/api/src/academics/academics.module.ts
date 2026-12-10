import { Module } from '@nestjs/common';
import {
  AcademicYearsController,
  ClassesController,
  MediumsController,
  SectionsController,
  SetupStatusController,
  SubjectsController,
} from './academics.controller.js';
import { AcademicsService } from './academics.service.js';

/**
 * Academic setup. Owns `academic_years`, `school_timings`, `classes`, `sections`, `subjects` and
 * `class_subjects`, `school_mediums`. Other modules read sections through AcademicsService only.
 */
@Module({
  controllers: [
    AcademicYearsController,
    ClassesController,
    SectionsController,
    SubjectsController,
    MediumsController,
    SetupStatusController,
  ],
  providers: [AcademicsService],
  exports: [AcademicsService],
})
export class AcademicsModule {}
