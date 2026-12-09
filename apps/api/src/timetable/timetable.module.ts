import { Module } from '@nestjs/common';
import { AcademicsModule } from '../academics/academics.module.js';
import { StaffModule } from '../staff/staff.module.js';
import { StudentsModule } from '../students/students.module.js';
import { TimetableController } from './timetable.controller.js';
import { TimetableService } from './timetable.service.js';

/** Weekly school timetable. Owns `timetable_config` and `timetable_slots`. */
@Module({
  imports: [AcademicsModule, StaffModule, StudentsModule],
  controllers: [TimetableController],
  providers: [TimetableService],
  exports: [TimetableService],
})
export class TimetableModule {}
