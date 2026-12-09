import { Module } from '@nestjs/common';
import { AccountsModule } from '../auth/accounts.module.js';
import { CalendarModule } from '../calendar/calendar.module.js';
import { StaffModule } from '../staff/staff.module.js';
import { StudentsModule } from '../students/students.module.js';
import { ApprovalsController } from './approvals.controller.js';
import { ApprovalsService } from './approvals.service.js';

/** Approvals engine. Owns `approval_requests`; applies approved staff and student additions, assignment changes and holidays. */
@Module({
  imports: [AccountsModule, CalendarModule, StaffModule, StudentsModule],
  controllers: [ApprovalsController],
  providers: [ApprovalsService],
})
export class ApprovalsModule {}
