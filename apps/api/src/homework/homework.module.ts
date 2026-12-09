import { Module } from '@nestjs/common';
import { AcademicsModule } from '../academics/academics.module.js';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { StudentsModule } from '../students/students.module.js';
import { TimetableModule } from '../timetable/timetable.module.js';
import { HomeworkController } from './homework.controller.js';
import { HomeworkService } from './homework.service.js';

/** Assignments. Owns `homework` and `homework_records`. */
@Module({
  imports: [AcademicsModule, NotificationsModule, StudentsModule, TimetableModule],
  controllers: [HomeworkController],
  providers: [HomeworkService],
})
export class HomeworkModule {}
