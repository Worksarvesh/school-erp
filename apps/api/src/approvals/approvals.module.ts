import { Module } from '@nestjs/common';
import { AcademicsModule } from '../academics/academics.module.js';
import { AccountsModule } from '../auth/accounts.module.js';
import { CalendarModule } from '../calendar/calendar.module.js';
import { ExamsModule } from '../exams/exams.module.js';
import { StaffModule } from '../staff/staff.module.js';
import { StudentsModule } from '../students/students.module.js';
import { SyllabusModule } from '../syllabus/syllabus.module.js';
import { ApprovalsController } from './approvals.controller.js';
import { ApprovalsService } from './approvals.service.js';

/** Approvals engine. Owns `approval_requests`; applies approved additions, setup changes and holidays. */
@Module({
  imports: [
    AccountsModule,
    CalendarModule,
    ExamsModule,
    StaffModule,
    StudentsModule,
    AcademicsModule,
    SyllabusModule,
  ],
  controllers: [ApprovalsController],
  providers: [ApprovalsService],
})
export class ApprovalsModule {}
