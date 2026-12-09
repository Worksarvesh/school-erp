import { Module } from '@nestjs/common';
import { AcademicsModule } from '../academics/academics.module.js';
import { CalendarModule } from '../calendar/calendar.module.js';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { StaffModule } from '../staff/staff.module.js';
import { TimetableModule } from '../timetable/timetable.module.js';
import { LeaveController, SubstitutionsController } from './leave.controller.js';
import { LeaveService } from './leave.service.js';

/** Staff leave and substitute cover. Owns `leave_requests` and `substitutions`. */
@Module({
  imports: [AcademicsModule, CalendarModule, NotificationsModule, StaffModule, TimetableModule],
  controllers: [LeaveController, SubstitutionsController],
  providers: [LeaveService],
  exports: [LeaveService],
})
export class LeaveModule {}
