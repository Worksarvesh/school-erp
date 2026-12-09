import { Module } from '@nestjs/common';
import { AcademicsModule } from '../academics/academics.module.js';
import { CalendarModule } from '../calendar/calendar.module.js';
import { LeaveModule } from '../leave/leave.module.js';
import { StaffModule } from '../staff/staff.module.js';
import { StudentsModule } from '../students/students.module.js';
import { AttendanceController } from './attendance.controller.js';
import { AttendanceService } from './attendance.service.js';

/** Daily and period attendance. Owns `attendance_registers` and `attendance_marks`. */
@Module({
  imports: [AcademicsModule, CalendarModule, LeaveModule, StaffModule, StudentsModule],
  controllers: [AttendanceController],
  providers: [AttendanceService],
})
export class AttendanceModule {}
