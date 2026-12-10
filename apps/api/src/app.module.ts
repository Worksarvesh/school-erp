import { AcademicsModule } from './academics/academics.module.js';
import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { ApprovalsModule } from './approvals/approvals.module.js';
import { AppService } from './app.service.js';
import { AttendanceModule } from './attendance/attendance.module.js';
import { AuditModule } from './audit/audit.module.js';
import { CalendarModule } from './calendar/calendar.module.js';
import { AuthModule } from './auth/auth.module.js';
import { ConfigModule } from './config/app-config.js';
import { CurriculumModule } from './curriculum/curriculum.module.js';
import { DatabaseModule } from './database/database.module.js';
import { NoticesModule } from './notices/notices.module.js';
import { LeaveModule } from './leave/leave.module.js';
import { NotificationsModule } from './notifications/notifications.module.js';
import { HomeworkModule } from './homework/homework.module.js';
import { ExamsModule } from './exams/exams.module.js';
import { TimetableModule } from './timetable/timetable.module.js';
import { PlatformModule } from './platform/platform.module.js';
import { SchoolDirectoryModule } from './school-directory/school-directory.module.js';
import { StaffModule } from './staff/staff.module.js';
import { StudentsModule } from './students/students.module.js';
import { SyllabusModule } from './syllabus/syllabus.module.js';
import { FilesModule } from './files/files.module.js';
import { TenancyModule } from './tenancy/tenancy.module.js';

@Module({
  imports: [
    ConfigModule,
    DatabaseModule,
    AuditModule,
    FilesModule,
    TenancyModule,
    AuthModule,
    PlatformModule,
    AcademicsModule,
    StaffModule,
    StudentsModule,
    SchoolDirectoryModule,
    CurriculumModule,
    SyllabusModule,
    ApprovalsModule,
    AttendanceModule,
    NoticesModule,
    CalendarModule,
    HomeworkModule,
    ExamsModule,
    TimetableModule,
    LeaveModule,
    NotificationsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
